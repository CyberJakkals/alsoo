import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { PageHeader } from '@/components/PageHeader'
import { Reveal } from '@/components/Reveal'
import { policies, policyList } from '@/data/policies'
import { seo } from '@/lib/seo'
import { site } from '@/config/site'

export const Route = createFileRoute('/policies/$slug')({
  loader: ({ params }) => {
    const policy = policies[params.slug]
    if (!policy) throw notFound()
    return { policy }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    return {
      meta: seo({
        title: loaderData.policy.title,
        description: loaderData.policy.intro,
      }),
    }
  },
  component: PolicyPage,
})

function PolicyPage() {
  const { policy } = Route.useLoaderData()

  return (
    <>
      <PageHeader
        kicker="The small print, without the games"
        title={policy.title}
        lede={policy.intro}
        tone="mist"
      />

      <section className="section">
        <div className="shell grid gap-12 lg:grid-cols-[0.3fr_0.7fr] lg:gap-20">
          {/* Sidebar: the other policies, plus a way out to a human. */}
          <Reveal
            as="nav"
            aria-label="Policies"
            className="lg:sticky lg:top-28 lg:self-start"
          >
            <p className="u-label mb-5 text-ink-faint">Policies</p>
            <ul className="space-y-3">
              {policyList.map((item) => {
                const current = item.slug === policy.slug
                return (
                  <li key={item.slug}>
                    <Link
                      to="/policies/$slug"
                      params={{ slug: item.slug }}
                      className="link-draw u-label-tight text-ink-soft transition-colors hover:text-ink"
                      data-active={current ? 'true' : undefined}
                      aria-current={current ? 'page' : undefined}
                    >
                      {item.title}
                    </Link>
                  </li>
                )
              })}
            </ul>

            <p className="mt-8 text-xs text-ink-faint">
              Last updated {policy.updated}
            </p>

            <p className="mt-10 max-w-[16rem] text-sm leading-relaxed text-ink-soft">
              Anything here unclear?{' '}
              <a href={`mailto:${site.email}`} className="link-draw text-ink">
                {site.email}
              </a>
            </p>
          </Reveal>

          {/* Body. Prose stays narrow so long policy text remains readable. */}
          <div className="max-w-2xl space-y-10">
            {policy.sections.map((section, index) => (
              <Reveal key={section.heading ?? index} delay={index * 40}>
                {section.heading ? (
                  <h2 className="u-display u-d4 mb-4">{section.heading}</h2>
                ) : null}

                <div className="space-y-4">
                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="leading-relaxed text-ink-soft">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.list ? (
                  <ul className="mt-5 space-y-2.5">
                    {section.list.map((entry) => (
                      <li
                        key={entry}
                        className="flex gap-3 text-sm leading-relaxed text-ink-soft"
                      >
                        <span
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ink-faint"
                          aria-hidden="true"
                        />
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="rule bg-sand">
        <div className="shell flex flex-col items-start gap-6 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="u-display u-d4">Still have a question?</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-soft">
              We would rather explain it twice than have you guess.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/contact" className="btn">
              Contact us
            </Link>
            <Link to="/faqs" className="btn btn-ghost">
              Read the FAQs
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
