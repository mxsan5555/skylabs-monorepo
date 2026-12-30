import { Component, CUSTOM_ELEMENTS_SCHEMA, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export type RowTone = 'default' | 'warning' | 'error';
export type RowStatusTone = 'neutral' | 'success' | 'warning' | 'error';

const CARD: Record<string, string> = {
  success: 'card-success',
  warning: 'card-warning',
  error: 'card-error',
  default: '',
};
const STATUS: Record<RowStatusTone, string> = {
  neutral: 'text-outline',
  success: 'text-on-success-container',
  warning: 'text-warning',
  error: 'text-error',
};

/**
 * Tappable row card from the application and account screens: 40px icon badge, title, 12px supporting text,
 * status and chevron. A success status (Done) tints the whole card and shows the status as a pill.
 */
@Component({
  selector: 'md-nav-row',
  host: { class: 'block' },
  imports: [RouterLink],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <a [routerLink]="link()" class="card flex min-h-[68px] items-center justify-between gap-3 px-4 py-3.5 text-on-surface no-underline hover:bg-surface-container" [class]="cardClass()">
      <span class="flex min-w-0 items-center gap-3">
        <span class="badge-icon" [class]="badgeClass()"><md-icon aria-hidden="true">{{ icon() }}</md-icon></span>
        <span class="flex min-w-0 flex-col">
          <span class="text-title-md" [class]="done() ? 'text-on-success-container' : ''">{{ title() }}</span>
          @if (text()) {
            <span class="text-support" [class]="done() ? 'text-success' : 'text-on-surface-variant'">{{ text() }}</span>
          }
        </span>
      </span>
      <span class="flex shrink-0 items-center gap-1.5">
        @if (status()) {
          @if (done()) {
            <span class="tint-success inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-support-md text-on-success-container">
              <md-icon class="[--md-icon-size:14px]" aria-hidden="true">check</md-icon>{{ status() }}
            </span>
          } @else {
            <span class="text-support-md" [class]="statusClass()">{{ status() }}</span>
          }
        }
        @if (chevron()) {
          <md-icon class="[--md-icon-size:20px]" [class]="done() ? 'text-success' : 'text-on-surface-variant'" aria-hidden="true">chevron_right</md-icon>
        }
      </span>
    </a>
  `,
})
export class NavRow {
  readonly icon = input.required<string>();
  readonly title = input.required<string>();
  readonly text = input('');
  readonly link = input('/screens');
  readonly status = input('');
  readonly statusIcon = input('');
  readonly statusTone = input<RowStatusTone>('neutral');
  readonly tone = input<RowTone>('default');
  readonly chevron = input(true);
  /** Colour of the icon badge when the row is not done: success draws it green. */
  readonly badge = input<'' | 'success'>('');

  protected readonly done = computed(() => this.statusTone() === 'success' && !!this.status());
  protected readonly cardClass = computed(() => CARD[this.done() ? 'success' : this.tone()]);
  protected readonly badgeClass = computed(() =>
    this.done() ? 'badge-done' : this.badge() === 'success' ? 'tint-success !text-success' : this.tone() === 'error' ? '!text-error' : this.tone() === 'warning' ? '!text-warning' : '',
  );
  protected readonly statusClass = computed(() => STATUS[this.statusTone()]);
}
