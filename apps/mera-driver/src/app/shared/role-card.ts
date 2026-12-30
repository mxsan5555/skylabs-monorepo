import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** One tap card for picking how to use the app. `wheel` as the icon draws the steering wheel used for Drive & Earn. */
@Component({
  selector: 'md-role-card',
  host: { class: 'block' },
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <a
      [routerLink]="link()"
      class="flex min-h-[72px] items-center gap-4 rounded-[12px] p-4 text-left text-on-surface no-underline transition-colors"
      [class]="selected() ? 'bg-secondary-container' : 'border border-outline-variant bg-surface hover:bg-surface-container'"
    >
      @if (icon() === 'wheel') {
        <svg class="shrink-0 text-primary" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 14v7" />
          <path d="M3.5 9.5l6.8 2" />
          <path d="M20.5 9.5l-6.8 2" />
        </svg>
      } @else {
        <md-icon class="shrink-0 text-primary" aria-hidden="true">{{ icon() }}</md-icon>
      }
      <span class="flex flex-1 flex-col gap-0.5">
        <span class="text-title-md">{{ heading() }}</span>
        <span class="text-body-md text-on-surface-variant">{{ text() }}</span>
      </span>
      <md-icon class="shrink-0 text-on-surface-variant" aria-hidden="true">chevron_right</md-icon>
    </a>
  `,
})
export class RoleCard {
  readonly heading = input.required<string>();
  readonly text = input.required<string>();
  readonly icon = input.required<string>();
  readonly link = input.required<string>();
  readonly selected = input(false);
}
