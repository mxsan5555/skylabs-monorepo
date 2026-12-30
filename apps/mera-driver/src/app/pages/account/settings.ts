import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { AppScreen, type MetaTone } from '../../shared/app-screen';
import { ChoiceChips } from '../../shared/choice-chips';
import { Field } from '../../shared/field';
import { NavRow } from '../../shared/nav-row';
import { StatusMessage } from '../../shared/status-message';
import { SwitchRow } from '../../shared/switch-row';

export type SettingsPage =
  | 'personal-details'
  | 'documents'
  | 'job-preferences'
  | 'earnings'
  | 'bank'
  | 'notifications'
  | 'terms'
  | 'privacy'
  | 'support';

interface PageMeta {
  title: string;
  cta: string;
  link: string;
  meta?: string;
  tone?: MetaTone;
  icon?: string;
  active: number;
}

const PAGES: Record<SettingsPage, PageMeta> = {
  'personal-details': { title: 'Personal details', cta: 'Save changes', link: '/driver/account', meta: 'Verified', tone: 'success', icon: 'check', active: -1 },
  documents: { title: 'Documents', cta: 'Upload new document', link: '/application/documents/licence', meta: '3 of 4 verified', tone: 'info', active: -1 },
  'job-preferences': { title: 'Job preferences', cta: 'Save preferences', link: '/driver/account', active: -1 },
  earnings: { title: 'Earnings & payments', cta: 'View all transactions', link: '/screens', active: 3 },
  bank: { title: 'Bank & UPI', cta: 'Update bank or UPI', link: '/application/details/bank', active: -1 },
  notifications: { title: 'Notifications', cta: 'Save settings', link: '/driver/account', active: -1 },
  terms: { title: 'Terms', cta: 'Close', link: '/driver/account', meta: 'Dec 2026', tone: 'neutral', active: -1 },
  privacy: { title: 'Privacy', cta: 'Done', link: '/driver/account', active: -1 },
  support: { title: 'Support', cta: 'Start a support chat', link: '/screens', active: -1 },
};

