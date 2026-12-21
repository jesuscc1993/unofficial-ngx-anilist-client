import { map } from 'rxjs/operators';

import { Injectable } from '@angular/core';

import { AniListApi } from '../../shared/api/api';
import {
  relatedMediaRelationTypes,
  staffRoles,
} from '../../shared/constants/media.constants';
import {
  ListEntry,
  ListEntryStatus,
} from '../../shared/types/anilist/listEntry.types';
import {
  Media,
  MediaListSort,
  MediaSort,
  MediaType,
} from '../../shared/types/anilist/media.types';
import { PageQuery } from '../../shared/types/anilist/pageInfo.types';
import { User } from '../../shared/types/anilist/user.types';
import {
  deleteListEntryQuery,
  genresQuery,
  listFavouritesQuery,
  mediaRecommendationsQuery,
  relatedMediaIdsQuery,
  saveListEntryQuery,
  tagsQuery,
} from './media.queries';
import {
  DeleteListEntryDto,
  DeleteListEntryRequest,
  GenreCollectionDto,
  ListMediaDto,
  ListMediaFilters,
  MediaFilters,
  MediaPageDto,
  MediaRecommendationsDto,
  MediaTagCollectionDto,
  PagedSearchFilters,
  RelatedMediaIdsDto,
  SaveListEntryDto,
  SaveListEntryRequest,
  SearchFilters,
  SearchMediaDto,
} from './media.types';

@Injectable()
export class MediaApi extends AniListApi {
  saveListEntry({ status, progress, repeat, scoreRaw, media }: ListEntry) {
    return this.postGraphQlRequest<SaveListEntryDto, SaveListEntryRequest>(
      saveListEntryQuery,
      {
        progress,
        repeat,
        scoreRaw,
        mediaId: media.id,
        status: status || ListEntryStatus.COMPLETED,
      }
    ).pipe(
      map((response) => this.getResponseData(response)!.SaveMediaListEntry)
    );
  }

  deleteListEntry(listEntry: ListEntry) {
    return this.postGraphQlRequest<DeleteListEntryDto, DeleteListEntryRequest>(
      deleteListEntryQuery,
      { id: listEntry.id! }
    ).pipe(
      map((response) => this.getResponseData(response)!.DeleteMediaListEntry)
    );
  }

  queryGenres() {
    return this.postGraphQlRequest<GenreCollectionDto>(genresQuery, undefined, {
      cacheKey: 'queryGenres',
    }).pipe(map((response) => this.getResponseData(response)!.GenreCollection));
  }

  queryTags() {
    return this.postGraphQlRequest<MediaTagCollectionDto>(
      tagsQuery,
      undefined,
      { cacheKey: 'queryTags' }
    ).pipe(
      map((response) =>
        this.getResponseData(response)!.MediaTagCollection.filter(
          (tag) => !tag.isAdult
        )
      )
    );
  }

  queryRecommendationsForMediaId(mediaId: number, pageQuery: PageQuery) {
    return this._queryRecommendationsForMediaId(
      mediaId,
      mediaRecommendationsQuery,
      pageQuery
    );
  }

  protected _queryRecommendationsForMediaId(
    mediaId: number,
    mediaQuery: string,
    pageQuery: PageQuery
  ) {
    return this.postGraphQlRequest<
      MediaRecommendationsDto,
      { id: number; page: number; perPage: number; sort: string[] }
    >(mediaQuery, {
      id: mediaId,
      sort: ['RATING_DESC'],
      ...this.getPageOptions(pageQuery),
    }).pipe(
      map((response) => {
        const recommendationsDto =
          this.getResponseData(response)!.Media?.recommendations;
        return {
          pageInfo: recommendationsDto?.pageInfo,
          media:
            recommendationsDto?.nodes
              ?.map((node) => node.mediaRecommendation)
              .filter((media): media is Media => !!media)
              .map((media) => this._processMedia(media)) ?? [],
        } as MediaPageDto;
      })
    );
  }

  protected _queryMediaFromIds(
    mediaType: MediaType,
    mediaQuery: string,
    mediaIds: number[],
    query: SearchFilters,
    pageQuery?: PageQuery
  ) {
    return this.postGraphQlRequest<SearchMediaDto, PagedSearchFilters>(
      mediaQuery,
      {
        ...(pageQuery
          ? this.getPageOptions(pageQuery)
          : { perPage: mediaIds.length }),
        ...query,
        mediaType,
        idIn: mediaIds,
      },
      {
        cacheKey: `queryMediaList_${mediaType}_${mediaIds.join(',')}_${JSON.stringify({ query, pageQuery })}`,
      }
    ).pipe(
      map((response) =>
        this._processMediaPage(this.getResponseData(response)!.Page)
      )
    );
  }

