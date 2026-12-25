import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  computed,
  ElementRef,
  HostListener,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '@skylabs-monorepo/shared-auth/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { portalContext, portalDashboard } from '../../core/auth/portal-routing';
import { HEADER_LINKS, NavLinkDef } from '../../core/navigation/nav.config';
import { AppMenu } from '../app-menu/app-menu';
import { LanguageMenu } from '../language-menu/language-menu';

/**
 * Site header for the marketing shell (PublicLayout): logo, up to 4 plain links,
 * then Language, Get the app and Sign in (an account menu once signed in).
 * Mobile: a hamburger drawer with the same links. Spec: docs/mera-driver/navigation/header.md.
 */
@Component({
  selector: 'md-header',
  imports: [RouterLink, RouterLinkActive, TranslocoPipe, LanguageMenu, AppMenu],
  templateUrl: './header.html',
  styleUrl: './header.css',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {
    'class': 'block sticky top-0 z-[1000]'
  }
})
export class Header {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);

  protected readonly links = HEADER_LINKS;
  protected readonly drawerOpen = signal(false);
  protected readonly accountOpen = signal(false);

  protected readonly firstName = computed(
    () => this.auth.bootstrap()?.user.name?.trim().split(/\s+/)[0] ?? '',
  );

  /** Account menu entries for the signed-in role (customer, driver or staff). */
  protected readonly accountLinks = computed<NavLinkDef[]>(() => {
    const bootstrap = this.auth.bootstrap();
    switch (portalContext(bootstrap)) {
      case 'customer':
        return [
          { key: 'header.account.bookings', to: '/customer/bookings' },
          { key: 'header.account.profile', to: '/customer/profile' },
        ];
      case 'driver':
        return [
          { key: 'header.account.portal', to: '/driver' },
          { key: 'header.account.profile', to: '/driver/profile' },
        ];
      case 'staff':
        return [{ key: 'header.account.dashboard', to: portalDashboard(bootstrap) }];
      default:
        return [];
    }
  });

  protected openDrawer(): void {
    this.drawerOpen.set(true);
    document.body.classList.add('no-scroll');
  }

  protected closeDrawer(): void {
    this.drawerOpen.set(false);
    this.accountOpen.set(false);
    document.body.classList.remove('no-scroll');
  }

  protected goSignIn(): void {
    this.closeDrawer();
    void this.router.navigate(['/sign-in']);
  }

  protected signOut(): void {
    this.closeDrawer();
    this.auth.signOut();
    void this.router.navigate(['/']);
  }

  /** Skip link: move focus to <main> without a hash navigation (the app has a base href). */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    document.getElementById('main-content')?.focus();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.accountOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.accountOpen.set(false);
    this.closeDrawer();
  }
}
