'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type { ProjectCheckOutcome } from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Check, CircleHelp, Coins, Target, X, Zap } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import type { GamificationDelta } from '@/lib/types'
import { corDa } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'

/**
 * A barra de cima da aula do Explorador (proposta visual de 11/12/2026, pranchas P5 a P7): o X que
 * volta ao curso, a barra de progresso, as moedas e o Me ajuda sempre à vista.
 */
export function ExploradorAulaTopo({
  cursoHref,
  cursoNome,
  percentual,
  moedas,
}: {
  cursoHref: string
  cursoNome: string
  percentual: number
  moedas: number | null
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] items-center gap-4">
      <Link
        href={cursoHref}
        prefetch={false}
        aria-label={`Sair da aula e voltar ao curso ${cursoNome}`}
        className="grid size-12 shrink-0 place-items-center rounded-2xl text-(--sz-ink-muted) hover:bg-(--sz-surface-2)"
      >
        <X className="size-7" strokeWidth={3} aria-hidden />
      </Link>
      <div
        role="progressbar"
        aria-label="Quanto da aula você já fez"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentual}
        className="h-5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#dde5f0]"
      >
        <div
          className="h-full rounded-full bg-[#2fbf71] shadow-[inset_0_-4px_0_rgb(0_0_0/0.12),inset_0_4px_0_rgb(255_255_255/0.35)] transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${Math.max(percentual, 4)}%` }}
        />
      </div>
      {moedas !== null ? (
        <span className="flex items-center gap-1.5 font-black text-[#8a6100] text-lg">
          <Coins className="size-6" aria-hidden />
          {moedas}
          <span className="sr-only"> moedas Zappy</span>
        </span>
      ) : null}
      <Link
        href="/como-fazer"
        prefetch={false}
        className="fx-botao fx-botao--ex min-h-12 shrink-0 px-4 text-base text-(--sz-ink)"
        style={corDa('ajuda')}
      >
        <CircleHelp className="size-5" aria-hidden />
        <span className="hidden sm:inline">Me ajuda</span>
      </Link>
    </div>
  )
}

export interface PassoDoPlano {
  texto: string
  estado: 'feito' | 'agora' | 'depois'
}

/**
 * O plano da parte (os objetivos obrigatórios), sempre à vista e marcando o que já foi feito. O
 * guia: "Use uma lista visual que permaneça acessível; deixe que marque as etapas concluídas."
 */
export function planoDaParte({
  objetivos,
  guardados,
  resposta,
}: {
  objetivos: readonly { id: string; label: string; optional?: boolean }[]
  /** O resultado guardado da última verificação desta revisão (por id). */
  guardados: SectionProgressView['sections'][number]['objectives']
  /** A verificação feita agora nesta tela (por rótulo, como vem no resultado). */
  resposta: ProjectCheckOutcome | null
}): PassoDoPlano[] {
  const feitos = new Set<string>()
  for (const resultado of guardados ?? []) if (resultado.passed) feitos.add(resultado.id)
  const feitosAgora = new Set(
    (resposta?.objectives ?? []).filter((o) => o.passed).map((o) => o.label),
  )
  let agora = false
  return objetivos
    .filter((objetivo) => !objetivo.optional)
    .map((objetivo) => {
      if (feitos.has(objetivo.id) || feitosAgora.has(objetivo.label))
        return { texto: objetivo.label, estado: 'feito' as const }
      if (!agora) {
        agora = true
        return { texto: objetivo.label, estado: 'agora' as const }
      }
      return { texto: objetivo.label, estado: 'depois' as const }
    })
}

