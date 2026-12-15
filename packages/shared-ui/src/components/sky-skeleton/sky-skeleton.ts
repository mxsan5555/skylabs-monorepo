import { LitElement, html, css, nothing } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';
import { hostBase, srOnly } from '../shared-styles.js';
import type { SkyShape } from '../m3-surface.js';

/**
 * <sky-skeleton> — loading placeholder drawn with Material 3 tokens only.
 *
 * `elevation` is a CSS `box-shadow` (the `--sky-elevation-1/2/3` tokens), not Shadow DOM.
 * The default (0) draws no shadow, so a skeleton looks flat unless asked otherwise.
 *
 * Without `label` the placeholder is decorative (`aria-hidden`). With `label` the host becomes a
 * polite `role="status"` region with `aria-busy`, and the label is read once by screen readers.
 * The shimmer follows the `--md-sys-motion-duration-extra-long2` token, which is 0ms under
 * `prefers-reduced-motion`, so it stops there.
 *
 * @example
 * <sky-skeleton variant="text" lines="3"></sky-skeleton>
 * <sky-skeleton variant="circle" height="3rem"></sky-skeleton>
 * <sky-skeleton height="8rem" elevation="2" animated label="Loading deal"></sky-skeleton>
 */

export type SkySkeletonVariant = 'text' | 'rectangle' | 'circle';
export type SkySkeletonElevation = 0 | 1 | 2 | 3;

const MAX_LINES = 10;

export class SkySkeleton extends LitElement {
  static override properties = {
    variant: { type: String, reflect: true },
    width: { type: String },
    height: { type: String },
    lines: { type: Number },
    elevation: { type: Number, reflect: true },
    shape: { type: String, reflect: true },
    animated: { type: Boolean, reflect: true },
    label: { type: String },
  };

  /** Form of the placeholder: a text line, a rectangle or a circle. */
  declare variant: SkySkeletonVariant;
  /** CSS width (any length). Default: full width; a circle takes its height. */
  declare width?: string;
  /** CSS height (any length). Default depends on `variant`. */
  declare height?: string;
  /** Number of stacked text lines (`variant="text"` only, 1 to 10). The last line is shorter. */
  declare lines: number;
  /** Shadow level 0 to 3, mapped to `--sky-elevation-N`. 0 draws none. */
  declare elevation: SkySkeletonElevation;
  /** M3 corner scale; default follows `variant`. */
  declare shape?: SkyShape;
  /** Shimmer sweep. Off by default; stops under reduced motion. */
  declare animated: boolean;
  /** Accessible loading text. When set the host is a polite status region. */
  declare label?: string;

  constructor() {
    super();
    this.variant = 'rectangle';
    this.lines = 1;
    this.elevation = 0;
    this.animated = false;
  }

  static override styles = css`
    ${hostBase}
    ${srOnly}
    :host {
      --_shape: var(--md-sys-shape-corner-medium);
      --_shadow: none;
      --_h: 8rem;
      position: relative;
    }
    :host([variant='text']) {
      --_shape: var(--md-sys-shape-corner-small);
      --_h: 1rem;
    }
    :host([variant='circle']) {
      --_shape: var(--md-sys-shape-corner-full);
      --_h: 3rem;
    }
    :host([shape='none']) {
      --_shape: var(--md-sys-shape-corner-none);
    }
    :host([shape='extra-small']) {
      --_shape: var(--md-sys-shape-corner-extra-small);
    }
    :host([shape='small']) {
      --_shape: var(--md-sys-shape-corner-small);
    }
    :host([shape='medium']) {
      --_shape: var(--md-sys-shape-corner-medium);
    }
    :host([shape='large']) {
      --_shape: var(--md-sys-shape-corner-large);
    }
    :host([shape='extra-large']) {
      --_shape: var(--md-sys-shape-corner-extra-large);
    }
    :host([shape='full']) {
      --_shape: var(--md-sys-shape-corner-full);
    }
    :host([elevation='1']) {
      --_shadow: var(--sky-elevation-1);
    }
    :host([elevation='2']) {
      --_shadow: var(--sky-elevation-2);
    }
    :host([elevation='3']) {
      --_shadow: var(--sky-elevation-3);
    }

    .lines {
      display: grid;
      gap: 0.5rem;
    }
    .bone {
      display: block;
      inline-size: var(--_w, 100%);
      block-size: var(--_h);
      max-inline-size: 100%;
      border-radius: var(--_shape);
      box-shadow: var(--_shadow);
      /* Highest container: the page bands and card bodies it sits on are surface to
         surface-container, so a lower role would vanish into them. */
      background-color: var(--md-sys-color-surface-container-highest);
    }
    :host([animated]) .bone {
      background-image: linear-gradient(
        90deg,
        var(--md-sys-color-surface-container-highest) 25%,
        var(--md-sys-color-surface-container-high) 50%,
        var(--md-sys-color-surface-container-highest) 75%
      );
      background-size: 1200px 100%;
      animation: shimmer var(--md-sys-motion-duration-extra-long2) ease-in-out infinite;
    }
    .bone--last {
      --_w: 60%;
    }
    @keyframes shimmer {
      from {
        background-position: -600px 0;
      }
      to {
        background-position: 600px 0;
      }
    }
  `;

  override updated(): void {
    // A labelled skeleton is one live "loading" region; an unlabelled one stays decorative.
    if (this.label) {
      this.setAttribute('role', 'status');
      this.setAttribute('aria-busy', 'true');
    } else {
      this.removeAttribute('role');
      this.removeAttribute('aria-busy');
    }
  }

  private _boneStyle(last = false): Record<string, string> {
    const style: Record<string, string> = {};
    const width = this.width || (this.variant === 'circle' ? this.height : undefined);
    if (width && !last) style['--_w'] = width;
    if (this.height) style['--_h'] = this.height;
    return style;
  }

  protected override render() {
    const count =
      this.variant === 'text' ? Math.min(Math.max(Math.floor(Number(this.lines)) || 1, 1), MAX_LINES) : 1;
    const bones =
      count === 1
        ? html`<span class="bone" style=${styleMap(this._boneStyle())} aria-hidden="true"></span>`
        : html`<span class="lines" aria-hidden="true">
            ${Array.from({ length: count }, (_, i) => {
              const last = i === count - 1;
              return html`<span
                class="bone ${last ? 'bone--last' : ''}"
                style=${styleMap(this._boneStyle(last))}
              ></span>`;
            })}
          </span>`;
    return html`${bones}${this.label ? html`<span class="sr-only">${this.label}</span>` : nothing}`;
  }
}

if (!customElements.get('sky-skeleton')) {
  customElements.define('sky-skeleton', SkySkeleton);
}

declare global {
  interface HTMLElementTagNameMap {
    'sky-skeleton': SkySkeleton;
  }
}
