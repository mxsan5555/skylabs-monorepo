import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '@skylabs-monorepo/shared-auth/angular';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from '../../core/i18n/language.service';
import { findRawKeys, provideTestTransloco } from '../../core/i18n/testing';
import { Header } from './header';

function setup(authenticated: boolean, roleKey = 'customer') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideTestTransloco(),
      {
        provide: AuthService,
        useValue: {
          isAuthenticated: () => authenticated,
          bootstrap: () =>
            authenticated
              ? { user: { name: 'Asha Rao' }, roles: [{ key: roleKey }], customer: {}, driver: {}, permissions: [], menu: [] }
              : null,
          signOut: () => undefined,
        },
      },
    ],
  });
}

async function render() {
  await TestBed.inject(LanguageService).init();
  const fixture = TestBed.createComponent(Header);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('Header', () => {
  beforeEach(() => TestBed.resetTestingModule());

  it('shows the 4 links in order, from copy keys', async () => {
    setup(false);
    const el = await render();
    const labels = Array.from(el.querySelectorAll('.site-nav__link')).map((a) => a.textContent?.trim());
    expect(labels).toEqual(['Book a driver', 'Services', 'Become a driver', 'Support']);
    expect(findRawKeys(el.textContent ?? '')).toEqual([]);
  });

  it('links point to the registered paths', async () => {
    setup(false);
    const el = await render();
    const hrefs = Array.from(el.querySelectorAll('.site-nav__link')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/ride', '/services', '/become-driver', '/support']);
  });

  it('shows language and app buttons plus Sign in when signed out', async () => {
    setup(false);
    const el = await render();
    expect(el.querySelector('.site-header__actions md-language-menu')).not.toBeNull();
    expect(el.querySelector('.site-header__actions md-app-menu')).not.toBeNull();
    expect(el.querySelector('.site-header__actions md-filled-button')?.textContent?.trim()).toBe('Sign in');
  });

  it('shows the first name instead of Sign in when signed in', async () => {
    setup(true);
    const el = await render();
    expect(el.querySelector('.site-header__actions md-filled-button')?.textContent?.trim()).toBe('Asha');
  });

  it('opens the account menu with role links and Log out', async () => {
    setup(true);
    const el = await render();
    const button = el.querySelector('.site-header__actions md-filled-button') as HTMLElement;
    button.click();
    TestBed.inject(ApplicationRef).tick();
    const items = Array.from(el.querySelectorAll('.site-account__menu a, .site-account__menu button')).map((i) => i.textContent?.trim());
    expect(items).toEqual(['My bookings', 'My profile', 'Log out']);
  });
});
