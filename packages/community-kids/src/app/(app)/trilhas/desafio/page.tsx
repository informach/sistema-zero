import { Check, Sparkles, Zap } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArquitetoDesafio } from '@/components/kids/arquiteto/arquiteto-desafio'
import { KidsBackButton } from '@/components/kids/back-button'
import { Thumb } from '@/components/kids/band-tracks/track-parts'
import { DesafiosDoExplorador } from '@/components/kids/explorador/explorador-desafios'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { corDa, FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { FaixaCartao, FaixaSecao } from '@/components/kids/faixa/aprender-faixa'
import { KidsBand } from '@/components/kids/kids-band'
import { backToSection } from '@/components/kids/nav'
import { PedagogicalDifficultyBadges } from '@/components/kids/pedagogical-difficulty-badges'
import {
  areaName,
  bandName,
  challengeGroups,
  itemHref,
  itemStatus,
  nomeCurtoDaTrilha,
} from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { FROM_CHALLENGES } from '@/lib/course-return'
import { ageBandsReadonly, bandTracksReadonly, getMyCourseReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * Trilhas por faixa (U1, prancha "Desafio"): os itens marcados como desafio nas trilhas da faixa
 * seguinte. `?trilha=` escolhe a trilha de origem (uma por área); sem ela, a primeira. As outras
 * áreas com desafio aparecem ao lado. O dobro de XP e moedas é do Members.
 */
export default async function DesafioPage({
  searchParams,
}: {
  searchParams: Promise<{ trilha?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const [{ trilha }, view, catalog, platform] = await Promise.all([
    searchParams,
    bandTracksReadonly(),
    ageBandsReadonly(),
    getKidsPlatformContext(),
  ])
  if (!view) throw new Error('Não foi possível abrir os desafios agora. Tente de novo.')
  const back = backToSection('/trilhas/desafio')
  const voltar = back && <KidsBackButton {...back} showLabel />
  const groups = challengeGroups(view)
  const current = groups.find((group) => group.trackId === trilha) ?? groups[0]
  if (!current) redirect('/trilhas')
  const others = groups.filter((group) => group.trackId !== current.trackId)
  const area = areaName(current.areaSlug, catalog) ?? current.trackName
  if (bandTheme(platform.presentationBand) === 'arquiteto') {
    const destaque = current.items.find((item) => !item.done) ?? current.items[0]
    if (destaque) {
      // As "Situações e mudanças" moram no curso do desafio (escritas no Admin). Best-effort.
      const curso =
        destaque.kind === 'course' && destaque.slug
          ? await getMyCourseReadonly(destaque.slug).catch(() => null)
          : null
      const situacoes =
        curso?.status === 200 && curso.body?.viewMode === 'study'
          ? (curso.body.situations ?? [])
          : []
      return (
        <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
          <ArquitetoDesafio
            voltar={voltar}
            destaque={destaque}
            situacoes={situacoes}
            outros={groups.flatMap((group) => group.items).filter((item) => item !== destaque)}
          />
        </KidsBand>
      )
    }
  }
  const visual = bandVisual(platform.presentationBand)
  if (visual === 'explorador')
    // Todos os desafios numa página só, um grupo por área (24/12/2026).
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        <DesafiosDoExplorador
          grupos={[current, ...others].map((group) => ({
            id: group.trackId,
            titulo: areaName(group.areaSlug, catalog) ?? nomeCurtoDaTrilha(group.trackName),
            itens: group.items,
          }))}
          faixa={view.challenges ? bandName(view.challenges.band, catalog) : null}
        />
      </KidsBand>
    )
  if (visual) {
    // O desafio no jeito da faixa (redesenho por faixa, 11/12/2026): o bloco amarelo do desafio,
    // cada item em cartão com o que fazer, o "Como funciona" e os outros desafios.
    const comoFunciona = [
      'Você escolhe se quer fazer. Ninguém cobra.',
      'Ficou difícil? Peça ajuda em Como fazer ou para quem está com você.',
      'Pode parar no meio. Sua criação fica guardada.',
    ]
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-8">
        {voltar}
        {jeitoDeProjeto(visual) ? (
          <ConstrutorTopo titulo="Para quem quer ir além" frase={`Desafio · ${area}`} />
        ) : (
          <FaiscaCabecalho
            titulo="Para ir além"
            fala={['Para ir além', `Desafio de ${area}.`, ...comoFunciona]}
          />
        )}
        <section
          aria-label={`Desafio · ${area}`}
          className="fx-bloco flex-row! flex-wrap items-center gap-5 p-6 text-(--sz-ink)!"
          style={corDa('ajuda')}
        >
          <span className="fx-peca size-20 rounded-[1.4rem]" style={{ color: '#b98100' }}>
            <Zap className="size-10" fill="currentColor" strokeWidth={1.5} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
            <span className="sz-display text-3xl">Desafio · {area}</span>
            <span className="font-extrabold text-[#3d2a00] text-lg">
              Escolhidos da faixa seguinte. Valem XP em dobro.
            </span>
          </span>
        </section>
        <FaixaSecao visual={visual} id="desafio-itens" titulo="Os desafios">
          {current.items.map((item) => {
            const status = itemStatus(item)
            return (
              <FaixaCartao
                key={`${item.kind}:${item.id}`}
                visual={visual}
                href={itemHref(item, FROM_CHALLENGES)}
                titulo={item.title}
                linha={`${status.line} · ${status.action}`}
                icone={
                  <Zap
                    className={visual === 'faisca' ? 'size-10' : 'size-6'}
                    strokeWidth={2.25}
                    aria-hidden
                  />
                }
                capa={item.coverImageUrl}
                parte="ajuda"
                feito={item.done}
              />
            )
          })}
        </FaixaSecao>
        <section
          aria-labelledby="desafio-como"
          className="fx-carta-plana flex flex-col gap-3 p-5 md:p-6"
        >
          <h2 id="desafio-como" className="sz-display text-2xl">
            Como funciona
          </h2>
          <ul className="m-0 grid list-none gap-2.5 p-0 md:grid-cols-3">
            {comoFunciona.map((texto) => (
              <li key={texto} className="flex items-start gap-3 font-bold">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-[#2fbf71] text-white"
                >
                  <Check className="size-5" strokeWidth={3} />
                </span>
                {texto}
              </li>
            ))}
          </ul>
          <p className="flex items-start gap-3 font-bold text-(--sz-ink-muted)">
            <Sparkles className="mt-0.5 size-5 shrink-0" aria-hidden />O que você fizer aqui não se
            perde: na próxima faixa estes desafios já aparecem prontos na sua trilha.
          </p>
        </section>
        {others.length ? (
          <FaixaSecao visual={visual} id="desafio-outros" titulo="Outros desafios">
            {others.map((group) => (
              <FaixaCartao
                key={group.trackId}
                visual={visual}
                href={`/trilhas/desafio?trilha=${group.trackId}`}
                titulo={areaName(group.areaSlug, catalog) ?? group.trackName}
                linha={group.items.length === 1 ? '1 desafio' : `${group.items.length} desafios`}
                icone={
                  <Zap
                    className={visual === 'faisca' ? 'size-10' : 'size-6'}
                    strokeWidth={2.25}
                    aria-hidden
                  />
                }
                parte="ajuda"
              />
            ))}
          </FaixaSecao>
        ) : null}
      </KidsBand>
    )
  }
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <header className="flex min-w-0 flex-col gap-2">
        {voltar}
        <span className="w-fit rounded-full bg-(--sz-kids-amarelo) px-3 py-0.5 font-extrabold text-sm">
          Desafio · {area}
        </span>
        <h1 className="sz-display text-[2.5rem] leading-none">Para quem quer ir além</h1>
        <p className="m-0 text-[1.1875rem] text-muted-foreground">
          Estes desafios foram selecionados de outra faixa. Você pode experimentar com os apoios de
          que precisar, parar e voltar outro dia.
        </p>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <ul className="m-0 flex list-none flex-col rounded-3xl border-2 border-[#c98c00] border-dashed bg-[#fffaf0] px-6 py-4">
            {current.items.map((item) => {
              const href = itemHref(item, FROM_CHALLENGES)
              const status = itemStatus(item)
              return (
                <li
                  key={`${item.kind}:${item.id}`}
                  className="flex min-w-0 flex-wrap items-center gap-4 border-[#efe2c2] border-t py-4 first:border-t-0 sm:flex-nowrap"
                >
                  <Thumb
                    color="#1b5cf3"
                    label={item.title}
                    imageUrl={item.coverImageUrl}
                    className="h-[6.25rem] w-[10.625rem]"
                    small
                  />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-extrabold text-lg">{item.title}</span>
                    <PedagogicalDifficultyBadges
                      classifications={item.pedagogicalClassifications}
                      ageBand={view.band.band}
                    />
                    <span className="text-muted-foreground text-sm">
                      {status.line}
                      {item.subtitle ? ` · ${item.subtitle}` : ''}
                    </span>
                  </span>
                  {href ? (
                    <Link
                      prefetch={false}
                      href={href}
                      // Na lista de links do leitor de tela, "Começar" sozinho repetiria; vai com o nome do item.
                      aria-label={`${status.action}: ${item.title}`}
                      className="kids-3d kids-3d--sol inline-flex min-h-12 shrink-0 items-center rounded-full bg-(--sz-kids-amarelo) px-5 font-extrabold"
                    >
                      {status.action}
                    </Link>
                  ) : null}
                </li>
              )
            })}
          </ul>
          <p className="m-0 flex gap-3 rounded-2xl bg-[#fff3c4] px-6 py-4 text-sm">
            <Sparkles className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>
              <b>O que você fizer aqui não se perde.</b> Quando você chegar na próxima faixa, estes
              desafios já aparecem prontos na sua trilha nova.
            </span>
          </p>
        </div>
        <aside className="flex flex-col gap-6">
          <section className="kids-carta flex flex-col gap-3 p-7">
            <h2 className="sz-display text-xl">Como funciona</h2>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {[
                'Você escolhe se quer fazer. Ninguém cobra.',
                'Ficou difícil? Peça ajuda em Como fazer ou para quem está com você.',
                'Pode parar no meio. Sua criação fica guardada.',
              ].map((text) => (
                <li key={text} className="flex gap-2.5">
                  <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </section>
          {others.length > 0 ? (
            <section className="kids-carta flex flex-col gap-4 p-7">
              <h2 className="font-extrabold">Outros desafios</h2>
              {others.map((group) => (
                <div key={group.trackId} className="flex flex-col gap-1">
                  <span className="font-extrabold">
                    Desafio · {areaName(group.areaSlug, catalog) ?? group.trackName}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {group.items.length === 1 ? '1 desafio' : `${group.items.length} desafios`}
                  </span>
                  <Link
                    prefetch={false}
                    href={`/trilhas/desafio?trilha=${group.trackId}`}
                    className="font-extrabold text-(--sz-primary)"
                  >
                    Ver
                  </Link>
                </div>
              ))}
            </section>
          ) : null}
        </aside>
      </div>
    </KidsBand>
  )
}
