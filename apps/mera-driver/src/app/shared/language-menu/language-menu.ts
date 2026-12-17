import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { LanguageService } from '../../core/i18n/language.service';
import { PopoverBase } from '../popover/popover-base';

/**
 * Language icon button with a small list of the enabled languages.
 * Used in the header (icon only) and the footer (icon + current name).
 * Behaviour: docs/mera-driver/navigation/header.md section 3.
 */
@Component({
  selector: 'md-language-menu',
  imports: [TranslocoPipe],
  templateUrl: './language-menu.html',
  styleUrls: ['../popover/popover.css', './language-menu.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class LanguageMenu extends PopoverBase {
  protected readonly lang = inject(LanguageService);

  readonly showName = input(false);

  protected choose(code: string): void {
    void this.lang.use(code);
    this.open.set(false);
  }
}
