import type { AgeBand } from '@sistemazero/core/age-bands'
import { kidsLearningGuidance } from '@sistemazero/core/kids-platform'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import Link from 'next/link'

export function LearningOrientation({ band }: { band: AgeBand | null }) {
  const guide = kidsLearningGuidance(band)
  return (
    <section
      aria-label="Orientação para experimentar"
      className="kids-carta flex flex-col gap-4 p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="sz-display text-xl">{guide.title}</h2>
        <ZappyOuvirButton textos={[guide.title, ...guide.steps]} />
      </div>
      <ol className="grid list-inside list-decimal gap-3 text-lg md:grid-cols-3">
        {guide.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <Link
        href="/como-fazer"
        className="inline-flex min-h-11 w-fit items-center font-bold underline"
      >
        Ver exemplos e pedir ajuda
      </Link>
    </section>
  )
}
