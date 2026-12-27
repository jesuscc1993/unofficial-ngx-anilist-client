import { filter, takeUntil, tap } from 'rxjs/operators';

import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

import { environment } from '../../../../../environments/environment';
import { apiLoginUrl, apiTokenPrefix } from '../../../../app.constants';
import { AuthCommands } from '../../commands/auth.commands';
import {
  animeDashboardUrl,
  animeSearchUrl,
  animeUserListUrl,
  mangaDashboardUrl,
  mangaSearchUrl,
  mangaUserListUrl,
  rootUrl,
} from '../../constants/navigation.constants';
import { AuthStore } from '../../store/auth.store';
import { User } from '../../types/anilist/user.types';
import { WithObservableOnDestroy } from '../with-observable-on-destroy/with-observable-on-destroy.component';

const ANIME_ICON = 'display';
const MANGA_ICON = 'lines-leaning';

@Component({
  selector: 'mt-header',
  templateUrl: './mt-header.component.html',
  styleUrls: ['./mt-header.component.scss'],
  standalone: false,
})
export class MtHeaderComponent extends WithObservableOnDestroy {
  private authCommands = inject(AuthCommands);
  private authStore = inject(AuthStore);
  private changeDetectorRef = inject(ChangeDetectorRef);
  private router = inject(Router);

  animeSearchUrl = animeSearchUrl;
  animeUserListUrl = animeUserListUrl;
  apiLoginUrl = apiLoginUrl;
  currentUrl: string;
  loginAvailable?: boolean;
  routes: (Route | undefined)[];
  user?: User;

  constructor() {
    super();

    if (location.href.includes(apiTokenPrefix)) {
      const locationParts: string[] = location.href
        .split('&')[0]
        .split(apiTokenPrefix);

      history.replaceState({}, 'Login success', locationParts[0]);

      this.authCommands
        .logIn(locationParts[1])
        .pipe(takeUntil(this.destroyed$))
        .subscribe();

      this.navigateToHomePage(true);
    }

    this.loginAvailable = environment.anilistClientId >= 0;
    this.user = this.authStore.getUser();
    this.currentUrl = this.router.url;

    this.routes = [
      {
        class: 'inline',
        icon: ANIME_ICON,
        literal: 'media.sourceValues.ANIME',
      },
      {
        icon: 'search',
        literal: 'media.search.title',
        path: animeSearchUrl,
      },
      {
        enabled: !!this.user,
        icon: 'table-list',
        literal: 'media.list',
        path: animeUserListUrl,
      },
      {
        enabled: !!this.user,
        icon: 'columns',
        literal: 'media.board',
        path: animeDashboardUrl,
      },
      undefined,
      {
        enabled: !!this.user,
        icon: 'columns',
        literal: 'media.board',
        path: mangaDashboardUrl,
      },
      {
        enabled: !!this.user,
        icon: 'table-list',
        literal: 'media.list',
        path: mangaUserListUrl,
      },
      {
        icon: 'search',
        literal: 'media.search.title',
        path: mangaSearchUrl,
      },
      {
        class: 'inline reverse',
        icon: MANGA_ICON,
        literal: 'media.sourceValues.MANGA',
      },
    ];

    this.authCommands
      .onUserChange()
      .pipe(
        tap((user) => {
          this.user = user;
          this.changeDetectorRef.markForCheck();
        }),
        takeUntil(this.destroyed$)
      )
      .subscribe();

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        tap((event) => {
          this.currentUrl = event.urlAfterRedirects;
          this.changeDetectorRef.markForCheck();
        }),
        takeUntil(this.destroyed$)
      )
      .subscribe();
  }

  onPage(url: string) {
    return this.currentUrl.includes(url);
  }

  openAnilistProfile() {
    window.open(`https://anilist.co/user/${this.user?.name}`);
  }

  logOut() {
    this.authCommands.logOut().pipe(takeUntil(this.destroyed$)).subscribe();
    this.user = undefined;
    this.loginAvailable = environment.anilistClientId >= 0;
    this.navigateToHomePage();
  }

  private navigateToHomePage(replaceUrl?: boolean) {
    this.router.navigate([rootUrl], {
      replaceUrl,
    });
  }
}

type Route = {
  class?: string;
  enabled?: boolean;
  icon?: string;
  literal: string;
  path?: string;
};
