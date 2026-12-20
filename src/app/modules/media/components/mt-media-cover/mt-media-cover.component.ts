import { takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnInit,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import {
  largeModalOptions,
  mediumModalOptions,
} from '../../../../app.constants';
import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import {
  formatGroupedDiff,
  subtractDates,
} from '../../../shared/domain/dates.domain';
import { sanitizeClassname } from '../../../shared/domain/shared.domain';
import { CoverImageSize } from '../../../shared/types/anilist/dataTypes.types';
import { ListEntry } from '../../../shared/types/anilist/listEntry.types';
import { Media } from '../../../shared/types/anilist/media.types';
import { GroupedDayDiff } from '../../../shared/types/date.types';
import { ModalOrigin } from '../../../shared/types/modal.types';
import { MediaCommands } from '../../commands/media.commands.interface';
import {
  fuzzyDateToDate,
  getBestSizedCoverImage,
  getMediaTitle,
  getSizedCoverImage,
  isAnime,
  isMediaFinished,
} from '../../domain/media.domain';
import { MtListEntryFormModalComponent } from '../modals/mt-list-entry-form-modal/mt-list-entry-form-modal.component';
import { MtMediaDetailModalComponent } from '../modals/mt-media-detail-modal/mt-media-detail-modal.component';

@Component({
  selector: 'mt-media-cover',
  templateUrl: './mt-media-cover.component.html',
  styleUrls: ['./mt-media-cover.component.scss'],
  standalone: false,
})
export class MtMediaCoverComponent
  extends WithObservableOnDestroy
  implements OnInit
{
  private animeCommands = inject(AnimeCommands);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);
  private mangaCommands = inject(MangaCommands);

  @Input() listEntry?: ListEntry;
  @Input() media!: Media;
  @Input() showActions = true;
  @Input() showListEntryStatus = false;
  @Input() showProgress = true;
  @Input() showMediaStatus?: boolean;

  coverImageUrl?: string;
  mediaCommands!: MediaCommands;
  timeToFinish?: GroupedDayDiff;

  readonly getMediaTitle = getMediaTitle;
  readonly isMediaFinished = isMediaFinished;
  readonly sanitizeClassname = sanitizeClassname;

  constructor() {
    super();

    this.openDetailModal = this.openDetailModal.bind(this);
    this.openEditionModal = this.openEditionModal.bind(this);
  }

  ngOnInit() {
    if (!this.media && this.listEntry) {
      const { media, ...mediaListEntry } = this.listEntry;
      this.media = {
        ...media,
        mediaListEntry,
      } as Media;
    }

    if (isAnime(this.media)) {
      this.mediaCommands = this.animeCommands;
    } else {
      this.mediaCommands = this.mangaCommands;
    }

    const endDate = fuzzyDateToDate(this.media.endDate);
    if (this.showMediaStatus && !isMediaFinished(this.media) && endDate) {
      const timeLessDate = new Date(new Date().setHours(0, 0, 0, 0));
      if (endDate.getTime() >= timeLessDate.getTime()) {
        this.timeToFinish = formatGroupedDiff(
          subtractDates(endDate, timeLessDate)
        );
      }
    }

    this.loadCoverImage(this.media.coverImage);
  }

  openDetailModal(event: Event) {
    event.stopPropagation();

    this.dialog.open(MtMediaDetailModalComponent, {
      ...largeModalOptions,
      data: {
        origin: ModalOrigin.View,
        media: this.media,
      },
    });
  }

  openEditionModal(event: Event) {
    event.stopPropagation();

    this.dialog.open(MtListEntryFormModalComponent, {
      ...mediumModalOptions,
      data: {
        origin: 'edit',
        listEntry: { ...this.listEntry, media: this.media },
        media: this.media,
      },
    });
  }

  getEntry() {
    return this.listEntry || this.media.mediaListEntry;
  }

  deleteEntry(event: Event) {
    event.stopPropagation();

    if (this.listEntry) {
      this.mediaCommands
        .deleteListEntry(this.listEntry)
        .pipe(
          tap((success) => {
            if (success) {
              this.dialog.closeAll();
            }
          }),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  private loadCoverImage(coverImage?: Media['coverImage']) {
    this.coverImageUrl = getSizedCoverImage(coverImage, CoverImageSize.Small);

    getBestSizedCoverImage(coverImage).then((url) => {
      this.coverImageUrl = url;
      this.changeDetectorRef.detectChanges();
    });
  }
}
