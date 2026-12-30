import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input, linkedSignal } from '@angular/core';
import { ContactField } from '../../shared/contact-field';
import { BottomSheet } from '../../shared/bottom-sheet';
import { OtpInput, type OtpState } from '../../shared/otp-input';
import { ScreenHeader } from '../../shared/screen-header';
import { StatusMessage } from '../../shared/status-message';

export type VerifyState = 'idle' | 'success' | 'error' | 'expired';

/** Enter the 6-digit code. `channel` and `state` come from route data, `sheet` opens Change phone or email. */
@Component({
  selector: 'md-verify',
  imports: [ScreenHeader, OtpInput, BottomSheet, ContactField, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-screen-header />
    <section aria-labelledby="verify-title" class="flex flex-1 flex-col justify-between gap-section-gap px-page-margin pb-section-gap">
      <div class="flex flex-col gap-section-gap">
        <div class="flex flex-col gap-2">
          <h1 id="verify-title" class="text-title-lg">{{ s() === 'success' ? 'You are in!' : 'Enter your code' }}</h1>
          <div class="flex items-center gap-1 text-body-lg text-on-surface-variant">
            <p>{{ s() === 'success' ? (channel() === 'email' ? 'Email checked: ' : 'Number checked: ') : 'Code sent to ' }}{{ target() }}</p>
            <md-text-button (click)="changeOpen.set(true)" aria-haspopup="dialog">Change</md-text-button>
          </div>
        </div>
        <div class="flex flex-col items-start gap-group-gap">
          <md-otp-input [state]="otpState()" [code]="code()" />
          @switch (s()) {
            @case ('success') {
              <md-status-message kind="success" icon="check_circle">Code is right! Opening your account.</md-status-message>
            }
            @case ('error') {
              <md-status-message kind="error" icon="error">Wrong code. Try again (2 tries left).</md-status-message>
              <md-text-button disabled class="-ml-2">Send again in 0:45</md-text-button>
            }
            @case ('expired') {
              <md-status-message kind="warning" icon="schedule">Time up. Tap below to get a new code.</md-status-message>
              <md-text-button>
                <md-icon slot="icon" aria-hidden="true">refresh</md-icon>Send code again
              </md-text-button>
            }
            @default {
              <md-text-button disabled class="-ml-2">Send again in 1:00</md-text-button>
            }
          }
        </div>
      </div>
      <div class="flex flex-col gap-group-gap">
        @if (s() === 'success') {
          <md-filled-button class="w-full" href="/auth/pick-role">Continue</md-filled-button>
        } @else {
          @if (s() === 'idle') {
            <md-text-button class="w-full" [href]="channel() === 'email' ? '/auth/verify' : '/auth/verify/email'">
              <md-icon slot="icon" aria-hidden="true">swap_horiz</md-icon>
              {{ channel() === 'email' ? 'Use phone number instead' : 'Use email instead' }}
            </md-text-button>
          }
          <md-filled-button class="w-full" href="/auth/verify/success">Check code</md-filled-button>
        }
      </div>
    </section>
    <md-bottom-sheet heading="Change phone or email" description="Enter a new phone number or email to get a new code." [(open)]="changeOpen">
      <md-contact-field />
      <div class="flex flex-col gap-2">
        <md-filled-button (click)="changeOpen.set(false)">Send new code</md-filled-button>
        <md-text-button (click)="changeOpen.set(false)">Cancel</md-text-button>
      </div>
    </md-bottom-sheet>
  `,
})
export class Verify {
  readonly channel = input<'phone' | 'email'>('phone');
  readonly state = input<VerifyState>('idle');
  readonly sheet = input(false);
  /** Route data leaves unmatched inputs undefined, so the idle state is applied here. */
  protected readonly s = computed<VerifyState>(() => this.state() ?? 'idle');
  protected readonly changeOpen = linkedSignal(() => this.sheet());

    protected readonly target = computed(() => (this.channel() === 'email' ? 'ro•••@gmail.com' : '98•••••210'));
  protected readonly code = computed(() => (this.s() === 'success' || this.s() === 'error' ? '482910' : ''));
  protected readonly otpState = computed<OtpState>(() => {
    const s = this.s();
    return s === 'success' || s === 'error' ? s : 'idle';
  });

}
