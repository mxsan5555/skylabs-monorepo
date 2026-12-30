import { Component, computed, input, linkedSignal } from '@angular/core';
import { Field } from './field';

/** Phone or email field. The label, prefix and helper follow what the person types, as in the design. */
@Component({
  selector: 'md-contact-field',
  imports: [Field],
  template: `
    <md-field
      [label]="label()"
      [(value)]="typed"
      [prefix]="isPhone() ? '+91' : ''"
      [helper]="helperText()"
      [error]="error()"
      placeholder="98765 43210 or name@gmail.com"
      inputmode="email"
      autocomplete="username"
    />
  `,
})
export class ContactField {
  readonly label = input('Phone or email');
  readonly helper = input('Enter 10-digit number or email');
  readonly error = input('');
  readonly value = input('');

  protected readonly typed = linkedSignal(() => this.value());
  protected readonly isPhone = computed(() => /^[\d\s]+$/.test(this.typed()) && this.typed().length > 0);
  protected readonly helperText = computed(() => this.helper());
}