  protected _queryMedia(
    mediaType: MediaType,
    mediaQuery: string,
    query: SearchFilters,
    pageQuery?: PageQuery
  ) {
    return this.postGraphQlRequest<SearchMediaDto, PagedSearchFilters>(
      mediaQuery,
      {
        ...this.getPageOptions(pageQuery),
        ...query,
        mediaType,
        adultContent: query.adultContent || false,
        sort:
          query.sort ||
          (query.search ? MediaSort.SEARCH_MATCH : MediaSort.TITLE_ROMAJI),
      }
    ).pipe(
      map((response) =>
        this._processMediaPage(this.getResponseData(response)!.Page)
      )
    );
  }

  protected _queryListEntries(
    mediaType: MediaType,
    mediaQuery: string,
    user: User
  ) {
    return this.postGraphQlRequest<ListMediaDto, MediaFilters>(mediaQuery, {
      mediaType,
      userId: user.id,
      sort: MediaListSort.UPDATED_TIME_DESC,
    }).pipe(
      map((response) =>
        this.getResponseData(response)!
          .MediaListCollection.lists.reduce(
            (listEntries, list) => [...listEntries, ...list.entries],
            [] as ListEntry[]
          )
          .map((listEntry) => ({
            ...listEntry,
            media: this._processMedia(listEntry.media),
          }))
      )
    );
  }

  protected _processMediaPage<T extends { media: Media[] }>(page: T): T {
    return {
      ...page,
      media: page.media.map((media) => this._processMedia(media)),
    };
  }

  protected _processMedia(media: Media): Media {
    const populatedMedia: Media = { ...media };

    if (populatedMedia.relations) {
      populatedMedia.relations = {
        ...populatedMedia.relations,
        edges: populatedMedia.relations.edges.map((edge) => ({
          ...edge,
          node: this._processMedia(edge.node),
        })),
      };
    }

    if ('staff' in media && 'staff' in populatedMedia) {
      populatedMedia.staff.edges = media.staff.edges.filter(
        ({ role }) => role && staffRoles.includes(role)
      );
    }

    if ('description' in media) {
      populatedMedia.description = media.description
        ?.replace(/\s*\(\s*Source:\s*.*?\s*\)/, '')
        ?.replace(/(?:<br\s*\/?>\s*){3,}/gi, '<br><br>');
    }

    const scoreDistribution = media.stats?.scoreDistribution ?? [];
    if (scoreDistribution.length) {
      populatedMedia.modeScore = scoreDistribution.reduce(
        (mostCommon, distribution) =>
          distribution.amount > mostCommon.amount ? distribution : mostCommon
      ).score;
    }

    return populatedMedia;
  }

  protected _queryRelatedMediaIds(mediaType: MediaType, user: User) {
    return this.postGraphQlRequest<RelatedMediaIdsDto, ListMediaFilters>(
      relatedMediaIdsQuery,
      {
        mediaType,
        userId: user.id,
        statusIn: [ListEntryStatus.COMPLETED, ListEntryStatus.REPEATING],
      }
    ).pipe(
      map((response) => {
        const mediaIds: number[] = [];

        const responseData = this.getResponseData(response);
        if (responseData) {
          responseData.MediaListCollection.lists.forEach((list) => {
            list.entries.forEach((listEntry) => {
              listEntry.media.relations.edges.forEach((edge) => {
                const mediaId = edge.node.id;
                if (
                  !mediaIds.includes(mediaId) &&
                  relatedMediaRelationTypes.includes(edge.relationType)
                ) {
                  mediaIds.push(mediaId);
                }
              });
            });
          });
        }

        return mediaIds;
      })
    );
  }

  protected _queryFavouriteIDs(mediaType: MediaType, user: User) {
    return this.postGraphQlRequest<ListMediaDto, MediaFilters>(
      listFavouritesQuery,
      {
        mediaType,
        userId: user.id,
      }
    ).pipe(
      map((response) =>
        this.getResponseData(response)!.MediaListCollection.lists.reduce(
          (favouriteIDs, list) => [
            ...favouriteIDs,
            ...list.entries
              .filter((entry) => entry.media.isFavourite)
              .map((entry) => entry.media.id),
          ],
          [] as number[]
        )
      )
    );
  }
}
