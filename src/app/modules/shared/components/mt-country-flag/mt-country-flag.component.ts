import { Component, Input } from '@angular/core';

import { MediaCountry } from '../../types/anilist/media.types';

@Component({
  selector: 'mt-country-flag',
  templateUrl: './mt-country-flag.component.html',
  styleUrls: ['./mt-country-flag.component.scss'],
  standalone: false,
})
export class MtCountryFlagComponent {
  @Input() country?: MediaCountry;

  getSrc() {
    return this.country
      ? `./assets/pictures/vectorial/flags/${this.country.toLowerCase()}.svg`
      : undefined;
  }
}
