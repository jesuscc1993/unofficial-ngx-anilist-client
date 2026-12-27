import { ElementRef } from '@angular/core';
import { Sort } from '@angular/material/sort';

import { animeFormats } from '../../anime/constants/anime.constants';
import { mangaFormats } from '../../manga/constants/manga.constants';
import { listEntryStatuses } from '../../shared/constants/listEntry.constants';
import {
  gridCardWidth,
  gridSpacing,
  localizedMediaType,
  mediaCountries,
  mediaStatuses,
  pendingMediaStatuses,
  relatedMediaRelationTypes,
} from '../../shared/constants/media.constants';
import {
  CoverImage,
  CoverImageSize,
  FuzzyDate,
} from '../../shared/types/anilist/dataTypes.types';
import {
  ListEntriesByStatus,
  ListEntry,
  ListEntryStatus,
} from '../../shared/types/anilist/listEntry.types';
import {
  Anime,
  Manga,
  Media,
  MediaCountry,
  MediaFormat,
  MediaRelation,
  MediaSort,
  MediaStatus,
  MediaType,
} from '../../shared/types/anilist/media.types';
import { MediaColumn } from '../../shared/types/media.types';
import { SortDirection } from '../../shared/types/mui.types';

const COVER_HEIGHT = 136;
const COVER_WIDTH = 96;

export const mediaToAnime = (media: Media) => {
  return isAnime(media.type) ? (media as Anime) : undefined;
};

export const mediaToManga = (media: Media) => {
  return isManga(media.type) ? (media as Manga) : undefined;
};

export const fuzzyDateToDate = (fuzzyDate?: FuzzyDate) => {
  const { year, month, day } = fuzzyDate || {};
  return year && month ? new Date(year, month - 1, day || 0) : undefined;
};

export const getFormattedFuzzyDate = (fuzzyDate?: FuzzyDate) => {
  const { year, month, day } = fuzzyDate || {};
  let date = '-';
  if (year) date = `${year}`;
  if (month) date += `.${pad(month, 2)}`;
  if (day) date += `.${pad(day, 2)}`;
  return date;
};

export const getFormattedMediaYearRange = ({ startDate, endDate }: Media) => {
  const startYear = startDate?.year ?? '';
  const endYear = endDate?.year ?? '';

  return endYear && endYear !== startYear
    ? `${startYear}\n—\n${endYear}`
    : startYear;
};

export const getSanitizedMediaDescription = (media: Media) => {
  return media.description?.replace(/h\d+>/g, 'strong>');
};

export const getScoreColor = (score: number) => {
  if (score >= 80) return 'green';
  if (score >= 70) return 'lime';
  if (score >= 60) return 'yellow';
  if (score >= 50) return 'orange';
  return 'red';
};

export const pad = (value: number | string, length = 2, character = '0') => {
  return String(value).padStart(length, character);
};

export const getDateScalarFromYear = (year: number) => {
  return year * 10000;
};

export const getCountryLiteral = (country: MediaCountry) => {
  return `country.${country}`;
};

export const getFormatLiteral = (mediaFormat: MediaFormat) => {
  return `media.formatValues.${mediaFormat}`;
};

export const getSortLiteral = (mediaSort: MediaSort) => {
  return `media.sortValues.${mediaSort.replace(/_DESC$/, '')}`;
};

export const getSourceLiteral = (mediaSource: string) => {
  return `media.sourceValues.${mediaSource}`;
};

export const getMediaFormats = (mediaType: MediaType) => {
  return isAnime(mediaType) ? animeFormats : mangaFormats;
};

export const getMediaCountriesForListEntries = (listEntries: ListEntry[]) => {
  const countriesFound = new Set(
    listEntries.map((entry) => entry.media.countryOfOrigin)
  );
  return mediaCountries.filter((country) => countriesFound.has(country));
};

export const getMediaFormatsForListEntries = (
  listEntries: ListEntry[],
  mediaType: MediaType
) => {
  const formatsFound = new Set(listEntries.map((entry) => entry.media.format));
  return getMediaFormats(mediaType).filter((format) =>
    formatsFound.has(format)
  );
};

export const getListEntryStatusesForListEntries = (
  listEntries: ListEntry[]
) => {
  const listEntryStatusesFound = new Set(
    listEntries.map((entry) => entry.status)
  );
  return listEntryStatuses.filter((status) =>
    listEntryStatusesFound.has(status)
  );
};

export const getMediaStatusesForListEntries = (listEntries: ListEntry[]) => {
  const mediaStatusesFound = new Set(
    listEntries.map((entry) => entry.media.status)
  );
  return mediaStatuses.filter((status) => mediaStatusesFound.has(status));
};

export const getMediaSortFromSort = (sort: Sort) => {
  let mediaSort: MediaSort;

  // very dirty, but couldn't think of a better way to do this
  if (sort.active === MediaColumn.Date) {
    mediaSort =
      sort.direction === SortDirection.Descending
        ? MediaSort.END_DATE_DESC
        : MediaSort.START_DATE;
  } else {
    const directionSuffix =
      sort.direction === SortDirection.Descending ? '_DESC' : '';

    mediaSort = (sort.active.replace(/-/g, '_').toUpperCase() +
      directionSuffix) as MediaSort;
  }

  return mediaSort;
};

