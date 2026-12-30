import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { ChoiceChips } from '../../shared/choice-chips';
import { Field } from '../../shared/field';
import { StatusMessage } from '../../shared/status-message';
import { StepHeader } from '../../shared/step-header';

export type DocumentKind = 'licence' | 'personal-id' | 'bank-proof' | 'licence-expiry' | 'edit';

interface UploadedFile {
  icon: string;
  name: string;
  text: string;
}

const TITLES: Record<DocumentKind, { title: string; cta: string; meta: string; action: string }> = {
  licence: { title: 'Driving licence', cta: 'Save and continue', meta: 'Required', action: '' },
  'personal-id': { title: 'Personal ID', cta: 'Save and continue', meta: 'Required', action: '' },
  'bank-proof': { title: 'Bank proof', cta: 'Save and continue', meta: 'Required', action: '' },
  'licence-expiry': { title: 'Driving licence', cta: 'Save and continue', meta: '', action: 'Save draft' },
  edit: { title: 'Edit document', cta: 'Save changes', meta: '', action: 'Delete' },
};

/** Step 2 document screens: licence, personal ID, bank proof, expiry alert, view or edit. */
@Component({
  selector: 'md-document-form',
  imports: [AppScreen, StepHeader, Field, ChoiceChips, StatusMessage],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen [title]="meta().title" [meta]="meta().meta" metaTone="info" [action]="meta().action" nav="driver" [step]="2">
      @if (kind() !== 'edit') {
        <md-step-header label="Step 2 of 4: Documents" [progress]="0.5" />
      }

      @switch (kind()) {
        @case ('licence') {
          <md-field label="Expiry date" value="15 / 02 / 2027" icon="calendar_today" helper="Check the back of your license for the expiry date" [required]="true" />
          <section class="flex flex-col gap-3" aria-labelledby="upload">
            <h2 id="upload" class="text-label-lg">Upload Front & Back <span class="text-error">*</span></h2>
            <div class="card card-success flex items-center gap-3 px-4 py-3">
              <md-icon class="text-success" aria-hidden="true">check_circle</md-icon>
              <span class="flex flex-1 flex-col"><span class="text-title-md text-on-success-container">Front photo</span><span class="text-support text-success">DL_front.jpg · 1.4 MB</span></span>
              <md-icon-button aria-label="Edit document" href="/application/documents/edit"><md-icon aria-hidden="true">edit</md-icon></md-icon-button>
              <md-icon-button aria-label="Delete document"><md-icon aria-hidden="true">delete</md-icon></md-icon-button>
            </div>
            <div class="flex flex-col items-center gap-2 rounded-[16px] border border-dashed border-outline p-5 text-center">
              <md-icon class="text-primary" aria-hidden="true">photo_camera</md-icon>
              <p class="text-title-sm">Tap to add Back photo</p>
              <p class="text-support text-on-surface-variant">Take a clear photo of the back side</p>
              <div class="flex gap-2">
                <md-filled-tonal-button><md-icon slot="icon" aria-hidden="true">photo_camera</md-icon>Camera</md-filled-tonal-button>
                <md-outlined-button><md-icon slot="icon" aria-hidden="true">folder_open</md-icon>File</md-outlined-button>
              </div>
            </div>
          </section>
        }
        @case ('personal-id') {
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="which">
            <h2 id="which" class="text-label-lg">Which ID do you want to add? <span class="text-error">*</span></h2>
            <md-choice-chips label="ID type" [options]="['Aadhaar card', 'PAN card', 'Voter ID']" [selected]="['Aadhaar card']" />
          </section>
          <section class="flex flex-col gap-3" aria-labelledby="photos">
            <h2 id="photos" class="text-label-lg">Front & Back Photos <span class="text-error">*</span></h2>
            @for (file of idFiles; track file.name) {
              <div class="card flex items-center gap-3 px-4 py-3">
                <span class="badge-icon"><md-icon aria-hidden="true">{{ file.icon }}</md-icon></span>
                <span class="flex flex-1 flex-col"><span class="text-title-md">{{ file.name }}</span><span class="text-support text-on-surface-variant">{{ file.text }}</span></span>
                <md-icon-button aria-label="View document"><md-icon aria-hidden="true">visibility</md-icon></md-icon-button>
                <md-icon-button aria-label="Edit document" href="/application/documents/edit"><md-icon aria-hidden="true">edit</md-icon></md-icon-button>
                <md-icon-button aria-label="Delete document"><md-icon aria-hidden="true">delete</md-icon></md-icon-button>
              </div>
            }
            <md-status-message kind="success" icon="check_circle">Both sides uploaded</md-status-message>
          </section>
        }
        @case ('bank-proof') {
          <section class="card flex flex-col gap-2.5 p-4" aria-labelledby="choose">
            <h2 id="choose" class="text-label-lg">Choose document <span class="text-error">*</span></h2>
            <md-choice-chips label="Document" [options]="['Bank passbook', 'Cancelled cheque']" [selected]="['Bank passbook']" />
            <p class="flex items-center gap-2 text-support text-on-surface-variant"><md-icon class="text-primary [--md-icon-size:18px]" aria-hidden="true">description</md-icon>Make sure your name and account number are clear.</p>
          </section>
          <section class="flex flex-col gap-3" aria-labelledby="addphoto">
            <h2 id="addphoto" class="text-label-lg">Add photo or file <span class="text-error">*</span></h2>
            <div class="grid grid-cols-2 gap-3">
              <md-filled-tonal-button><md-icon slot="icon" aria-hidden="true">photo_camera</md-icon>Take photo</md-filled-tonal-button>
              <md-outlined-button><md-icon slot="icon" aria-hidden="true">upload</md-icon>Upload file</md-outlined-button>
            </div>
            <p class="text-support text-on-surface-variant">1 photo needed (max 5 MB)</p>
          </section>
        }
        @case ('licence-expiry') {
          <md-status-message kind="warning" icon="warning">
            <strong class="block font-medium">Expires in less than 2 months</strong>
            Your licence expires in 42 days (08 Feb 2027). Please renew soon.
          </md-status-message>
          <md-field label="Expiry date" value="08 / 02 / 2027" icon="calendar_today" helper="Expires in 42 days" [required]="true" />
          <section class="flex flex-col gap-3" aria-labelledby="two">
            <h2 id="two" class="flex justify-between text-label-lg">Front & Back Photos <span class="text-support text-on-surface-variant">2 of 2</span></h2>
            @for (file of expiryFiles; track file.name) {
              <div class="card flex items-center gap-3 px-4 py-3">
                <span class="badge-icon"><md-icon aria-hidden="true">{{ file.icon }}</md-icon></span>
                <span class="flex flex-1 flex-col"><span class="text-title-md">{{ file.name }}</span><span class="text-support text-warning">{{ file.text }}</span></span>
                <md-icon-button aria-label="View document"><md-icon aria-hidden="true">visibility</md-icon></md-icon-button>
                <md-icon-button aria-label="Edit document" href="/application/documents/edit"><md-icon aria-hidden="true">edit</md-icon></md-icon-button>
                <md-icon-button aria-label="Delete document"><md-icon aria-hidden="true">delete</md-icon></md-icon-button>
              </div>
            }
            <md-status-message kind="info" icon="info">Both photos added. Delete one to replace.</md-status-message>
          </section>
        }
        @case ('edit') {
          <div class="card flex items-center gap-3 px-4 py-3">
            <span class="badge-icon"><md-icon aria-hidden="true">badge</md-icon></span>
            <span class="flex flex-1 flex-col"><span class="text-title-md">DL_front.jpg</span><span class="text-support text-on-surface-variant">1.4 MB · Uploaded</span></span>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <md-filled-tonal-button><md-icon slot="icon" aria-hidden="true">photo_camera</md-icon>Retake</md-filled-tonal-button>
            <md-outlined-button><md-icon slot="icon" aria-hidden="true">upload_file</md-icon>Replace</md-outlined-button>
          </div>
          <md-field label="Document name" value="Driving licence (Front)" [required]="true" />
          <md-field label="Expiry date" value="15 / 02 / 2027" icon="calendar_today" [required]="true" />
        }
      }

      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" [disabled]="kind() === 'bank-proof'" href="/application/documents">{{ meta().cta }}</md-filled-button>
    </md-app-screen>
  `,
})
export class DocumentForm {
  readonly kind = input<DocumentKind>('licence');
  protected readonly meta = computed(() => TITLES[this.kind()]);
  protected readonly idFiles: UploadedFile[] = [
    { icon: 'badge', name: 'Aadhaar Front', text: 'Uploaded · 1.2 MB' },
    { icon: 'credit_card', name: 'Aadhaar Back', text: 'Uploaded · 1.1 MB' },
  ];
  protected readonly expiryFiles: UploadedFile[] = [
    { icon: 'badge', name: 'DL Front', text: 'Expires in 42 days' },
    { icon: 'qr_code_2', name: 'DL Back', text: 'Expires in 42 days' },
  ];
}
