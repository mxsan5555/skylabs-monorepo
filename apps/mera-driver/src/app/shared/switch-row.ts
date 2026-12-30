import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input, linkedSignal } from '@angular/core';

const BADGE = {
  neutral: '',
  primary: '!bg-primary-container !text-on-primary-container',
  success: 'tint-success !text-success',
  warning: '!bg-warning-container !text-warning',
} as const;

/** Setting with a switch inside a panel: optional icon badge, 16px title, 12px supporting text. */
@Component({
  selector: 'md-switch-row',
  host: { class: 'block' },
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <label class="flex cursor-pointer items-center justify-between gap-3 px-4 py-3" [class]="card() ? 'card min-h-[68px]' : 'panel'">
      <span class="flex min-w-0 items-center gap-3">
        @if (icon()) {
          <span class="badge-icon" [class]="badge()"><md-icon aria-hidden="true">{{ icon() }}</md-icon></span>
        }
        <span class="flex min-w-0 flex-col">
          <span [class]="text() ? 'text-title-md' : 'text-body'">{{ title() }}</span>
          @if (text()) {
            <span class="text-support text-on-surface-variant">{{ text() }}</span>
          }
        </span>
      </span>
      <md-switch icons show-only-selected-icon [attr.aria-label]="title()" [selected]="on()" (change)="on.set(!on())"></md-switch>
    </label>
  `,
})
export class SwitchRow {
  readonly title = input.required<string>();
  readonly text = input('');
  readonly icon = input('');
  readonly selected = input(false);
  /** Bordered card instead of the grouped panel. */
  readonly card = input(false);
  readonly tone = input<keyof typeof BADGE>('neutral');
  protected readonly badge = computed(() => BADGE[this.tone()]);
  protected readonly on = linkedSignal(() => this.selected());
}
