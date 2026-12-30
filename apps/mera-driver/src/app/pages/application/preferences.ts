import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AppScreen } from '../../shared/app-screen';
import { ChoiceChips } from '../../shared/choice-chips';
import { StepHeader } from '../../shared/step-header';
import { SwitchRow } from '../../shared/switch-row';

/** Application step 3 of 4: job preferences, one panel per group. */
@Component({
  selector: 'md-application-preferences',
  imports: [AppScreen, StepHeader, ChoiceChips, SwitchRow],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-app-screen title="Job preferences" action="Save draft" [step]="3">
      <md-step-header label="Step 3 of 4: Preferences" [progress]="0.75" />
      <div class="flex flex-col gap-4">
        <md-switch-row title="I can start a job right away" [selected]="true" />
        @for (group of groups; track group.id) {
          <section class="panel flex flex-col gap-2.5 p-4" [attr.aria-labelledby]="group.id">
            <h2 [id]="group.id" class="text-title-md">{{ group.title }}</h2>
            <md-choice-chips size="sm" [label]="group.title" [multi]="true" [options]="group.options" [selected]="group.selected" [addLabel]="group.add" />
          </section>
        }
      </div>
      <md-filled-button actions class="w-full sm:w-auto sm:min-w-40" href="/application/submit">Next: Fee</md-filled-button>
    </md-app-screen>
  `,
})
export class ApplicationPreferences {
  protected readonly groups = [
    { id: 'shift', title: 'Shift', options: ['Morning', 'Day', 'Evening', 'Night'], selected: ['Morning', 'Day'], add: '' },
    { id: 'length', title: 'Job length', options: ['Hourly', 'Daily', 'Monthly'], selected: ['Hourly', 'Daily'], add: '' },
    { id: 'way', title: 'Trip way', options: ['One way', 'Round trip', 'Outstation'], selected: ['One way', 'Round trip'], add: '' },
    { id: 'vehicle', title: 'Vehicle', options: ['Two wheeler', 'Three wheeler', 'Car', 'Light commercial', 'Truck', 'Other'], selected: ['Car'], add: '' },
    { id: 'states', title: 'States', options: ['Maharashtra', 'Goa'], selected: ['Maharashtra', 'Goa'], add: 'Add state' },
  ];
}
