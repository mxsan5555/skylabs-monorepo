import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import {
  FOOTER_COLUMNS,
  LEGAL_LINKS,
  SOCIAL,
  STORES,
} from '../../core/navigation/nav.config';
import { LanguageMenu } from '../language-menu/language-menu';

/**
 * Site footer for the marketing shell (PublicLayout): For customers, For drivers,
 * Company, Get the app + language, then legal links, copyright and social icons.
 * Data and copy keys: core/navigation/nav.config.ts. Spec: docs/mera-driver/navigation/footer.md.
 */
@Component({
  selector: 'md-footer',
  imports: [RouterLink, TranslocoPipe, LanguageMenu],
  templateUrl: './footer.html',
  styleUrl: './footer.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Footer {
  protected readonly year = new Date().getFullYear();
  protected readonly columns = FOOTER_COLUMNS;
  protected readonly legal = LEGAL_LINKS;
  protected readonly stores = STORES;
  /** Only icons with a URL are shown. */
  protected readonly social = SOCIAL.filter((s) => !!s.href);
}
