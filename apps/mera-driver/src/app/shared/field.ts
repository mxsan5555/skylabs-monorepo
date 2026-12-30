import { Component, CUSTOM_ELEMENTS_SCHEMA, input, model } from '@angular/core';

let nextId = 0;

/**
 * Text field from the design: 56px, 12px radius, notched 12px label on the border, grey placeholder,
 * optional prefix (+91) and trailing icon, helper or error line below.
 */
@Component({
  selector: 'md-field',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <div class="flex flex-col gap-1.5">
      <div
        class="relative flex min-h-14 items-center gap-2 rounded-[12px] bg-surface px-4 focus-within:border-2 focus-within:border-primary"
        [class]="error() ? 'border-2 border-error' : 'border border-outline-variant'"
      >
        <label [for]="id" class="absolute -top-2.5 left-3 bg-surface px-1 text-support" [class]="error() ? 'text-error' : 'text-on-surface-variant'">
          {{ label() }}@if (required()) { <span class="text-error"> *</span> }
        </label>
        @if (prefix()) {
          <span class="shrink-0 text-body text-on-surface-variant">{{ prefix() }}</span>
        }
        @if (options().length) {
          <select [id]="id" (change)="value.set($any($event.target).value)" class="w-full min-w-0 appearance-none border-0 bg-transparent p-0 text-body text-on-surface outline-none">
            @for (o of options(); track o) {
              <option [value]="o" [selected]="o === value()">{{ o }}</option>
            }
          </select>
          <md-icon class="pointer-events-none shrink-0 text-on-surface-variant [--md-icon-size:20px]" aria-hidden="true">keyboard_arrow_down</md-icon>
        } @else {
        <input
          [id]="id"
          [type]="type()"
          [placeholder]="placeholder()"
          [value]="value()"
          [attr.inputmode]="inputmode() || null"
          [attr.autocomplete]="autocomplete() || null"
          [attr.aria-invalid]="error() ? 'true' : null"
          [attr.aria-describedby]="error() || helper() ? id + '-hint' : null"
          (input)="value.set($any($event.target).value)"
          class="w-full min-w-0 border-0 bg-transparent p-0 text-body text-on-surface outline-none placeholder:text-on-surface-variant placeholder:opacity-60"
        />
        }
        @if (error()) {
          <md-icon class="shrink-0 text-error [--md-icon-size:20px]" aria-hidden="true">error</md-icon>
        } @else if (icon()) {
          <md-icon class="shrink-0 text-on-surface-variant [--md-icon-size:20px]" aria-hidden="true">{{ icon() }}</md-icon>
        }
      </div>
      @if (error() || helper()) {
        <span [id]="id + '-hint'" class="px-3 text-support" [class]="error() ? 'text-error' : 'text-on-surface-variant'">{{ error() || helper() }}</span>
      }
    </div>
  `,
})
export class Field {
  protected readonly id = `md-field-${nextId++}`;
  readonly label = input.required<string>();
  readonly value = model('');
  readonly placeholder = input('');
  readonly helper = input('');
  readonly error = input('');
  readonly prefix = input('');
  readonly icon = input('');
  readonly type = input('text');
  readonly inputmode = input('');
  readonly autocomplete = input('');
  readonly required = input(false);
  /** Renders a select instead of a text input. */
  readonly options = input<string[]>([]);
}
