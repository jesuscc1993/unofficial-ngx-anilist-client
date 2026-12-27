import { finalize, takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnInit,
} from '@angular/core';

import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import { TitleService } from '../../../shared/services/title.service';
import { ListEntry } from '../../../shared/types/anilist/listEntry.types';
import { Media, MediaType } from '../../../shared/types/anilist/media.types';
import { MediaCommands } from '../../commands/media.commands';
import { getMediaTitle, isAnime } from '../../domain/media.domain';

@Component({
  selector: 'mt-media-detail',
  templateUrl: './mt-media-detail.component.html',
  styleUrls: ['./mt-media-detail.component.scss'],
  standalone: false,
})
export class MtMediaDetailComponent
  extends WithObservableOnDestroy
  implements OnInit
{
  private animeCommands = inject(AnimeCommands);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private mangaCommands = inject(MangaCommands);
  private titleService = inject(TitleService);

  readonly getMediaTitle = getMediaTitle;

  errorGotten?: boolean;
  media?: Media;
  mediaCommands!: MediaCommands;
  searching?: boolean;

  @Input() mediaId!: number;
  @Input() mediaType!: MediaType;

  ngOnInit(): void {
    if (isAnime(this.mediaType)) {
      this.mediaCommands = this.animeCommands;
    } else {
      this.mediaCommands = this.mangaCommands;
    }

    this.titleService.setTitle();

    if (this.mediaId) {
      this.getEntry(this.mediaId);
    }
  }

  onListEntryChanges(listEntry?: ListEntry) {
    if (this.media) {
      this.media = { ...this.media, mediaListEntry: listEntry };
    }
  }

  private getEntry(mediaId: number) {
    this.searching = true;
    this.errorGotten = false;

    this.mediaCommands
      .queryMedia({ id: mediaId })
      .pipe(
        tap(
          (response) => {
            this.media =
              response.media.length > 0 ? response.media[0] : undefined;
            if (this.media) {
              this.titleService.setTranslatedTitle(getMediaTitle(this.media), {
                key: 'parenthesesWrapped',
                values: { value: `media.sourceValues.${this.media.type}` },
              });
            }
            this.searching = false;
          },
          () => {
            this.errorGotten = true;
            this.searching = false;
          }
        ),
        finalize(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }
}
