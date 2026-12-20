import { Anime, MediaStatus } from '../../shared/types/anilist/media.types';

export const getAnimeStatusLiteral = (mediaStatus: MediaStatus) => {
  return `anime.statusValues.${mediaStatus}`;
};

export const getFormattedAnimeDuration = (anime: Anime) => {
  if (!anime.duration) return undefined;

  const hours = Math.floor(anime.duration / 60);
  const minutes = anime.duration % 60;

  return anime.duration < 60
    ? `${minutes}m`
    : `${hours}h${minutes ? ` ${minutes}m` : ''}`;
};
