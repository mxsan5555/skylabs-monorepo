import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, input } from '@angular/core';
import { Location } from '@angular/common';

/** Entry flow app bar from the design: 64px, 16px margins, 48px back button. Desktop uses the site header instead. */
@Component({
  selector: 'md-screen-header',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <header class="flex h-16 shrink-0 items-center px-4 lg:hidden">
      <md-icon-button class="-ml-3" aria-label="Back" (click)="location.back()">
        <md-icon aria-hidden="true">arrow_back</md-icon>
      </md-icon-button>
      @if (title()) {
        <p class="truncate text-title-md">{{ title() }}</p>
      }
    </header>
  `,
})
export class ScreenHeader {
  readonly title = input('');
  protected readonly location = inject(Location);
}
