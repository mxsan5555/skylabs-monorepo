import { LitElement, html, css, nothing } from 'lit';
import '@material/web/icon/icon.js';
import '@material/web/button/filled-button.js';
import { hostBase } from '../shared-styles.js';
import {
  actionRoles,
  cardVariants,
  colorRoles,
  ctaButton,
  iconContainer,
  shapeScale,
  typeRoles,
  type SkyColor,
  type SkyIconStyle,
  type SkyShape,
  type SkyVariant,
} from '../m3-surface.js';
import { mediaPlaceholder, mediaPlaceholderStyles } from '../media-placeholder.js';

/**
 * <sky-feature-card> — promotional M3 card: icon container, headline, supporting text and a
 * call to action. The CTA is an md-filled-button tinted to the card's accent role, so it stays
 * on-brand and at AA contrast on every `color`. Use the `actions` slot for custom buttons.
 *
 * Options (all attributes, all mapped to M3 tokens):
 *   color       none | surface | surface-high | primary | secondary | tertiary | inverse
 *   variant     filled | outlined | elevated
 *   shape       none | extra-small | small | medium | large | extra-large
 *   icon-style  filled | tonal | surface | plain   (omit `icon` for no icon)
 *   icon-shape  none | small | medium | large | full
 *   layout      vertical | horizontal   (horizontal stacks below 600px of its own width)
 *   cta-label / cta-href / cta-icon     (omit `cta-href` to handle the click yourself)
 *   cta-color   primary | secondary | tertiary | inverse   (button role; default: the card's accent)
 *   icon-image          small image (a logo) in the icon's own container; falls back to `icon` if it fails
 *   image / image-alt   leading media (left in horizontal layout, top in vertical); no alt = decorative
 *
 * @example
 * <sky-feature-card color="primary" icon="card_giftcard" icon-style="surface"
 *   headline="Give the gift of wellness" text="Redeemable at 200+ partner spas."
 *   cta-label="Buy gift card" cta-href="/gift-cards"></sky-feature-card>
 */
export class SkyFeatureCard extends LitElement {
  static override properties = {
    icon: { type: String },
    iconImage: { type: String, attribute: 'icon-image' },
    iconImageFailed: { state: true },
    headline: { type: String },
    text: { type: String },
    ctaLabel: { type: String, attribute: 'cta-label' },
    ctaHref: { type: String, attribute: 'cta-href' },
    ctaIcon: { type: String, attribute: 'cta-icon' },
    color: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    shape: { type: String, reflect: true },
    iconStyle: { type: String, reflect: true, attribute: 'icon-style' },
    iconShape: { type: String, reflect: true, attribute: 'icon-shape' },
    layout: { type: String, reflect: true },
    ctaColor: { type: String, reflect: true, attribute: 'cta-color' },
    image: { type: String },
    imageAlt: { type: String, attribute: 'image-alt' },
    slottedActions: { state: true },
    imageFailed: { state: true },
  };

  declare icon?: string;
  declare iconImage?: string;
  declare iconImageFailed: boolean;
  declare headline?: string;
  declare text?: string;
  declare ctaLabel?: string;
  declare ctaHref?: string;
  declare ctaIcon?: string;
  declare color: SkyColor;
  declare variant: SkyVariant;
  declare shape: SkyShape;
  declare iconStyle: SkyIconStyle;
  declare iconShape: SkyShape;
  declare layout: 'vertical' | 'horizontal';
  declare ctaColor?: 'primary' | 'secondary' | 'tertiary' | 'inverse';
  declare image?: string;
  declare imageAlt?: string;
  declare slottedActions: boolean;
  /** The image URL failed to load: show a neutral placeholder instead of a broken image. */
  declare imageFailed: boolean;

  constructor() {
    super();
    this.color = 'surface';
    this.variant = 'filled';
    this.shape = 'extra-large';
    this.iconStyle = 'filled';
    this.iconShape = 'medium';
    this.layout = 'vertical';
    this.slottedActions = false;
    this.imageFailed = false;
    this.iconImageFailed = false;
  }

  protected override willUpdate(changed: Map<string, unknown>) {
    // A new image gets a fresh try.
    if (changed.has('image')) this.imageFailed = false;
    if (changed.has('iconImage')) this.iconImageFailed = false;
  }

