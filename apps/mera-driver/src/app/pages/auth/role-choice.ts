import { Component, CUSTOM_ELEMENTS_SCHEMA, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LanguageSheet } from '../../shared/language-sheet';
import { RoleCard } from '../../shared/role-card';

/** Entry screen: choose customer or driver. `sheet` opens the language picker (review route). */
@Component({
  selector: 'md-role-choice',
  imports: [RouterLink, RoleCard, LanguageSheet],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <section aria-labelledby="role-title" class="flex flex-1 flex-col justify-between gap-6 p-4">
      <div class="flex flex-col pt-8 lg:pt-0">
        <img src="images/logo-mark.png" alt="" width="64" height="64" class="mx-auto mb-8 size-16 object-contain sm:hidden" />
        <div class="mb-8 flex flex-col gap-2 text-center">
          <h1 id="role-title" class="text-title-lg">Welcome to MeraDriver</h1>
          <p class="text-body text-on-surface-variant">How will you use MeraDriver?</p>
        </div>
        <div class="flex flex-col gap-6">
          <md-role-card heading="Book a Driver" text="Hire a driver for your vehicle" icon="directions_car" link="/auth/register/customer" [selected]="true" />
          <md-role-card heading="Drive & Earn" text="Get driving jobs and earn money" icon="wheel" link="/auth/register/driver" />
          <p class="flex min-h-touch-target items-center justify-center gap-1 text-body-md text-on-surface-variant">
            Already have an account?
            <a routerLink="/auth/sign-in" class="inline-flex min-h-touch-target items-center px-2 font-medium text-primary underline">Sign in</a>
          </p>
        </div>
      </div>
      <div class="flex justify-center">
        <button
          type="button"
          (click)="languageOpen.set(true)"
          aria-haspopup="dialog"
          class="inline-flex min-h-12 items-center gap-2 rounded-full border border-outline-variant bg-surface-container px-5 text-label-lg text-on-surface-variant hover:bg-surface-container-high"
        >
          <md-icon class="[--md-icon-size:20px]" aria-hidden="true">language</md-icon>
          English
          <md-icon class="[--md-icon-size:20px]" aria-hidden="true">keyboard_arrow_down</md-icon>
        </button>
      </div>
    </section>
    <md-language-sheet [(open)]="languageOpen" />
  `,
})
export class RoleChoice {
  readonly sheet = input(false);
  protected readonly languageOpen = linkedSignal(() => this.sheet());
}