/** Driver account pages from the Account menu. One component, one template block per page, chosen by route data. */
@Component({
  selector: 'md-account-settings',
  imports: [AppScreen, Field, ChoiceChips, NavRow, SwitchRow, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen [title]="meta().title" [meta]="meta().meta ?? ''" [metaIcon]="meta().icon ?? ''" [metaTone]="meta().tone ?? 'neutral'" nav="driver" [navActive]="meta().active">
      @switch (page()) {
        @case ('personal-details') {
          <div class="card flex items-center gap-3 p-4">
            <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container"><md-icon aria-hidden="true">person</md-icon></span>
            <div class="flex min-w-0 flex-1 flex-col"><h2 class="text-title-md">Suresh Kulkarni</h2><p class="text-support text-on-surface-variant">Driver ID · MD-40921</p></div>
            <md-filled-tonal-button>Photo</md-filled-tonal-button>
          </div>
          <md-field label="Full name" value="Suresh Kulkarni" />
          <md-field label="Mobile number" prefix="+91" value="98765 43210" type="tel" />
          <md-field label="Date of birth" value="14 / 08 / 1992" icon="calendar_today" />
          <md-field label="Emergency contact" prefix="+91" value="98230 11223" type="tel" />
        }
        @case ('documents') {
          <div class="flex flex-col gap-3">
            <md-nav-row icon="directions_car" title="Driving licence" text="Valid · Exp: 15 Feb 2027" status="Verified" statusTone="success" link="/application/documents/licence" />
            <md-nav-row icon="badge" title="Personal ID" text="Aadhaar · Front & Back" status="Verified" statusTone="success" link="/application/documents/personal-id" />
            <md-nav-row icon="account_balance" title="Bank proof" text="Passbook · HDFC •••• 4821" status="Verified" statusTone="success" link="/application/documents/bank-proof" />
            <md-nav-row icon="local_police" title="Police verification" text="Expiring in 42 days" status="Renew" statusTone="warning" tone="warning" link="/application/documents/licence-expiry" />
          </div>
        }
        @case ('job-preferences') {
          @for (group of groups; track group.id) {
            <section class="panel flex flex-col gap-2.5 p-4" [attr.aria-labelledby]="group.id">
              <h2 [id]="group.id" class="text-title-md">{{ group.title }}</h2>
              <md-choice-chips size="sm" [label]="group.title" [multi]="true" [options]="group.options" [selected]="group.selected" [addLabel]="group.add" />
            </section>
          }
          <md-switch-row [card]="true" tone="primary" icon="directions_car" title="Available for trips" text="Receive new job alerts" [selected]="true" />
        }
        @case ('earnings') {
          <section class="flex flex-col gap-3 rounded-[16px] border border-primary-container bg-primary-container/40 p-4" style="background: color-mix(in srgb, var(--md-sys-color-primary-container) 45%, transparent)" aria-label="This month">
            <p class="flex items-center justify-between text-body-sm text-on-surface-variant">
              <span>This month · Dec 2026</span>
              <span class="rounded-full bg-surface px-2.5 py-0.5 text-support-md text-on-surface">24 trips</span>
            </p>
            <p class="text-[28px] font-medium leading-9 text-on-primary-container tabular-nums">₹ 28,450</p>
            <p class="flex items-center justify-between text-support-md text-on-primary-container"><span>Paid to UPI: ₹ 27,250</span><span>Pending: ₹ 1,200</span></p>
          </section>
          <section class="flex flex-col gap-3" aria-labelledby="payouts">
            <h2 id="payouts" class="text-label-lg">Recent payouts</h2>
            @for (p of payouts; track p.title) {
              <div class="card flex items-center gap-3 px-4 py-3">
                <span class="badge-icon" [class]="p.paid ? 'tint-success !text-success' : '!bg-warning-container !text-warning'"><md-icon aria-hidden="true">{{ p.icon }}</md-icon></span>
                <span class="flex min-w-0 flex-1 flex-col"><span class="text-title-md">{{ p.title }}</span><span class="text-support text-on-surface-variant">{{ p.text }}</span></span>
                <span class="flex flex-col items-end">
                  <span class="text-title-sm tabular-nums" [class]="p.paid ? 'text-success' : 'text-warning'">{{ p.amount }}</span>
                  <span class="text-support" [class]="p.paid ? 'text-success' : 'text-warning'">{{ p.paid ? 'Paid' : 'Pending' }}</span>
                </span>
              </div>
            }
          </section>
        }
        @case ('bank') {
          <div class="card card-success flex items-center gap-3 px-4 py-3">
            <span class="badge-icon badge-done"><md-icon aria-hidden="true">qr_code_2</md-icon></span>
            <span class="flex flex-1 flex-col"><span class="text-title-md text-on-success-container">suresh&#64;okaxis</span><span class="text-support text-success">UPI · Verified for instant payout</span></span>
            <span class="tint-success rounded-full px-2.5 py-0.5 text-support-md text-on-success-container">Primary</span>
          </div>
          <div class="card flex items-center gap-3 px-4 py-3">
            <span class="badge-icon"><md-icon aria-hidden="true">account_balance</md-icon></span>
            <span class="flex flex-1 flex-col"><span class="text-title-md">HDFC Bank •••• 4821</span><span class="text-support text-on-surface-variant">IFSC: HDFC0001234 · Suresh Kulkarni</span></span>
            <md-icon-button aria-label="Edit bank" href="/application/details/bank"><md-icon aria-hidden="true">edit</md-icon></md-icon-button>
          </div>
          <md-status-message kind="info" icon="info">Trip earnings are sent to your primary UPI or bank account within 24 hours.</md-status-message>
        }
        @case ('notifications') {
          <div class="flex flex-col gap-3">
            <md-switch-row [card]="true" tone="primary" icon="directions_car" title="Trip requests" text="New job alerts near you" [selected]="true" />
            <md-switch-row [card]="true" tone="success" icon="currency_rupee" title="Payout & bank updates" text="When money is sent to UPI" [selected]="true" />
            <md-switch-row [card]="true" tone="warning" icon="warning" title="Document expiry alerts" text="2 months before expiry" [selected]="true" />
            <md-switch-row [card]="true" icon="campaign" title="Tips & offers" text="Driver bonus announcements" />
          </div>
        }
        @case ('terms') {
          @for (t of terms; track t.title) {
            <section class="card flex items-start gap-3 p-4">
              <span class="badge-icon" [class]="t.badge"><md-icon aria-hidden="true">{{ t.icon }}</md-icon></span>
              <div class="flex flex-col gap-1"><h2 class="text-title-md">{{ t.title }}</h2><p class="text-body-sm text-on-surface-variant">{{ t.text }}</p></div>
            </section>
          }
        }
        @case ('privacy') {
          @for (t of privacy; track t.title) {
            <section class="card flex items-start gap-3 p-4">
              <span class="badge-icon" [class]="t.badge"><md-icon aria-hidden="true">{{ t.icon }}</md-icon></span>
              <div class="flex flex-col gap-1"><h2 class="text-title-md">{{ t.title }}</h2><p class="text-body-sm text-on-surface-variant">{{ t.text }}</p></div>
            </section>
          }
          <md-switch-row [card]="true" icon="location_on" title="Location during trips" text="Required for live tracking" [selected]="true" />
          <md-nav-row icon="delete_outline" title="Delete my account" text="Remove profile and saved data" tone="error" />
        }
        @case ('support') {
          <section class="card flex items-center gap-3 px-4 py-3" style="background: color-mix(in srgb, var(--md-sys-color-primary-container) 45%, transparent); border-color: color-mix(in srgb, var(--md-sys-color-primary) 30%, transparent)">
            <span class="badge-icon !bg-surface !text-primary"><md-icon aria-hidden="true">support_agent</md-icon></span>
            <span class="flex flex-col"><span class="text-title-md text-on-primary-container">24×7 Driver Helpline</span><span class="text-support text-on-surface-variant">We reply in under 5 minutes</span></span>
          </section>
          <div class="flex flex-col gap-3">
            <md-nav-row icon="call" badge="success" title="Call support" text="1800-123-4567 (Toll-free)" />
            <md-nav-row icon="report_problem" title="Report a trip or payout issue" text="Missing fare, toll, or KYC help" />
            <md-nav-row icon="help_outline" title="Common questions (FAQ)" text="KYC, documents & payouts" />
          </div>
        }
      }
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" [href]="meta().link">{{ meta().cta }}</md-filled-button>
    </md-app-screen>
  `,
})
export class AccountSettings {
  readonly page = input<SettingsPage>('personal-details');
  protected readonly meta = computed(() => PAGES[this.page()]);

  protected readonly groups = [
    { id: 'trip', title: 'Trip types', options: ['Daily trips', 'Outstation', 'Monthly family'], selected: ['Daily trips', 'Outstation'], add: '' },
    { id: 'veh', title: 'Vehicles you drive', options: ['Car (Manual & Auto)', 'SUV / MUV', 'Light commercial'], selected: ['Car (Manual & Auto)'], add: '' },
    { id: 'st', title: 'Preferred states', options: ['Maharashtra', 'Goa'], selected: ['Maharashtra', 'Goa'], add: 'Add state' },
  ];
  protected readonly payouts = [
    { icon: 'arrow_downward', title: 'Pune → Lonavala trip', text: '27 Dec · UPI suresh@okaxis', amount: '+₹ 1,850', paid: true },
    { icon: 'schedule', title: 'Full-day city duty', text: '28 Dec · Settling tonight', amount: '₹ 1,200', paid: false },
    { icon: 'arrow_downward', title: 'Mumbai Airport drop', text: '25 Dec · UPI suresh@okaxis', amount: '+₹ 2,400', paid: true },
  ];
  protected readonly terms = [
    { icon: 'gavel', badge: '!bg-primary-container !text-on-primary-container', title: '1. Driver rules & safety', text: 'Keep a valid licence, follow traffic rules, and stay polite with customers on every trip.' },
    { icon: 'payments', badge: '', title: '2. Application fee rule', text: 'The ₹ 500 onboarding fee covers KYC and police check. It is not refunded if KYC fails.' },
    { icon: 'schedule', badge: '', title: '3. Trip payouts & cancellations', text: 'Payouts reach your UPI or bank within 24 hours. Avoid cancelling after accepting a trip.' },
  ];
  protected readonly privacy = [
    { icon: 'shield', badge: '!bg-primary-container !text-on-primary-container', title: 'Your documents stay safe', text: 'Aadhaar, licence, and bank details are encrypted and used only for KYC and payouts.' },
    { icon: 'visibility', badge: '', title: 'What customers see', text: 'Customers only see your first name, photo, rating, and live location during an active trip.' },
  ];
}
