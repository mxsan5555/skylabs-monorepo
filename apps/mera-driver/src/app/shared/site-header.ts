import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

export type ShellVariant = 'guest' | 'driver' | 'customer';

interface NavItem {
  label: string;
  icon: string;
  link: string;
}

const NAV: Record<ShellVariant, NavItem[]> = {
  guest: [
    { label: 'Home', icon: 'home', link: '/auth' },
    { label: 'Book a driver', icon: 'directions_car', link: '/auth/register/customer' },
    { label: 'Drive & earn', icon: 'work_outline', link: '/auth/register/driver' },
    { label: 'Support', icon: 'support_agent', link: '/account/support' },
  ],
  driver: [
    { label: 'Home', icon: 'home', link: '/driver/welcome' },
    { label: 'Requests', icon: 'inbox', link: '/screens' },
    { label: 'Trips', icon: 'directions_car', link: '/screens' },
    { label: 'Earn', icon: 'currency_rupee', link: '/account/earnings' },
  ],
  customer: [
    { label: 'Home', icon: 'home', link: '/screens' },
    { label: 'Bookings', icon: 'calendar_month', link: '/screens' },
    { label: 'Support', icon: 'support_agent', link: '/account/support' },
    { label: 'Search trip', icon: 'search', link: '/screens' },
  ],
};

/**
 * Site header from 640px up. Below that, screens use their own app bar.
 * 640 to 1023px: logo and actions only. 1024px and up: the main navigation joins in.
 */
@Component({
  selector: 'md-site-header',
  imports: [RouterLink, RouterLinkActive],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <header class="hidden h-16 shrink-0 border-b border-outline-variant bg-surface-container-low sm:block">
      <div class="mx-auto flex h-full w-full max-w-[1080px] items-center justify-between gap-6 px-6">
        <a [routerLink]="home()" aria-label="Mera Driver home">
          <img src="images/logo.png" alt="Mera Driver" width="146" height="29" class="h-8 w-auto" />
        </a>
        <nav aria-label="Main" class="hidden items-center gap-1 lg:flex">
          @for (item of nav(); track item.label) {
            <a
              [routerLink]="item.link"
              class="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-label-lg text-on-surface-variant no-underline hover:bg-surface-container"
              routerLinkActive="bg-secondary-container text-primary"
              ariaCurrentWhenActive="page"
            >
              <md-icon class="text-[18px]" aria-hidden="true">{{ item.icon }}</md-icon>
              {{ item.label }}
            </a>
          }
        </nav>
        <div class="flex items-center gap-2.5">
          @if (variant() === 'guest') {
            <md-outlined-button href="/auth/sign-in">Sign in</md-outlined-button>
            <md-filled-button href="/auth">Register</md-filled-button>
          } @else {
            <md-icon-button aria-label="Notifications" href="/account/notifications">
              <md-icon aria-hidden="true">notifications</md-icon>
            </md-icon-button>
            <md-filled-tonal-icon-button aria-label="Account" href="/driver/account">
              <md-icon aria-hidden="true">person</md-icon>
            </md-filled-tonal-icon-button>
          }
        </div>
      </div>
    </header>
  `,
})
export class SiteHeader {
  readonly variant = input<ShellVariant>('guest');
  protected readonly nav = computed(() => NAV[this.variant()]);
  protected readonly home = computed(() => (this.variant() === 'guest' ? '/auth' : this.nav()[0].link));
}

export { NAV as SHELL_NAV };
