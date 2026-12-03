import { createElement, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { Icon, IconButton } from '@skylabs-monorepo/shared-ui/react';
import { categoryHref, useCatalogShell, useCategoryLinks } from '../../../catalog/catalog-shell';
import { categoryIcon } from '../../../catalog/category-icon';
import { LOGO_SRC as logo } from '../../../brand';
import { useAccountLinks } from '../shell/shell-labels';
import content from '../../../content.json';
import './mobile-nav.css';

const t = content.header.mobileNav;

/**
 * Where Support goes: the customer support form for a signed-in customer, the contact page for
 * console users (the form lives in the customer shell), and Sign In (returning to the form) for
 * a visitor.
 */
function supportPath(isAuthenticated: boolean, isCustomer: boolean): string {
  if (isCustomer) return t.supportTo;
  if (isAuthenticated) return t.contactTo;
  return `/sign-in?next=${encodeURIComponent(t.supportTo)}`;
}

/** "9 Services" from the category's own subcategory count; nothing for a category without any. */
function serviceCountLabel(count: number): string {
  if (count <= 0) return '';
  return count === 1 ? t.serviceCountOne : t.serviceCount.replace('{count}', String(count));
}

function NavLinkRow({ to, icon, label, onNavigate }: { to: string; icon: string; label: string; onNavigate: () => void }) {
  return (
    <li>
      <Link to={to} className="mobile-nav__link body-large" onClick={onNavigate}>
        <Icon aria-hidden="true">{icon}</Icon>
        {label}
      </Link>
    </li>
  );
}

/** Phone-only drawer body: brand, categories with subcategories, Support and Profile, static pages. */
function MobileNavDrawer({ onClose }: { onClose: () => void }) {
  const { status, categories } = useCatalogShell();
  // Same static fallback the category sheet uses, so the drawer is never empty while loading.
  const categoryLinks = useCategoryLinks();
  const { isAuthenticated, isCustomer, accountPath } = useAccountLinks();
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  // Modal like the filter side sheet: everything else in <body> is inert, Escape closes, the page
  // behind cannot scroll, and focus returns to the trigger. Growing past the phone breakpoint
  // (rotation) closes it, since the trigger is hidden there.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const outside = Array.from(document.body.children).filter(
      (el): el is HTMLElement => el instanceof HTMLElement && !!panel && !el.contains(panel) && !el.inert,
    );
    outside.forEach((el) => (el.inert = true));
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const wide = window.matchMedia?.('(min-width: 840px)');
    const onWide = () => wide?.matches && closeRef.current();
    wide?.addEventListener('change', onWide);
    return () => {
      document.removeEventListener('keydown', onKey);
      wide?.removeEventListener('change', onWide);
      document.body.style.overflow = overflow;
      outside.forEach((el) => (el.inert = false));
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="mobile-nav">
      <div className="mobile-nav__scrim" aria-hidden="true" onClick={onClose} />
      <aside ref={panelRef} tabIndex={-1} className="mobile-nav__panel" role="dialog" aria-modal="true" aria-label={t.label}>
        <div className="mobile-nav__head">
          <Link to="/" className="mobile-nav__brand" onClick={onClose}>
            <img src={logo} alt={content.site.fullName} width={402} height={171} className="mobile-nav__logo" />
          </Link>
          {createElement(
            'md-icon-button',
            { class: 'mobile-nav__close', 'aria-label': content.header.closeNavigation, onClick: onClose },
            createElement('md-icon', { 'aria-hidden': 'true' }, 'close'),
          )}
        </div>

        <nav className="mobile-nav__body" aria-label={t.label}>
          <section aria-labelledby="mobile-nav-categories">
            <h2 id="mobile-nav-categories" className="mobile-nav__heading title-small">
              {t.categories}
            </h2>
            <div aria-busy={status === 'loading' ? true : undefined}>
              <ul className="mobile-nav__list">
                {(categories.length > 0
                  ? categories.map((cat) => ({
                      id: cat.id,
                      name: cat.name,
                      icon: categoryIcon(cat.slug),
                      to: categoryHref(cat.slug),
                      services: serviceCountLabel(cat.children.length),
                    }))
                  : categoryLinks.map((link) => ({ id: link.id, name: link.label, icon: categoryIcon(), to: link.to, services: '' }))
                ).map((row) => (
                  <li key={row.id}>
                    <Link to={row.to} className="mobile-nav__category" onClick={onClose}>
                      <span className="mobile-nav__category-icon">
                        <Icon aria-hidden="true">{row.icon}</Icon>
                      </span>
                      <span className="mobile-nav__category-text">
                        <span className="mobile-nav__category-name title-medium">{row.name}</span>
                        {row.services && <span className="mobile-nav__category-services body-small">{row.services}</span>}
                      </span>
                      <Icon aria-hidden="true" className="mobile-nav__category-chevron">
                        {t.categoryChevron}
                      </Icon>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <ul className="mobile-nav__list mobile-nav__section">
            <NavLinkRow to={supportPath(isAuthenticated, isCustomer)} icon="support_agent" label={t.support} onNavigate={onClose} />
            <NavLinkRow to={accountPath} icon="person" label={t.profile} onNavigate={onClose} />
          </ul>

          <section className="mobile-nav__section" aria-labelledby="mobile-nav-more">
            <h2 id="mobile-nav-more" className="mobile-nav__heading title-small">
              {t.more}
            </h2>
            <ul className="mobile-nav__list">
              {t.pages.map((page) => (
                <NavLinkRow key={page.to} to={page.to} icon={page.icon} label={page.label} onNavigate={onClose} />
              ))}
            </ul>
          </section>
        </nav>
      </aside>
    </div>,
    document.body,
  );
}

/** Phone-only hamburger (hidden from 840px) and the drawer it opens. */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const close = useCallback(() => setOpen(false), []);

  // Any route change (a link inside the drawer, back button) closes it.
  useEffect(close, [pathname, search, close]);

  return (
    <>
      <IconButton
        className="mobile-nav-trigger"
        aria-label={t.open}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon aria-hidden="true">menu</Icon>
      </IconButton>
      {open && <MobileNavDrawer onClose={close} />}
    </>
  );
}
