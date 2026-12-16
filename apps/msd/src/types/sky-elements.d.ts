/**
 * JSX type declarations for sky-* LIT web components.
 *
 * These elements are registered globally by `import '@skylabs-monorepo/shared-ui'`
 * in main.tsx. This file only teaches TSX about the tags and their props so raw
 * `<sky-*>` tags type-check without `any`.
 *
 * Prop names here match the LIT class property names. On the client React 19
 * sets them as DOM properties, but server rendering writes them as attributes and
 * hydration does not set them again, so `priceFirst` is lost as `pricefirst`.
 * In JSX write any option whose attribute is kebab-case in that form
 * (`price-first`, `image-alt`); `src/sky-element-props.test.ts` enforces it.
 */
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

type SkyEl<T = object> = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & T;

/** M3 surface options shared by sky-image / sky-tile-card / sky-feature-card / sky-cta-banner. */
type SkySurface = {
  color?: 'none' | 'surface' | 'surface-high' | 'primary' | 'secondary' | 'tertiary' | 'inverse';
  variant?: 'filled' | 'outlined' | 'elevated';
  shape?: 'none' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | 'full';
};
type SkyIconOptions = {
  icon?: string;
  iconStyle?: 'filled' | 'tonal' | 'surface' | 'plain';
  iconShape?: 'none' | 'small' | 'medium' | 'large' | 'full';
  /** Attribute forms; survive server rendering / prerendering. */
  'icon-style'?: 'filled' | 'tonal' | 'surface' | 'plain';
  'icon-shape'?: 'none' | 'small' | 'medium' | 'large' | 'full';
};
type SkyFeatureProps = SkySurface &
  SkyIconOptions & {
    headline?: string;
    text?: string;
    ctaLabel?: string;
    ctaHref?: string;
    ctaIcon?: string;
    /** Attribute forms; survive server rendering / prerendering. */
    'cta-label'?: string;
    'cta-href'?: string;
    'cta-icon'?: string;
    layout?: 'vertical' | 'horizontal';
    /** A small image (a logo) in the icon's container; `icon` is the fallback. */
    'icon-image'?: string;
    /** Button role (CTA banners); default is the card's accent. */
    ctaColor?: 'primary' | 'secondary' | 'tertiary' | 'inverse';
    'cta-color'?: 'primary' | 'secondary' | 'tertiary' | 'inverse';
    /** Leading media; without alt text the image is decorative. */
    image?: string;
    imageAlt?: string;
    'image-alt'?: string;
  };

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      // ── sky-badge ──────────────────────────────────────────────────────────
      'sky-badge': SkyEl<{
        variant?: 'primary' | 'secondary' | 'tertiary' | 'error' | string;
        size?: 'small' | 'medium' | 'large' | string;
        /** Tonal status chip; replaces `variant`. */
        status?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
      }>;

      // ── sky-skeleton ───────────────────────────────────────────────────────
      'sky-skeleton': SkyEl<{
        variant?: 'text' | 'rectangle' | 'circle';
        /** Any CSS length; a circle takes its height when unset. */
        width?: string;
        height?: string;
        /** Stacked text lines (`variant="text"`), 1 to 10. */
        lines?: number;
        /** Box-shadow level (`--sky-elevation-N`); 0 draws none. */
        elevation?: 0 | 1 | 2 | 3;
        shape?: 'none' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | 'full';
        animated?: boolean;
        /** Loading text; makes the host a polite status region. */
        label?: string;
      }>;

      // ── sky-card ───────────────────────────────────────────────────────────
      'sky-card': SkyEl<{
        variant?: 'filled' | 'outlined' | 'elevated';
      }>;

      // ── sky-product-card ───────────────────────────────────────────────────
      'sky-product-card': SkyEl<{
        image?: string;
        imageAlt?: string;
        gallery?: string[];
        variant?: 'plain' | 'outlined';
        /** M3 colour role (same vocabulary as sky-feature-card); unset keeps the default look. */
        color?: 'none' | 'surface' | 'surface-high' | 'primary' | 'secondary' | 'tertiary' | 'inverse';
        badge?: string;
        /** Theme role for the badge (sky-badge variant); unset keeps the default primary pill. */
        badgeColor?: 'primary' | 'secondary' | 'tertiary' | 'error';
        /** `tonal`: the role's container colours (default: filled). */
        badgeTone?: 'filled' | 'tonal';
        favorite?: boolean;
        favoriteActive?: boolean;
        tag?: string;
        tagIcon?: string;
        eyebrow?: string;
        /** Small round avatar (e.g. the vendor's logo) before the eyebrow text; omitted entirely
         *  when unset. */
        'eyebrow-image'?: string;
        'eyebrow-image-alt'?: string;
        heading?: string;
        /** Supporting text under the heading. */
        description?: string;
        /** Offer order: price + rating row first, member and location after the text. */
        priceFirst?: boolean;
        /** With priceFirst: divider, then member and place on one line each. */
        divided?: boolean;
        location?: string;
        distance?: string;
        rating?: number;
        reviews?: number;
        score?: number;
        scoreLabel?: string;
        price?: string;
        originalPrice?: string;
        discount?: string;
        pricePrefix?: string;
        priceNote?: string;
        href?: string;
        align?: 'left' | 'center' | 'right';
        layout?: 'vertical' | 'horizontal';
      }>;

      // ── sky-image-card ─────────────────────────────────────────────────────
      'sky-image-card': SkyEl<{
        image?: string;
        imageAlt?: string;
        label?: string;
        href?: string;
        ratio?: string;
        align?: 'left' | 'center' | 'right';
      }>;

      // ── sky-category-card ──────────────────────────────────────────────────
      'sky-category-card': SkyEl<{
        image?: string;
        imageAlt?: string;
        heading?: string;
        subheading?: string;
        href?: string;
        align?: 'left' | 'center' | 'right';
        tag?: string;
      }>;

      // ── sky-info-card ──────────────────────────────────────────────────────
      'sky-info-card': SkyEl<{
        icon?: string;
        heading?: string;
        subheading?: string;
        align?: 'left' | 'center' | 'right';
        media?: string;
      }>;

      // ── sky-accordion ──────────────────────────────────────────────────────
      'sky-accordion': SkyEl<{
        single?: boolean;
      }>;

      // ── sky-accordion-item ─────────────────────────────────────────────────
      'sky-accordion-item': SkyEl<{
        header?: string;
        open?: boolean;
        disabled?: boolean;
        variant?: 'outlined' | 'filled' | 'elevated';
        level?: number;
      }>;

      // ── sky-action-field ───────────────────────────────────────────────────
      'sky-action-field': SkyEl<{
        label?: string;
        placeholder?: string;
        value?: string;
        name?: string;
        type?: 'text' | 'search' | 'email' | 'tel' | 'url' | 'number';
        autocomplete?: string;
        enterkeyhint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
        maxlength?: number;
        icon?: string;
        actionLabel?: string;
        /** Attribute form of `actionLabel`; survives server rendering / prerendering. */
        'action-label'?: string;
        actionIcon?: string;
        variant?: 'filled' | 'outlined';
        shape?: 'none' | 'extra-small' | 'small' | 'medium' | 'large' | 'extra-large' | 'full';
        dense?: boolean;
        required?: boolean;
        disabled?: boolean;
        clearable?: boolean;
        clearLabel?: string;
        combobox?: boolean;
        expanded?: boolean;
        controlsElement?: globalThis.Element | null;
        activeOption?: globalThis.Element | null;
        /** React 19 attaches on<event> props on custom elements as listeners. */
        'onsky-submit'?: (event: CustomEvent<{ value: string }>) => void;
      }>;

      // ── sky-data-table ─────────────────────────────────────────────────────
      'sky-data-table': SkyEl<{
        /** Attribute: no-skeleton. While `loading`, show the progress bar only (no skeleton rows). */
        'no-skeleton'?: boolean;
        caption?: string;
        columns?: string;
        rows?: string;
        total?: number;
        page?: number;
        /** Attribute: page-size */
        'page-size'?: number;
        loading?: boolean;
        searchable?: boolean;
        /** Attribute: search-placeholder */
        'search-placeholder'?: string;
        /** Attribute: filter-label */
        'filter-label'?: string;
        /** Attribute: filter-options */
        'filter-options'?: string;
        selectable?: boolean;
        actions?: string;
        exportable?: boolean;
      }>;

      // ── sky-image ──────────────────────────────────────────────────────────
      'sky-image': SkyEl<
        SkySurface & {
          src?: string;
          alt?: string;
          href?: string;
          label?: string;
          ratio?: string;
          fit?: 'cover' | 'contain';
          placeholderIcon?: string;
        }
      >;

      // ── sky-tile-card ──────────────────────────────────────────────────────
      'sky-tile-card': SkyEl<
        SkySurface &
          SkyIconOptions & { headline?: string; text?: string; href?: string; align?: 'start' | 'center' }
      >;

      // ── sky-feature-card / sky-cta-banner ──────────────────────────────────
      'sky-feature-card': SkyEl<SkyFeatureProps>;
      'sky-cta-banner': SkyEl<SkyFeatureProps>;

      // ── sky-rich-text-editor (opt-in: @skylabs-monorepo/shared-ui/editor) ──
      'sky-rich-text-editor': SkyEl<{
        value?: string;
        placeholder?: string;
        label?: string;
        readOnly?: boolean;
        /** React 19 attaches on<event> props on custom elements as listeners. */
        'onsky-change'?: (event: CustomEvent<{ html: string; text: string }>) => void;
      }>;

      // ── sky-snackbar ─────────────────────────────────────────────────────
      'sky-snackbar': SkyEl<{
        variant?: 'neutral' | 'success' | 'warning' | 'error' | 'info';
        actionLabel?: string;
        /** Attribute form of `actionLabel`; survives server rendering / prerendering. */
        'action-label'?: string;
        closable?: boolean;
        'close-label'?: string;
        duration?: number;
        icon?: string;
        open?: boolean;
        /** React 19 attaches on<event> props on custom elements as listeners. */
        'onsky-action'?: (event: CustomEvent<void>) => void;
        'onsky-closed'?: (
          event: CustomEvent<{ reason: 'timeout' | 'action' | 'close' | 'manual' }>,
        ) => void;
      }>;
    }
  }
}
