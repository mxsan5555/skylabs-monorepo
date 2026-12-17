import { Icon } from '@skylabs-monorepo/shared-ui/react';
import { fillTemplate, formatINR } from '../../utils/format';
import content from '../../content.json';
import './duration-package-selector.css';

const t = content.detailPage;
const p = content.dealDetail.package;

/** A bookable duration of a service Deal or a Therapist (`DealPackage` / `TherapistPackage`).
 *  Deal packages also carry a name, people and inclusions (PLANNING §2.7). */
export interface DurationPackage {
  id: string;
  durationMinutes: number;
  sellingPrice: string | number;
  originalPrice: string | number | null;
  name?: string | null;
  persons?: number;
  inclusions?: string[];
  discountPercent?: number | null;
}

/** What `useDealPurchaseSelection` and `useTherapistPurchaseSelection` both return. */
export interface PackageSelection<P extends DurationPackage = DurationPackage> {
  packages: P[];
  activePackage: P | null;
  selectPackage: (packageId: string) => void;
}

/**
 * THE duration/price picker for every purchase entry point (deal and therapist detail pages, the
 * add-to-cart dialogs, the vendor page), driven by a purchase-selection hook. Presentational only:
 * the caller owns the data and the cart call. With no packages it renders `emptyText`, if given.
 */
export function DurationPackageSelector({
  selection,
  emptyText,
  variant = 'list',
  featuredId,
  featuredLabel,
}: {
  selection: PackageSelection;
  emptyText?: string;
  /** `cards`: roomy cards with the discount and a two-column inclusions list; the page supplies
   *  the heading (deal page). The default `list` is the compact rows used everywhere else. */
  variant?: 'list' | 'cards';
  /** `cards` only: the package that carries the `featuredLabel` badge. */
  featuredId?: string | null;
  featuredLabel?: string;
}) {
  const { packages, activePackage, selectPackage } = selection;

  if (packages.length === 0) return emptyText ? <p className="empty-state">{emptyText}</p> : null;

  if (variant === 'cards') {
    return (
      <div className="dps dps--cards" role="group" aria-label={t.packageList}>
        {packages.map((pkg) => {
          const isSel = activePackage?.id === pkg.id;
          const minutes = fillTemplate(t.packageOption, { minutes: String(pkg.durationMinutes) });
          const people = pkg.persons && pkg.persons > 1 ? fillTemplate(p.forPeople, { count: String(pkg.persons) }) : '';
          const name = pkg.name?.trim();
          const price = Number(pkg.sellingPrice);
          const original = pkg.originalPrice != null ? Number(pkg.originalPrice) : null;
          const off = pkg.discountPercent ?? (original != null && original > price ? Math.round(((original - price) / original) * 100) : 0);
          return (
            <button
              key={pkg.id}
              type="button"
              className={`dps__card${isSel ? ' dps__card--selected' : ''}`}
              onClick={() => selectPackage(pkg.id)}
              aria-pressed={isSel}
            >
              <span className="dps__card-head">
                <span className="dps__card-text">
                  <span className="dps__card-meta label-medium">
                    {[name ? minutes : '', people].filter(Boolean).join(' · ')}
                    {featuredLabel && featuredId === pkg.id && <sky-badge variant="primary" size="small">{featuredLabel}</sky-badge>}
                  </span>
                  <span className="dps__card-title title-medium">{name || minutes}</span>
                </span>
                <span className="dps__card-price">
                  <strong className="title-large">{formatINR(price)}</strong>
                  {original != null && original > price && (
                    <span className="dps__card-was body-small">
                      <s aria-label={fillTemplate(t.originalPrice, { price: formatINR(original) })}>{formatINR(original)}</s>
                      {off > 0 && <span className="dps__card-off">-{off}%</span>}
                    </span>
                  )}
                </span>
              </span>
              {pkg.inclusions && pkg.inclusions.length > 0 && (
                <ul className="dps__card-inclusions body-small" aria-label={p.includes}>
                  {pkg.inclusions.map((item) => (
                    <li key={item}>
                      <Icon aria-hidden="true">check</Icon>
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="dps">
      <div className="dps__section">
        <p className="dps__label">{t.selectPackage}</p>
        <div className="dps__package-list" role="group" aria-label={t.packageList}>
          {packages.map((pkg) => {
            const isSel = activePackage?.id === pkg.id;
            const minutes = fillTemplate(t.packageOption, { minutes: String(pkg.durationMinutes) });
            const people = pkg.persons && pkg.persons > 1 ? fillTemplate(p.forPeople, { count: String(pkg.persons) }) : '';
            const label = pkg.name?.trim() || minutes;
            const meta = [pkg.name?.trim() ? minutes : '', people].filter(Boolean).join(' · ');
            const price = Number(pkg.sellingPrice);
            return (
              <button
                key={pkg.id}
                type="button"
                className={`dps__package-row${isSel ? ' dps__package-row--selected' : ''}`}
                onClick={() => selectPackage(pkg.id)}
                aria-pressed={isSel}
              >
                <span className="dps__package-text">
                  <span className="dps__package-label">{label}</span>
                  {meta && <span className="dps__package-meta">{meta}</span>}
                  {pkg.inclusions && pkg.inclusions.length > 0 && (
                    <span className="dps__package-meta">
                      {p.includes}: {pkg.inclusions.join(', ')}
                    </span>
                  )}
                </span>
                <span className="dps__package-price-wrap">
                  <strong className="dps__package-price">{formatINR(price)}</strong>
                  {pkg.originalPrice != null && Number(pkg.originalPrice) !== price && (
                    <s className="dps__package-orig" aria-label={fillTemplate(t.originalPrice, { price: formatINR(Number(pkg.originalPrice)) })}>
                      {formatINR(Number(pkg.originalPrice))}
                    </s>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default DurationPackageSelector;
