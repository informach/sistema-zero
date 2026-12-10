'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import { type PublicPortfolioPage, PublicPortfolioPageSchema } from '@sistemazero/core/hub-access'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Gamepad2, Play } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { KidsBand } from './kids-band'
import { KidsSectionHeader } from './kids-section-header'

export function PublicPortfolio({
  profileId,
  viewerId,
  initial,
}: {
  profileId: string
  viewerId: string
  initial: PublicPortfolioPage | null
}) {
  const [page, setPage] = useState(initial)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(initial === null)
  const [closed, setClosed] = useState(false)
  async function load() {
    setPending(true)
    setFailed(false)
    try {
      const query = page?.nextCursor ? `?cursor=${encodeURIComponent(page.nextCursor)}` : ''
      const response = await sessionFetch(
        `/api/perfil-publico/${encodeURIComponent(profileId)}/projetos${query}`,
        { headers: { 'x-sz-viewer': viewerId } },
      )
      if ([401, 403, 404, 409].includes(response.status)) {
        setPage(null)
        setClosed(true)
        return
      }
      if (!response.ok) throw new Error('unavailable')
      const next = PublicPortfolioPageSchema.parse(await response.json())
      if (next.profileId !== profileId) throw new Error('wrong-profile')
      const previous = page?.items ?? [],
        seen = new Set(previous.map((item) => item.publicationKey))
      setPage({
        ...next,
        items: [...previous, ...next.items.filter((item) => !seen.has(item.publicationKey))],
      })
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  const years = new Map<string, NonNullable<typeof page>['items']>()
  for (const item of page?.items ?? []) {
    const year = new Intl.DateTimeFormat('pt-BR', {
      year: 'numeric',
      timeZone: 'America/Sao_Paulo',
    }).format(new Date(item.publishedAt))
    const group = years.get(year) ?? []
    group.push(item)
    years.set(year, group)
  }
  return (
    <KidsBand tone="ceu">
      <section aria-labelledby="perfil-publico-projetos">
        <KidsSectionHeader id="perfil-publico-projetos" title="Projetos publicados" />
        <p className="mb-5 text-sm text-muted-foreground">
          As criações compartilhadas ao longo dos anos.
        </p>
        {closed ? (
          <p>Este portfólio não está disponível.</p>
        ) : (
          <>
            {page && page.items.length === 0 ? (
              <p>Ainda não há projetos públicos por aqui.</p>
            ) : null}
            {[...years].map(([year, items]) => (
              <section key={year} aria-label={`Projetos de ${year}`} className="mb-7">
                <h3 className="sz-display mb-3 text-xl">{year}</h3>
                <ul className="kids-grade-centrada [--grade-colunas:2] md:[--grade-colunas:3]">
                  {items.map((item) => (
                    <li key={item.publicationKey}>
                      <article className="kids-carta h-full rounded-3xl p-3">
                        <div className="grid aspect-video place-items-center overflow-hidden rounded-2xl bg-(--band-ceu)">
                          {item.coverUrl ? (
                            <img
                              src={item.coverUrl}
                              alt=""
                              loading="lazy"
                              width={320}
                              height={180}
                              className="size-full object-cover"
                            />
                          ) : (
                            <Gamepad2 className="size-8 text-primary/60" aria-hidden />
                          )}
                        </div>
                        <h4 className="sz-display mt-3 break-words text-lg">{item.title}</h4>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {item.ageBand
                            ? AGE_BAND_DEFINITIONS[item.ageBand].defaultName
                            : 'Faixa não registrada'}
                        </p>
                        {item.playId ? (
                          <Link
                            href={`/jogar/${encodeURIComponent(item.playId)}`}
                            className="sz-btn-gradient mt-3 flex min-h-11 items-center justify-center gap-2"
                          >
                            <Play className="size-4" aria-hidden /> Jogar
                          </Link>
                        ) : null}
                      </article>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
            {failed ? (
              <p role="status" className="mb-3">
                Não conseguimos carregar os projetos. Tente novamente.
              </p>
            ) : null}
            {!page || page.nextCursor || failed ? (
              <button
                type="button"
                className="sz-btn-gradient sz-btn-suave min-h-11"
                onClick={load}
                disabled={pending}
              >
                {pending ? 'Carregando…' : failed ? 'Tentar novamente' : 'Ver mais projetos'}
              </button>
            ) : null}
          </>
        )}
      </section>
    </KidsBand>
  )
}
