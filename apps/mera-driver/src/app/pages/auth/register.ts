import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactField } from '../../shared/contact-field';
import { ScreenHeader } from '../../shared/screen-header';

export type ContactState = 'default' | 'phone-error' | 'email-error';

const ROLES = {
  customer: { label: 'Book a Driver', icon: 'directions_car' },
  driver: { label: 'Drive & Earn', icon: 'wheel' },
} as const;

const ERRORS: Record<ContactState, { error: string; value: string; label: string }> = {
  default: { error: '', value: '', label: 'Phone or email' },
  'phone-error': { error: 'Enter a 10-digit phone number', value: '98765', label: 'Phone number' },
  'email-error': { error: 'Enter a correct email (like name@gmail.com)', value: 'rohan@gmail', label: 'Email' },
};

/** Register as a customer or driver. `role` is the route param, `state` comes from route data. */
@Component({
  selector: 'md-register',
  imports: [RouterLink, ScreenHeader, ContactField],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-screen-header />
    <section aria-labelledby="register-title" class="flex flex-1 flex-col gap-7 px-4 pb-6">
      <div class="flex flex-col gap-2">
        <h1 id="register-title" class="text-title-lg">Register</h1>
        <p class="text-body text-on-surface-variant">We will send a 6-digit code on SMS or email</p>
      </div>
      <p class="inline-flex w-fit items-center gap-2 rounded-full border border-outline-variant bg-secondary-container px-3 py-1.5 text-label-lg text-on-secondary-container">
        @if (roleInfo().icon === 'wheel') {
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M12 14v7" /><path d="M3.5 9.5l6.8 2" /><path d="M20.5 9.5l-6.8 2" />
          </svg>
        } @else {
          <md-icon class="[--md-icon-size:18px]" aria-hidden="true">{{ roleInfo().icon }}</md-icon>
        }
        {{ roleInfo().label }}
      </p>
      <md-contact-field [label]="field().label" [value]="field().value" [error]="field().error" />
      <div class="flex flex-col gap-4">
        <label class="flex min-h-touch-target items-center gap-3 text-body-md">
          <md-checkbox touch-target="wrapper" checked></md-checkbox>
          <span>
            I agree to the
            <a routerLink="/account/terms" class="text-primary underline">Terms</a>
            and
            <a routerLink="/account/privacy" class="text-primary underline">Privacy</a>
          </span>
        </label>
        <md-filled-button class="w-full" href="/auth/verify">Send code</md-filled-button>
        <div class="flex items-center gap-3 text-body-md text-on-surface-variant" role="separator">
          <span class="h-px flex-1 bg-outline-variant"></span>or<span class="h-px flex-1 bg-outline-variant"></span>
        </div>
        <md-outlined-button class="w-full" href="/auth/pick-role">
          <svg slot="icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
            <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
          </svg>
          Sign in with Google
        </md-outlined-button>
      </div>
    </section>
  `,
})
export class Register {
  readonly role = input<'customer' | 'driver'>('customer');
  readonly state = input<ContactState>('default');

  protected readonly roleInfo = computed(() => ROLES[this.role() ?? 'customer'] ?? ROLES.customer);
  protected readonly field = computed(() => ERRORS[this.state() ?? 'default']);
}
