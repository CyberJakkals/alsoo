import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'

export interface AccordionItem {
  question: string
  answer: string
}

interface AccordionProps {
  items: Array<AccordionItem>
  /** Index open on first render, or `null` for all closed. */
  initial?: number | null
}

export function Accordion({ items, initial = 0 }: AccordionProps) {
  const [open, setOpen] = useState<number | null>(initial)

  return (
    <div className="border-t border-line">
      {items.map((item, index) => {
        const isOpen = open === index
        return (
          <div key={item.question} className="border-b border-line">
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="group flex w-full items-start justify-between gap-6 py-5 text-left"
              >
                <span className="u-display text-[0.9375rem] leading-snug transition-opacity group-hover:opacity-60 lg:text-base">
                  {item.question}
                </span>
                <span className="mt-0.5 shrink-0 text-ink-faint transition-colors group-hover:text-ink">
                  {isOpen ? (
                    <Minus size={17} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Plus size={17} strokeWidth={2} aria-hidden="true" />
                  )}
                </span>
              </button>
            </h3>
            <div
              className="grid transition-[grid-template-rows] duration-400"
              style={{
                gridTemplateRows: isOpen ? '1fr' : '0fr',
                transitionTimingFunction: 'var(--ease-out-soft)',
              }}
            >
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-6 pr-10 text-[0.9375rem] leading-relaxed text-ink-soft">
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
