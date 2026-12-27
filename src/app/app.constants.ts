import { MatDialogConfig } from '@angular/material/dialog';

import { environment } from '../environments/environment';

export const apiUrl = 'https://graphql.anilist.co';
export const apiLoginUrl = `https://anilist.co/api/v2/oauth/authorize?client_id=${environment.anilistClientId}&response_type=token`;
export const apiTokenPrefix = '#access_token=';
export const apiTokenError = 'Invalid token';

export const integerPattern = /^\d+$/;
export const numberPattern = /^\d+(\.\d+)?$/;
export const scorePattern = /^0*(100|[1-9]?[0-9])$/;

export const minMediaStartYear = 1900;
export const pageSizeOptions = [10, 20, 30, 40, 50];
export const tablePageSizeOptions = [5, 10, 15, 20, 25];

export const mediumModalOptions: MatDialogConfig = {
  minWidth: '480px',
  maxWidth: 'max(640px, 33vw)',
};

export const largeModalOptions: MatDialogConfig = {
  minWidth: '720px',
  maxWidth: 'max(960px, 50vw)',
};
