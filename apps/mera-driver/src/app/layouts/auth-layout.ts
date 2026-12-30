import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteFooter } from '../shared/site-footer';
import { SiteHeader } from '../shared/site-header';

/**
 * Guest frame for the Entry flow.
 * Mobile (under 640px): the page brings its own app bar, no site header or footer.
 * Tablet and desktop: site header and footer around a centred column.
 */
@Component({
  selector: 'md-auth-layout',
  imports: [RouterOutlet, SiteHeader, SiteFooter],
  template: `
    <div class="flex min-h-dvh flex-col bg-surface text-on-surface">
      <md-site-header variant="guest" />
      <main class="mx-auto flex w-full max-w-[480px] flex-1 flex-col sm:justify-center sm:py-16 lg:max-w-[400px] lg:py-24">
        <router-outlet />
      </main>
      <md-site-footer />
    </div>
  `,
})
export class AuthLayout {}
