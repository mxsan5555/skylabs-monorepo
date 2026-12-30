import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppScreen } from '../../shared/app-screen';

/** KYC outcome: changes needed. Lists what to fix and offers resubmit. */
@Component({
  selector: 'md-kyc-changes',
  imports: [AppScreen, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Application" nav="none">
      <section class="flex flex-col gap-2 rounded-[12px] bg-warning-container p-4 text-on-warning-container" aria-labelledby="fix-title">
        <md-icon class="text-warning [--md-icon-size:40px]" aria-hidden="true">edit_document</md-icon>
        <h2 id="fix-title" class="text-headline-sm">A few things need fixing</h2>
        <p class="text-body-md">Update the items below and resubmit</p>
      </section>

      <ol class="panel divide-y divide-outline-variant overflow-hidden" aria-label="Application progress">
        @for (step of steps; track step.title) {
          <li class="flex min-h-12 items-center justify-between gap-3 px-4 py-3">
            <span class="flex items-center gap-3">
              <md-icon [class]="step.done ? 'text-success' : 'text-error'" aria-hidden="true">{{ step.done ? 'check_circle' : 'radio_button_checked' }}</md-icon>
              <span [class]="step.done ? 'text-body-md' : 'text-title-md'">{{ step.title }}</span>
            </span>
            @if (step.done) {
              <span class="text-support-md text-success">Done</span>
            } @else {
              <span class="rounded-full bg-error-container px-2.5 py-1 text-support-md text-on-error-container">Changes needed</span>
            }
          </li>
        }
      </ol>

      <section class="panel overflow-hidden" aria-labelledby="to-fix">
        <h2 id="to-fix" class="px-4 pb-2 pt-3 text-title-md">To fix</h2>
        <ul class="divide-y divide-outline-variant border-t border-outline-variant">
          @for (item of fixes; track item.text) {
            <li>
              <a [routerLink]="item.link" class="flex min-h-12 items-center justify-between gap-3 px-4 py-3 text-body-md text-on-surface no-underline hover:bg-surface-container-high">
                <span class="flex items-center gap-3"><md-icon class="text-error [--md-icon-size:20px]" aria-hidden="true">error</md-icon>{{ item.text }}</span>
                <md-icon class="text-on-surface-variant [--md-icon-size:20px]" aria-hidden="true">chevron_right</md-icon>
              </a>
            </li>
          }
        </ul>
      </section>

      <div actions class="contents">
        <md-filled-button class="w-full sm:w-auto sm:min-w-40" href="/application/documents">Fix and resubmit</md-filled-button>
        <md-text-button class="w-full sm:w-auto" href="/account/support">Contact Support</md-text-button>
      </div>
    </md-app-screen>
  `,
})
export class KycChanges {
  protected readonly steps = [
    { title: 'Submitted', done: true },
    { title: 'In review', done: true },
    { title: 'Decision', done: false },
  ];
  protected readonly fixes = [
    { text: 'Driving licence: photo is blurry', link: '/application/documents/licence' },
    { text: 'Photo: face not clear', link: '/application/details/personal' },
  ];
}
