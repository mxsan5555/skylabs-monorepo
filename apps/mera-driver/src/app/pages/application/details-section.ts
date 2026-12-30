import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { ChoiceChips } from '../../shared/choice-chips';
import { Field } from '../../shared/field';
import { StatusMessage } from '../../shared/status-message';
import { StepHeader } from '../../shared/step-header';
import { SwitchRow } from '../../shared/switch-row';

export type DetailsSection =
  | 'personal'
  | 'personal-error'
  | 'address'
  | 'health'
  | 'bank'
  | 'education'
  | 'add-language'
  | 'employment'
  | 'add-job';

const META: Record<DetailsSection, { title: string; cta: string; tag: string; help: string }> = {
  personal: { title: 'Personal', cta: 'Save and continue', tag: '* Required', help: 'Enter your name just like on your driving licence.' },
  'personal-error': { title: 'Personal', cta: 'Save and continue', tag: '', help: '' },
  address: { title: 'Address', cta: 'Save and continue', tag: '* Required', help: 'Where do you live right now? We find jobs near here.' },
  health: { title: 'Health', cta: 'Save and continue', tag: '* Required', help: 'Simple health check for safe driving.' },
  bank: { title: 'Bank or UPI', cta: 'Save and continue', tag: 'Fill UPI or Bank', help: '' },
  education: { title: 'Education', cta: 'Save and continue', tag: 'Optional', help: 'You can skip this. Knowing your languages helps match better trips.' },
  'add-language': { title: 'Add language', cta: 'Done', tag: '', help: '' },
  employment: { title: 'Employment', cta: 'Save and continue', tag: 'Optional', help: 'Add where you worked before. You can add more than one job.' },
  'add-job': { title: 'Add job', cta: 'Save job', tag: '', help: '' },
};

