interface WordmarkProps {
  className?: string
  /** Trademark size relative to the wordmark. */
  tmClassName?: string
}

/**
 * The ALSOO.™ logotype. The trademark sits raised and small, as it does on the
 * flask label — never scaled with the type size, which would make it shout.
 */
export function Wordmark({ className = '', tmClassName = '' }: WordmarkProps) {
  return (
    <span className={`u-wordmark inline-flex items-start ${className}`}>
      ALSOO.
      <span className={`ml-[0.06em] mt-[0.12em] text-[0.32em] tracking-normal ${tmClassName}`}>
        ™
      </span>
    </span>
  )
}
