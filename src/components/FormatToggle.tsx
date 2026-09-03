import { formats, type FormatId } from '@/data/products'

interface FormatToggleProps {
  value: FormatId
  onChange: (value: FormatId) => void
  className?: string
}

export function FormatToggle({ value, onChange, className = '' }: FormatToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Choose a format"
      className={`inline-flex border border-ink bg-paper p-1 ${className}`}
    >
      {formats.map((format) => {
        const active = format.id === value
        return (
          <button
            key={format.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(format.id)}
            className={`u-label-tight px-4 py-2.5 transition-colors duration-300 sm:px-6 ${
              active ? 'bg-ink text-cream' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {format.name}
          </button>
        )
      })}
    </div>
  )
}
