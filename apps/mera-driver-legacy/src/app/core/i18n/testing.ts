import { Injectable } from '@angular/core';
import { provideTransloco, TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
// The copy files are data in packages/i18n, not an Nx project, so the relative path is intended.
// eslint-disable-next-line @nx/enforce-module-boundaries
import en from '../../../../../../packages/i18n/mera-driver/en.json';
import { DEFAULT_LANGUAGE } from './languages';

@Injectable()
class EnglishTestLoader implements TranslocoLoader {
  getTranslation() {
    return of(en);
  }
}

/** Transloco with the real English copy file, for component specs. */
export function provideTestTransloco() {
  return provideTransloco({
    config: { availableLangs: [DEFAULT_LANGUAGE], defaultLang: DEFAULT_LANGUAGE, fallbackLang: DEFAULT_LANGUAGE },
    loader: EnglishTestLoader,
  });
}

/** A Transloco miss returns the key itself, so any `area.key.name` left in the DOM is a missing key. */
export function findRawKeys(text: string): string[] {
  return text.match(/\b(?:common|header|footer|pages)\.[a-zA-Z]+(?:\.[a-zA-Z]+)*/g) ?? [];
}
