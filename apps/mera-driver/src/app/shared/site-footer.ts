import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Site footer from 640px up. Tablet: brand on top, link columns in a 2 column grid.
 * Desktop: brand column beside four link columns. Link targets are placeholders until those pages exist.
 */
@Component({
  selector: 'md-site-footer',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <footer class="hidden shrink-0 border-t border-outline-variant bg-surface-container-low sm:block">
      @if (compact()) {
        <div class="mx-auto flex w-full max-w-[1080px] items-center justify-between gap-6 px-6 py-6 text-body-md text-on-surface-variant">
          <p>© 2026 Mera Driver. All rights reserved.</p>
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            @for (link of legal; track link) {
              <li><a routerLink="/screens" class="text-primary">{{ link }}</a></li>
            }
          </ul>
        </div>
      } @else {
      <div class="mx-auto w-full max-w-[1080px] px-6 py-10 lg:py-16">
        <div class="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-[60px]">
          <div class="flex flex-col gap-6 lg:w-[30%] lg:shrink-0 lg:gap-10">
            <div class="flex flex-col gap-3">
              <img src="images/logo.png" alt="Mera Driver" width="146" height="29" class="h-8 w-auto self-start" />
              <p class="max-w-[420px] text-body-md text-on-surface-variant">
                On-demand verified drivers for your personal car. Fast, reliable, and secure.
              </p>
            </div>
            <ul class="flex flex-col gap-3 text-body-md text-on-surface-variant">
              <li class="flex items-center gap-2.5">
                <md-icon class="text-[18px] text-primary" aria-hidden="true">call</md-icon>+91 98765 43210
              </li>
              <li class="flex items-center gap-2.5">
                <md-icon class="text-[18px] text-primary" aria-hidden="true">mail</md-icon>support&#64;meradriver.com
              </li>
            </ul>
          </div>
          <div class="grid grid-cols-2 gap-x-8 gap-y-8 lg:w-[70%] lg:grid-cols-4">
            @for (col of columns; track col.title) {
              <nav [attr.aria-label]="col.title" class="flex flex-col">
                <h3 class="mb-4 text-title-md text-on-surface lg:mb-5">{{ col.title }}</h3>
                <ul class="flex flex-col gap-3 text-body-md lg:gap-4">
                  @for (link of col.links; track link) {
                    <li><a routerLink="/screens" class="text-primary">{{ link }}</a></li>
                  }
                </ul>
              </nav>
            }
          </div>
        </div>
        <div class="mt-10 flex flex-col gap-3 border-t border-outline-variant pt-6 text-body-md text-on-surface-variant sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Mera Driver. All rights reserved.</p>
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            @for (link of legal; track link) {
              <li><a routerLink="/screens" class="text-primary">{{ link }}</a></li>
            }
          </ul>
        </div>
      </div>
      }
    </footer>
  `,
})
export class SiteFooter {
  /** One line footer for signed in screens. */
  readonly compact = input(false);
  protected readonly legal = ['Privacy', 'Terms', 'Accessibility', 'Cookies'];
  protected readonly columns = [
    { title: 'For Drivers', links: ['Log in as a driver', 'Onboarding process', 'Documents required', 'Driver FAQs', 'Driver support', 'Terms & conditions'] },
    { title: 'For Customers', links: ['Log in as a customer', 'Book a driver', 'How booking works', 'Pricing & fares', 'Customer FAQs', 'Customer support'] },
    { title: 'Company', links: ['About us', 'Safety first', 'Blog & News', 'Press & Media', 'Careers', 'Help & Contact'] },
    { title: 'Services', links: ['Personal driver', 'Hourly booking', 'Outstation trips', 'Round trips', 'Corporate solutions', 'City coverage'] },
  ];
}
