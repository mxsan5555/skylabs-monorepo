import { createElement, type ChangeEvent, type ReactNode } from 'react';
import './form-controls.css';

/**
 * Raw M3 form controls for the console forms (deal form, package cards) and the checkout's state
 * and city lists. Raw elements, not the
 * shared-ui React wrappers, so tests can drive `value` and the native `input` / `change` events
 * (the wrappers set properties in an effect that does not run under Vitest's `@lit/react`
 * resolution; see CLAUDE.md "Testing gotchas"). Optional props are skipped, never passed as
 * `undefined`.
 */

type DrivenChangeEvent = ChangeEvent<HTMLElement & { value: string }>;

/** Select options from plain strings, each its own value and label (state, city lists). */
export const asOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

function defined<T extends Record<string, unknown>>(props: T): Partial<T> {
  return Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined && v !== false)) as Partial<T>;
}

export function renderSelect({
  label,
  value,
  disabled,
  required,
  placeholder,
  options,
  extraOption,
  onChange,
  selectKey,
}: {
  label: string;
  value: string;
  disabled?: boolean;
  required?: boolean;
  /** First, empty option; omit for a select that always has a value. */
  placeholder?: string;
  options: { value: string; label: string }[];
  /** A stale value (e.g. a category since deactivated) kept selectable instead of being cleared. */
  extraOption?: { value: string; label: string };
  onChange: (value: string) => void;
  /** Remounts the select when it changes (e.g. the state for a city list): md-select only shows a
   *  value that matches an option it already had when the value was set. */
  selectKey?: string;
}) {
  return createElement(
    'md-outlined-select',
    { key: selectKey, label, value, ...defined({ disabled, required }), onChange: (e: DrivenChangeEvent) => onChange(e.currentTarget.value) },
    [
      ...(placeholder !== undefined
        ? [createElement('md-select-option', { key: '__placeholder__', value: '' }, createElement('div', { slot: 'headline' }, placeholder))]
        : []),
      ...(extraOption
        ? [createElement('md-select-option', { key: extraOption.value, value: extraOption.value }, createElement('div', { slot: 'headline' }, extraOption.label))]
        : []),
      ...options.map((o) => createElement('md-select-option', { key: o.value, value: o.value }, createElement('div', { slot: 'headline' }, o.label))),
    ],
  );
}

export function renderTextField({
  label,
  value,
  required,
  error,
  errorText,
  supportingText,
  type,
  rows,
  min,
  max,
  maxLength,
  prefixText,
  disabled,
  placeholder,
  inputMode,
  readOnly,
  sanitize,
  onInput,
}: {
  label: string;
  value: string;
  required?: boolean;
  error?: boolean;
  errorText?: string;
  supportingText?: string;
  type?: string;
  rows?: number;
  min?: number;
  max?: number;
  maxLength?: number;
  prefixText?: string;
  disabled?: boolean;
  placeholder?: string;
  inputMode?: string;
  /** Shown but not editable (a sign-in phone number). */
  readOnly?: boolean;
  /** Cleans what was typed (e.g. digits only) and writes it back, so a rejected key never shows. */
  sanitize?: (value: string) => string;
  onInput: (value: string) => void;
}) {
  return createElement('md-outlined-text-field', {
    label,
    value,
    ...defined({
      required,
      error: error || Boolean(errorText),
      'error-text': errorText,
      'supporting-text': supportingText,
      type,
      rows,
      min,
      max,
      maxlength: maxLength,
      'prefix-text': prefixText,
      disabled,
      placeholder,
      inputmode: inputMode,
      readonly: readOnly,
    }),
    onInput: (e: DrivenChangeEvent) => {
      const typed = e.currentTarget.value;
      const next = sanitize ? sanitize(typed) : typed;
      if (next !== typed) e.currentTarget.value = next;
      onInput(next);
    },
  });
}

/** `md-checkbox` in a label (the label text toggles it). Raw element, same as the cart's select box. */
export function renderCheckbox({
  label,
  checked,
  onChange,
  disabled,
  ariaLabel,
  className = 'category-grant-grid__option',
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** When the visible label alone is not specific enough (a row in a list). */
  ariaLabel?: string;
  /** The label row's layout class; defaults to the grant-grid option row. */
  className?: string;
}) {
  return (
    <label className={className}>
      {createElement('md-checkbox', {
        checked,
        'touch-target': 'wrapper',
        'aria-label': ariaLabel ?? label,
        ...defined({ disabled }),
        onChange: (e: ChangeEvent<HTMLElement & { checked: boolean }>) => onChange(e.currentTarget.checked),
      })}
      {label}
    </label>
  );
}

/** One form control with its error under it as an alert; `wide` spans every column of a
 *  `.form-grid`. */
export function FormField({ children, error, wide = false }: { children: ReactNode; error?: string; wide?: boolean }) {
  return (
    <div className={wide ? 'form-field form-field--wide' : 'form-field'}>
      {children}
      {error && (
        <p className="form-field__error body-small" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
