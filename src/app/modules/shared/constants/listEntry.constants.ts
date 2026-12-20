import { ListEntryStatus } from '../types/anilist/listEntry.types';

export const pendingListEntryStatuses = [
  ListEntryStatus.CURRENT,
  ListEntryStatus.PAUSED,
  ListEntryStatus.PLANNING,
];

export const finishedListEntryStatuses = [
  ListEntryStatus.COMPLETED,
  ListEntryStatus.DROPPED,
  ListEntryStatus.REPEATING,
];

export const listEntryStatuses = [
  ...pendingListEntryStatuses,
  ...finishedListEntryStatuses,
];
