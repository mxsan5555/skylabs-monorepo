import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SHELL_NAV, type ShellVariant } from './site-header';

/**
 * Mobile and tablet navigation: a pill holding the first three destinations and a round primary button for the last.
 * Hidden on desktop, where the site header carries the links.
 */
@Component({
  selector: 'md-bottom-nav',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <nav [attr.aria-label]="(variant() === 'driver' ? 'Driver' : 'Customer') + ' navigation'" class="grid grid-cols-[1fr_auto] items-center gap-2 lg:hidden">
      <ul class="flex h-14 items-center justify-around rounded-full border border-outline-variant bg-surface-container px-1.5">
        @for (item of pill(); track item.label; let i = $index) {
          <li>
            <a
              [routerLink]="item.link"
              [attr.aria-label]="item.label"
              [attr.aria-current]="i === active() ? 'page' : null"
              class="flex size-12 items-center justify-center rounded-full text-on-surface-variant"
              [class]="i === active() ? 'bg-secondary-container text-on-secondary-container' : 'hover:bg-surface-container-high'"
            >
              <md-icon class="[--md-icon-size:22px]" aria-hidden="true">{{ item.icon }}</md-icon>
            </a>
          </li>
        }
      </ul>
      <a
        [routerLink]="fab().link"
        [attr.aria-label]="fab().label"
        [attr.aria-current]="active() === 3 ? 'page' : null"
        class="flex size-12 items-center justify-center rounded-full bg-primary text-on-primary"
      >
        <md-icon class="[--md-icon-size:22px]" aria-hidden="true">{{ fab().icon }}</md-icon>
      </a>
    </nav>
  `,
})
export class BottomNav {
  readonly variant = input<Exclude<ShellVariant, 'guest'>>('driver');
  readonly active = input(-1);
  private readonly items = computed(() => SHELL_NAV[this.variant()]);
  protected readonly pill = computed(() => this.items().slice(0, 3));
  protected readonly fab = computed(() => this.items()[3]);
}
