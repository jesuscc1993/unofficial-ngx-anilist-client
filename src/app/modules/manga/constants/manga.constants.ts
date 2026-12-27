import { MediaFormat } from '../../shared/types/anilist/media.types';

export const mangaFormats = [MediaFormat.MANGA, MediaFormat.ONE_SHOT];
export const bookFormats = [...mangaFormats, MediaFormat.NOVEL];
