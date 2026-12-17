import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from '../../core/i18n/language.service';
import { findRawKeys, provideTestTransloco } from '../../core/i18n/testing';
import { Footer } from './footer';

async function render() {
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideTestTransloco()] });
  await TestBed.inject(LanguageService).init();
  const fixture = TestBed.createComponent(Footer);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Footer', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('has the three link columns and the app column, all from copy keys', async () => {
    const el = await render();
    const headings = Array.from(el.querySelectorAll('.site-footer__heading')).map((h) => h.textContent?.trim());
    expect(headings).toEqual(['For customers', 'For drivers', 'Company', 'Get the app']);
    expect(findRawKeys(el.textContent ?? '')).toEqual([]);
  });

  it('never links to a placeholder', async () => {
    const el = await render();
    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs.every((h) => !!h && h !== '#')).toBe(true);
  });

  it('shows Coming soon for stores without a URL and hides empty social icons', async () => {
    const el = await render();
    expect(el.querySelectorAll('.site-footer__app--soon').length).toBe(2);
    expect(el.querySelector('.site-footer__social')).toBeNull();
  });

  it('fills the copyright year', async () => {
    const el = await render();
    expect(el.querySelector('.site-footer__copy')?.textContent).toContain(`© ${new Date().getFullYear()} mera-driver`);
  });
});
