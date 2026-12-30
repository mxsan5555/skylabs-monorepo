import { computed, inject, Injectable, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { DEFAULT_LANGUAGE, ENABLED_LANGUAGES, LANGUAGE_COOKIE } from './languages';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Active site language: cookie `md_lang`, `<html lang>`, and the Transloco active language. */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly transloco = inject(TranslocoService);
  private readonly doc = inject(DOCUMENT);

  readonly languages = ENABLED_LANGUAGES;
  readonly active = signal(DEFAULT_LANGUAGE);
  readonly activeName = computed(
    () => this.languages.find((l) => l.code === this.active())?.name ?? '',
  );

  /** App start: use the saved language when it is listed, otherwise English. */
  async init(): Promise<void> {
    await this.use(this.fromCookie() ?? DEFAULT_LANGUAGE, false);
  }

  /** Switch language: load its copy file, then activate and remember it. */
  async use(code: string, remember = true): Promise<void> {
    const next = this.languages.some((l) => l.code === code) ? code : DEFAULT_LANGUAGE;
    await firstValueFrom(this.transloco.load(next));
    this.transloco.setActiveLang(next);
    this.active.set(next);
    this.doc.documentElement.lang = next;
    if (remember) {
      const secure = this.doc.location.protocol === 'https:' ? '; Secure' : '';
      this.doc.cookie = `${LANGUAGE_COOKIE}=${next}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`;
    }
  }

  private fromCookie(): string | null {
    const match = this.doc.cookie.match(new RegExp(`(?:^|; )${LANGUAGE_COOKIE}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  }
}
