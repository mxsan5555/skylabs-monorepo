import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppScreen } from '../../shared/app-screen';
import { BottomSheet } from '../../shared/bottom-sheet';
import { MenuGroup, MenuLink } from '../../shared/menu-group';

export type AccountVariant = 'first-time' | 'draft' | 'kyc-pending' | 'verified' | 'switch-customer' | 'customer';

interface MenuRow {
  icon: string;
  label: string;
  link: string;
}

const DRIVER_MENU: MenuRow[][] = [
  [
    { icon: 'person', label: 'Personal details', link: '/account/personal-details' },
    { icon: 'badge', label: 'Documents', link: '/account/documents' },
    { icon: 'tune', label: 'Job preferences', link: '/account/job-preferences' },
  ],
  [
    { icon: 'currency_rupee', label: 'Earnings and payments', link: '/account/earnings' },
    { icon: 'account_balance', label: 'Bank or UPI', link: '/account/bank' },
  ],
  [
    { icon: 'notifications', label: 'Notifications', link: '/account/notifications' },
    { icon: 'translate', label: 'Language', link: '/account/language' },
    { icon: 'description', label: 'Terms', link: '/account/terms' },
    { icon: 'shield', label: 'Privacy', link: '/account/privacy' },
    { icon: 'support_agent', label: 'Support', link: '/account/support' },
  ],
];
const CUSTOMER_MENU: MenuRow[][] = [
  [
    { icon: 'location_on', label: 'My places', link: '/screens' },
    { icon: 'payments', label: 'My payments', link: '/screens' },
    { icon: 'help', label: 'Help', link: '/account/support' },
  ],
];

const STATUS: Record<string, { label: string; icon: string; chip: string }> = {
  'first-time': { label: 'Application not started', icon: 'assignment', chip: 'bg-surface-container-high text-on-surface-variant' },
  draft: { label: 'Draft saved', icon: 'edit_note', chip: 'bg-primary-container text-on-primary-container' },
  'kyc-pending': { label: 'KYC pending', icon: 'hourglass_top', chip: 'bg-warning-container text-on-warning-container' },
  verified: { label: 'KYC verified', icon: 'verified_user', chip: 'tint-success text-on-success-container' },
  customer: { label: 'Customer', icon: 'directions_car', chip: 'bg-secondary-container text-on-secondary-container' },
};

