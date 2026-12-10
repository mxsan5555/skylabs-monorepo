import type { CatalogFaq } from '../../../api/catalog';
import { SectionHead } from '../../components/section-head/section-head';
import { PageSection } from '../../components/page-section/page-section';
import content from '../../../content.json';

const t = content.home.faq;

/** CMS-managed FAQ. Answers are slotted light DOM so crawlers read them; hidden when empty. */
export function HomeFaq({ faqs, loading = false }: { faqs: CatalogFaq[]; loading?: boolean }) {
  if (faqs.length === 0 && loading) {
    return (
      <PageSection tone="tint" aria-labelledby="faq-heading">
        <div className="home-faq" aria-busy="true">
          <SectionHead id="faq-heading" heading={t.heading} subheading={t.subheading} />
          <span className="sr-only" role="status">
            {content.home.ui.messages.loading}
          </span>
          <sky-accordion>
            {[0, 1, 2, 3].map((i) => (
              <sky-skeleton key={i} animated shape="medium" height="3.5rem" />
            ))}
          </sky-accordion>
        </div>
      </PageSection>
    );
  }
  if (faqs.length === 0) return null;
  return (
    <PageSection tone="tint" aria-labelledby="faq-heading">
      <div className="home-faq">
        <SectionHead id="faq-heading" heading={t.heading} subheading={t.subheading} />
        <sky-accordion single>
          {faqs.map((item) => (
            <sky-accordion-item key={item.id} header={item.question}>
              {item.answer}
            </sky-accordion-item>
          ))}
        </sky-accordion>
      </div>
    </PageSection>
  );
}
