import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { describe, it, expect, beforeEach } from 'vitest';
import { LanguageService } from './language.service';
import { LANGUAGE_COOKIE } from './languages';
import { provideTestTransloco } from './testing';

function clearCookie() {
  document.cookie = `${LANGUAGE_COOKIE}=; path=/; max-age=0`;
}

describe('LanguageService', () => {
  beforeEach(() => {
    clearCookie();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideTestTransloco()] });
  });

  it('starts in English with no cookie', async () => {
    const service = TestBed.inject(LanguageService);
    await service.init();
    expect(service.active()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(TestBed.inject(TranslocoService).translate('common.cta.signIn')).toBe('Sign in');
  });

  it('ignores a saved language that is not enabled yet', async () => {
    document.cookie = `${LANGUAGE_COOKIE}=hi; path=/`;
    const service = TestBed.inject(LanguageService);
    await service.init();
    expect(service.active()).toBe('en');
  });

  it('remembers a chosen language in the cookie', async () => {
    const service = TestBed.inject(LanguageService);
    await service.use('en');
    expect(document.cookie).toContain(`${LANGUAGE_COOKIE}=en`);
  });
});
