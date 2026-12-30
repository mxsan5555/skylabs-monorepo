import { Component, CUSTOM_ELEMENTS_SCHEMA, input, signal } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { ChoiceChips } from '../../shared/choice-chips';
import { Field } from '../../shared/field';

type Method = 'upi' | 'card' | 'netbanking';

/** Payment gateway (fee breakdown and method) and the card details screen. `mode` comes from route data. */
@Component({
  selector: 'md-application-payment',
  imports: [AppScreen, ChoiceChips, Field],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (mode() === 'card') {
      <md-app-screen title="Card payment" meta="₹ 517.70" metaTone="info" nav="none" [step]="4">
        <div class="card flex items-center gap-3 p-4">
          <span class="badge-icon"><md-icon aria-hidden="true">credit_card</md-icon></span>
          <span class="flex flex-col">
            <span class="text-title-md">Total incl. GST & fee</span>
            <span class="text-support text-on-surface-variant">₹ 500 + ₹ 15 fee + ₹ 2.70 GST</span>
          </span>
        </div>
        <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="ctype">
          <h2 id="ctype" class="text-label-lg">Card type <span class="text-error">*</span></h2>
          <md-choice-chips label="Card type" [options]="['Debit Card', 'Credit Card']" [selected]="['Debit Card']" />
        </section>
        <md-field label="Card number" value="4532  8910  2234  8910" icon="credit_card" inputmode="numeric" [required]="true" />
        <div class="grid grid-cols-2 gap-3">
          <md-field label="Expiry" placeholder="MM / YY" value="08 / 29" inputmode="numeric" [required]="true" />
          <md-field label="CVV" placeholder="•••" value="123" type="password" inputmode="numeric" [required]="true" />
        </div>
        <md-field label="Name on card" value="Suresh Kulkarni" [required]="true" />
        <div actions class="contents">
          <md-filled-button class="w-full sm:w-auto sm:min-w-40" href="/application/payment/pending">Pay ₹ 517.70</md-filled-button>
          <p class="text-center text-support text-on-surface-variant sm:hidden">OTP verification required on next step</p>
        </div>
      </md-app-screen>
    } @else {
      <md-app-screen title="Pay fee" meta="Secure" metaIcon="lock" metaTone="success" nav="none" [step]="4">
        <dl class="card flex flex-col gap-2 p-4 text-body-sm text-on-surface-variant">
          @for (row of breakdown; track row.label) {
            @if (row.total) {
              <div class="my-1 h-px bg-outline-variant"></div>
            }
            <div class="flex items-center justify-between" [class]="row.total ? 'text-on-surface' : ''">
              <dt [class]="row.total ? 'text-title-sm' : ''">{{ row.label }}</dt>
              <dd class="tabular-nums" [class]="row.total ? 'text-headline-sm font-medium text-on-primary-container' : ''">{{ row.value }}</dd>
            </div>
          }
        </dl>
        <section class="flex flex-col gap-2.5" aria-labelledby="method">
          <h2 id="method" class="text-label-lg">Choose payment method</h2>
          <div role="radiogroup" aria-labelledby="method" class="flex flex-col gap-3">
            @for (m of methods; track m.id) {
              <div class="card flex flex-col gap-3" [class]="method() === m.id ? 'card-selected p-3.5' : 'px-4 py-3'">
                <label class="flex cursor-pointer items-center justify-between gap-2">
                  <span class="flex min-w-0 items-center gap-3">
                    <span class="badge-icon" [class]="method() === m.id ? '!bg-surface !text-primary' : ''"><md-icon aria-hidden="true">{{ m.icon }}</md-icon></span>
                    <span class="min-w-0">
                      <span class="block text-title-sm" [class]="method() === m.id ? 'text-on-primary-container' : ''">{{ m.title }}</span>
                      <span class="block text-support text-on-surface-variant">{{ m.text }}</span>
                    </span>
                  </span>
                  <md-radio name="method" [value]="m.id" [checked]="method() === m.id" (change)="method.set(m.id)"></md-radio>
                </label>
                @if (m.id === 'upi' && method() === 'upi') {
                  <div class="flex flex-wrap gap-1.5">
                    @for (app of upiApps; track app; let first = $first) {
                      <button type="button" class="h-8 rounded-full px-3 text-support-md" [class]="first ? 'bg-primary text-on-primary' : 'border border-outline-variant bg-surface text-on-surface'">{{ app }}</button>
                    }
                  </div>
                  <div class="flex min-h-12 items-center rounded-[12px] border border-outline-variant bg-surface px-3.5 focus-within:border-2 focus-within:border-primary">
                    <input type="text" aria-label="UPI ID" placeholder="Or enter UPI ID (e.g. suresh@okaxis)" class="w-full border-0 bg-transparent p-0 text-body-md outline-none placeholder:text-on-surface-variant placeholder:opacity-60" />
                  </div>
                }
              </div>
            }
          </div>
        </section>
        <div actions class="contents">
          <md-filled-button class="w-full sm:w-auto sm:min-w-40" [href]="method() === 'card' ? '/application/payment/card' : '/application/payment/pending'">Pay ₹ 517.70</md-filled-button>
          <p class="text-center text-support text-on-surface-variant sm:hidden">Powered by Razorpay · 256-bit SSL encrypted</p>
        </div>
      </md-app-screen>
    }
  `,
})
export class ApplicationPayment {
  readonly mode = input<'gateway' | 'card'>('gateway');
  protected readonly method = signal<Method>('upi');
  protected readonly upiApps = ['GPay', 'PhonePe', 'Paytm'];
  protected readonly methods: { id: Method; icon: string; title: string; text: string }[] = [
    { id: 'upi', icon: 'qr_code_2', title: 'UPI', text: 'GPay, PhonePe, Paytm, BHIM' },
    { id: 'card', icon: 'credit_card', title: 'Debit / Credit Card', text: 'RuPay, Visa, Mastercard' },
    { id: 'netbanking', icon: 'account_balance', title: 'NetBanking', text: 'SBI, HDFC, ICICI, Axis & more' },
  ];
  protected readonly breakdown = [
    { label: 'Application fee', value: '₹ 500.00', total: false },
    { label: 'Gateway & service fee', value: '₹ 15.00', total: false },
    { label: 'GST (18% on service fee)', value: '₹ 2.70', total: false },
    { label: 'Total payable', value: '₹ 517.70', total: true },
  ];
}
