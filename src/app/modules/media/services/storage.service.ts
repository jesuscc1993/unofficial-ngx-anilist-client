import { LocalStorage } from '../../../utils/local-storage.util';

export const StoragePrefixes = {
  RecentlyFinished: 'recentlyFinished',
  RecentlyUpdated: 'recentlyUpdated',
  RelatedMedia: 'relatedMedia',
};

export const StorageKeys = {
  AccessToken: 'accessToken',
  CountryIn: 'countryIn',
  CountryNotIn: 'countryNotIn',
  EntryStatusIn: 'entryStatusIn',
  EntryStatusNotIn: 'entryStatusNotIn',
  FormatIn: 'formatIn',
  FormatNotIn: 'formatNotIn',
  MediaStatusIn: 'mediaStatusIn',
  MediaStatusNotIn: 'mediaStatusNotIn',
  ScoreGreaterThan: 'scoreGreaterThan',
  ScoreSmallerThan: 'scoreSmallerThan',
  SortBy: 'sortBy',
  UserData: 'user',
};

const getPrefixedKey = (prefix: string, key: string): string => {
  return `${prefix}_${key}`;
};

const getItem = LocalStorage.getItem;
const setItem = LocalStorage.setItem;
const removeItem = LocalStorage.removeItem;
const clear = LocalStorage.clear;

export const storageService = {
  getPrefixedKey,
  getItem,
  setItem,
  removeItem,
  clear,
};
