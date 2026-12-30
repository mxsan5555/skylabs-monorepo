import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { AppScreen, type MetaTone } from '../../shared/app-screen';
import { StatusMessage } from '../../shared/status-message';

export type PaymentOutcome = 'pending' | 'failed' | 'success' | 'kyc-waiting';

interface Outcome {
  title: string;
  meta: string;
  metaIcon: string;
  metaTone: MetaTone;
  icon: string;
  heading: string;
  text: string;
  card: string;
  ink: string;
  inkText: string;
  rows: { label: string; value: string; strong?: boolean }[];
  note: string;
  primary: { label: string; link: string };
  secondary?: { label: string; link: string };
}

const OUTCOMES: Record<PaymentOutcome, Outcome> = {
  pending: {
    title: 'Payment status', meta: '', metaIcon: '', metaTone: 'neutral', icon: 'schedule',
    heading: 'Payment pending', text: 'Waiting for your UPI app or bank to confirm ₹ 517.70. Do not press Back.',
    card: 'card-warning', ink: 'text-warning', inkText: 'text-on-warning-container',
    rows: [{ label: 'Amount', value: '₹ 517.70' }, { label: 'Method', value: 'UPI · suresh@okaxis' }, { label: 'Reference ID', value: 'TXN-89420155' }, { label: 'Status', value: 'Pending' }],
    note: 'Open GPay or PhonePe and approve the ₹ 517.70 request if you have not yet.',
    primary: { label: 'Check payment status', link: '/application/payment/success' },
    secondary: { label: 'Try another method', link: '/application/payment' },
  },
  failed: {
    title: 'Payment status', meta: '', metaIcon: '', metaTone: 'neutral', icon: 'error',
    heading: 'Payment failed', text: 'Your bank declined ₹ 517.70. No money was deducted from your account.',
    card: 'card-error', ink: 'text-error', inkText: 'text-on-error-container',
    rows: [{ label: 'Amount', value: '₹ 517.70' }, { label: 'Method', value: 'Debit Card •• 8910' }, { label: 'Reference ID', value: 'TXN-89420156' }, { label: 'Reason', value: 'Bank timeout' }],
    note: 'If money was deducted, it will be refunded automatically within 3–5 bank days.',
    primary: { label: 'Retry payment', link: '/application/payment/pending' },
    secondary: { label: 'Change payment method', link: '/application/payment' },
  },
  success: {
    title: 'Payment receipt', meta: 'Paid', metaIcon: 'check', metaTone: 'success', icon: 'check_circle',
    heading: 'Payment successful', text: 'Your application fee is paid and confirmed.',
    card: 'card-success', ink: 'text-success', inkText: 'text-on-success-container',
    rows: [{ label: 'Application fee', value: '₹ 500.00' }, { label: 'Service fee & GST', value: '₹ 17.70' }, { label: 'Paid via', value: 'UPI · GPay', strong: true }, { label: 'Transaction ID', value: 'TXN-89420157' }, { label: 'Date & time', value: '28 Dec 2026, 10:24 AM' }],
    note: '',
    primary: { label: 'Finish & view status', link: '/application/submitted' },
  },
  'kyc-waiting': {
    title: 'Application status', meta: 'In review', metaIcon: 'schedule', metaTone: 'warning', icon: 'verified',
    heading: 'Application submitted!', text: 'Payment received. We are now checking your documents for KYC approval.',
    card: 'card-success', ink: 'text-success', inkText: 'text-on-success-container',
    rows: [],
    note: 'We will send an SMS and app alert as soon as your KYC is approved.',
    primary: { label: 'Go to Driver Home', link: '/driver/account' },
  },
};

/** Payment outcome screens (pending, failed, receipt) and the KYC waiting screen. */
@Component({
  selector: 'md-payment-status',
  imports: [AppScreen, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen [title]="o().title" [back]="status() === 'pending' || status() === 'failed'" [meta]="o().meta" [metaIcon]="o().metaIcon" [metaTone]="o().metaTone" [nav]="status() === 'kyc-waiting' ? 'driver' : 'none'">
      <div class="card flex flex-col items-center gap-3 p-5 text-center" [class]="o().card" [attr.role]="status() === 'failed' ? 'alert' : 'status'">
        <span class="flex size-14 items-center justify-center rounded-full bg-surface" [class]="o().ink">
          <md-icon class="[--md-icon-size:30px] [font-variation-settings:'FILL'_1]" aria-hidden="true">{{ o().icon }}</md-icon>
        </span>
        <div class="flex flex-col gap-1">
          <h2 class="text-[18px] font-medium leading-6" [class]="o().inkText">{{ o().heading }}</h2>
          @if (status() === 'success') { <p class="text-amount tabular-nums" [class]="o().ink">₹ 517.70</p> }
          <p class="text-body-sm" [class]="status() === 'success' ? o().ink : 'text-on-surface-variant'">{{ o().text }}</p>
        </div>
      </div>

      @if (status() === 'kyc-waiting') {
        <ul class="card flex flex-col gap-3 p-4">
          @for (step of kycSteps; track step.title) {
            <li class="flex items-center gap-3">
              <span class="badge-icon" [class]="step.done ? 'tint-success !text-success' : '!bg-warning-container !text-warning'"><md-icon aria-hidden="true">{{ step.done ? 'check' : 'schedule' }}</md-icon></span>
              <span class="flex flex-col"><span class="text-title-md">{{ step.title }}</span><span class="text-support" [class]="step.done ? 'text-success' : 'text-warning'">{{ step.text }}</span></span>
            </li>
          }
        </ul>
      } @else {
        <dl class="card flex flex-col gap-3 p-4">
          @for (row of o().rows; track row.label; let i = $index) {
            @if (status() === 'success' && i === 2) {
              <div class="h-px bg-outline-variant"></div>
            }
            <div class="flex items-center justify-between gap-4">
              <dt class="text-body-sm text-on-surface-variant">{{ row.label }}</dt>
              <dd class="text-body-sm tabular-nums" [class]="row.strong ? 'font-medium text-on-surface' : 'text-on-surface'">{{ row.value }}</dd>
            </div>
          }
        </dl>
      }
      @if (o().note) {
        <md-status-message kind="info" [icon]="status() === 'kyc-waiting' ? 'notifications_active' : 'info'">{{ o().note }}</md-status-message>
      }

      <div actions class="contents">
        <md-filled-button class="w-full sm:w-auto sm:min-w-40" [href]="o().primary.link">{{ o().primary.label }}</md-filled-button>
        @if (o().secondary; as secondary) {
          <md-outlined-button class="w-full sm:w-auto sm:min-w-40" [href]="secondary.link">{{ secondary.label }}</md-outlined-button>
        }
      </div>
    </md-app-screen>
  `,
})
export class PaymentStatus {
  readonly status = input<PaymentOutcome>('pending');
  protected readonly o = computed(() => OUTCOMES[this.status()]);
  protected readonly kycSteps = [
    { done: true, title: 'Details & documents', text: 'Submitted' },
    { done: true, title: 'Fee paid (₹ 517.70)', text: 'Confirmed · TXN-89420157' },
    { done: false, title: 'Waiting for KYC approval', text: 'Usually takes 24–48 hours' },
  ];
}
