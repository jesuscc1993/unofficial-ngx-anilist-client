import { Observable, of } from 'rxjs';
import { catchError, mergeMap, takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  inject,
  Input,
  OnInit,
  ViewChild,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';

import { largeModalOptions } from '../../../../app.constants';
import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { AnimeStore } from '../../../anime/store/anime.store';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { MangaStore } from '../../../manga/store/manga.store';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import { basicMediaSorts } from '../../../shared/constants/media.constants';
import {
  Media,
  MediaFormat,
  MediaSort,
  MediaStatus,
  MediaType,
} from '../../../shared/types/anilist/media.types';
import { PageInfo } from '../../../shared/types/anilist/pageInfo.types';
import { MediaCommands } from '../../commands/media.commands.interface';
import {
  getColCount,
  getMediaFormats,
  getMediaTypePrefixedStorageKey,
  getSortLiteral,
  isAnime,
} from '../../domain/media.domain';
import {
  StorageKeys,
  StoragePrefixes,
  storageService,
} from '../../services/storage.service';
import { MediaStore } from '../../store/media.store';
import {
  MediaFilterSelection,
  MtMediaFiltersComponent,
} from '../modals/mt-media-filters/mt-media-filters.component';

@Component({
  selector: 'mt-list-related-media',
  templateUrl: './mt-list-related-media.component.html',
  styleUrls: ['./mt-list-related-media.component.scss'],
  standalone: false,
})
export class MtListRelatedMediaComponent
  extends WithObservableOnDestroy
  implements OnInit
{
  private animeCommands = inject(AnimeCommands);
  private animeStore = inject(AnimeStore);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private dialog = inject(MatDialog);
  private mangaCommands = inject(MangaCommands);
  private mangaStore = inject(MangaStore);

  @Input() mediaType!: MediaType;
  @Input() preload!: boolean;

  @ViewChild('content', { read: ElementRef, static: true })
  content!: ElementRef;

  readonly isAnime = isAnime;
  readonly defaultAnimeFormats?: MediaFormat[] = undefined;
  readonly defaultMangaFormats?: MediaFormat[] = [MediaFormat.MANGA];
  readonly getSortLiteral = getSortLiteral;
  readonly mediaSorts = basicMediaSorts;
  readonly rowCount = 5;

  mediaCommands!: MediaCommands;
  mediaStore!: MediaStore;

  colCount: number;
  error?: Error;
  mediaFormats?: MediaFormat[];
  mediaList?: Media[];
  mediaListEntriesLength?: number;
  pagination?: PageInfo;
  relatedMediaIds?: number[];
  searching?: boolean;
  started?: boolean;

  formatIn?: MediaFormat[];
  formatNotIn?: MediaFormat[];
  mediaStatusIn?: MediaStatus[];
  mediaStatusNotIn?: MediaStatus[];
  scoreGreaterThan?: number;
  scoreSmallerThan?: number;
  sortBy?: MediaSort;

  constructor() {
    super();

    this.colCount = 0;

    this.initializeState();
  }

  @HostListener('window:resize')
  onResize() {
    const newColCount = getColCount(this.content);
    if (newColCount && newColCount !== this.colCount) {
      this.colCount = newColCount;

      this.initializeState();
      this.queryData()
        .pipe(
          catchError((error) => this.onError(error)),
          tap(() => this.changeDetectorRef.markForCheck()),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  ngOnInit() {
    if (isAnime(this.mediaType)) {
      this.mediaCommands = this.animeCommands;
      this.mediaStore = this.animeStore;
    } else {
      this.mediaCommands = this.mangaCommands;
      this.mediaStore = this.mangaStore;
    }

    this.initialize();
  }

  initialize() {
    this.mediaFormats = getMediaFormats(this.mediaType);

    this.formatIn = this.getStoredFilter<MediaFormat[]>(
      StorageKeys.FormatIn,
      []
    );
    this.formatNotIn = this.getStoredFilter<MediaFormat[]>(
      StorageKeys.FormatNotIn,
      []
    );
    this.scoreGreaterThan = this.getStoredFilter<number>(
      StorageKeys.ScoreGreaterThan
    );
    this.scoreSmallerThan = this.getStoredFilter<number>(
      StorageKeys.ScoreSmallerThan
    );
    this.mediaStatusIn = this.getStoredFilter<MediaStatus[]>(
      StorageKeys.MediaStatusIn,
      []
    );
    this.mediaStatusNotIn = this.getStoredFilter<MediaStatus[]>(
      StorageKeys.MediaStatusNotIn,
      []
    );
    this.sortBy = this.getStoredFilter<MediaSort>(
      StorageKeys.SortBy,
      MediaSort.END_DATE_DESC
    );

    this.onResize();

    this.mediaStore
      .onListEntriesChanges()
      .pipe(
        mergeMap((mediaListEntries) => {
          // check this.mediaListEntriesLength is set to prevent reloading when the list is first loaded
          if (
            this.mediaListEntriesLength &&
            this.mediaListEntriesLength !== mediaListEntries.length
          ) {
            this.mediaListEntriesLength = mediaListEntries.length;
            this.initializeState();
            return this.queryData();
          }

          this.mediaListEntriesLength = mediaListEntries.length;
          return of(undefined);
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  queryData(): Observable<number[]> {
    return this.started
      ? this.mediaCommands.queryRelatedMediaIds().pipe(
          tap((relatedMediaIds) => {
            this.relatedMediaIds = relatedMediaIds;
            this.search(0, this.colCount * this.rowCount);
          })
        )
      : of([]);
  }

  enable() {
    this.searching = true;
    this.started = true;

    this.queryData()
      .pipe(
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  openFilters() {
    const dialogRef = this.dialog.open(MtMediaFiltersComponent, {
      ...largeModalOptions,
      data: {
        availableFilters: ['format', 'mediaStatus', 'score'],
        availableOptions: {
          formatOptions: this.mediaFormats ?? [],
        },
        mediaType: this.mediaType,
        titleKey: `${this.mediaType.toLowerCase()}.dashboard.relatedMedia`,
        selectedFilters: {
          formatIn: this.formatIn ?? [],
          formatNotIn: this.formatNotIn ?? [],
          mediaStatusIn: this.mediaStatusIn ?? [],
          mediaStatusNotIn: this.mediaStatusNotIn ?? [],
          scoreGreaterThan: this.scoreGreaterThan,
          scoreSmallerThan: this.scoreSmallerThan,
        },
      },
    });

    dialogRef.componentInstance.onSubmit.subscribe((filters) => {
      this.applyFilters(filters);
    });
  }

  changePage({ pageIndex, pageSize }: PageEvent) {
    this.search(pageIndex + 1, pageSize);
  }

  setSortBy = (sortBy: MediaSort) => {
    this.sortBy = sortBy;
    this.search(0, this.pagination?.perPage);

    this.setStoredFilter(StorageKeys.SortBy, sortBy);
  };

  private initializeState() {
    this.error = undefined;
    this.pagination = undefined;
    this.relatedMediaIds = undefined;
    this.searching = this.preload ?? false;
    this.started = this.preload ?? false;
  }

  private search(pageIndex = 0, perPage = this.pagination?.perPage || 0) {
    if (this.relatedMediaIds) {
      this.searching = true;
      this.error = undefined;

      this.mediaCommands
        .getMediaFromIds(
          this.relatedMediaIds,
          {
            averageScoreGreaterThan: this.scoreGreaterThan,
            averageScoreSmallerThan: this.scoreSmallerThan,
            formatIn: this.formatIn?.length
              ? this.formatIn
              : isAnime(this.mediaType)
                ? this.defaultAnimeFormats
                : this.defaultMangaFormats,
            formatNotIn: this.formatNotIn,
            onList: false,
            sort: this.sortBy,
            statusIn: this.mediaStatusIn ?? [],
            statusNotIn: this.mediaStatusNotIn,
          },
          {
            pageIndex,
            perPage,
          }
        )
        .pipe(
          tap((response) => {
            this.mediaList = response.media;
            this.pagination = response.pageInfo;
            this.pagination.pageIndex = response.pageInfo.currentPage - 1;
            this.searching = false;
          }),
          catchError((error) => this.onError(error)),
          tap(() => this.changeDetectorRef.markForCheck()),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  private setStoredFilter<T>(key: string, value: T): void {
    storageService.setItem(
      getMediaTypePrefixedStorageKey(
        storageService.getPrefixedKey(StoragePrefixes.RelatedMedia, key),
        this.mediaType
      ),
      value
    );
  }

  private getStoredFilter<T>(key: string, fallback?: T): T | undefined {
    return storageService.getItem<T>(
      getMediaTypePrefixedStorageKey(
        storageService.getPrefixedKey(StoragePrefixes.RelatedMedia, key),
        this.mediaType
      ),
      fallback
    );
  }

  private applyFilters({
    formatIn = [],
    formatNotIn = [],
    mediaStatusIn,
    mediaStatusNotIn,
    scoreGreaterThan,
    scoreSmallerThan,
  }: MediaFilterSelection) {
    this.formatIn = formatIn;
    this.formatNotIn = formatNotIn;
    this.mediaStatusIn = mediaStatusIn;
    this.mediaStatusNotIn = mediaStatusNotIn;
    this.scoreGreaterThan = scoreGreaterThan;
    this.scoreSmallerThan = scoreSmallerThan;
    this.search(0, this.pagination?.perPage);

    this.setStoredFilter(StorageKeys.FormatIn, formatIn);
    this.setStoredFilter(StorageKeys.FormatNotIn, formatNotIn);
    this.setStoredFilter(StorageKeys.MediaStatusIn, mediaStatusIn);
    this.setStoredFilter(StorageKeys.MediaStatusNotIn, mediaStatusNotIn);
    this.setStoredFilter(StorageKeys.ScoreGreaterThan, scoreGreaterThan);
    this.setStoredFilter(StorageKeys.ScoreSmallerThan, scoreSmallerThan);
  }

  private onError(error: Error) {
    console.error(error);
    this.error = error;
    this.searching = false;

    return of();
  }
}
