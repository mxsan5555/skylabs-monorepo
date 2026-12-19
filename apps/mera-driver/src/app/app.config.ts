import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  withInMemoryScrolling,
  withRouterConfig,
} from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { AuthService, provideSharedAuth } from '@skylabs-monorepo/shared-auth/angular';
import { MeraAuthService } from './core/auth/mera-auth.service';
import { appRoutes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { provideTransloco } from '@jsverse/transloco';
import { environment } from '../environments/environment';
import { LanguageService } from './core/i18n/language.service';
import { DEFAULT_LANGUAGE, ENABLED_LANGUAGES } from './core/i18n/languages';
import { TranslocoHttpLoader } from './core/i18n/transloco-loader';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      appRoutes,
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
      // Enable `[fragment]` anchor scrolling (e.g. the header "Safety & Trust"
      // link → landing `#safety`) and restore scroll position on navigation.
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled',
      }),
    ),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideSharedAuth({ appPrefix: 'mera_driver', apiBaseUrl: environment.apiUrl, unauthorizedRedirectPath: '/unauthorized' }),
    { provide: AuthService, useClass: MeraAuthService },
    // Copy files: packages/i18n/mera-driver/{code}.json (docs/mera-driver/navigation/languages.md).
    provideTransloco({
      config: {
        availableLangs: ENABLED_LANGUAGES.map((l) => l.code),
        defaultLang: DEFAULT_LANGUAGE,
        fallbackLang: DEFAULT_LANGUAGE,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: TranslocoHttpLoader,
    }),
    // Load the active language before the first render so text never flashes empty.
    provideAppInitializer(() => inject(LanguageService).init()),
  ],
};