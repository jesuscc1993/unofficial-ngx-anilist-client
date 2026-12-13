export type Title = {
  english: string;
  romaji: string;
};

export type FuzzyDate = {
  year: number;
  month: number;
  day?: number;
};

export enum CoverImageSize {
  Small = 'small',
  Medium = 'medium',
  Large = 'large',
}

export type CoverImage = {
  [CoverImageSize.Large]: string;
  [CoverImageSize.Medium]: string;
  [CoverImageSize.Small]: string;
};

export type Tag = {
  description: string;
  isAdult: boolean;
  isMediaSpoiler: boolean;
  name: string;
};
