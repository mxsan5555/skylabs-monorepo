import { Component, CUSTOM_ELEMENTS_SCHEMA, model, signal } from '@angular/core';
import { BottomSheet } from './bottom-sheet';

/** Language picker sheet (static: the choice is kept in memory only). */
@Component({
  selector: 'md-language-sheet',
  imports: [BottomSheet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-bottom-sheet heading="Pick a language" description="Choose the language you read best" [(open)]="open">
      <div role="radiogroup" aria-label="App language" class="flex flex-col">
        @for (lang of languages; track lang.code) {
          <label class="flex min-h-touch-target cursor-pointer items-center justify-between rounded-card px-2 text-body-lg hover:bg-surface-container">
            <span>{{ lang.label }}</span>
            <md-radio name="language" [value]="lang.code" [checked]="lang.code === chosen()" (change)="chosen.set(lang.code)"></md-radio>
          </label>
        }
      </div>
      <div class="flex flex-col gap-2">
        <md-filled-button (click)="open.set(false)">Save</md-filled-button>
        <md-text-button (click)="open.set(false)">Cancel</md-text-button>
      </div>
    </md-bottom-sheet>
  `,
})
export class LanguageSheet {
  readonly open = model(false);
  protected readonly chosen = signal('en');
  protected readonly languages = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी (Hindi)' },
    { code: 'mr', label: 'मराठी (Marathi)' },
    { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  ];
}
