import { forkJoin, of } from 'rxjs';
import { catchError, takeUntil, tap } from 'rxjs/operators';

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
  OnInit,
  ViewChild,
} from '@angular/core';
import {
  UntypedFormBuilder,
  UntypedFormGroup,
  Validators,
} from '@angular/forms';
import { MatExpansionPanel } from '@angular/material/expansion';
import { PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';

import {
  integerPattern,
  minMediaStartYear,
  pageSizeOptions,
  scorePattern,
} from '../../../../app.constants';
import { ScrollUtil } from '../../../../utils/generic.util';
import { AnimeCommands } from '../../../anime/commands/anime.commands';
import { AnimeStore } from '../../../anime/store/anime.store';
import { MangaCommands } from '../../../manga/commands/manga.commands';
import { AuthCommands } from '../../../shared/commands/auth.commands';
import { WithObservableOnDestroy } from '../../../shared/components/with-observable-on-destroy/with-observable-on-destroy.component';
import {
  commonMediaSorts,
  mediaCountries,
  mediaSources,
  mediaStatuses,
} from '../../../shared/constants/media.constants';
import { booleanOptions } from '../../../shared/constants/shared.constants';
import {
  getTypedQueryParams,
  parseTypedParam,
} from '../../../shared/domain/navigation.domain';
import { getArrayWithOptional } from '../../../shared/domain/shared.domain';
import { AuthStore } from '../../../shared/store/auth.store';
import {
  Media,
  MediaFormat,
  MediaSort,
  MediaType,
} from '../../../shared/types/anilist/media.types';
import { PageInfo } from '../../../shared/types/anilist/pageInfo.types';
import { User } from '../../../shared/types/anilist/user.types';
import { SearchFilters } from '../../api/media.types';
import { MediaCommands } from '../../commands/media.commands';
import {
  getDateScalarFromYear,
  getMediaFormats,
  getSortLiteral,
  getSourceLiteral,
  isAnime,
} from '../../domain/media.domain';
import { MtSearchResultsTableComponent } from '../mt-search-results-table/mt-search-results-table.component';

@Component({
  selector: 'mt-media-search',
  templateUrl: './mt-media-search.component.html',
  styleUrls: ['./mt-media-search.component.scss'],
  standalone: false,
})
export class MtMediaSearchComponent
  extends WithObservableOnDestroy
  implements OnInit
{
  private activatedRoute = inject(ActivatedRoute);
  private animeCommands = inject(AnimeCommands);
  private authCommands = inject(AuthCommands);
  private authStore = inject(AuthStore);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private formBuilder = inject(UntypedFormBuilder);
  private mangaCommands = inject(MangaCommands);
  private mediaStore = inject(AnimeStore);
  private resultsId = 'results';
  private router = inject(Router);
  private translate = inject(TranslateService);

  readonly getSortLiteral = getSortLiteral;
  readonly getSortDirectionLiteral = (mediaSort: MediaSort) =>
    mediaSort.endsWith('_DESC')
      ? 'media.sortValues.descending'
      : 'media.sortValues.ascending';
  readonly getSourceLiteral = getSourceLiteral;
  readonly wideGridPageSizeOptions = pageSizeOptions;

  error?: Error;
  favouriteIDs?: number[];
  mediaCommands!: MediaCommands;
  mediaSorts: MediaSort[] = [];
  mediaCountries = getArrayWithOptional(mediaCountries);
  mediaFormats?: MediaFormat[];
  mediaGenres?: string[];
  mediaList?: Media[];
  mediaSources = mediaSources;
  mediaStatuses = mediaStatuses;
  mediaTags?: string[];
  minMediaStartYear = minMediaStartYear;
  onListOptions = getArrayWithOptional(booleanOptions);
  pageSizeOptions = pageSizeOptions;
  pagination?: PageInfo;
  searchForm!: UntypedFormGroup;
  searching?: boolean;
  sort?: MediaSort;
  user?: User;
  viewMode: SearchResultsViewMode = 'grid';

  @Input() mediaType!: MediaType;

  @ViewChild(MatExpansionPanel, { static: true })
  expansionPanel!: MatExpansionPanel;
  @ViewChild(MtSearchResultsTableComponent, { read: ElementRef })
  resultsTable!: ElementRef;

  protected getFilterSelectLabel = (key: string, filterKey: string) =>
    `${this.translate.instant(key)} ${this.translate.instant(filterKey)}...`;

  ngOnInit() {
    if (isAnime(this.mediaType)) {
      this.mediaCommands = this.animeCommands;
    } else {
      this.mediaCommands = this.mangaCommands;
    }

    this.mediaFormats = getMediaFormats(this.mediaType);
    this.mediaSorts = [
      ...commonMediaSorts,
      ...(isAnime(this.mediaType)
        ? [MediaSort.EPISODES, MediaSort.EPISODES_DESC]
        : [MediaSort.CHAPTERS, MediaSort.CHAPTERS_DESC]),
    ];
    this.user = this.authStore.getUser();
    this.setupForm();

    this.queryDropdowns();
    this.subscribeToUser();
    this.subscribeToEntries();
    this.subscribeToFavourites();

    const queryParams = getTypedQueryParams(this.activatedRoute);
    const fieldKeys = Object.keys(queryParams);

    if (fieldKeys.length) {
      Object.keys(queryParams).forEach((fieldKey) => {
        const field = this.searchForm.controls[fieldKey];
        const value = JSON.parse(queryParams[fieldKey]);

        if (field && this.isSet(value)) {
          field.setValue(value);
        }
      });

      const savedViewMode = parseTypedParam<SearchResultsViewMode | 'table'>(
        queryParams.viewMode,
        'grid'
      );
      this.viewMode = savedViewMode === 'grid' ? 'grid' : 'list';
      this.sort = parseTypedParam<MediaSort>(queryParams.sort);

      const currentPage = parseTypedParam<number>(queryParams.currentPage, 1);

      const perPage = parseTypedParam<number>(
        queryParams.perPage,
        pageSizeOptions.at(-1)!
      );

      this.search(
        this.pagination?.currentPage || currentPage,
        this.pagination?.perPage || perPage
      );
      this.expansionPanel.open();
    }
  }

  clearFilters(event?: Event) {
    this.preventDefault(event);
    this.searchForm.reset();
    this.updateQueryParams();
    this.search();
  }

  search(
    pageIndex = 1,
    perPage = this.pagination?.perPage || pageSizeOptions.at(-1)!
  ) {
    this.searching = true;
    this.error = undefined;

    const filters = this.searchForm.value;

    const query: SearchFilters = {
      ...filters,
      startDateSmallerThan:
        filters.startDateSmallerThan &&
        getDateScalarFromYear(filters.startDateSmallerThan),
      startDateGreaterThan:
        filters.startDateGreaterThan &&
        getDateScalarFromYear(filters.startDateGreaterThan),
      endDateSmallerThan:
        filters.endDateSmallerThan &&
        getDateScalarFromYear(filters.endDateSmallerThan),
      endDateGreaterThan:
        filters.endDateGreaterThan &&
        getDateScalarFromYear(filters.endDateGreaterThan),
      averageScoreGreaterThan: filters.averageScoreGreaterThan,
      averageScoreSmallerThan: filters.averageScoreSmallerThan,
      sort: this.sort,
    };

    this.mediaCommands
      .queryMedia(query, { pageIndex, perPage })
      .pipe(
        tap((response) => {
          this.mediaList = response.media;
          this.pagination = response.pageInfo;
          this.pagination.pageIndex = response.pageInfo.currentPage - 1;
          this.searching = false;

          this.updateQueryParams();

          setTimeout(() => {
            const element = document.getElementById(this.resultsId);
            if (element) {
              ScrollUtil.scrollIntoView(element);
            }
          });
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  changePage({ pageIndex, pageSize }: PageEvent) {
    this.search(pageIndex + 1, pageSize);
  }

  sortBy(mediaSort: MediaSort) {
    this.sort = mediaSort;
    this.search(undefined, this.pagination?.perPage);
  }

  changeViewMode(selectedIndex: number) {
    const viewMode = selectedIndex === 0 ? 'grid' : 'list';
    if (viewMode !== this.viewMode) {
      this.viewMode = viewMode;
      this.updateQueryParams();
    }
  }

  private preventDefault(event?: Event) {
    if (event) {
      event.preventDefault();
    }
  }

  private setupForm() {
    this.searchForm = this.formBuilder.group({
      averageScoreGreaterThan: [undefined, [Validators.pattern(scorePattern)]],
      averageScoreSmallerThan: [undefined, [Validators.pattern(scorePattern)]],
      countryOfOrigin: [[]],
      formatIn: [[]],
      formatNotIn: [[]],
      genreIn: [[]],
      genreNotIn: [[]],
      onList: [undefined],
      search: [''],
      sourceIn: [[]],
      endDateGreaterThan: [
        undefined,
        [
          Validators.pattern(integerPattern),
          Validators.min(this.minMediaStartYear),
        ],
      ],
      endDateSmallerThan: [
        undefined,
        [
          Validators.pattern(integerPattern),
          Validators.min(this.minMediaStartYear),
        ],
      ],
      startDateGreaterThan: [
        undefined,
        [
          Validators.pattern(integerPattern),
          Validators.min(this.minMediaStartYear),
        ],
      ],
      startDateSmallerThan: [
        undefined,
        [
          Validators.pattern(integerPattern),
          Validators.min(this.minMediaStartYear),
        ],
      ],
      statusIn: [[]],
      statusNotIn: [[]],
      tagIn: [[]],
      tagNotIn: [[]],
    });
  }

  private updateQueryParams() {
    const queryParams: Record<string, string> = {};
    if (this.isSet(this.pagination?.currentPage)) {
      queryParams.currentPage = this.pagination.currentPage.toString();
    }
    if (this.isSet(this.pagination?.perPage)) {
      queryParams.perPage = this.pagination.perPage.toString();
    }
    if (this.isSet(this.sort)) {
      queryParams.sort = JSON.stringify(this.sort);
    }
    queryParams.viewMode = JSON.stringify(this.viewMode);

    const filters = this.searchForm.value;

    Object.keys(filters).forEach((fieldKey) => {
      const field = filters[fieldKey];

      if (this.isSet(field)) {
        queryParams[fieldKey] = JSON.stringify(field);
      }
    });

    this.router.navigate([], { relativeTo: this.activatedRoute, queryParams });
  }

  private isSet<T>(variable: T): variable is NonNullable<T> {
    return (
      variable !== undefined &&
      variable !== null &&
      ((typeof variable !== 'string' && !Array.isArray(variable)) ||
        variable.length > 0)
    );
  }

  private queryDropdowns() {
    return forkJoin([
      this.mediaCommands.queryGenres(),
      this.mediaCommands.queryTags(),
    ])
      .pipe(
        tap(([mediaGenres, mediaTags]) => {
          this.mediaGenres = mediaGenres;
          this.mediaTags = mediaTags.map(({ name }) => name);
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  private subscribeToUser() {
    return this.authCommands
      .onUserChange()
      .pipe(
        tap((user) => {
          this.user = user;
          this.changeDetectorRef.markForCheck();
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  private subscribeToEntries() {
    return this.mediaStore
      .onListEntriesChanges()
      .pipe(
        tap(() => {
          if (this.mediaList && this.searchForm.value.onList !== undefined) {
            this.search(this.pagination?.currentPage, this.pagination?.perPage);
          }
        }),
        catchError((error) => this.onError(error)),
        tap(() => this.changeDetectorRef.markForCheck()),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  private subscribeToFavourites() {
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

    if (this.user) {
      this.mediaCommands
        .queryFavouriteIDs()
        .pipe(
          catchError((error) => this.onError(error)),
          tap(() => this.changeDetectorRef.markForCheck()),
          takeUntil(this.destroyed$)
        )
        .subscribe();
    }
  }

  private onError(error: Error) {
    console.error(error);
    this.error = error;
    this.searching = false;

    return of();
  }
}

type SearchResultsViewMode = 'list' | 'grid';
