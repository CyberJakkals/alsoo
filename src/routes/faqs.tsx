import { Link, createFileRoute } from '@tanstack/react-router'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { Accordion } from '@/components/Accordion'
import { faqGroups, allFaqs } from '@/data/faqs'
import { seo } from '@/lib/seo'
import { site } from '@/config/site'

export const Route = createFileRoute('/faqs')({
  head: () => ({
    meta: seo({
      title: 'FAQs',
      description:
        'Straight answers about the two ALSOO. formats, what is inside, how to make it, storage, delivery and returns.',
    }),
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: allFaqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        }),
      },
    ],
  }),
  component: Faqs,
})

function Faqs() {
  return (
    <>
      <PageHeader
        kicker="Questions"
        title={
          <>
            Everything you
            <br />
            might ask.
          </>
        }
        lede="No wellness jargon, no hedging. If your question is not here, email us and we will answer it properly — and probably add it to this page."
        tone="cream"
      />

      <section className="section">
        <div className="shell grid gap-12 lg:grid-cols-[0.32fr_0.68fr] lg:gap-20">
          {/* Sticky index — small enough to be useful, not a second navigation. */}
          <Reveal as="nav" aria-label="FAQ sections" className="lg:sticky lg:top-28 lg:self-start">
            <p className="u-label mb-5 text-ink-faint">Jump to</p>
            <ul className="space-y-3">
              {faqGroups.map((group) => (
                <li key={group.id}>
                  <a
                    href={`#${group.id}`}
                    className="link-draw u-label-tight text-ink-soft transition-colors hover:text-ink"
                  >
                    {group.title}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[16rem] text-sm leading-relaxed text-ink-soft">
              Still stuck?{' '}
              <a href={`mailto:${site.email}`} className="link-draw text-ink">
                {site.email}
              </a>
            </p>
          </Reveal>

          <div className="space-y-14">
            {faqGroups.map((group, index) => (
              <Reveal
                key={group.id}
                id={group.id}
                delay={index * 60}
                className="scroll-mt-28"
              >
                <h2 className="u-display u-d3 mb-6">{group.title}</h2>
                <Accordion items={group.items} initial={index === 0 ? 0 : null} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="rule bg-ink text-cream">
        <div className="shell flex flex-col items-start gap-8 py-16 lg:flex-row lg:items-end lg:justify-between lg:py-20">
          <div>
            <p className="u-label mb-4 text-cream/55">One more thing</p>
            <h2 className="u-display u-d2 max-w-xl">
              We would rather over-explain than oversell.
            </h2>
            <p className="u-lede mt-5 max-w-lg text-cream/70">
              Everything we put on the flask is on the site too. If you want the
              detail behind a claim, ask us — we will send you the label.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn btn-light">
              Ask a question
            </Link>
            <Link to="/ingredients" className="btn border-cream/35 bg-transparent text-cream hover:bg-cream hover:text-ink">
              What is inside
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
