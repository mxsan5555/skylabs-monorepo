import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';

export type StatusTone = 'success' | 'error' | 'warning' | 'info';

const TONES: Record<StatusTone, { box: string; icon: string; role: 'status' | 'alert' }> = {
  success: { box: 'bg-success-container text-on-success-container', icon: 'text-success', role: 'status' },
  error: { box: 'bg-error-container text-on-error-container', icon: 'text-error', role: 'alert' },
  warning: { box: 'bg-warning-container text-on-warning-container', icon: 'text-warning', role: 'status' },
  info: { box: 'card text-on-surface-variant !rounded-[12px] !text-body-sm', icon: 'text-primary', role: 'status' },
};

/** Inline outcome message on its container role: success, error, warning, or a bordered info note. */
@Component({
  selector: 'md-status-message',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div [attr.role]="tone().role" class="flex w-full items-center gap-2.5 rounded-[12px] px-3 py-2.5 text-label-lg" [class]="tone().box">
      <md-icon class="shrink-0 [--md-icon-size:20px]" [class]="tone().icon" aria-hidden="true">{{ icon() }}</md-icon>
      <span class="font-normal"><ng-content /></span>
    </div>
  `,
})
export class StatusMessage {
  readonly kind = input.required<StatusTone>();
  readonly icon = input.required<string>();
  protected readonly tone = computed(() => TONES[this.kind()]);
}