  static override styles = css`
    ${hostBase}
    ${colorRoles}
    ${shapeScale}
    ${cardVariants}
    ${iconContainer}
    ${typeRoles}
    ${ctaButton}
    ${mediaPlaceholderStyles}
    :host {
      block-size: 100%;
      container-type: inline-size;
    }
    /* cta-color: the button takes its own role; every pair is an M3 fill + its on-colour. */
    :host([cta-color='primary']) {
      --_accent: var(--md-sys-color-primary);
      --_on-accent: var(--md-sys-color-on-primary);
    }
    :host([cta-color='secondary']) {
      --_accent: var(--md-sys-color-secondary);
      --_on-accent: var(--md-sys-color-on-secondary);
    }
    :host([cta-color='tertiary']) {
      --_accent: var(--md-sys-color-tertiary);
      --_on-accent: var(--md-sys-color-on-tertiary);
    }
    :host([cta-color='inverse']) {
      --_accent: var(--md-sys-color-inverse-surface);
      --_on-accent: var(--md-sys-color-inverse-on-surface);
    }
    .icon--image {
      overflow: hidden;
    }
    .icon--image img {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }
    .media {
      position: relative;
      align-self: stretch;
      overflow: hidden;
      border-radius: var(--md-sys-shape-corner-medium);
      aspect-ratio: 16 / 9;
    }
    .media img {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      object-fit: cover;
    }
    :host([layout='horizontal']) .media {
      flex: 0 0 min(40%, 320px);
      aspect-ratio: 4 / 3;
    }
    .surface {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
      block-size: 100%;
      padding: 24px;
    }
    .copy {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-block-start: auto;
    }
    .actions[hidden] {
      display: none;
    }
    /* Buttons placed in the actions slot take the card's roles too, like the built-in CTA. With
       the default colour this matches Material's own button colours. */
    slot[name='actions']::slotted(*) {
      ${actionRoles}
    }
    :host([layout='horizontal']) .surface {
      flex-direction: row;
      align-items: center;
      gap: 24px;
    }
    :host([layout='horizontal']) .copy {
      flex: 1;
      gap: 4px;
    }
    :host([layout='horizontal']) .actions {
      margin-block-start: 0;
      flex-shrink: 0;
    }
    @container (max-width: 600px) {
      :host([layout='horizontal']) .surface {
        flex-direction: column;
        align-items: flex-start;
        gap: 16px;
      }
      :host([layout='horizontal']) .media {
        flex-basis: auto;
        inline-size: 100%;
        aspect-ratio: 16 / 9;
      }
    }
  `;

  protected override render() {
    return html`
      <article class="surface">
        ${this.image
          ? html`<div class="media">
              ${this.imageFailed
                ? mediaPlaceholder
                : html`<img
                    src=${this.image}
                    alt=${this.imageAlt ?? ''}
                    loading="lazy"
                    decoding="async"
                    @error=${() => (this.imageFailed = true)}
                  />`}
            </div>`
          : nothing}
        ${this.iconImage && !this.iconImageFailed
          ? html`<span class="icon icon--image">
              <img src=${this.iconImage} alt="" loading="lazy" decoding="async" @error=${() => (this.iconImageFailed = true)} />
            </span>`
          : this.icon
            ? html`<span class="icon"><md-icon aria-hidden="true">${this.icon}</md-icon></span>`
            : nothing}
        <div class="copy">
          ${this.headline
            ? html`<h3 class="title-large">${this.headline}</h3>`
            : nothing}
          ${this.text
            ? html`<p class="body-large">${this.text}</p>`
            : nothing}
          <slot></slot>
        </div>
        <div class="actions" ?hidden=${!this.ctaLabel && !this.slottedActions}>
          <slot
            name="actions"
            @slotchange=${(e: Event) =>
              (this.slottedActions = (e.target as HTMLSlotElement).assignedElements().length > 0)}
          >
            ${this.ctaLabel
              ? html`<md-filled-button class="cta" href=${this.ctaHref ?? nothing} trailing-icon>
                  ${this.ctaLabel}
                  ${this.ctaIcon ? html`<md-icon slot="icon" aria-hidden="true">${this.ctaIcon}</md-icon>` : nothing}
                </md-filled-button>`
              : nothing}
          </slot>
        </div>
      </article>
    `;
  }
}

/**
 * <sky-cta-banner> — full-width horizontal call-to-action strip. Same options as
 * `sky-feature-card`, preset to `layout="horizontal"` and `shape="large"`.
 *
 * @example
 * <sky-cta-banner color="inverse" icon="card_giftcard" icon-style="tonal" icon-shape="full"
 *   headline="Give the gift of wellness" text="Gift cards work at 200+ partner spas."
 *   cta-label="Buy gift card" cta-href="/gift-cards"></sky-cta-banner>
 */
export class SkyCtaBanner extends SkyFeatureCard {
  constructor() {
    super();
    this.layout = 'horizontal';
    this.shape = 'large';
  }
}

if (!customElements.get('sky-feature-card')) {
  customElements.define('sky-feature-card', SkyFeatureCard);
}
if (!customElements.get('sky-cta-banner')) {
  customElements.define('sky-cta-banner', SkyCtaBanner);
}

declare global {
  interface HTMLElementTagNameMap {
    'sky-feature-card': SkyFeatureCard;
    'sky-cta-banner': SkyCtaBanner;
  }
}
