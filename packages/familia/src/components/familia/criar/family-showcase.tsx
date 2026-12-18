import { TeamGameBadge } from '@sistemazero/member-shell/components/mural-origin'
import { Gamepad2, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { MuralDaFamilia, type RemixDaFamilia } from '@/components/familia/community/mural-familia'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { FalhaParcial } from '@/components/familia/estados/falha-parcial'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import {
  capaDoJogo,
  type FamilyShowcaseState,
  jogadasTexto,
  type MuralPedido,
  pedidosTexto,
} from '@/lib/family-showcase'
import type { FrameChild } from '@/lib/frame-child'
import type { HubRead, Read } from '@/lib/home-data'
import type { HubThreadView } from '@/lib/types'

export type MuralAudience = 'adultos' | 'familia'

/** `?aba=familia` abre "Da minha família"; qualquer outro valor é o Mural dos adultos. */
export function readMuralAudience(value: string | undefined): MuralAudience {
  return value === 'familia' ? 'familia' : 'adultos'
}

export const FAMILY_MURAL_HREF = `${FAMILIA_ROUTES.mural}?aba=familia`

/**
 * "De adultos | Da minha família" (Mesa da família, lote 5, prancha Mural): o seletor claro, uma
 * caixa branca com a escolhida na tinta. Links: o endereço guarda a aba e o voltar do navegador
 * funciona.
 */
export function MuralAudienceSwitch({ current }: { current: MuralAudience }) {
  const options: { key: MuralAudience; label: string; href: string }[] = [
    { key: 'adultos', label: 'De adultos', href: FAMILIA_ROUTES.mural },
    { key: 'familia', label: 'Da minha família', href: FAMILY_MURAL_HREF },
  ]
  return (
    <nav aria-label="De quem são os jogos" className="max-w-full overflow-x-auto">
      <ul className="m-0 flex w-max list-none gap-1 rounded-[14px] border-[1.5px] border-(--linha-forte) bg-card p-1">
        {options.map((option) => {
          const active = option.key === current
          return (
            <li key={option.key}>
              <Link
                href={option.href}
                prefetch={false}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center whitespace-nowrap rounded-[10px] px-4 font-extrabold text-[0.9375rem] no-underline transition-colors',
                  active
                    ? 'bg-(--pen-tinta) text-(--pen-cartao)'
                    : 'text-foreground hover:bg-muted',
                )}
              >
                {option.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * O corpo da aba "Da minha família": os jogos já publicados pelos adultos da família e pelas
 * crianças que o adulto acompanha (`MuralDaFamilia`, com o filtro por pessoa), e o aviso das
 * autorizações (`rodape`). Sem hooks aqui: quem lê é a página.
 */
export function FamilyShowcase({
  state,
  kidsBase,
  now,
  criancas = [],
  pessoa = null,
  remix = null,
  rodape,
  tentar = true,
}: {
  state: FamilyShowcaseState
  kidsBase: string | null
  now?: Date
  criancas?: readonly FrameChild[]
  pessoa?: string | null
  remix?: RemixDaFamilia | null
  rodape?: ReactNode
  /** O "Tentar de novo" da falha; o feed do navegador tem o próprio e passa `false`. */
  tentar?: boolean
}) {
  if (state.kind === 'classification') return <AvisoAutoriaMural />
  if (state.kind === 'refused')
    return (
      <p role="status" className="sz-card m-0 p-5">
        Esta aba é só dos adultos da família.
      </p>
    )
  if (state.kind === 'unavailable')
    return (
      <section aria-labelledby="mural-familia-titulo" className="flex flex-col gap-4">
        <h2 id="mural-familia-titulo" className="sz-h2 m-0">
          Da minha família
        </h2>
        <div className="sz-card p-5">
          {tentar ? (
            <NaoDeuParaLer>
              Não consegui carregar agora. Os jogos da família voltam logo.
            </NaoDeuParaLer>
          ) : (
            <FalhaParcial tentar={false}>Não consegui carregar agora.</FalhaParcial>
          )}
        </div>
        {rodape}
      </section>
    )
  return (
    <MuralDaFamilia
      items={state.view.items}
      kidsBase={kidsBase}
      criancas={criancas}
      pessoaInicial={pessoa}
      remix={remix}
      rodape={rodape}
      now={now}
      temMais={state.view.hasMore}
    />
  )
}

/**
 * O aviso da aba (prancha Mural): só entra o que foi autorizado, e o pedido que espera pelo
 * responsável. A leitura dos pedidos que falhou tira só o link (é um convite, não um número).
 */
export function AvisoDoMural({ pedidos }: { pedidos: Read<readonly MuralPedido[]> | null }) {
  const lista = pedidos?.state === 'ok' ? pedidos.value : []
  const texto = pedidosTexto(lista.length)
  const mesmaCrianca = lista.every((p) => p.profileId === lista[0]?.profileId)
  const href =
    lista.length === 1 && lista[0]
      ? childHref(lista[0].profileId, 'semana', undefined, { pedido: lista[0].pedidoId })
      : mesmaCrianca && lista[0]
        ? childHref(lista[0].profileId, 'semana')
        : FAMILIA_ROUTES.minhaFamilia
  return (
    <div className="sz-flat flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <ShieldCheck aria-hidden className="size-6 flex-none text-(--parte-familia)" />
      <p className="m-0 min-w-0 flex-1 basis-[18rem] text-[0.9375rem]">
        Aqui aparece só o que já foi autorizado. Jogo de criança entra depois que um adulto aprova o
        pedido dela. Rascunhos dos adultos continuam privados.
      </p>
      {texto ? (
        <Link
          href={href}
          prefetch={false}
          className="-my-3 inline-block py-3 font-bold text-(--parte-familia) text-[0.9375rem]"
        >
          {texto}
        </Link>
      ) : null}
    </div>
  )
}

/**
 * "De adultos da comunidade" embaixo da aba da família (prancha Mural): os quatro jogos mais novos
 * do Mural dos adultos e "Ver todos". Falha é "Não deu para ler agora"; fechado, a parte some.
 */
export function JogosDosAdultos({ adultos }: { adultos: HubRead<readonly HubThreadView[]> }) {
  if (adultos.state === 'fechado') return null
  return (
    <section aria-labelledby="mural-adultos-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mural-adultos-titulo" className="sz-h2 m-0">
          De adultos da comunidade
        </h2>
        <Link
          href={FAMILIA_ROUTES.mural}
          prefetch={false}
          className="-my-3 inline-block py-3 font-bold text-(--parte-comunidade)"
        >
          Ver todos
        </Link>
      </div>
      {adultos.state === 'falhou' ? (
        <div className="sz-card p-5">
          <NaoDeuParaLer>Os jogos dos adultos voltam quando a leitura der certo.</NaoDeuParaLer>
        </div>
      ) : adultos.value.length === 0 ? (
        <p className="sz-card m-0 p-5 text-muted-foreground">
          Ainda não há jogos de adultos no Mural.
        </p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(13.9rem,100%),1fr))] gap-4.5 p-0">
          {adultos.value.map((jogo) => (
            <li key={jogo.id} className="flex">
              <CartaoDoAdulto jogo={jogo} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function CartaoDoAdulto({ jogo }: { jogo: HubThreadView }) {
  const autor = jogo.authorDisplayName?.trim() || 'Alguém da comunidade'
  const detalhe = jogo.challengeKey ? 'Tema do mês' : jogadasTexto(jogo.playsCount)
  const titulo = <span className="break-words font-extrabold text-[1rem]">{jogo.title}</span>
  return (
    <article className="relative flex w-full flex-col overflow-hidden rounded-[18px] border border-border bg-card shadow-(--sombra-cartao)">
      <div
        className={`grid aspect-[4/3] place-items-center overflow-hidden ${capaDoJogo(jogo.id)}`}
      >
        {jogo.coverImageUrl ? (
          <img src={jogo.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Gamepad2 aria-hidden className="size-10" />
        )}
      </div>
      <div className="flex flex-col gap-1.5 p-3.5">
        <h3 className="m-0">
          {jogo.playId ? (
            <a
              href={`/jogar/${encodeURIComponent(jogo.playId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground no-underline after:absolute after:inset-0 hover:underline"
            >
              {titulo}
              <span className="sr-only"> (abre em outra aba)</span>
            </a>
          ) : (
            titulo
          )}
        </h3>
        <p className="m-0 text-[0.85rem] text-muted-foreground">
          {jogo.isTeamGame ? (
            <TeamGameBadge className="sz-chip sz-chip-acao align-middle text-[0.85rem]" />
          ) : (
            autor
          )}
          {detalhe ? ` · ${detalhe}` : null}
        </p>
      </div>
    </article>
  )
}

export function AvisoAutoriaMural() {
  return (
    <p role="status" className="sz-card m-0 p-5">
      Para mostrar os jogos da família, precisamos confirmar a autoria de publicações antigas.{' '}
      <Link className="sz-link" href="/ajuda" prefetch={false}>
        Pedir ajuda
      </Link>
    </p>
  )
}
