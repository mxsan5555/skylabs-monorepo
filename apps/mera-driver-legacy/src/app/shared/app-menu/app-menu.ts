import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { STORES } from '../../core/navigation/nav.config';
import { PopoverBase } from '../popover/popover-base';

/**
 * "Get the app" icon button with a small panel: Google Play and App Store.
 * One app serves customers and drivers. A store with no URL yet shows "Coming soon".
 * Behaviour: docs/mera-driver/navigation/header.md section 2.
 */
@Component({
  selector: 'md-app-menu',
  imports: [RouterLink, TranslocoPipe],
  templateUrl: './app-menu.html',
  styleUrls: ['../popover/popover.css', './app-menu.css'],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppMenu extends PopoverBase {
  protected readonly stores = STORES;
}
