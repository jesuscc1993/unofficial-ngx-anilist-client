import {
  Component,
  inject,
  Input,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

import { ListEntry } from '../../../shared/types/anilist/listEntry.types';
import { Media, MediaStatus } from '../../../shared/types/anilist/media.types';
import { getScoreColor } from '../../domain/media.domain';

@Component({
  selector: 'mt-media-score',
  templateUrl: './mt-media-score.component.html',
  styleUrls: ['./mt-media-score.component.scss'],
  host: {
    '[class.float]': 'shouldFloat',
  },
  standalone: false,
})
export class MtMediaScoreComponent implements OnChanges {
  private translate = inject(TranslateService);

  score?: number;
  scoreColor = '';
  scoreHtml? = '';

  @Input() isPill = false;
  @Input() listEntry?: ListEntry;
  @Input() media!: Media;
  @Input() shouldFloat = false;
  @Input() showCols = false;

  ngOnChanges(changes: SimpleChanges) {
    if (changes['listEntry'] || changes['media'] || changes['showCols']) {
      if (this.media.status === MediaStatus.NOT_YET_RELEASED) {
        this.scoreHtml = undefined;
        return;
      }

      this.score =
        this.listEntry?.scoreRaw ||
        this.media?.averageScore ||
        this.media?.meanScore ||
        this.media?.modeScore;
      this.scoreHtml = this.showCols
        ? this.getFormattedScoreCols()
        : this.getFormattedScore();
      this.scoreColor = this.score ? getScoreColor(this.score) : '';
    }
  }

  getFormattedScoreCols() {
    return [
      this.listEntry?.scoreRaw
        ? `<strong>${this.listEntry.scoreRaw}</strong>`
        : '',
      this.media?.averageScore,
      this.shouldDisplayMean() ? this.media?.meanScore : undefined,
      this.shouldDisplayMode() ? this.media?.modeScore : undefined,
    ]
      .filter(Boolean)
      .join(' | ');
  }

  getFormattedScore() {
    return this.shouldDisplayScore() && this.score ? this.score.toString() : '';
  }

  getTooltip() {
    if (!this.shouldDisplayScore()) {
      return undefined;
    }

    const tooltipLines: string[] = [];
    if (this.listEntry?.scoreRaw) {
      tooltipLines.push(
        this.formatTooltipLine('media.userScore', this.listEntry.scoreRaw)
      );
    }
    if (this.media.averageScore) {
      tooltipLines.push(
        this.formatTooltipLine('media.averageScore', this.media.averageScore)
      );
    }
    if (this.shouldDisplayMean()) {
      tooltipLines.push(
        this.formatTooltipLine('media.meanScore', this.media.meanScore!)
      );
    }
    if (this.shouldDisplayMode()) {
      tooltipLines.push(
        this.formatTooltipLine('media.modeScore', this.media.modeScore!)
      );
    }
    return tooltipLines.length ? tooltipLines.join('\n') : undefined;
  }

  private shouldDisplayScore(): boolean {
    return this.media.status !== MediaStatus.NOT_YET_RELEASED;
  }

  private shouldDisplayMean(): boolean {
    return (
      !!this.media?.meanScore &&
      this.media.meanScore !== this.media.averageScore
    );
  }

  private shouldDisplayMode(): boolean {
    return (
      !!this.media?.modeScore &&
      this.media.modeScore !== this.media.averageScore
    );
  }

  private formatTooltipLine(label: string, value: number) {
    return `${this.translate.instant(label)}: ${value}`;
  }
}