export const getMediaTitle = (media: Media) => {
  return (
    (media.countryOfOrigin !== MediaCountry.JP && media.title.english) ||
    media.title.romaji
  );
};

export const filterMediaRelations = (relations: MediaRelation[]) => {
  return relations.filter(
    (relation) =>
      relatedMediaRelationTypes.includes(relation.relationType) &&
      getMediaFormats(relation.node.type).includes(relation.node.format!)
  );
};

export const sortMediaRelations = (relations: MediaRelation[]) => {
  return relations.slice().sort((a, b) => {
    const aStartDate = fuzzyDateToDate(a.node.startDate)?.valueOf();
    const bStartDate = fuzzyDateToDate(b.node.startDate)?.valueOf();
    return (
      (aStartDate ?? Number.MAX_SAFE_INTEGER) -
      (bStartDate ?? Number.MAX_SAFE_INTEGER)
    );
  });
};

export const getLocalizedMediaType = (
  mediaType: MediaType,
  country?: MediaCountry
) => {
  return localizedMediaType[mediaType]?.[country ?? MediaCountry.JP];
};

export const getListEntriesByStatus = (listEntries: ListEntry[]) => {
  return listEntries.reduce(
    (listEntriesByStatus, listEntry) => ({
      ...listEntriesByStatus,
      [listEntry.status as string]: [
        ...(listEntriesByStatus[listEntry.status] || []),
        listEntry,
      ],
    }),
    {} as ListEntriesByStatus
  );
};

export const sortListEntriesByMediaEndDate = (listEntries: ListEntry[]) => {
  return listEntries.slice().sort(({ media: a }, { media: b }) => {
    const dateA = fuzzyDateToDate(a.endDate);
    const dateB = fuzzyDateToDate(b.endDate);
    return dateA && dateB
      ? +dateB - +dateA
      : !dateA && !dateB
        ? 0
        : !dateA
          ? 1
          : -1;
  });
};

export const sortListEntriesByMediaScore = (listEntries: ListEntry[]) => {
  return listEntries.slice().sort(({ media: a }, { media: b }) => {
    return (b.averageScore ?? 0) - (a.averageScore ?? 0);
  });
};

export const sortListEntriesByMediaTitle = (listEntries: ListEntry[]) => {
  return listEntries.slice().sort(({ media: a }, { media: b }) => {
    const titleA = a.title.romaji;
    const titleB = b.title.romaji;
    return titleA.localeCompare(titleB, 'en', { sensitivity: 'base' });
  });
};

const sortFunctionByMediaSort: Partial<
  Record<MediaSort, (listEntries: ListEntry[]) => ListEntry[]>
> = {
  [MediaSort.END_DATE_DESC]: sortListEntriesByMediaEndDate,
  [MediaSort.SCORE_DESC]: sortListEntriesByMediaScore,
  [MediaSort.TITLE_ROMAJI]: sortListEntriesByMediaTitle,
};

export const getSortFunctionByMediaSort = (mediaSort?: MediaSort) => {
  return mediaSort ? sortFunctionByMediaSort[mediaSort] : undefined;
};

export const getMediaTypeProgressLiteral = (mediaType: MediaType) => {
  return isAnime(mediaType) ? 'media.episodes' : 'media.chapters';
};

export const getMediaProgressTooltipLiteral = (media: Media) => {
  const anime = mediaToAnime(media);
  const manga = mediaToManga(media);

  const count = anime?.episodes ?? manga?.chapters;
  if (count === 1 && media.format) return `media.formatValues.${media.format}`;

  return anime ? 'media.episodes' : 'media.chapters';
};

export const getMediaLength = (media: Media) => {
  return isAnime(media) ? (media as Anime).episodes : (media as Manga).chapters;
};

export const getMediaStatusColor = (status: MediaStatus) => {
  return pendingMediaStatuses.includes(status)
    ? 'orange'
    : status === MediaStatus.CANCELLED
      ? 'red'
      : 'blue';
};

export const hasScore = (media: Media) => {
  return (
    media.status !== MediaStatus.NOT_YET_RELEASED &&
    (media.averageScore || media.meanScore || media.modeScore)
  );
};

export const isAnime = (payload: Media | MediaType) => {
  const mediaType = getMediaPayloadType(payload);
  if (!mediaType) {
    throw new Error('Unable to determine media type from payload');
  }
  return mediaType === MediaType.ANIME;
};

export const isManga = (payload: Media | MediaType) => {
  const mediaType = getMediaPayloadType(payload);
  if (!mediaType) {
    throw new Error('Unable to determine media type from payload');
  }
  return mediaType === MediaType.MANGA;
};

export const isMediaFinished = (media: Media) => {
  return (
    media.status === MediaStatus.FINISHED ||
    media.status === MediaStatus.CANCELLED
  );
};

export const matchesCountryInFilter = (
  entry: ListEntry,
  countryIn?: MediaCountry[]
) => {
  return (
    !countryIn?.length ||
    (entry.media.countryOfOrigin &&
      countryIn.includes(entry.media.countryOfOrigin))
  );
};

