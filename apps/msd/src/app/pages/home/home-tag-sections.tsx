
import { useEffect, useState, type ReactNode } from 'react';
import { CardRail } from '../../components/card-rail/card-rail';
import { PageSection } from '../../components/page-section/page-section';
import { RailSectionSkeleton } from '../../components/loading-skeleton/page-skeletons';
import { useHydrated } from '../../../hooks/use-hydrated';
import content from '../../../content.json';
import { useVisitorLocation } from '../../../location/location-context';
import { getCatalogHomeTagSections, type CatalogDeal, type CatalogHomeTagSection, } from '../../../api/catalog';
interface HomeTagSectionsProps {
  renderDeal: (deal: CatalogDeal, section: CatalogHomeTagSection) => ReactNode;
}
export function HomeTagSections({ renderDeal }: HomeTagSectionsProps) {
  const { status: locationStatus, state: locationState, } = useVisitorLocation();
  const hydrated = useHydrated();
  const [sections, setSections] = useState<CatalogHomeTagSection[] | null>(null);
  useEffect(() => {
    if (locationStatus === 'locating') return;
    let cancelled = false;
    getCatalogHomeTagSections(locationState ?? undefined)
      .then(({ data }) => { if (!cancelled) { setSections(data ?? []); } })
      .catch(() => { if (!cancelled) { setSections([]); } });
    return () => { cancelled = true; };
  }, [locationStatus, locationState]);
  // Client only: the prerendered page has no rail here, and the first client render must match it.
  if (!sections) return hydrated ? <RailSectionSkeleton label={content.home.ui.messages.loading} card="deal" /> : null;
  return (
    <>
      {sections.map((section) => {
        if (!section.deals?.length) return null;
        const headingId = `home-tag-${section.tag.toLowerCase()}-heading`;
        return (
          <PageSection key={section.tag} tone="tint" aria-labelledby={headingId}>
            <CardRail id={headingId} heading={section.title} seeAll="See All" seeAllTo="/deals">
              {section.deals.map((deal) => renderDeal(deal, section))}
            </CardRail>
          </PageSection>
        );
      })}
    </>
  );
}
export default HomeTagSections;
