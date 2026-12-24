'use client'

import { AGE_BAND_DEFINITIONS } from '@sistemazero/core/age-bands'
import type { PublicPortfolioPage } from '@sistemazero/core/hub-access'
import { Gamepad2, Play } from 'lucide-react'
import Link from 'next/link'
import { KidsBand } from './kids-band'
import { KidsSectionHeader } from './kids-section-header'
import { usePublicPortfolio } from './use-public-portfolio'

export function PublicPortfolio({
  profileId,
  viewerId,
  initial,
}: {
  profileId: string
  viewerId: string
  initial: PublicPortfolioPage | null
}) {
  const { page, pending, failed, closed, load } = usePublicPortfolio({
    profileId,
    viewerId,
    initial,
  })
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
