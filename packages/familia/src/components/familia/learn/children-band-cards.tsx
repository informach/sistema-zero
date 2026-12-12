'use client'

import { type AgeBand, nextAgeBand } from '@sistemazero/core/age-bands'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { useChildrenStats } from '@/app/(app)/minha-familia/_components/use-children-stats'
import { useBandNames } from '@/components/familia/band-names-provider'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export interface FamilyChild {
  readonly id: string
  readonly name: string
}

function initial(name: string): string {
  return name.trim()[0]?.toUpperCase() ?? '?'
}

/**
 * "A trilha dos seus filhos" (trilhas por faixa, U2: prancha Fam-Trilha): na página de uma trilha
 * do adulto, a trilha da mesma área na faixa de cada filho, com o feito. O resumo é o da área dos
 * pais (a autorização de cada filho é conferida no members); sem filho ou sem a leitura, nada.
 */
export function ChildrenTrackCard({
  family,
  areaSlug,
}: {
  family: readonly FamilyChild[]
  areaSlug: string | null
}) {
  const stats = useChildrenStats(family.length > 0 && areaSlug !== null)
  if (stats.state !== 'ready') return null
  const rows = family.flatMap((child) => {
    const dashboard = stats.children.find((item) => item.profileId === child.id)
    const track =
      dashboard?.tracks.state === 'read'
        ? dashboard.tracks.items.find((item) => item.areaSlug === areaSlug)
        : undefined
    return track ? [{ child, track }] : []
  })
  if (rows.length === 0) return null
  return (
    <section aria-labelledby="trilha-dos-filhos" className="sz-card flex flex-col gap-3 p-6">
      <h2 id="trilha-dos-filhos" className="sz-h3">
        A trilha dos seus filhos
      </h2>
      <ul className="m-0 flex list-none flex-col p-0">
        {rows.map(({ child, track }) => (
          <li
            key={child.id}
            className="flex items-center gap-3 border-border border-t py-3 first:border-t-0"
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-(--acao-tint) font-extrabold"
            >
              {initial(child.name)}
            </span>
            <span className="flex min-w-0 flex-col">
              <strong>{child.name}</strong>
              <span className="text-muted-foreground text-sm">
                {track.name} · {track.done} de {track.total}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <Link href={FAMILIA_ROUTES.minhaFamilia} prefetch={false} className="sz-link font-bold">
        Acompanhar em Minha família
      </Link>
    </section>
  )
}

/** O guia de uma faixa para os pais (o curso que a autoria marcou como guia da faixa). */
export interface BandGuide {
  readonly band: AgeBand
  readonly slug: string
  readonly title: string
}

const joinNames = (names: readonly string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`

/**
 * "Guias das faixas dos seus filhos" (prancha Fam-Aprender): o guia da faixa de cada filho e o da
 * faixa seguinte ("o que esperar, o que não cobrar e como apoiar"). Só as faixas que têm guia.
 */
export function ChildrenBandGuides({
  family,
  guides,
}: {
  family: readonly FamilyChild[]
  guides: readonly BandGuide[]
}) {
  const stats = useChildrenStats(family.length > 0 && guides.length > 0)
  const names = useBandNames()
  if (stats.state !== 'ready') return null
  const byBand = new Map<AgeBand, string[]>()
  for (const child of family) {
    const band = stats.children.find((item) => item.profileId === child.id)?.band.band
    if (band) byBand.set(band, [...(byBand.get(band) ?? []), child.name])
  }
  // A faixa seguinte de cada filho, com quem chega nela (a que já é a de outro filho fica como dele).
  const byNext = new Map<AgeBand, string[]>()
  for (const [band, names] of byBand) {
    const after = nextAgeBand(band)
    if (after && !byBand.has(after)) byNext.set(after, [...(byNext.get(after) ?? []), ...names])
  }
  const cards = guides.flatMap((guide) => {
    const now = byBand.get(guide.band)
    if (now) return [{ guide, line: joinNames(now) }]
    const soon = byNext.get(guide.band)
    if (soon)
      return [
        {
          guide,
          line: family.length > 1 ? `a próxima faixa de ${joinNames(soon)}` : 'a próxima faixa',
        },
      ]
    return []
  })
  if (cards.length === 0) return null
  return (
    <section aria-labelledby="guias-das-faixas" className="sz-card flex flex-col gap-4 p-6 md:p-7">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="guias-das-faixas" className="sz-h2">
          Guias das faixas dos seus filhos
        </h2>
        <span className="text-muted-foreground text-sm">
          O que esperar, o que não cobrar e como apoiar
        </span>
      </div>
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {cards.map(({ guide, line }) => (
          <li
            key={guide.band}
            className="flex items-center gap-4 rounded-[1.1rem] bg-background p-4"
          >
            <span
              aria-hidden="true"
              className="flex h-[4.5rem] w-[7.5rem] shrink-0 items-end rounded-[0.9rem] p-2.5 font-extrabold text-[0.8rem] text-white"
              style={{ backgroundColor: names.color(guide.band) }}
            >
              {names.label(guide.band)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <strong>Guia da faixa {names.label(guide.band)}</strong>
              <span className="text-muted-foreground text-sm">
                {names.ageLabel(guide.band)} · {line}
              </span>
            </span>
            <Link
              href={`/cursos/${encodeURIComponent(guide.slug)}`}
              prefetch={false}
              aria-label={`Abrir o guia da faixa ${names.label(guide.band)}`}
              className="sz-btn-outline sz-btn-sm shrink-0"
            >
              Abrir
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
