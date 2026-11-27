import { Component, Input } from '@angular/core';

import { MediaCountry } from '../../types/anilist/media.types';

@Component({
  selector: 'mt-flag',
  templateUrl: './mt-flag.component.html',
  styleUrls: ['./mt-flag.component.scss'],
  standalone: false,
})
export class MtFlagComponent {
  @Input() country?: MediaCountry;
}
