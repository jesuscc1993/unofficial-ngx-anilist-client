import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { InterpolationParameters, TranslateService } from '@ngx-translate/core';

@Injectable()
export class TitleService {
  private title = inject(Title);
  private translateService = inject(TranslateService);

  setTitle(title?: string) {
    this.title.setTitle(
      title
        ? `${title} | ${this.translateService.instant('app.titleShort')}`
        : this.translateService.instant('app.title')
    );
  }

  setTranslatedTitle(
    ...keys: (string | { key: string; values?: InterpolationParameters })[]
  ) {
    this.setTitle(
      keys
        .map((key) => {
          if (typeof key === 'string') {
            return this.translateService.instant(key);
          }

          const values = key.values
            ? Object.fromEntries(
                Object.entries(key.values).map(([name, value]) => [
                  name,
                  typeof value === 'string'
                    ? this.translateService.instant(value)
                    : value,
                ])
              )
            : undefined;

          return this.translateService.instant(key.key, values);
        })
        .join(' ')
    );
  }
}
