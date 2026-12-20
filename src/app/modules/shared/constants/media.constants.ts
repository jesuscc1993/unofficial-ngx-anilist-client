import { ListEntryStatus } from '../types/anilist/listEntry.types';
import {
  MediaCountry,
  MediaRelationType,
  MediaSort,
  MediaSource,
  MediaStatus,
  MediaType,
  StaffRole,
} from '../types/anilist/media.types';

export const basicMediaSorts = [
  MediaSort.END_DATE_DESC,
  MediaSort.SCORE_DESC,
  MediaSort.TITLE_ROMAJI,
];

export const pendingMediaStatuses = [
  MediaStatus.NOT_YET_RELEASED,
  MediaStatus.RELEASING,
];

export const finishedMediaStatuses = [
  MediaStatus.CANCELLED,
  MediaStatus.FINISHED,
];

export const mediaStatuses = [
  ...pendingMediaStatuses,
  ...finishedMediaStatuses,
];

export const mediaSources = [
  MediaSource.ANIME,
  MediaSource.DOUJINSHI,
  MediaSource.GAME,
  MediaSource.LIGHT_NOVEL,
  MediaSource.MANGA,
  MediaSource.NOVEL,
  MediaSource.ORIGINAL,
  MediaSource.OTHER,
  MediaSource.VIDEO_GAME,
  MediaSource.VISUAL_NOVEL,
];

export const mediaCountries = [
  MediaCountry.CN,
  MediaCountry.JP,
  MediaCountry.KR,
  MediaCountry.TW,
];

export const staffRoles = [
  StaffRole.Art,
  StaffRole.BackgroundArt,
  StaffRole.OriginalCreator,
  StaffRole.OriginalStory,
  StaffRole.Story,
  StaffRole.StoryAndArt,
];

export const relatedMediaRelationTypes = [
  MediaRelationType.ADAPTATION,
  MediaRelationType.ALTERNATIVE,
  // MediaRelationType.CHARACTER,
  // MediaRelationType.COMPILATION,
  MediaRelationType.CONTAINS,
  MediaRelationType.OTHER,
  MediaRelationType.PARENT,
  MediaRelationType.PREQUEL,
  MediaRelationType.SEQUEL,
  MediaRelationType.SIDE_STORY,
  MediaRelationType.SOURCE,
  MediaRelationType.SPIN_OFF,
  // MediaRelationType.SUMMARY,
];

export const listEntryStatuses: string[] = [
  ListEntryStatus.COMPLETED,
  ListEntryStatus.CURRENT,
  ListEntryStatus.DROPPED,
  ListEntryStatus.PAUSED,
  ListEntryStatus.PLANNING,
  ListEntryStatus.REPEATING,
];

export const localizedMediaType = {
  [MediaType.ANIME]: {
    [MediaCountry.CN]: 'donghua',
    [MediaCountry.JP]: 'anime',
    [MediaCountry.KR]: 'aeni',
    [MediaCountry.TW]: 'donghua',
  },
  [MediaType.MANGA]: {
    [MediaCountry.CN]: 'manhua',
    [MediaCountry.JP]: 'manga',
    [MediaCountry.KR]: 'manhwa',
    [MediaCountry.TW]: 'manhua',
  },
};

export const mediaScores = [
  undefined,
  ...Array.from({ length: 10 }, (_unused, index) => 95 - index * 5),
];

export const gridCardWidth = 96;
export const gridSpacing = 6;
