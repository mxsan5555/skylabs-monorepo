import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Account menu group: a rounded panel whose items are divided by hairlines. Use with md-menu-link children. */
@Component({
  selector: 'md-menu-group',
  host: { class: 'panel block divide-y divide-outline-variant overflow-hidden', role: 'list' },
  template: '<ng-content />',
})
export class MenuGroup {}

/** One account menu row: 22px icon, 16px label, chevron. */
@Component({
  selector: 'md-menu-link',
  host: { class: 'block', role: 'listitem' },
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <a [routerLink]="link()" class="flex min-h-12 items-center justify-between px-4 py-3 text-on-surface no-underline hover:bg-surface-container-high">
      <span class="flex items-center gap-3">
        <md-icon class="text-on-surface-variant [--md-icon-size:22px]" aria-hidden="true">{{ icon() }}</md-icon>
        <span class="text-body">{{ label() }}</span>
      </span>
      <md-icon class="text-on-surface-variant [--md-icon-size:22px]" aria-hidden="true">chevron_right</md-icon>
    </a>
  `,
})
export class MenuLink {
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  readonly link = input('/screens');
}
