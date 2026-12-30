import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input, signal } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';

type Audience = 'customer' | 'driver';

const ALL = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'mr', label: 'मराठी (Marathi)' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
];

/** Full page language picker. Customers see four languages, drivers five. */
@Component({
  selector: 'md-language-page',
  imports: [AppScreen],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen [title]="audience() === 'driver' ? 'Language' : 'Pick a language'" [nav]="audience() === 'driver' ? 'driver' : 'none'">
      <p class="text-body-sm text-on-surface-variant">
        {{ audience() === 'driver' ? 'Choose the language you read best in the Driver app.' : 'Choose the language you read best' }}
      </p>
      <div role="radiogroup" [attr.aria-label]="audience() === 'driver' ? 'Driver language' : 'App language'" class="flex flex-col gap-3">
        @for (lang of languages(); track lang.code) {
          <label class="card flex min-h-14 cursor-pointer items-center gap-3 px-4 py-3 text-body" [class]="chosen() === lang.code ? 'card-selected' : ''">
            @if (audience() === 'driver') {
              <span class="badge-icon"><md-icon aria-hidden="true">translate</md-icon></span>
            }
            <span class="flex-1">{{ lang.label }}</span>
            <md-radio name="language" [value]="lang.code" [checked]="chosen() === lang.code" (change)="chosen.set(lang.code)"></md-radio>
          </label>
        }
      </div>
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" href="/driver/account">{{ audience() === 'driver' ? 'Save language' : 'Save' }}</md-filled-button>
    </md-app-screen>
  `,
})
export class LanguagePage {
  readonly audience = input<Audience>('driver');
  protected readonly chosen = signal('en');
  protected readonly languages = computed(() => (this.audience() === 'driver' ? ALL : ALL.slice(0, 4)));
}
