import { Component, CUSTOM_ELEMENTS_SCHEMA, input, linkedSignal } from '@angular/core';

/**
 * Choice chips from the design: 8px radius, check on the picked ones, grey outline on the rest.
 * `size` md is 36px / 13px (forms), sm is 32px / 12px (grouped panels). `multi` allows several picks.
 * The pick is kept in memory only.
 */
@Component({
  selector: 'md-choice-chips',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div role="group" [attr.aria-label]="label()" class="flex flex-wrap gap-2">
      @for (option of options(); track option) {
        <button
          type="button"
          [attr.aria-pressed]="chosen().includes(option)"
          (click)="toggle(option)"
          class="inline-flex items-center rounded-lg font-medium"
          [class]="chipClass(chosen().includes(option))"
        >
          @if (chosen().includes(option)) { <md-icon class="[--md-icon-size:18px]" aria-hidden="true">check</md-icon> }
          {{ option }}
        </button>
      }
      @if (addLabel()) {
        <button type="button" class="inline-flex items-center gap-1.5 rounded-lg border border-outline bg-surface font-medium text-on-surface-variant" [class]="size() === 'sm' ? 'h-8 px-3 text-support-md' : 'h-9 px-3.5 text-body-sm'">
          <md-icon class="[--md-icon-size:18px]" aria-hidden="true">add</md-icon>{{ addLabel() }}
        </button>
      }
    </div>
  `,
})
export class ChoiceChips {
  readonly label = input.required<string>();
  readonly options = input.required<string[]>();
  readonly selected = input<string[]>([]);
  readonly multi = input(false);
  readonly addLabel = input('');
  readonly size = input<'md' | 'sm'>('md');
  protected readonly chosen = linkedSignal(() => this.selected());

  protected chipClass(on: boolean): string {
    const box = this.size() === 'sm' ? 'h-8 gap-1.5 px-3 text-support-md' : 'h-9 gap-1.5 px-3.5 text-body-sm';
    return `${box} ${on ? 'bg-secondary-container text-on-secondary-container' : 'border border-outline text-on-surface-variant bg-surface'}`;
  }

  protected toggle(option: string): void {
    const now = this.chosen();
    if (this.multi()) this.chosen.set(now.includes(option) ? now.filter((o) => o !== option) : [...now, option]);
    else this.chosen.set([option]);
  }
}
