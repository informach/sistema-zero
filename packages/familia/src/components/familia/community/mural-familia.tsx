'use client'

import type { FamilyShowcaseItem } from '@sistemazero/core/family-membership'
import type { StudioRemixCapability } from '@sistemazero/member-shell/lib/studio-tier'
import { Gamepad2 } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { useFazerMinhaVersao } from '@/components/community/showcase-card'
import { useChildTone } from '@/components/familia/child-tone'
import { Vazio } from '@/components/familia/estados'
import { cn } from '@/lib/cn'
import {
  chaveDaPessoa,
  familyShowcaseHref,
  legendaDoCartao,
  type PessoaDoMural,
  pessoasDoMural,
} from '@/lib/family-showcase'
import type { FrameChild } from '@/lib/frame-child'
import { usePilotoDaFamilia } from '../crianca/piloto-da-familia'
import { RetirarDoMural } from '../crianca/retirar-do-mural'

/** O botão pequeno dos cartões, com o alvo de 44 px da mesa. */
const BOTAO = 'sz-btn-outline min-h-11 px-4 text-[0.85rem]'

export type RemixDaFamilia = { viewerId: string; capability: StudioRemixCapability | null }

/**
 * A aba "Da minha família" do Mural (Mesa da família, lote 5, prancha Mural): o título com o filtro
 * por pessoa (Todos e cada adulto e criança que tem jogo na página lida, a criança com a bolinha na
 * cor da faixa; filtra aqui no navegador e guarda a escolha em `?pessoa=`), os cartões com o selo
 * Adulto ou Criança, as jogadas, "Jogar no Kids" para a criança e "Fazer a minha versão" para o
 * jogo de outro adulto. `rodape` é o aviso das autorizações.
 */
export function MuralDaFamilia({
  items,
  kidsBase,
  criancas,
  pessoaInicial = null,
  remix = null,
  rodape,
  now,
  temMais = false,
}: {
  items: readonly FamilyShowcaseItem[]
  kidsBase: string | null
  criancas: readonly FrameChild[]
  pessoaInicial?: string | null
  remix?: RemixDaFamilia | null
  rodape?: ReactNode
  now?: Date
  /** Há mais páginas: a página vazia não afirma que a família não tem jogos. */
  temMais?: boolean
}) {
  const pessoas = pessoasDoMural(items, criancas)
  const [escolhida, setEscolhida] = useState<string | null>(pessoaInicial)
  const [agora] = useState(() => now ?? new Date())
  const pessoa = pessoas.some((p) => p.chave === escolhida) ? escolhida : null
  const visiveis = pessoa ? items.filter((item) => chaveDaPessoa(item) === pessoa) : items

  function escolher(chave: string | null) {
    setEscolhida(chave)
    const url = new URL(window.location.href)
    if (chave) url.searchParams.set('pessoa', chave)
    else url.searchParams.delete('pessoa')
    window.history.replaceState(window.history.state, '', url)
  }

  return (
    <section aria-labelledby="mural-familia-titulo" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mural-familia-titulo" className="sz-h2 m-0">
          Da minha família
        </h2>
        {pessoas.length > 1 ? (
          <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
            <legend className="sr-only">Mostrar os jogos de</legend>
            <ChipDaPessoa ativa={pessoa === null} onClick={() => escolher(null)}>
              Todos
            </ChipDaPessoa>
            {pessoas.map((p) => (
              <ChipDaPessoa
                key={p.chave}
                ativa={pessoa === p.chave}
                pessoa={p}
                onClick={() => escolher(p.chave)}
              >
                {p.nome}
              </ChipDaPessoa>
            ))}
          </fieldset>
        ) : null}
      </div>
      {items.length === 0 ? (
        temMais ? null : (
          <Vazio
            cartao
            nivel="p"
            icone={Gamepad2}
            titulo="Ainda não há jogos publicados pela sua família."
            texto="Quando alguém publicar um jogo no Mural, ele aparece aqui."
          />
        )
      ) : (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(13.9rem,100%),1fr))] gap-4.5 p-0">
          {visiveis.map((item) => (
            <li key={`${item.authorKind}:${item.threadId}`} className="flex">
              <CartaoDaFamilia
                item={item}
                pessoa={pessoas.find((p) => p.chave === chaveDaPessoa(item)) ?? null}
                kidsBase={kidsBase}
                remix={remix}
                agora={agora}
              />
            </li>
          ))}
        </ul>
      )}
      {rodape}
    </section>
  )
}

