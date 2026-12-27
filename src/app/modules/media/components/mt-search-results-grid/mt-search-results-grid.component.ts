import { Component, Input } from '@angular/core';

import { Media } from '../../../shared/types/anilist/media.types';
import {
  getFormattedMediaYearRange,
  getMediaTitle,
} from '../../domain/media.domain';

@Component({
  selector: 'mt-search-results-grid',
  templateUrl: './mt-search-results-grid.component.html',
  styleUrls: ['./mt-search-results-grid.component.scss'],
  standalone: false,
})
export class MtSearchResultsGridComponent {
  readonly getFormattedMediaYearRange = getFormattedMediaYearRange;
  readonly getMediaTitle = getMediaTitle;

  @Input() favouriteIDs?: number[];
  @Input() mediaList!: Media[];
}
