import { Link } from 'react-router-dom';
import type { CatalogCategoryWithChildren } from '../../../api/catalog';
import { categoryHref } from '../../../catalog/catalog-shell';
import { categoryIcon } from '../../../catalog/category-icon';
import { SectionHead } from '../../components/section-head/section-head';
import { PageSection } from '../../components/page-section/page-section';
import content from '../../../content.json';

const { home } = content;
const t = home.sections.browseByCategory;

/** "1 treatment" / "{n} treatments"; nothing at 0. */
function tileText(count: number): string | undefined {
  if (count === 0) return undefined;
  return count === 1 ? home.categoryTileTextOne : home.categoryTileText.replace('{count}', String(count));
}

/** Category tiles. The heading + link are slotted light DOM so crawlers see real links. */
export function CategoryTiles({ categories, loading = false }: { categories: CatalogCategoryWithChildren[]; loading?: boolean }) {
  return (
    <PageSection aria-labelledby="category-heading">
      <SectionHead id="category-heading" heading={t.heading} seeAll={t.seeAll} seeAllTo={t.seeAllTo} />
      {loading && categories.length === 0 ? (
        <ul className="home-cats" role="status" aria-busy="true">
          <li className="sr-only">{home.ui.messages.loading}</li>
          {Array.from({ length: 10 }, (_, i) => (
            <li key={i}>
              <sky-skeleton animated shape="large" height="9rem" />
            </li>
          ))}
        </ul>
      ) : (
      /* list-style: none drops list semantics in Safari; the explicit role restores them. */
      /* eslint-disable-next-line jsx-a11y/no-redundant-roles */
      <ul className="home-cats" role="list">
        {categories.map((cat) => {
          const text = tileText(cat.children.length);
          return (
            <li key={cat.id}>
              <sky-tile-card
                color="secondary"
                icon-style="surface"
                icon={categoryIcon(cat.slug)}
                {...(text ? { text } : {})}
              >
                <h3 slot="headline" className="home-cats__name title-medium">
                  <Link to={categoryHref(cat.slug)} className="home-cats__link">
                    {cat.name}
                  </Link>
                </h3>
              </sky-tile-card>
            </li>
          );
        })}
      </ul>
      )}
    </PageSection>
  );
}
