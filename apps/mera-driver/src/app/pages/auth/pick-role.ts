import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RoleCard } from '../../shared/role-card';
import { ScreenHeader } from '../../shared/screen-header';

/** Shown after sign in when the account holds both roles. */
@Component({
  selector: 'md-pick-role',
  imports: [ScreenHeader, RoleCard],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <md-screen-header />
    <section aria-labelledby="pick-role-title" class="flex flex-1 flex-col gap-7 px-4 pb-6">
      <div class="flex flex-col gap-2">
        <h1 id="pick-role-title" class="text-title-lg">Welcome back!</h1>
        <p class="text-body text-on-surface-variant">You have both accounts. Open as:</p>
      </div>
      <div class="flex flex-col gap-6">
        <md-role-card heading="Book a Driver" text="Hire a driver for your vehicle" icon="directions_car" link="/screens" [selected]="true" />
        <md-role-card heading="Drive & Earn" text="Get driving jobs and earn money" icon="wheel" link="/driver/welcome" />
      </div>
      <p class="flex items-center gap-2 text-body-md text-on-surface-variant">
        <md-icon class="[--md-icon-size:20px]" aria-hidden="true">swap_horiz</md-icon>
        You can switch anytime in Account.
      </p>
    </section>
  `,
})
export class PickRole {}
