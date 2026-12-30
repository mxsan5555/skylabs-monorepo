import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { NavRow, type RowStatusTone } from '../../shared/nav-row';
import { StepHeader } from '../../shared/step-header';

interface Section {
  icon: string;
  title: string;
  text: string;
  status: string;
  tone: RowStatusTone;
  link: string;
}

/** Application step 1 of 4: the six detail sections. Next unlocks when the four required ones are done. */
@Component({
  selector: 'md-details-hub',
  imports: [AppScreen, StepHeader, NavRow],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Your details" action="Save draft" [step]="1">
      <md-step-header label="Step 1 of 4: Details" tag="1 of 4 required done" [progress]="0.25" help="Finish all 4 required sections to unlock Next." />
      <div class="flex flex-col gap-3">
        @for (s of sections; track s.title) {
          <md-nav-row [icon]="s.icon" [title]="s.title" [text]="s.text" [status]="s.status" [statusTone]="s.tone" [link]="s.link" />
        }
      </div>
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" disabled>Next: Documents</md-filled-button>
    </md-app-screen>
  `,
})
export class DetailsHub {
  protected readonly sections: Section[] = [
    { icon: 'person', title: 'Personal', text: 'Photo, name & emergency contact', status: 'Done', tone: 'success', link: '/application/details/personal' },
    { icon: 'location_on', title: 'Address', text: 'Current city, area & PIN code', status: 'Required', tone: 'error', link: '/application/details/address' },
    { icon: 'favorite', title: 'Health', text: 'Blood group & fitness check', status: 'Required', tone: 'error', link: '/application/details/health' },
    { icon: 'account_balance', title: 'Bank or UPI', text: 'UPI ID or bank passbook', status: 'Required', tone: 'error', link: '/application/details/bank' },
    { icon: 'school', title: 'Education', text: 'Schooling & languages spoken', status: 'Optional', tone: 'neutral', link: '/application/details/education' },
    { icon: 'work', title: 'Employment', text: 'Past driving jobs & experience', status: 'Optional', tone: 'neutral', link: '/application/details/employment' },
  ];
}
