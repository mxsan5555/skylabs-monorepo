import { Component, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteFooter } from '../shared/site-footer';
import { SiteHeader, type ShellVariant } from '../shared/site-header';

/**
 * Signed in frame (driver or customer, from route data).
 * Mobile and tablet: each screen brings its own app bar and bottom bar.
 * Desktop: site header with the main navigation and the footer, content in a centred column.
 */
@Component({
  selector: 'md-app-layout',
  imports: [RouterOutlet, SiteHeader, SiteFooter],
  template: `
    <div class="flex min-h-dvh flex-col bg-surface text-on-surface">
      <div class="hidden lg:block"><md-site-header [variant]="variant()" /></div>
      <router-outlet />
      <div class="hidden lg:block"><md-site-footer [compact]="true" /></div>
    </div>
  `,
})
export class AppLayout {
  readonly variant = input<ShellVariant>('driver');
}
