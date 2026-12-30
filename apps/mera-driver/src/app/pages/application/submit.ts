import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppScreen } from '../../shared/app-screen';
import { StepHeader } from '../../shared/step-header';

/** Application step 4 of 4: review and pay the application fee. */
@Component({
  selector: 'md-application-submit',
  imports: [AppScreen, StepHeader, RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Submit application" action="Save draft" [step]="4">
      <md-step-header label="Step 4 of 4: Submit" tag="3 of 3 done" [progress]="1" />
      <ul class="flex flex-col gap-3">
        @for (item of done; track item.title) {
          <li class="card card-success flex min-h-14 items-center justify-between gap-3 px-4 py-3">
            <span class="flex items-center gap-3">
              <span class="badge-icon badge-done"><md-icon aria-hidden="true">{{ item.icon }}</md-icon></span>
              <span class="text-title-md text-on-success-container">{{ item.title }}</span>
            </span>
            <span class="tint-success inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-support-md text-on-success-container">
              <md-icon class="[--md-icon-size:14px]" aria-hidden="true">check</md-icon>Done
            </span>
          </li>
        }
      </ul>
      <div class="card card-selected flex items-center justify-between gap-3 p-4">
        <span class="flex items-center gap-3">
          <span class="badge-icon !bg-surface"><md-icon aria-hidden="true">payments</md-icon></span>
          <span class="flex flex-col">
            <span class="text-title-md">Application fee</span>
            <span class="text-support text-on-surface-variant">Not refunded if KYC fails</span>
          </span>
        </span>
        <span class="text-amount text-on-primary-container">₹ 500</span>
      </div>
      <label class="card flex items-center gap-3 px-4 py-3 text-body-md">
        <md-checkbox touch-target="wrapper" checked></md-checkbox>
        <span>
          I accept the <a routerLink="/account/terms" class="text-primary underline">Terms</a> and the
          <a routerLink="/account/terms" class="text-primary underline">fee rule</a> <span class="text-error">*</span>
        </span>
      </label>
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" href="/application/payment">Pay ₹ 500 and submit</md-filled-button>
    </md-app-screen>
  `,
})
export class ApplicationSubmit {
  protected readonly done = [
    { icon: 'person', title: 'Details' },
    { icon: 'description', title: 'Documents' },
    { icon: 'tune', title: 'Preferences' },
  ];
}
