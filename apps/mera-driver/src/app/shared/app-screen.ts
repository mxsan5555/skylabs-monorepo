import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BottomNav } from './bottom-nav';
import type { ShellVariant } from './site-header';

export type MetaTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

const META: Record<MetaTone, string> = {
  neutral: 'bg-surface-container text-on-surface-variant',
  success: 'tint-success text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  error: 'bg-error-container text-on-error-container',
  info: 'bg-secondary-container text-on-secondary-container',
};

const STEPS = [
  { label: 'Your details', link: '/application/details' },
  { label: 'Documents', link: '/application/documents' },
  { label: 'Job preferences', link: '/application/preferences' },
  { label: 'Submit and fee', link: '/application/submit' },
];

/**
 * Frame for every signed in screen, built from the mobile design.
 * Mobile: 64px app bar (back, 22px title, one trailing item), 16px content margins with 20px between blocks,
 * the action button and the navigation pill pinned at the bottom.
 * Tablet: the same column held to 640px, action buttons sized to their label.
 * Desktop: the site header takes over; application screens get a step rail, `wide` screens use the full 1024px.
 */
@Component({
  selector: 'md-app-screen',
  host: { class: 'contents' },
  imports: [RouterLink, BottomNav],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <header class="sticky top-0 z-10 bg-surface lg:hidden">
      <div class="mx-auto flex h-16 w-full max-w-[640px] items-center justify-between gap-2 px-4">
        <div class="flex min-w-0 items-center gap-1">
          @if (back()) {
            <md-icon-button class="-ml-3" aria-label="Back" (click)="location.back()">
              <md-icon aria-hidden="true">arrow_back</md-icon>
            </md-icon-button>
          }
          <h1 class="min-w-0 truncate text-title-lg">{{ title() }}</h1>
        </div>
        @if (meta()) {
          <span class="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-support-md" [class]="metaClass()">
            @if (metaIcon()) { <md-icon class="[--md-icon-size:14px]" aria-hidden="true">{{ metaIcon() }}</md-icon> }{{ meta() }}
          </span>
        }
        @if (action()) {
          <md-text-button class="-mr-2 shrink-0" [href]="actionLink()">{{ action() }}</md-text-button>
        }
        @if (bell()) {
          <md-icon-button class="-mr-3" aria-label="Notifications" href="/account/notifications">
            <md-icon aria-hidden="true">notifications</md-icon>
          </md-icon-button>
        }
      </div>
    </header>

    <div class="mx-auto flex w-full flex-1 flex-col lg:max-w-[1024px] lg:flex-row lg:justify-center lg:gap-16 lg:px-6 lg:pb-20 lg:pt-12">
      @if (step() > 0) {
        <nav aria-label="Application steps" class="hidden w-52 shrink-0 lg:block">
          <ol class="sticky top-8 flex flex-col gap-1">
            @for (s of steps; track s.label; let i = $index) {
              <li>
                <a
                  [routerLink]="s.link"
                  [attr.aria-current]="i + 1 === step() ? 'step' : null"
                  class="flex min-h-12 items-center gap-3 rounded-full px-3 text-label-lg no-underline"
                  [class]="i + 1 === step() ? 'bg-secondary-container text-on-secondary-container' : 'text-on-surface-variant hover:bg-surface-container'"
                >
                  <span class="flex size-6 items-center justify-center rounded-full text-label-md" [class]="i + 1 < step() ? 'bg-primary text-on-primary' : 'border border-current'">
                    @if (i + 1 < step()) { <md-icon class="[--md-icon-size:16px]" aria-hidden="true">check</md-icon> } @else { {{ i + 1 }} }
                  </span>
                  {{ s.label }}
                </a>
              </li>
            }
          </ol>
        </nav>
      }

      <div class="flex min-w-0 flex-1 flex-col" [class]="wide() ? '' : 'lg:max-w-[640px]'">
        <div class="mx-auto flex w-full max-w-[640px] flex-1 flex-col gap-5 px-4 pb-6 pt-2 lg:max-w-none lg:px-0 lg:pb-0 lg:pt-0">
          <div class="hidden items-center justify-between gap-4 lg:flex">
            <h1 class="text-[32px] leading-10">{{ title() }}</h1>
            @if (meta()) {
              <span class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-support-md" [class]="metaClass()">
                @if (metaIcon()) { <md-icon class="[--md-icon-size:14px]" aria-hidden="true">{{ metaIcon() }}</md-icon> }{{ meta() }}
              </span>
            }
          </div>
          <ng-content />
        </div>

        <div class="sticky bottom-0 z-10 bg-surface lg:static">
          <div class="mx-auto flex w-full max-w-[640px] flex-col gap-5 px-4 pb-5 pt-4 lg:max-w-none lg:px-0 lg:pb-0 lg:pt-10">
            <div class="flex flex-col gap-2.5 empty:hidden sm:flex-row-reverse sm:justify-start"><ng-content select="[actions]" /></div>
            @if (nav() !== 'none') {
              <md-bottom-nav [variant]="nav() === 'customer' ? 'customer' : 'driver'" [active]="navActive()" />
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AppScreen {
  readonly title = input.required<string>();
  readonly back = input(true);
  readonly bell = input(false);
  readonly action = input('');
  readonly actionLink = input('/driver/account');
  readonly meta = input('');
  readonly metaIcon = input('');
  readonly metaTone = input<MetaTone>('neutral');
  readonly nav = input<Exclude<ShellVariant, 'guest'> | 'none'>('driver');
  readonly navActive = input(-1);
  /** Application step 1 to 4: shows the step rail on desktop. 0 for none. */
  readonly step = input(0);
  /** Use the full desktop width instead of a single form column. */
  readonly wide = input(false);

  protected readonly steps = STEPS;
  protected readonly location = inject(Location);
  protected readonly metaClass = computed(() => META[this.metaTone()]);
}
