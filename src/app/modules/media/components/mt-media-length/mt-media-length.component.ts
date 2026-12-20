import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';

import { pendingMediaStatuses } from '../../../shared/constants/media.constants';
import { ListEntry } from '../../../shared/types/anilist/listEntry.types';
import { Anime, Manga, Media } from '../../../shared/types/anilist/media.types';
import {
  getMediaLength,
  getMediaProgressTooltipLiteral,
  getMediaStatusColor,
  isAnime,
} from '../../domain/media.domain';

@Component({
  selector: 'mt-media-length',
  templateUrl: './mt-media-length.component.html',
  styleUrls: ['./mt-media-length.component.scss'],
  host: {
    '[class.float]': 'shouldFloat',
  },
  standalone: false,
})
export class MtMediaLengthComponent implements OnChanges {
  readonly getMediaLength = getMediaLength;
  readonly getMediaProgressTooltipLiteral = getMediaProgressTooltipLiteral;

  anime?: Anime;
  length?: number;
  lengthText = '';
  manga?: Manga;
  pillColor?: string;
  progress?: number;
  smallText = false;
  unfinishedMedia?: boolean;

  @Input() isPill = false;
  @Input() listEntry?: ListEntry;
  @Input() media!: Media;
  @Input() shouldFloat = false;
  @Input() showProgress = true;

  ngOnChanges(changes: SimpleChanges) {
    this.anime = isAnime(this.media) ? (this.media as Anime) : undefined;
    this.manga = isAnime(this.media) ? undefined : (this.media as Manga);

    this.unfinishedMedia = pendingMediaStatuses.includes(this.media.status);
    this.pillColor = getMediaStatusColor(this.media.status);

    this.length = this.getMediaLength(this.media);

    if (changes['listEntry'] || changes['media'] || changes['showProgress']) {
      this.progress = this.showProgress ? (this.listEntry?.progress ?? 0) : 0;
      this.lengthText = this.length
        ? this.progress === this.length
          ? `${this.progress}`
          : `${this.progress ? `${this.progress}/` : ''}${this.length}`
        : '';

      this.smallText = this.lengthText.length > 5;
    }
  }
}
