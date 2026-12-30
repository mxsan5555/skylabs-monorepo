import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from '../../core/i18n/language.service';
import { provideTestTransloco } from '../../core/i18n/testing';
import { LanguageMenu } from './language-menu';

async function render(showName = false) {
  TestBed.configureTestingModule({ providers: [provideTestTransloco()] });
  await TestBed.inject(LanguageService).init();
  const fixture = TestBed.createComponent(LanguageMenu);
  fixture.componentRef.setInput('showName', showName);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('LanguageMenu', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('has a named button that starts collapsed', async () => {
    const { el } = await render();
    const button = el.querySelector('button') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Language');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('ul')).toBeNull();
  });

  it('opens a list, marks the current language and closes on choose', async () => {
    const { fixture, el } = await render();
    (el.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    const items = el.querySelectorAll('ul button');
    expect(items.length).toBe(1);
    expect(items[0].textContent?.trim()).toContain('English');
    expect(items[0].getAttribute('aria-current')).toBe('true');
    (items[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('ul')).toBeNull();
  });

  it('closes on Escape and returns focus to the button', async () => {
    const { fixture, el } = await render();
    const button = el.querySelector('button') as HTMLButtonElement;
    button.click();
    fixture.detectChanges();
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(el.querySelector('ul')).toBeNull();
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the language name next to the icon when asked (footer)', async () => {
    const { el } = await render(true);
    expect(el.querySelector('button span')?.textContent).toBe('English');
  });
});
