import { FilledButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import { openLocationPicker } from '../../../location/location-picker';
import { shortPlaceName } from '../../../location/short-place';
import { fillTemplate } from '../../../utils/format';
import content from '../../../content.json';
import './no-deals-panel.css';

const t = content.category.noDeals;

export interface NoDealsPanelProps {
  /** The visitor's full place label and city; the heading shows the short name, the label is the tooltip. */
  label: string | null;
  city: string | null;
  /** `hero`: compact stacked card beside the hero copy ("No deals in …"); `section`: full-width
   *  card in a page section, split into a row from 600px ("No deals near …"). */
  variant: 'hero' | 'section';
  /** Heading id, for `aria-labelledby`. */
  id?: string;
}

/**
 * Empty state for a located list with nothing near the visitor (PLANNING §4 Location, D40, ST-57):
 * a badge, a heading naming the short place ("Talwandi, Jaipur"), one line suggesting another
 * place, and a button that opens the location picker. Shared by the home hero, the home "Deals near
 * you" rail and `ListingBody`; one surface, border and button so they read as one design.
 */
export function NoDealsPanel({ label, city, variant, id }: NoDealsPanelProps) {
  const place = shortPlaceName({ label, city }) ?? t.thisArea;
  const Heading = variant === 'hero' ? 'h2' : 'h3';
  const heading = fillTemplate(variant === 'hero' ? t.headingHero : t.headingSection, { place });
  return (
    <div className={`no-deals-panel no-deals-panel--${variant}`}>
      <span className="no-deals-panel__badge">
        <Icon aria-hidden="true">location_off</Icon>
      </span>
      <div className="no-deals-panel__intro">
        <Heading id={id} className="no-deals-panel__heading" title={label ?? undefined}>
          {heading}
        </Heading>
        <p className="no-deals-panel__text">{t.text}</p>
      </div>
      <div className="no-deals-panel__action">
        <FilledButton onClick={openLocationPicker}>
          <Icon slot="icon" aria-hidden="true">
            edit_location_alt
          </Icon>
          {t.searchAnother}
        </FilledButton>
      </div>
    </div>
  );
}
