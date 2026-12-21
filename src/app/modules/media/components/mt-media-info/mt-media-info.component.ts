import { finalize, takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnChanges,
  OnInit,
  SimpleChanges,
} from '@angular/core';
import { PageEvent } from '@angular/material/paginator';

import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { getFormattedAnimeDuration } from '../../../anime/domain/anime.domain';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import {
  Anime,
  Manga,
  Media,
  MediaRelation,
} from '../../../shared/types/anilist/media.types';
import { PageInfo } from '../../../shared/types/anilist/pageInfo.types';
import { MediaCommands } from '../../commands/media.commands';
import {
  filterMediaRelations,
  getFormattedFuzzyDate,
  getMediaLength,
  getMediaTitle,
  getMediaTypeProgressLiteral,
  getSanitizedMediaDescription,
  getSizedCoverImage,
  getSourceLiteral,
  hasScore,
  isAnime,
  isManga,
  sortMediaRelations,
} from '../../domain/media.domain';

@Component({
  selector: 'mt-media-info',
  templateUrl: './mt-media-info.component.html',
  styleUrls: ['./mt-media-info.component.scss'],
  standalone: false,
})
export class MtMediaInfoComponent
  extends WithObservableOnDestroy
  implements OnInit, OnChanges
{
  private animeCommands = inject(AnimeCommands);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private mangaCommands = inject(MangaCommands);
  private readonly recommendationsPerPage = 20;

  readonly getFormattedAnimeDuration = getFormattedAnimeDuration;
  readonly getFormattedFuzzyDate = getFormattedFuzzyDate;
  readonly getMediaLength = getMediaLength;
  readonly getMediaTitle = getMediaTitle;
  readonly getMediaTypeProgressLiteral = getMediaTypeProgressLiteral;
  readonly getSizedCoverImage = getSizedCoverImage;
  readonly getSourceLiteral = getSourceLiteral;
  readonly hasScore = hasScore;

  anime?: Anime;
  animeRelations: MediaRelation[] = [];
  error?: Error;
  manga?: Manga;
  mangaRelations: MediaRelation[] = [];
  mediaCommands!: MediaCommands;
  recommendations?: Media[];
  recommendationsPagination?: PageInfo;
  searchingRecommendations?: boolean;

  @Input() fullDetail? = true;
  @Input() media!: Media;
  @Input() showAsColumns?: boolean;

  ngOnInit(): void {
    this.setMediaCommands();
  }

  ngOnChanges({ media }: SimpleChanges): void {
    if (media) {
      this.anime = isAnime(this.media) ? (this.media as Anime) : undefined;
      this.manga = isManga(this.media) ? (this.media as Manga) : undefined;
      const relations = sortMediaRelations(
        filterMediaRelations(this.media.relations?.edges ?? [])
      );
      this.mangaRelations = relations.filter((relation) =>
        isManga(relation.node)
      );
      this.animeRelations = relations.filter((relation) =>
        isAnime(relation.node)
      );

      if (!media.firstChange) {
        this.setMediaCommands();
        this.resetRecommendationsState();
      }
    }
  }

  sanitizeDescription() {
    return getSanitizedMediaDescription(this.media);
  }

  enableRecommendations() {
    this.searchingRecommendations = true;
    this.error = undefined;

    this.mediaCommands
      .queryRecommendationsForMediaId(this.media.id, {
        pageIndex: 1,
        perPage: this.recommendationsPerPage,
      })
      .pipe(
        tap(
          (response) => {
            this.recommendationsPagination = {
              ...response.pageInfo,
              pageIndex: response.pageInfo.currentPage - 1,
            };
            this.recommendations = response.media;
            this.searchingRecommendations = false;
          },
          (error) => {
            this.error = error;
            this.searchingRecommendations = false;
          }
        ),
        finalize(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  changeRecommendationsPage({ pageIndex, pageSize }: PageEvent) {
    this.searchRecommendations(pageIndex + 1, pageSize);
  }

  private setMediaCommands() {
    if (isAnime(this.media)) {
      this.mediaCommands = this.animeCommands;
    } else {
      this.mediaCommands = this.mangaCommands;
    }
  }

  private searchRecommendations(pageIndex: number, perPage: number) {
    this.searchingRecommendations = true;

    this.mediaCommands
      .queryRecommendationsForMediaId(this.media.id, { pageIndex, perPage })
      .pipe(
        tap(
          (response) => {
            this.recommendationsPagination = {
              ...response.pageInfo,
              pageIndex: response.pageInfo.currentPage - 1,
            };
            this.recommendations = response.media;
            this.searchingRecommendations = false;
          },
          (error) => {
            this.error = error;
            this.searchingRecommendations = false;
          }
        ),
        finalize(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  private resetRecommendationsState() {
    this.recommendations = undefined;
    this.recommendationsPagination = undefined;
    this.searchingRecommendations = false;
    this.error = undefined;
  }
}