export const matchesCountryNotInFilter = (
  entry: ListEntry,
  countryNotIn?: MediaCountry[]
) => {
  return (
    !entry.media.countryOfOrigin ||
    !countryNotIn?.length ||
    !countryNotIn.includes(entry.media.countryOfOrigin)
  );
};

export const matchesFormatInFilter = (
  entry: ListEntry,
  formatIn?: MediaFormat[]
) => {
  return (
    !formatIn?.length ||
    (entry.media.format && formatIn.includes(entry.media.format))
  );
};

export const matchesFormatNotInFilter = (
  entry: ListEntry,
  formatNotIn?: MediaFormat[]
) => {
  return (
    !entry.media.format ||
    !formatNotIn?.length ||
    !formatNotIn.includes(entry.media.format)
  );
};

export const matchesMediaStatusInFilter = (
  entry: ListEntry,
  mediaStatusIn?: MediaStatus[]
) => {
  return (
    !mediaStatusIn?.length ||
    (entry.media.status && mediaStatusIn.includes(entry.media.status))
  );
};

export const matchesMediaStatusNotInFilter = (
  entry: ListEntry,
  mediaStatusNotIn?: MediaStatus[]
) => {
  return (
    !mediaStatusNotIn?.length || !mediaStatusNotIn.includes(entry.media.status)
  );
};

export const matchesScoreGreaterThanInFilter = (
  entry: ListEntry,
  scoreGreaterThan?: number
) => {
  const score =
    entry.media.averageScore ?? entry.media.meanScore ?? entry.media.modeScore;
  return (
    scoreGreaterThan === undefined ||
    scoreGreaterThan === null ||
    (score !== undefined && score !== null && score >= scoreGreaterThan)
  );
};

export const matchesScoreSmallerThanFilter = (
  entry: ListEntry,
  scoreSmallerThan?: number
) => {
  const score =
    entry.media.averageScore ?? entry.media.meanScore ?? entry.media.modeScore;
  return (
    scoreSmallerThan === undefined ||
    scoreSmallerThan === null ||
    (score !== undefined && score !== null && score < scoreSmallerThan)
  );
};

export const matchesStatusInFilter = (
  entry: ListEntry,
  entryStatusIn?: ListEntryStatus[]
) => {
  return !entryStatusIn?.length || entryStatusIn.includes(entry.status);
};

export const matchesStatusNotInFilter = (
  entry: ListEntry,
  entryStatusNotIn?: ListEntryStatus[]
) => {
  return !entryStatusNotIn?.length || !entryStatusNotIn.includes(entry.status);
};

// required because api only contemplates medium and large and will return
// medium as large (don't ask me why)
export const getSizedCoverImage = (
  coverImage: CoverImage | undefined = undefined,
  size: string = CoverImageSize.Medium
) => {
  if (!Object.values(CoverImageSize).includes(size as CoverImageSize)) {
    throw new Error(`Invalid cover image size: ${size}`);
  }

  return coverImage?.medium
    ? coverImage.medium.replace(/\/(small|medium|large)\//, `/${size}/`)
    : undefined;
};

export const getBestSizedCoverImage = (
  coverImage?: CoverImage
): Promise<string | undefined> => {
  const sizes = [
    CoverImageSize.Small,
    CoverImageSize.Medium,
    CoverImageSize.Large,
  ];

  return new Promise((resolve) => {
    let largestUrlLoaded: string | undefined;

    const loadSize = (index: number) => {
      const url = getSizedCoverImage(coverImage, sizes[index]);

      if (!url) {
        resolve(undefined);
        return;
      }

      const image = new Image();
      image.onload = () => {
        largestUrlLoaded = url;

        const isTooSmall =
          image.naturalHeight < COVER_HEIGHT ||
          image.naturalWidth < COVER_WIDTH;

        if (isTooSmall && index < sizes.length - 1) {
          loadSize(index + 1);
        } else {
          resolve(largestUrlLoaded);
        }
      };
      image.onerror = () => {
        if (index < sizes.length - 1) {
          loadSize(index + 1);
        } else {
          resolve(largestUrlLoaded);
        }
      };
      image.src = url;
    };

    loadSize(0);
  });
};

export const getMediaTypePrefixedStorageKey = (
  key: string,
  mediaType: MediaType
) => {
  return `${mediaType?.toLowerCase()}_${key}`;
};

export const getMediaKey = (mediaType: MediaType, suffix: string) => {
  return `${mediaType?.toLowerCase()}.${suffix}`;
};

export const toMediaType = (text: string): MediaType => {
  return text.toUpperCase() as MediaType;
};

export const getColCount = (elementRef: ElementRef<HTMLElement>) => {
  return elementRef
    ? Math.floor(
        (elementRef.nativeElement.offsetWidth + gridSpacing) /
          (gridCardWidth + gridSpacing)
      )
    : undefined;
};

const getMediaPayloadType = (payload: Media | MediaType) => {
  return typeof payload === 'object' ? payload.type : payload;
};
