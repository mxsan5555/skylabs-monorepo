/**
 * Header and footer navigation: one source for links, targets and copy keys.
 * Text lives in packages/i18n/mera-driver/en.json. Paths are registered in
 * docs/mera-driver/navigation/routes.md. Keep both in step with this file.
 */

export interface NavLinkDef {
  /** Copy key for the link text. */
  key: string;
  to: string;
  fragment?: string;
}

export interface NavColumnDef {
  /** Copy key for the column heading. */
  headingKey: string;
  links: NavLinkDef[];
}

export interface StoreDef {
  key: string;
  icon: string;
  /** Store URL. Empty until the app is published, then the button shows "Coming soon". */
  href: string;
}

export interface SocialDef {
  key: string;
  /** SVG path data (24x24 viewBox) for the brand icon. */
  path: string;
  /** Profile URL. An icon stays hidden until its URL is set. */
  href: string;
}

/** Header links, max 4 (docs/mera-driver/navigation/header.md). */
export const HEADER_LINKS: NavLinkDef[] = [
  { key: 'header.nav.book', to: '/ride' },
  { key: 'header.nav.services', to: '/services' },
  { key: 'header.nav.drive', to: '/become-driver' },
  { key: 'header.nav.support', to: '/support' },
];

export const FOOTER_COLUMNS: NavColumnDef[] = [
  {
    headingKey: 'footer.customers.heading',
    links: [
      { key: 'footer.customers.book', to: '/ride' },
      { key: 'footer.customers.bookings', to: '/customer/bookings' },
      { key: 'footer.customers.services', to: '/services' },
      { key: 'footer.customers.states', to: '/states' },
      { key: 'footer.customers.safety', to: '/safety', fragment: 'customers' },
      { key: 'footer.customers.support', to: '/support/customers' },
    ],
  },
  {
    headingKey: 'footer.drivers.heading',
    links: [
      { key: 'footer.drivers.become', to: '/become-driver' },
      { key: 'footer.drivers.portal', to: '/driver' },
      { key: 'footer.drivers.jobs', to: '/become-driver', fragment: 'job-types' },
      { key: 'footer.drivers.earnings', to: '/become-driver', fragment: 'earnings' },
      { key: 'footer.drivers.safety', to: '/safety', fragment: 'drivers' },
      { key: 'footer.drivers.support', to: '/support/drivers' },
    ],
  },
  {
    headingKey: 'footer.company.heading',
    links: [
      { key: 'footer.company.about', to: '/about' },
      { key: 'footer.company.careers', to: '/careers' },
      { key: 'footer.company.blog', to: '/blog' },
      { key: 'footer.company.contact', to: '/contact' },
    ],
  },
];

export const LEGAL_LINKS: NavLinkDef[] = [
  { key: 'footer.legal.terms', to: '/terms' },
  { key: 'footer.legal.privacy', to: '/privacy' },
  { key: 'footer.legal.accessibility', to: '/accessibility' },
];

export const STORES: StoreDef[] = [
  { key: 'playStore', icon: 'android', href: '' },
  { key: 'appStore', icon: 'phone_iphone', href: '' },
];

/** Facebook, Instagram, LinkedIn, WhatsApp. Add `{ key, path, href }` entries when the URLs exist. */
export const SOCIAL: SocialDef[] = [];
