import { of } from 'rxjs';
import { catchError, takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  inject,
  Input,
  OnInit,
} from '@angular/core';

import { downloadFile } from '../../../../utils/file.util';
import { ScrollUtil } from '../../../../utils/generic.util';
import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import { AuthStore } from '../../../shared/store/auth.store';
import {
  ListEntriesByStatus,
  ListEntryStatus,
} from '../../../shared/types/anilist/listEntry.types';
import { MediaType } from '../../../shared/types/anilist/media.types';
import { User } from '../../../shared/types/anilist/user.types';
import { MediaCommands } from '../../commands/media.commands';
import { getSourceLiteral, isAnime } from '../../domain/media.domain';

type Status = {
  value: ListEntryStatus;
  shown: boolean;
};

@Component({
  selector: 'mt-user-media-list',
  templateUrl: './mt-user-media-list.component.html',
  styleUrls: ['./mt-user-media-list.component.scss'],
  standalone: false,
})
export class MtUserMediaListComponent
  extends WithObservableOnDestroy
  implements OnInit
{
  readonly getSourceLiteral = getSourceLiteral;

  private animeCommands = inject(AnimeCommands);
  private authStore = inject(AuthStore);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private mangaCommands = inject(MangaCommands);

  @Input() mediaType!: MediaType;

  error?: Error;
  favouriteIDs?: number[];
  filter?: string;
  listEntriesByStatus?: ListEntriesByStatus;
  mediaCommands!: MediaCommands;
  ready?: boolean;
  statuses?: Status[];
  user?: User;

  ngOnInit(): void {
    if (isAnime(this.mediaType)) {
      this.mediaCommands = this.animeCommands;
    } else {
      this.mediaCommands = this.mangaCommands;
    }

    this.user = this.authStore.getUser();

    this.updateListData();
  }

  hasDataOfStatus(status: ListEntryStatus): boolean {
    return (this.listEntriesByStatus?.[status]?.length ?? 0) > 0;
  }

  scrollToStatus(status: string) {
    const element = document.getElementById(status);
    if (element) {
      ScrollUtil.scrollIntoView(element);
    }
  }

  applyFilter(filterValue: string) {
    this.filter = filterValue.trim().toLowerCase();
  }

  getListAsString(): string {
    return JSON.stringify(this.listEntriesByStatus, undefined, 2);
  }

  exportList(event?: Event) {
    this.preventDefault(event);

    if (this.user) {
      this.mediaCommands
        .getListEntriesExport()
        .pipe(
          tap((listEntries) => {
            const mediaType = this.mediaType.toLowerCase();
            const name = this.user?.name;
            const time = Date.now();

            downloadFile(
              JSON.stringify(listEntries, null, 2),
              `${mediaType}_list_${name}_${time}.json`,
              'application/json'
            );
          }),
          catchError((error) => of(alert(error))),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  private getListFavouriteIDs() {
    this.mediaCommands
      .getFavouriteIDs()
      .pipe(
        tap((favouriteIDs) => {
          this.favouriteIDs = favouriteIDs;
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();

    this.mediaCommands
      .queryFavouriteIDs()
      .pipe(
        catchError((error) => this.onError(error)),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  private getUserList() {
    if (this.user) {
      this.mediaCommands
        .getListEntriesGroupedByStatus()
        .pipe(
          tap((listEntriesByStatus) => {
            this.listEntriesByStatus = listEntriesByStatus;
            this.statuses = Object.keys(this.listEntriesByStatus)
              .sort()
              .map((status) => ({
                value: status as ListEntryStatus,
                shown: true,
              }));
            this.ready = true;
          }),
          catchError((error) => this.onError(error)),
          tap(() => this.changeDetectorRef.markForCheck()),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  private updateListData() {
    this.listEntriesByStatus = undefined;
    this.statuses = undefined;
    this.favouriteIDs = undefined;
    this.ready = false;

    this.getUserList();
    this.getListFavouriteIDs();
  }

  private preventDefault(event?: Event) {
    if (event) {
      event.preventDefault();
    }
  }

  private onError(error: Error) {
    console.error(error);
    this.error = error;
    this.ready = true;

    return of();
  }
}