/** The step 1 sub-screens. One component, one template block per section, chosen by route data. */
@Component({
  selector: 'md-details-section',
  imports: [AppScreen, StepHeader, Field, ChoiceChips, SwitchRow, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen [title]="meta().title" action="Save draft" [step]="1">
      @if (meta().tag) {
        <md-step-header label="Step 1 of 4: Details" [tag]="meta().tag" [progress]="0.25" [help]="meta().help" />
      }

      @switch (section()) {
        @case ('personal') {
          <div class="card flex items-center gap-3 p-4">
            <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <md-icon aria-hidden="true">photo_camera</md-icon>
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-label-lg">Your photo <span class="text-error">*</span></p>
              <p class="text-support text-on-surface-variant">Customers see this when you take a trip</p>
            </div>
            <md-filled-tonal-button>Add</md-filled-tonal-button>
          </div>
          <md-field label="Your full name" placeholder="e.g. Suresh Kulkarni" [required]="true" />
          <md-field label="Date of birth" placeholder="Day / Month / Year" icon="calendar_today" [required]="true" inputmode="numeric" />
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="gender">
            <h2 id="gender" class="text-label-lg">Gender <span class="text-error">*</span></h2>
            <md-choice-chips label="Gender" [options]="['Male', 'Female', 'Other']" [selected]="['Male']" />
          </section>
          <md-field label="Family or friend's phone" prefix="+91" placeholder="98765 43210" type="tel" helper="We call this number only in an emergency" [required]="true" />
        }
        @case ('personal-error') {
          <md-status-message kind="error" icon="error">
            <strong class="block font-medium">Please fill 2 required fields</strong>
            Fill the red boxes below before you continue.
          </md-status-message>
          <md-field label="Your full name" placeholder="e.g. Suresh Kulkarni" error="Please enter your full name" [required]="true" />
          <md-field label="Date of birth" value="14 / 08 / 1992" icon="calendar_today" [required]="true" />
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="gender2">
            <h2 id="gender2" class="text-label-lg">Gender <span class="text-error">*</span></h2>
            <md-choice-chips label="Gender" [options]="['Male', 'Female', 'Other']" [selected]="['Male']" />
          </section>
          <md-field label="Family or friend's phone" prefix="+91" placeholder="98765 43210" type="tel" error="Enter a 10-digit phone number" [required]="true" />
        }
        @case ('address') {
          <md-field label="House / Flat / Room no." placeholder="e.g. Room 4, Sai Chawl" [required]="true" />
          <md-field label="Road / Area / Nearby place" placeholder="e.g. Kothrud, near bus stand" [required]="true" />
          <div class="grid grid-cols-2 gap-3">
            <md-field label="City" placeholder="Pune" [required]="true" />
            <md-field label="PIN code" placeholder="411038" inputmode="numeric" [required]="true" />
          </div>
          <md-field label="State" value="Maharashtra" [options]="states" [required]="true" />
          <label class="card flex items-center gap-3 px-4 py-3 text-body-md">
            <md-checkbox touch-target="wrapper" checked></md-checkbox>My home village address is the same
          </label>
        }
        @case ('health') {
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="blood">
            <h2 id="blood" class="text-label-lg">Blood group <span class="text-error">*</span></h2>
            <md-choice-chips size="sm" label="Blood group" [options]="['A+', 'B+', 'O+', 'AB+', 'Other']" [selected]="['B+']" />
          </section>
          <md-switch-row [card]="true" icon="visibility" title="Do you wear glasses?" text="Optional · While driving" />
          <md-switch-row [card]="true" icon="medical_services" title="Any health problem?" text="Optional · Like eyesight or fits" />
          <label class="card flex items-center gap-3 px-4 py-3 text-body-md">
            <md-checkbox touch-target="wrapper" checked></md-checkbox>I am fit and healthy to drive safely <span class="text-error">*</span>
          </label>
        }
        @case ('bank') {
          <div class="card flex items-center gap-3 p-4">
            <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-container text-on-primary-container">
              <md-icon aria-hidden="true">account_balance</md-icon>
            </span>
            <p class="text-body-sm text-on-surface-variant">Your trip money goes straight to this UPI or bank account.</p>
          </div>
          <md-field label="UPI ID (GPay, PhonePe, Paytm)" placeholder="e.g. suresh@okaxis" />
          <md-text-button class="self-start">Check or enter bank passbook details</md-text-button>
          <md-field label="Name on bank passbook" placeholder="e.g. Suresh Kulkarni" />
          <md-field label="Bank account number" placeholder="Enter account number" inputmode="numeric" />
          <md-field label="IFSC code (on passbook)" placeholder="e.g. HDFC0001234" />
        }
        @case ('education') {
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="school">
            <h2 id="school" class="text-label-lg">Schooling (Optional)</h2>
            <md-choice-chips label="Schooling" [options]="['No schooling', 'Up to 8th', '10th Pass', '12th Pass', 'College']" [selected]="['12th Pass']" />
          </section>
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="langs">
            <h2 id="langs" class="text-label-lg">Languages you speak (Optional)</h2>
            <md-choice-chips label="Languages" [multi]="true" [options]="['English', 'हिन्दी (Hindi)', 'मराठी (Marathi)', 'ಕನ್ನಡ (Kannada)']" [selected]="['English', 'हिन्दी (Hindi)', 'मराठी (Marathi)']" addLabel="Add" />
          </section>
        }
        @case ('add-language') {
          <p class="text-body-sm text-on-surface-variant">Pick all languages you can speak with customers.</p>
          <md-field label="Search language" placeholder="Search language" icon="search" />
          <div class="panel divide-y divide-outline-variant overflow-hidden">
            @for (lang of moreLanguages; track lang; let first = $first) {
              <label class="flex min-h-12 cursor-pointer items-center justify-between px-4 py-2 text-body">
                {{ lang }}<md-checkbox touch-target="wrapper" [checked]="first"></md-checkbox>
              </label>
            }
          </div>
        }
        @case ('employment') {
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="years">
            <h2 id="years" class="text-label-lg">Total years driving</h2>
            <md-choice-chips label="Total years driving" [options]="['Under 1 yr', '1–3 yrs', '3–5 yrs', '5+ yrs']" [selected]="['3–5 yrs']" />
          </section>
          <section class="flex flex-col gap-3" aria-labelledby="worked">
            <h2 id="worked" class="text-label-lg">Where you worked</h2>
            @for (job of jobs; track job.name) {
              <div class="card flex items-center gap-3 px-4 py-3">
                <span class="badge-icon"><md-icon aria-hidden="true">{{ job.icon }}</md-icon></span>
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="text-title-md">{{ job.name }}</span>
                  <span class="text-support text-on-surface-variant">{{ job.text }}</span>
                </span>
                <md-icon-button aria-label="Edit job" href="/application/details/add-job"><md-icon aria-hidden="true">edit</md-icon></md-icon-button>
              </div>
            }
            <md-outlined-button href="/application/details/add-job">
              <md-icon slot="icon" aria-hidden="true">add</md-icon>Add another job
            </md-outlined-button>
          </section>
        }
        @case ('add-job') {
          <p class="text-body-sm text-on-surface-variant">Tell us about a family, owner, or company you drove for.</p>
          <md-field label="Person or company name" placeholder="e.g. Ramesh Sharma or City Cab" />
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="kind">
            <h2 id="kind" class="text-label-lg">Type of driving</h2>
            <md-choice-chips label="Type of driving" [options]="['Family driver', 'Cab / Taxi', 'Delivery / Van', 'Company car']" [selected]="['Family driver']" />
          </section>
          <md-field label="City or area" placeholder="e.g. Kothrud, Pune" />
          <div class="grid grid-cols-2 gap-3">
            <md-field label="From year" value="2022" [options]="years" />
            <md-field label="To year" value="2025" [options]="years" />
          </div>
          <label class="flex min-h-touch-target items-center gap-3 text-body-md">
            <md-checkbox touch-target="wrapper"></md-checkbox>I still work here
          </label>
          <md-field label="Owner or manager phone (Optional)" prefix="+91" placeholder="98765 43210" type="tel" helper="Helps verify your experience faster" />
        }
      }

      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" href="/application/details">{{ meta().cta }}</md-filled-button>
    </md-app-screen>
  `,
})
export class DetailsSectionPage {
  readonly section = input<DetailsSection>('personal');
  protected readonly meta = computed(() => META[this.section()]);
  protected readonly states = ['Maharashtra', 'Goa', 'Karnataka', 'Gujarat', 'Madhya Pradesh'];
  protected readonly moreLanguages = ['தமிழ் (Tamil)', 'తెలుగు (Telugu)', 'ગુજરાતી (Gujarati)', 'বাংলা (Bengali)', 'ਪੰਜਾਬੀ (Punjabi)', 'മലയാളം (Malayalam)'];
  protected readonly years = ['2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025'];
  protected readonly jobs = [
    { icon: 'directions_car', name: 'Ramesh Sharma', text: 'Family driver · Pune · 2022–2025' },
    { icon: 'local_taxi', name: 'City Cab Fleet', text: 'Cab / Taxi · Pune · 2020–2022' },
  ];
}
