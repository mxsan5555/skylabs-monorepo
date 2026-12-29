import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from '../../core/i18n/language.service';
import { findRawKeys, provideTestTransloco } from '../../core/i18n/testing';
import { ComingSoon } from './coming-soon';

async function render(data: Record<string, unknown>) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTestTransloco(),
      { provide: ActivatedRoute, useValue: { snapshot: { data } } },
    ],
  });
  await TestBed.inject(LanguageService).init();
  const fixture = TestBed.createComponent(ComingSoon);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('ComingSoon', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows one h1 from the title key, the default body and a link home', async () => {
    const { el } = await render({ titleKey: 'pages.services.title' });
    expect(el.querySelectorAll('h1').length).toBe(1);
    expect(el.querySelector('h1')?.textContent).toBe('mera-driver services');
    expect(el.querySelector('p')?.textContent).toContain('We are building this page');
    expect(el.querySelector('.coming-soon__home')?.getAttribute('href')).toBe('/');
    expect(findRawKeys(el.textContent ?? '')).toEqual([]);
  });

  it('sets the document title and keeps the page out of search results', async () => {
    const { fixture } = await render({ titleKey: 'pages.services.title' });
    expect(TestBed.inject(Title).getTitle()).toBe('mera-driver services · mera-driver');
    expect(TestBed.inject(Meta).getTag("name='robots'")?.content).toBe('noindex, nofollow');
    fixture.destroy();
    expect(TestBed.inject(Meta).getTag("name='robots'")).toBeNull();
  });

  it('lists action links when the route provides them', async () => {
    const { el } = await render({
      titleKey: 'pages.support.title',
      bodyKey: 'pages.support.body',
      actions: [
        { key: 'pages.supportCustomers.title', to: '/support/customers' },
        { key: 'pages.supportDrivers.title', to: '/support/drivers' },
      ],
    });
    const hrefs = Array.from(el.querySelectorAll('.coming-soon__actions a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/support/customers', '/support/drivers']);
  });
});