function ChipDaPessoa({
  ativa,
  pessoa,
  onClick,
  children,
}: {
  ativa: boolean
  pessoa?: PessoaDoMural
  onClick: () => void
  children: ReactNode
}) {
  const tom = useChildTone(pessoa?.crianca?.band)
  return (
    <button
      type="button"
      aria-pressed={ativa}
      onClick={onClick}
      style={tom}
      className="sz-filtro min-h-11 text-[0.85rem]"
    >
      {pessoa?.kind === 'child' ? (
        <span
          aria-hidden
          className="size-2 flex-none rounded-full bg-(--faixa,var(--pen-tinta-suave))"
        />
      ) : null}
      {children}
    </button>
  )
}

function CartaoDaFamilia({
  item,
  pessoa,
  kidsBase,
  remix,
  agora,
}: {
  item: FamilyShowcaseItem
  pessoa: PessoaDoMural | null
  kidsBase: string | null
  remix: RemixDaFamilia | null
  agora: Date
}) {
  const piloto = usePilotoDaFamilia()
  const [retirado, setRetirado] = useState(false)
  const crianca = item.authorKind === 'child'
  const tom = useChildTone(pessoa?.crianca?.band) as CSSProperties
  const href = familyShowcaseHref(item, kidsBase)
  const nome = pessoa?.nome ?? item.displayName
  if (retirado)
    return (
      <p className="sz-card p-4" role="status">
        “{item.title}” saiu do Mural. O original continua no Estúdio.
      </p>
    )
  return (
    <article
      style={tom}
      className="flex w-full flex-col overflow-hidden rounded-[18px] border border-border bg-card shadow-(--sombra-cartao)"
    >
      <div
        className={cn(
          'grid aspect-[4/3] place-items-center overflow-hidden',
          crianca
            ? 'bg-[color-mix(in_oklab,var(--faixa,var(--pen-tinta-suave))_14%,var(--card))] text-(--faixa,var(--pen-tinta-suave))'
            : item.isViewer
              ? 'bg-(--parte-aprender-suave) text-(--parte-aprender)'
              : 'bg-(--chao-2) text-muted-foreground',
        )}
      >
        {item.coverImageUrl ? (
          <img src={item.coverImageUrl} alt="" loading="lazy" className="size-full object-cover" />
        ) : (
          <Gamepad2 aria-hidden className="size-10" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <span
          className={cn(
            'sz-tag self-start',
            crianca ? 'bg-(--faixa,var(--pen-tinta-suave)) text-(--pen-cartao)' : 'sz-tag-marinho',
          )}
        >
          {crianca ? 'Criança' : 'Adulto'} · {nome}
        </span>
        <h3 className="m-0 break-words font-extrabold text-[1rem]">{item.title}</h3>
        <p className="m-0 text-[0.85rem] text-muted-foreground">{legendaDoCartao(item, agora)}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-2 pt-1">
          {crianca ? (
            href ? (
              <a href={href} target="_blank" rel="noopener" className={BOTAO}>
                Jogar no Kids
                <span className="sr-only">: {item.title} (abre em outra aba)</span>
              </a>
            ) : null
          ) : (
            <>
              {href ? (
                <Link href={href} prefetch={false} className={BOTAO}>
                  Jogar<span className="sr-only">: {item.title}</span>
                </Link>
              ) : null}
              {!item.isViewer && remix?.capability ? (
                <FazerMinhaVersao item={item} remix={remix} />
              ) : null}
            </>
          )}
        </div>
      </div>
      {piloto && crianca && item.playId ? (
        <div className="px-4 pb-4">
          <RetirarDoMural
            perfil={item.authorId}
            playId={item.playId}
            titulo={item.title}
            aoRetirar={() => setRetirado(true)}
          />
        </div>
      ) : null}
    </article>
  )
}

function FazerMinhaVersao({ item, remix }: { item: FamilyShowcaseItem; remix: RemixDaFamilia }) {
  const { busy, remix: fazer } = useFazerMinhaVersao({
    playId: item.playId,
    title: item.title,
    viewerId: remix.viewerId,
    capability: remix.capability,
  })
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void fazer()}
      className="sz-btn-quiet min-h-11 px-1.5 text-[0.85rem]"
    >
      {busy ? 'Criando a sua versão…' : 'Fazer a minha versão'}
    </button>
  )
}
