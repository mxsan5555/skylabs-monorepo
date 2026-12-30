import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { NavRow } from '../../shared/nav-row';
import { StatusMessage } from '../../shared/status-message';
import { StepHeader } from '../../shared/step-header';

/** Application step 2 of 4: documents checklist. */
@Component({
  selector: 'md-documents-hub',
  imports: [AppScreen, StepHeader, NavRow, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Documents" action="Save draft" [step]="2">
      <md-step-header label="Step 2 of 4: Documents" tag="1 of 4 required done" [progress]="0.5" help="Upload 4 required documents to continue." />
      <div class="flex flex-col gap-3">
        <md-nav-row icon="directions_car" title="Driving licence" text="1 file · Exp: 15 Feb 2027" status="Done" statusTone="success" link="/application/documents/licence" />
        <md-nav-row icon="badge" title="Personal ID" text="Aadhaar, PAN, or Voter ID" status="Required" statusTone="error" link="/application/documents/personal-id" />
        <md-nav-row icon="account_balance" title="Bank proof" text="Passbook or cancelled cheque" status="Required" statusTone="error" link="/application/documents/bank-proof" />
        <md-nav-row icon="local_police" title="Police verification" text="Police clearance certificate" status="Required" statusTone="error" link="/application/documents/licence-expiry" />
      </div>
      <md-status-message kind="info" icon="info">Take a clear photo with your camera or upload from your phone.</md-status-message>
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" disabled>Next: Preferences</md-filled-button>
    </md-app-screen>
  `,
})
export class DocumentsHub {}