/** Account and role switch for drivers (five variants) and customers. Variant comes from route data. */
@Component({
  selector: 'md-account',
  imports: [AppScreen, BottomSheet, RouterLink, MenuGroup, MenuLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Account" [bell]="true" [wide]="true" [nav]="isCustomer() ? 'customer' : 'driver'">
      <div class="grid gap-4 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-16">
        <div class="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <section class="flex items-center gap-3 py-1" aria-label="Profile">
            @if (variant() === 'verified') {
              <img src="images/driver-avatar.jpg" alt="" width="64" height="64" class="size-16 shrink-0 rounded-full object-cover" />
            } @else {
              <span class="flex size-16 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
                <md-icon class="[--md-icon-size:28px]" aria-hidden="true">person</md-icon>
              </span>
            }
            <div class="flex min-w-0 flex-1 flex-col items-start gap-1">
              <div class="flex w-full items-center justify-between gap-2">
                <h2 class="truncate text-headline-sm">{{ name() }}</h2>
                <span class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-0.5 text-support-md text-on-secondary-container">
                  @if (isCustomer()) {
                    <md-icon class="[--md-icon-size:14px]" aria-hidden="true">directions_car</md-icon>Customer
                  } @else {
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 14v7" /><path d="M3.5 9.5l6.8 2" /><path d="M20.5 9.5l-6.8 2" /></svg>Driver
                  }
                </span>
              </div>
              <p class="flex items-center gap-1.5 text-body-md text-on-surface-variant tabular-nums">
                @if (variant() === 'verified') {
                  <md-icon class="text-primary [--md-icon-size:16px]" aria-hidden="true">star</md-icon>4.7 (120) ·
                }
                +91 98•••••210
              </p>
              @if (status(); as st) {
                @if (!isCustomer()) {
                  <span class="inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-support-md" [class]="st.chip">
                    <md-icon class="[--md-icon-size:16px]" aria-hidden="true">{{ st.icon }}</md-icon>{{ st.label }}
                  </span>
                }
              }
            </div>
          </section>

          <div role="group" aria-label="Switch role" class="grid min-h-12 grid-cols-2 overflow-hidden rounded-full border border-outline-variant">
            <a routerLink="/driver/account/switch-customer" [attr.aria-current]="isCustomer() ? 'true' : null" class="inline-flex min-h-12 items-center justify-center gap-1.5 border-r border-outline-variant px-3 text-label-lg no-underline" [class]="isCustomer() ? 'bg-secondary-container text-on-surface' : 'bg-surface text-on-surface-variant hover:bg-surface-container'">
              <md-icon class="[--md-icon-size:18px]" aria-hidden="true">directions_car</md-icon>Book a Driver
            </a>
            <a routerLink="/driver/account" [attr.aria-current]="!isCustomer() ? 'true' : null" class="inline-flex min-h-12 items-center justify-center gap-1.5 px-3 text-label-lg no-underline" [class]="!isCustomer() ? 'bg-secondary-container text-on-surface' : 'bg-surface text-on-surface-variant hover:bg-surface-container'">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 14v7" /><path d="M3.5 9.5l6.8 2" /><path d="M20.5 9.5l-6.8 2" /></svg>Drive & Earn
            </a>
          </div>

          @switch (variant()) {
            @case ('first-time') {
              <section class="flex flex-col gap-3 rounded-[12px] bg-primary-container p-4 text-on-primary-container" aria-labelledby="start">
                <div class="flex items-start gap-3">
                  <md-icon aria-hidden="true">assignment_add</md-icon>
                  <div class="flex flex-col gap-1">
                    <h2 id="start" class="text-label-lg">Start your driver application</h2>
                    <p class="text-body-md">Add your personal details, documents, and bank info to get verified.</p>
                  </div>
                </div>
                <md-filled-button class="w-full" href="/application/details">Create your application</md-filled-button>
              </section>
            }
            @case ('draft') {
              <section class="flex flex-col gap-3 rounded-[12px] bg-primary-container p-4" aria-labelledby="draft">
                <div class="flex items-center justify-between gap-2">
                  <h2 id="draft" class="flex items-center gap-2 text-label-lg text-on-primary-container"><md-icon class="text-primary [--md-icon-size:20px]" aria-hidden="true">edit_note</md-icon>Draft saved · Step 2 of 4</h2>
                  <span class="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-support-md text-on-primary-container">Saved today</span>
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-surface" role="progressbar" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100" aria-label="Onboarding step 2 of 4">
                  <div class="h-full w-1/2 rounded-full bg-primary"></div>
                </div>
                <ol class="divide-y divide-outline-variant overflow-hidden rounded-[12px] bg-surface">
                  @for (step of steps; track step.title) {
                    <li class="flex items-center justify-between gap-2 px-3 py-2.5">
                      <span class="flex items-center gap-2 text-body-sm" [class]="step.state === 'Pending' ? 'text-on-surface-variant' : 'text-on-surface'" [class.font-medium]="step.state === 'Next'">
                        <md-icon class="[--md-icon-size:18px]" [class]="step.ink" aria-hidden="true">{{ step.icon }}</md-icon>{{ step.title }}
                      </span>
                      <span class="shrink-0 text-support-md" [class]="step.chip">{{ step.state }}</span>
                    </li>
                  }
                </ol>
                <md-filled-button class="w-full" href="/application/documents">Continue application</md-filled-button>
              </section>
            }
            @case ('kyc-pending') {
              <section class="flex flex-col gap-3 rounded-[12px] bg-warning-container p-4 text-on-warning-container" aria-labelledby="review">
                <div class="flex items-start gap-3">
                  <md-icon class="text-warning" aria-hidden="true">hourglass_top</md-icon>
                  <div class="flex flex-col gap-1">
                    <h2 id="review" class="text-label-lg">KYC is under review</h2>
                    <p class="text-body-md">Our team is checking your details and documents. You can view or edit your application.</p>
                  </div>
                </div>
                <md-filled-button class="w-full" href="/driver/kyc-changes">View application</md-filled-button>
              </section>
            }
            @case ('verified') {
              <section class="flex flex-col gap-3 rounded-[12px] bg-warning-container p-4 text-on-warning-container" aria-labelledby="expiry">
                <div class="flex items-start gap-3">
                  <md-icon class="text-warning" aria-hidden="true">warning</md-icon>
                  <div class="flex flex-col gap-1">
                    <h2 id="expiry" class="text-label-lg">Driving licence expires in 12 days</h2>
                    <p class="text-body-md">Upload your renewed licence to keep getting driving jobs.</p>
                  </div>
                </div>
                <md-filled-button class="w-full" href="/application/documents/licence-expiry">Update licence</md-filled-button>
              </section>
            }
          }
        </div>

        <div class="flex flex-col gap-4">
          @for (group of menu(); track $index) {
            <md-menu-group>
              @for (row of group; track row.label) {
                <md-menu-link [icon]="row.icon" [label]="row.label" [link]="row.link" />
              }
            </md-menu-group>
          }
          <md-text-button class="self-center" href="/auth">Sign out</md-text-button>
        </div>
      </div>
    </md-app-screen>

    <md-bottom-sheet heading="You are not a customer yet" description="Your account is only set up for Drive & Earn. Add a Customer profile to book a driver for your own car." [(open)]="sheetOpen">
      <div class="flex flex-col gap-2">
        <md-filled-button href="/auth/register/customer">Create customer account</md-filled-button>
        <md-text-button (click)="sheetOpen.set(false)">Keep driving</md-text-button>
      </div>
    </md-bottom-sheet>
  `,
})
export class Account {
  readonly variant = input<AccountVariant>('first-time');
  protected readonly isCustomer = computed(() => this.variant() === 'customer');
  protected readonly sheetOpen = linkedSignal(() => this.variant() === 'switch-customer');
  protected readonly menu = computed(() => (this.isCustomer() ? CUSTOMER_MENU : DRIVER_MENU));
  protected readonly status = computed(() => STATUS[this.variant()] ?? null);
  protected readonly name = computed(() => (this.variant() === 'first-time' ? 'New driver' : this.isCustomer() ? 'Rohan' : 'Suresh K'));

  protected readonly steps = [
    { icon: 'check_circle', title: '1. Details & Bank/UPI', state: 'Saved', ink: 'text-success', chip: 'tint-success rounded-lg px-2 py-0.5 text-on-success-container' },
    { icon: 'radio_button_checked', title: '2. Documents & Licence', state: 'Next', ink: 'text-primary', chip: 'rounded-lg bg-secondary-container px-2 py-0.5 text-on-secondary-container' },
    { icon: 'radio_button_unchecked', title: '3. Job preferences', state: 'Pending', ink: 'text-outline', chip: 'text-on-surface-variant' },
    { icon: 'radio_button_unchecked', title: '4. Submit & Fee (₹ 500)', state: 'Pending', ink: 'text-outline', chip: 'text-on-surface-variant' },
  ];
}
