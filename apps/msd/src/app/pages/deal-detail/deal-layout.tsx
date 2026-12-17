import type { ReactNode } from 'react';
import { FilledButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import type { CatalogDealDetail, CatalogDealDetailPackage } from '../../../api/catalog';
import { fillTemplate, formatINR } from '../../../utils/format';
import { groupOpeningHours } from '../../../utils/opening-hours';
import { QuantityStepper } from '../../components/quantity-stepper/quantity-stepper';
import content from '../../../content.json';

const t = content.dealDetail;
const L = t.layout;
const d = content.detailPage;

/** The cells under the title: cheapest package, duration range, best saving. Only real package
 *  data; a deal without packages falls back to its own synced price and duration. */
export function dealFacts(deal: CatalogDealDetail) {
  const pkgs = deal.packages;
  const cheapest = pkgs.length ? pkgs.reduce((a, b) => (Number(b.sellingPrice) < Number(a.sellingPrice) ? b : a)) : null;
  const minutes = pkgs.length ? pkgs.map((p) => p.durationMinutes) : deal.durationMinutes ? [deal.durationMinutes] : [];
  const offs = pkgs.map((p) => p.discountPercent ?? 0);
  return {
    price: cheapest ? Number(cheapest.sellingPrice) : Number(deal.salePrice),
    original: cheapest?.originalPrice != null ? Number(cheapest.originalPrice) : deal.originalPrice ? Number(deal.originalPrice) : null,
    minMinutes: minutes.length ? Math.min(...minutes) : null,
    maxMinutes: minutes.length ? Math.max(...minutes) : null,
    maxOff: offs.length ? Math.max(...offs) : (deal.discountPercent ?? 0),
  };
}

export function DealFactsGrid({ deal }: { deal: CatalogDealDetail }) {
  const f = dealFacts(deal);
  const duration =
    f.minMinutes == null
      ? null
      : f.minMinutes === f.maxMinutes
        ? fillTemplate(d.packageOption, { minutes: String(f.minMinutes) })
        : fillTemplate(L.durationRange, { min: String(f.minMinutes), max: String(f.maxMinutes) });
  return (
    <dl className="detail-page__facts-grid">
      <div>
        <dt className="label-small">{L.startingPrice}</dt>
        <dd className="title-large">
          {formatINR(f.price)}
          {f.original != null && f.original > f.price && (
            <s className="body-small" aria-label={fillTemplate(d.originalPrice, { price: formatINR(f.original) })}>{formatINR(f.original)}</s>
          )}
        </dd>
      </div>
      {duration && (
        <div>
          <dt className="label-small">{L.duration}</dt>
          <dd className="title-large">{duration}</dd>
        </div>
      )}
      {f.maxOff > 0 && (
        <div>
          <dt className="label-small">{L.savings}</dt>
          <dd className="title-large detail-page__saving">{fillTemplate(L.upTo, { percent: String(f.maxOff) })}</dd>
        </div>
      )}
    </dl>
  );
}

/** The sticky card beside the packages: the chosen package, quantity, and Add to cart. */
export function DealBuyCard({
  pkg,
  unitPrice,
  originalPrice,
  discountPct,
  quantity,
  maxQuantity,
  onQuantityChange,
  onAdd,
  addDisabled,
  soldOut,
  error,
  notes,
}: {
  pkg: CatalogDealDetailPackage | undefined;
  unitPrice: number;
  originalPrice?: number;
  discountPct: number;
  quantity: number;
  maxQuantity?: number;
  onQuantityChange: (quantity: number) => void;
  onAdd: () => void;
  addDisabled: boolean;
  soldOut: boolean;
  error: string;
  notes?: ReactNode;
}) {
  const atMax = maxQuantity !== undefined && quantity >= maxQuantity;
  const minutes = pkg ? fillTemplate(d.packageOption, { minutes: String(pkg.durationMinutes) }) : '';
  const people = pkg?.persons && pkg.persons > 1 ? fillTemplate(t.package.forPeople, { count: String(pkg.persons) }) : '';
  const title = pkg?.name?.trim() || minutes;
  const meta = [pkg?.name?.trim() ? minutes : '', people].filter(Boolean).join(' · ');
  const saving = originalPrice != null && originalPrice > unitPrice ? originalPrice - unitPrice : 0;
  return (
    <section className="detail-page__card detail-page__buy-card" aria-labelledby="detail-buy-heading">
      <div className="detail-page__buy-head">
        <p className="detail-page__eyebrow label-small">{L.selectedPackage}</p>
        {discountPct > 0 && <sky-badge variant="primary" size="small">{fillTemplate(L.off, { percent: String(discountPct) })}</sky-badge>}
      </div>
      <h2 id="detail-buy-heading" className="title-medium detail-page__heading">{title}</h2>
      {meta && <p className="body-small detail-page__muted">{meta}</p>}
      <div className="detail-page__row">
        <div>
          <div className="detail-page__price-row">
            <span className="detail-page__price headline-small">{formatINR(unitPrice)}</span>
            {originalPrice != null && originalPrice > unitPrice && (
              <s className="detail-page__original-price body-medium" aria-label={fillTemplate(d.originalPrice, { price: formatINR(originalPrice) })}>
                {formatINR(originalPrice)}
              </s>
            )}
          </div>
          {saving > 0 && <p className="body-small detail-page__saving">{fillTemplate(L.saveAmount, { amount: formatINR(saving) })}</p>}
        </div>
        <span id="detail-quantity" className="sr-only">{L.quantity}</span>
        <QuantityStepper
          value={quantity}
          onChange={onQuantityChange}
          max={soldOut || atMax ? quantity : maxQuantity}
          labelledBy="detail-quantity"
          decreaseLabel={d.decrease}
          increaseLabel={d.increase}
        />
      </div>
      {pkg?.inclusions && pkg.inclusions.length > 0 && (
        <ul className="detail-page__check-list body-small" aria-label={t.package.includes}>
          {pkg.inclusions.map((item) => (
            <li key={item}>
              <Icon aria-hidden="true">check</Icon>
              {item}
            </li>
          ))}
        </ul>
      )}
      <FilledButton type="button" className="detail-page__add-btn" onClick={onAdd} disabled={addDisabled || soldOut}>
        <Icon slot="icon" aria-hidden="true">{soldOut ? 'block' : 'shopping_bag'}</Icon>
        {soldOut ? d.soldOut : fillTemplate(L.addToCartPrice, { price: formatINR(unitPrice * quantity) })}
      </FilledButton>
      {notes}
      {error && <p className="error-state" role="alert">{error}</p>}
    </section>
  );
}

/** Highlights beside Redemption & hours, all from the deal and its branch. */
export function DealInfoCard({ deal, validity }: { deal: CatalogDealDetail; validity: string | null }) {
  const hours = deal.branch?.openingHours;
  const groups = hours && Object.keys(hours).length > 0 ? groupOpeningHours(hours, content.vendor.days, content.vendor.labels.closed) : [];
  const hasHighlights = deal.highlights.length > 0;
  return (
    <section className="detail-page__card detail-page__info" aria-label={L.redemptionAndHours}>
      {hasHighlights && (
        <div className="detail-page__info-col">
          <h2 className="detail-page__eyebrow label-large">{t.highlights}</h2>
          <ul className="detail-page__check-list body-medium" aria-label={t.highlights}>
            {deal.highlights.map((h) => (
              <li key={h}>
                <Icon aria-hidden="true">check_circle</Icon>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="detail-page__info-col">
        <h2 className="detail-page__eyebrow label-large">{L.redemptionAndHours}</h2>
        <dl className="detail-page__terms body-medium">
          {deal.branch && (
            <div>
              <dt>{L.hours}</dt>
              <dd>
                {groups.length > 0 ? (
                  groups.map((g) => (
                    <span key={g.days} className="detail-page__hours-line">
                      {g.days} · {g.time}
                    </span>
                  ))
                ) : (
                  content.vendor.labels.timingsNotAvailable
                )}
              </dd>
            </div>
          )}
          {validity && (
            <div>
              <dt>{L.validity}</dt>
              <dd>{validity}</dd>
            </div>
          )}
          <div>
            <dt>{L.booking}</dt>
            <dd>
              {deal.bookingRequired ? t.redeem.bookingRequired : t.redeem.walkIn}
              {deal.bookingInstructions && <span className="detail-page__hours-line">{deal.bookingInstructions}</span>}
            </dd>
          </div>
          <div>
            <dt>{L.cancellation}</dt>
            <dd>
              {t.cancellation[deal.cancellationPolicy] ?? t.cancellation.FREE_24H}
              {deal.cancellationNote && <span className="detail-page__hours-line">{deal.cancellationNote}</span>}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