export function ExploradorPlano({ passos }: { passos: readonly PassoDoPlano[] }) {
  if (!passos.length) return null
  return (
    <section
      aria-label="Seu plano"
      className="fx-carta-plana mx-auto flex w-full max-w-[1100px] flex-col gap-3 p-4 md:p-5"
    >
      <div className="flex items-center gap-3">
        <h2 className="font-black text-(--sz-ink-muted) text-sm uppercase tracking-[0.08em]">
          Seu plano
        </h2>
        <ZappyOuvirButton
          textos={passos.map((passo, index) => `${index + 1}. ${passo.texto}`)}
          className="fx-ouvir min-h-10 px-3"
        />
      </div>
      <ol className="m-0 grid list-none gap-2 p-0 md:grid-cols-2 xl:grid-cols-3">
        {passos.map((passo, index) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos objetivos é a da autoria
            key={index}
            className="fx-passo"
            data-estado={passo.estado}
            aria-current={passo.estado === 'agora' ? 'step' : undefined}
          >
            <span className="fx-passo-bola" aria-hidden>
              {passo.estado === 'feito' ? <Check className="size-5" strokeWidth={3} /> : index + 1}
            </span>
            <span className="text-base leading-snug">
              {passo.texto}
              {passo.estado === 'feito' ? <span className="sr-only"> (feito)</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Ladrilho({
  cor,
  rotulo,
  valor,
  icone,
}: {
  cor: string
  rotulo: string
  valor: string
  icone: ReactNode
}) {
  return (
    <div className="flex-1 rounded-[1.25rem] p-1" style={{ background: cor }}>
      <p className="py-1.5 text-center font-black text-sm text-white uppercase tracking-[0.06em]">
        {rotulo}
      </p>
      <p
        className="flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 font-black text-3xl"
        style={{ color: cor }}
      >
        {icone}
        {valor}
      </p>
    </div>
  )
}

/**
 * O fim da aula do Explorador (proposta visual de 11/12/2026, prancha P7): o Zappy comemorando, os
 * três ladrilhos (XP, moedas e previsões certas) e o "Conte o que você mudou" (`conte`), antes do
 * Continuar. O guia: aceitar relato oral, desenho ou palavras curtas para mostrar o que aprendeu.
 */
export function ExploradorAulaConcluida({
  ganhos,
  previsoes,
  publicacaoPendente = false,
  proximaHref,
  cursoHref,
  conte,
  onFechar,
}: {
  ganhos: GamificationDelta | null
  previsoes: { certas: number; total: number } | null
  publicacaoPendente?: boolean
  proximaHref: string | null
  cursoHref: string
  /** O "Conte o que você mudou" (a reflexão da aula). */
  conte?: ReactNode
  onFechar: () => void
}) {
  const titulo = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titulo.current?.focus()
  }, [])
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="explorador-aula-concluida"
      className="fixed inset-0 z-[80] flex flex-col items-center gap-6 overflow-y-auto bg-white px-6 pt-10 pb-32"
    >
      <KidsMascot expression="celebrating" className="size-44 shrink-0" />
      <h2
        id="explorador-aula-concluida"
        ref={titulo}
        tabIndex={-1}
        className="sz-display text-5xl text-[#b98100] outline-none"
      >
        Aula concluída!
      </h2>
      <div className="flex w-full max-w-3xl flex-wrap gap-4">
        <Ladrilho
          cor="#e8a317"
          rotulo="XP ganho"
          valor={`+${ganhos?.xpAwarded ?? 0}`}
          icone={<Zap className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />}
        />
        <Ladrilho
          cor="#1b5cf3"
          rotulo="Moedas"
          valor={`+${ganhos?.coinsAwarded ?? 0}`}
          icone={<Coins className="size-7" aria-hidden />}
        />
        {previsoes && previsoes.total > 0 ? (
          <Ladrilho
            cor="#58a700"
            rotulo="Previsões"
            valor={`${previsoes.certas} de ${previsoes.total}`}
            icone={<Target className="size-7" aria-hidden />}
          />
        ) : null}
      </div>
      {publicacaoPendente ? (
        <p className="rounded-[1.25rem] bg-(--sz-yellow-surface) px-5 py-3 font-black text-[#5c4400] text-lg">
          Falta mostrar seu jogo no Mural. Peça ajuda a um adulto.
        </p>
      ) : null}
      {conte}
      <footer className="fixed inset-x-0 bottom-0 flex items-center justify-end gap-4 bg-white px-6 py-5 shadow-[0_-2px_0_var(--sz-line)] md:px-11">
        <Link
          href={proximaHref ?? cursoHref}
          prefetch={false}
          className={cn('fx-botao fx-botao--g fx-botao--ex')}
          style={corDa('aprender')}
          onClick={onFechar}
        >
          Continuar
        </Link>
      </footer>
    </div>
  )
}
