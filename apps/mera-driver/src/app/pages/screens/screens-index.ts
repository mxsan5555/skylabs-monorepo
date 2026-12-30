import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ScreenLink {
  label: string;
  link: string;
}

/** Review index of every static screen, grouped by journey. Grows with each batch. */
@Component({
  selector: 'md-screens-index',
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <main class="mx-auto flex max-w-[720px] flex-col gap-section-gap bg-surface p-page-margin text-on-surface">
      <h1 class="text-title-lg">mera-driver static screens</h1>
      @for (group of groups; track group.title) {
        <section [attr.aria-labelledby]="group.id" class="flex flex-col gap-group-inner">
          <h2 [id]="group.id" class="text-title-md">{{ group.title }} ({{ group.screens.length }})</h2>
          <ul class="flex flex-col divide-y divide-outline-variant rounded-card bg-surface-container">
            @for (screen of group.screens; track screen.link) {
              <li>
                <a [routerLink]="screen.link" class="flex min-h-touch-target items-center justify-between gap-4 px-4 text-body-lg text-on-surface no-underline hover:bg-surface-container-high">
                  {{ screen.label }}
                  <span class="truncate text-body-md text-on-surface-variant">{{ screen.link }}</span>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    </main>
  `,
})
export class ScreensIndex {
  protected readonly groups: { id: string; title: string; screens: ScreenLink[] }[] = [
    {
      id: 'entry',
      title: 'Entry',
      screens: [
        { label: 'Role choice', link: '/auth' },
        { label: 'Language sheet', link: '/auth/language' },
        { label: 'Register (customer)', link: '/auth/register/customer' },
        { label: 'Register (driver)', link: '/auth/register/driver' },
        { label: 'Register, phone error', link: '/auth/register/customer/phone-error' },
        { label: 'Register, email error', link: '/auth/register/customer/email-error' },
        { label: 'Sign in', link: '/auth/sign-in' },
        { label: 'Pick role (both roles)', link: '/auth/pick-role' },
        { label: 'Verify code (phone)', link: '/auth/verify' },
        { label: 'Verify code (email)', link: '/auth/verify/email' },
        { label: 'Verify code, success', link: '/auth/verify/success' },
        { label: 'Verify code, wrong code', link: '/auth/verify/error' },
        { label: 'Verify code, resend', link: '/auth/verify/expired' },
        { label: 'Change phone or email', link: '/auth/verify/change' },
      ],
    },
    {
      id: 'driver',
      title: 'Driver welcome and account',
      screens: [
        { label: 'Driver welcome', link: '/driver/welcome' },
        { label: 'Account, first time', link: '/driver/account' },
        { label: 'Account, draft saved', link: '/driver/account/draft' },
        { label: 'Account, KYC pending', link: '/driver/account/kyc-pending' },
        { label: 'Account, KYC verified', link: '/driver/account/verified' },
        { label: 'Switch to customer', link: '/driver/account/switch-customer' },
        { label: 'KYC, changes needed', link: '/driver/kyc-changes' },
        { label: 'Customer account', link: '/account/customer' },
      ],
    },
    {
      id: 'step1',
      title: 'Application, step 1: details',
      screens: [
        { label: 'Your details', link: '/application/details' },
        { label: 'Personal', link: '/application/details/personal' },
        { label: 'Personal, missing fields', link: '/application/details/personal-error' },
        { label: 'Address', link: '/application/details/address' },
        { label: 'Health', link: '/application/details/health' },
        { label: 'Bank or UPI', link: '/application/details/bank' },
        { label: 'Education', link: '/application/details/education' },
        { label: 'Add language', link: '/application/details/add-language' },
        { label: 'Employment', link: '/application/details/employment' },
        { label: 'Add job', link: '/application/details/add-job' },
      ],
    },
    {
      id: 'step2',
      title: 'Application, step 2: documents',
      screens: [
        { label: 'Documents checklist', link: '/application/documents' },
        { label: 'Driving licence', link: '/application/documents/licence' },
        { label: 'Personal ID', link: '/application/documents/personal-id' },
        { label: 'Bank proof', link: '/application/documents/bank-proof' },
        { label: 'Expiry alert', link: '/application/documents/licence-expiry' },
        { label: 'View or edit document', link: '/application/documents/edit' },
      ],
    },
    {
      id: 'step34',
      title: 'Application, steps 3 and 4',
      screens: [
        { label: 'Job preferences', link: '/application/preferences' },
        { label: 'Submit application', link: '/application/submit' },
        { label: 'Payment gateway', link: '/application/payment' },
        { label: 'Card payment', link: '/application/payment/card' },
        { label: 'Payment pending', link: '/application/payment/pending' },
        { label: 'Payment failed', link: '/application/payment/failed' },
        { label: 'Payment receipt', link: '/application/payment/success' },
        { label: 'Waiting for KYC', link: '/application/submitted' },
      ],
    },
    {
      id: 'account',
      title: 'Account pages',
      screens: [
        { label: 'Language (customer)', link: '/account/language/customer' },
        { label: 'Personal details', link: '/account/personal-details' },
        { label: 'Documents', link: '/account/documents' },
        { label: 'Job preferences', link: '/account/job-preferences' },
        { label: 'Earnings and payments', link: '/account/earnings' },
        { label: 'Bank and UPI', link: '/account/bank' },
        { label: 'Notifications', link: '/account/notifications' },
        { label: 'Language', link: '/account/language' },
        { label: 'Terms', link: '/account/terms' },
        { label: 'Privacy', link: '/account/privacy' },
        { label: 'Support', link: '/account/support' },
      ],
    },
    { id: 'tools', title: 'Tools', screens: [{ label: 'Component showcase', link: '/showcase' }] },
  ];
}
