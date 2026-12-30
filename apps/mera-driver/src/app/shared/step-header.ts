import { Component, input } from '@angular/core';

/** Application progress from the design: 14px step label, 12px tag, 4px bar, 13px help. Desktop uses the step rail instead. */
@Component({
  selector: 'md-step-header',
  template: `
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2 lg:hidden">
        <p class="text-label-lg text-on-surface-variant">{{ label() }}</p>
        @if (tag()) {
          <p class="text-support text-on-surface-variant">{{ tag() }}</p>
        }
      </div>
      <div class="h-1 w-full overflow-hidden rounded-full bg-surface-container-highest lg:hidden" role="progressbar" [attr.aria-valuenow]="progress() * 100" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="label()">
        <div class="h-full rounded-full bg-primary" [style.width.%]="progress() * 100"></div>
      </div>
      @if (tag()) {
        <p class="hidden text-label-lg text-on-surface-variant lg:block">{{ tag() }}</p>
      }
      @if (help()) {
        <p class="text-body-sm text-on-surface-variant">{{ help() }}</p>
      }
    </div>
  `,
})
export class StepHeader {
  readonly label = input.required<string>();
  readonly progress = input.required<number>();
  readonly tag = input('');
  readonly help = input('');
}
