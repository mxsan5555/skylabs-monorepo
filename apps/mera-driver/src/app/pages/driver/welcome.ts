import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';

/** First screen for a driver without an application yet. */
@Component({
  selector: 'md-driver-welcome',
  imports: [AppScreen],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Hello, Suresh" [back]="false" [bell]="true" nav="driver" [navActive]="0">
      <section aria-labelledby="welcome-title" class="flex flex-col gap-4 rounded-[12px] bg-primary-container p-4 text-on-primary-container">
        <div class="flex items-center gap-3">
          <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface text-primary">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 14v7" /><path d="M3.5 9.5l6.8 2" /><path d="M20.5 9.5l-6.8 2" />
            </svg>
          </span>
          <div class="flex flex-col">
            <h2 id="welcome-title" class="text-title-md">Welcome to MeraDriver</h2>
            <p class="text-body-md">Start your 4-step driver application. Save a draft anytime and finish later.</p>
          </div>
        </div>
        <md-filled-button class="w-full sm:w-auto sm:self-start" href="/application/details">Create your application</md-filled-button>
      </section>

      <section aria-labelledby="before" class="panel flex flex-col gap-3 p-4">
        <h2 id="before" class="text-title-md">Before your first trip</h2>
        <ul class="flex flex-col gap-3">
          @for (item of items; track item.title) {
            <li class="flex items-start gap-3">
              <md-icon class="text-on-surface-variant [--md-icon-size:20px]" aria-hidden="true">{{ item.icon }}</md-icon>
              <span class="flex flex-col">
                <span class="text-label-lg text-on-surface">{{ item.title }}</span>
                <span class="text-body-md text-on-surface-variant">{{ item.text }}</span>
              </span>
            </li>
          }
        </ul>
      </section>

      <section class="flex items-start gap-3 rounded-[12px] bg-warning-container p-4 text-on-warning-container" aria-labelledby="locked">
        <md-icon class="text-warning [--md-icon-size:20px]" aria-hidden="true">lock</md-icon>
        <div class="flex flex-col">
          <h2 id="locked" class="text-label-lg">Going online is locked</h2>
          <p class="text-body-md">Complete your application and KYC approval to start accepting jobs.</p>
        </div>
      </section>
    </md-app-screen>
  `,
})
export class DriverWelcome {
  protected readonly items = [
    { icon: 'edit_note', title: 'Save a draft anytime', text: 'Come back later and pick up right where you left off.' },
    { icon: 'account_balance', title: 'Add bank or UPI for payouts', text: 'Get paid directly after every completed trip.' },
    { icon: 'verified_user', title: 'Quick KYC check', text: 'We review your documents within 24 hours after you submit.' },
  ];
}
