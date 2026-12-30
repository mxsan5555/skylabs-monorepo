import { Component, computed, input } from '@angular/core';

export type OtpState = 'idle' | 'error' | 'success';

const BOX = 'h-14 w-12 rounded-card text-center text-title-lg outline-none focus:ring-0';

/** Six single digit boxes. `code` pre-fills them. The first empty box shows the focus border. */
@Component({
  selector: 'md-otp-input',
  template: `
    <div role="group" aria-label="6-digit code" class="grid grid-cols-6 gap-2">
      @for (n of slots; track n) {
        <input
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          maxlength="1"
          [attr.aria-label]="'Digit ' + (n + 1)"
          [attr.aria-invalid]="state() === 'error' ? 'true' : null"
          [readOnly]="state() === 'success'"
          [value]="code()[n] ?? ''"
          (input)="advance($event, n)"
          [class]="boxClass()(n)"
        />
      }
    </div>
  `,
})
export class OtpInput {
  readonly state = input<OtpState>('idle');
  readonly code = input('');
  protected readonly slots = [0, 1, 2, 3, 4, 5];

  protected readonly boxClass = computed(() => {
    const state = this.state();
    const first = this.code().length;
    return (n: number): string => {
      if (state === 'success')
        return `${BOX} border-2 border-success bg-[color-mix(in_srgb,var(--md-sys-color-success-container)_25%,transparent)] text-on-success-container`;
      if (state === 'error') return `${BOX} border-2 border-error bg-surface text-on-surface`;
      return `${BOX} bg-surface text-on-surface ${n === first ? 'border-2 border-primary' : 'border border-outline-variant focus:border-2 focus:border-primary'}`;
    };
  });

  protected advance(event: Event, index: number): void {
    const box = event.target as HTMLInputElement;
    box.value = box.value.replace(/\D/g, '');
    if (box.value && index < 5) (box.parentElement?.children[index + 1] as HTMLInputElement | undefined)?.focus();
  }
}
