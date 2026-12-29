/** One site language. `name` is written in that language so a visitor can find it. */
export interface AppLanguage {
  code: string;
  name: string;
  /** Listed in the switcher once its copy file is complete (docs/mera-driver/navigation/languages.md). */
  enabled: boolean;
}

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_COOKIE = 'md_lang';

export const LANGUAGES: AppLanguage[] = [
  { code: 'en', name: 'English', enabled: true },
  { code: 'hi', name: 'हिन्दी', enabled: false },
  { code: 'mr', name: 'मराठी', enabled: false },
  { code: 'te', name: 'తెలుగు', enabled: false },
  { code: 'ta', name: 'தமிழ்', enabled: false },
  { code: 'ml', name: 'മലയാളം', enabled: false },
];

export const ENABLED_LANGUAGES = LANGUAGES.filter((l) => l.enabled);
