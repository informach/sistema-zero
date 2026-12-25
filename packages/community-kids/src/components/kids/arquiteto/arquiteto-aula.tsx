'use client'

import type { LessonGame } from '@sistemazero/member-shell/components/lesson-player-context'
import {
  type LeaguePosition,
  LeaguePositionReplySchema,
} from '@sistemazero/member-shell/lib/league-position'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Check, CircleHelp, Play, X, Zap } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useId, useState } from 'react'
import { apiGet } from '@/lib/api'
import { tierInfo } from '@/lib/league-info'
import type { GamificationDelta } from '@/lib/types'
import { XP_SOURCE_VALUES } from '@/lib/xp-sources'
import { KidsMascot } from '../mascot'
import { type DepoisDaAula, useFestasDepoisDaAula } from '../moldura/festas-depois-da-aula'
import { VerMeuJogo } from '../ver-meu-jogo'

/**
 * A barra de cima da aula no Arquiteto (proposta visual de 11/12/2026, pranchas P6 e P7): sair, o
 * nome da aula com "Parte 3 de 7 · Compare", o progresso das partes, o XP da aula e o Como fazer
 * (abre numa aba nova, para a aula não se perder).
 */
export function ArquitetoAulaTopo({
  cursoHref,
  cursoNome,
  aula,
  parte,
  percentual,
}: {
  cursoHref: string
  cursoNome: string
  aula: string
  parte: { numero: number; total: number; titulo: string } | null
  percentual: number
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] items-center gap-4">
      <Link
        href={cursoHref}
        prefetch={false}
        aria-label={`Sair da aula e voltar ao curso ${cursoNome}`}
        className="grid size-11 shrink-0 place-items-center rounded-xl text-(--sz-ink-muted) hover:bg-(--chao-alt)"
      >
        <X className="size-6" strokeWidth={2.75} aria-hidden />
      </Link>
      <div className="min-w-0 max-w-[16rem] shrink">
        <p className="truncate font-extrabold">{aula}</p>
        {parte ? (
          <p className="truncate font-bold text-(--sz-ink-muted) text-sm">
            Parte {parte.numero} de {parte.total} · {parte.titulo}
          </p>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label="Quanto da aula você já fez"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentual}
        className="aq-barra h-3.5! min-w-16"
      >
        <i style={{ width: `${Math.max(percentual, 3)}%` }} />
      </div>
      <span className="hidden items-center gap-1.5 font-black text-(--sz-action) text-lg sm:flex">
        <Zap className="size-5" aria-hidden />+{XP_SOURCE_VALUES.aula} XP
        <span className="sr-only"> ao concluir esta aula</span>
      </span>
      <Link
        href="/como-fazer"
        target="_blank"
        rel="noopener"
        className="aq-botao aq-botao--branco min-h-11 shrink-0 px-4 text-base"
      >
        <CircleHelp className="size-5" aria-hidden />
        <span className="hidden md:inline">Como fazer</span>
        <span className="sr-only md:hidden">Como fazer</span>
      </Link>
    </div>
  )
}

/**
 * A festa do fim da aula no Arquiteto (prancha P8): o XP desta aula, os dias seguidos e a posição
 * na liga (lida na hora; some sem resposta ou com o ranking escondido), e "O que você fez" com os
 * objetivos cumpridos na última conferência.
 */
export function ArquitetoAulaConcluida({
  aula,
  curso,
  ganhos,
  mostrarDias,
  mostrarLiga,
  feitos,
  publicacaoPendente,
  jogo = null,
  proximaHref,
  cursoHref,
  depois = null,
  onFechar,
}: {
  aula: string
  /** Na última aula, a festa do curso vem antes do próximo lugar. */
  depois?: DepoisDaAula | null
  /** O jogo feito na aula, para o "Ver meu jogo". */
  jogo?: LessonGame | null
  curso: string
  ganhos: GamificationDelta | null
  mostrarDias: boolean
  mostrarLiga: boolean
  feitos: readonly string[]
  publicacaoPendente: boolean
  proximaHref: string | null
  cursoHref: string
  onFechar: () => void
}) {
  const dialog = useModalA11y({ open: true, onClose: onFechar })
  const titleId = useId()
  const [liga, setLiga] = useState<LeaguePosition | null>(null)
  const [sessionEnded, setSessionEnded] = useState(false)
  const endSession = useCallback(() => {
    setLiga(null)
    setSessionEnded(true)
  }, [])
  const capture = useLearningRequestInstance('arquiteto-aula-concluida', endSession)
  useEffect(() => {
    setLiga(null)
    if (!mostrarLiga || sessionEnded) return
    const controller = new AbortController()
    const current = capture()
    apiGet<unknown>('/api/members/gamification/league', undefined, { signal: controller.signal })
      .then((body) => {
        const reply = LeaguePositionReplySchema.safeParse(body)
        if (!controller.signal.aborted && current() && reply.success) setLiga(reply.data.league)
      })
      .catch(() => undefined)
    return () => {
      controller.abort()
    }
  }, [mostrarLiga, sessionEnded, capture])
  const xp = ganhos?.xpAwarded ?? 0
  const { seguir, festas } = useFestasDepoisDaAula(depois, onFechar)
  return (
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-(--chao) px-4 py-10 md:items-center"
    >
      <div className="aq-carta flex w-full max-w-[47.5rem] flex-col items-center gap-5 px-6 py-9 text-center md:px-10">
        <KidsMascot expression="celebrating" className="size-28 shrink-0" />
        <h2 id={titleId} className="sz-display text-[2.25rem] leading-tight outline-none">
          Aula concluída
        </h2>
        <p className="font-bold text-(--sz-ink-muted)">
          {aula} · {curso}
        </p>
        <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
          {xp > 0 ? (
            <li className="aq-kpi rounded-2xl px-5 py-3 shadow-[inset_0_0_0_2px_var(--pen-linha)]">
              <b className="text-(--sz-action)">+{xp} XP</b>
              <span>esta aula</span>
            </li>
          ) : null}
          {mostrarDias && ganhos ? (
            <li className="aq-kpi rounded-2xl px-5 py-3 shadow-[inset_0_0_0_2px_var(--pen-linha)]">
              <b className="text-[#e8590c]">
                {ganhos.streak.current} {ganhos.streak.current === 1 ? 'dia' : 'dias'}
              </b>
              <span>seguidos</span>
            </li>
          ) : null}
          {mostrarLiga && !sessionEnded && liga ? (
            <li className="aq-kpi rounded-2xl px-5 py-3 shadow-[inset_0_0_0_2px_var(--pen-linha)]">
              <b className="text-[#b98100]">
                {tierInfo(liga.tier).labelPt} · {liga.position}º
              </b>
              <span>na liga</span>
            </li>
          ) : null}
        </ul>
        {feitos.length ? (
          <section
            aria-labelledby="aq-o-que-fez"
            className="flex w-full flex-col gap-2 rounded-2xl bg-(--chao-alt) p-5 text-left"
          >
            <h3 id="aq-o-que-fez" className="aq-rotulo text-(--sz-ink-muted)">
              O que você fez
            </h3>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {feitos.map((feito) => (
                <li key={feito} className="flex items-start gap-2.5 font-bold">
                  <Check
                    className="mt-0.5 size-5 shrink-0 text-[#0b7a3e]"
                    strokeWidth={3}
                    aria-hidden
                  />
                  {feito}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {publicacaoPendente ? (
          <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-[#fff7dd] px-4 py-3">
            <p className="font-bold">
              Falta publicar o projeto no Mural para o curso ficar completo.
            </p>
            <Link
              href={`${cursoHref}#publicar`}
              className="aq-botao aq-botao--branco"
              onClick={onFechar}
            >
              Publicar no Mural
            </Link>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-center gap-3">
          {jogo ? <VerMeuJogo jogo={jogo} className="aq-botao aq-botao--branco" /> : null}
          {proximaHref ? (
            <Link href={proximaHref} className="aq-botao aq-botao--verde" onClick={seguir}>
              <Play className="size-5" fill="currentColor" aria-hidden />
              Próxima aula
            </Link>
          ) : null}
          <Link href={cursoHref} className="aq-botao aq-botao--branco" onClick={seguir}>
            Voltar ao curso
          </Link>
        </div>
      </div>
      {festas}
    </div>
  )
}
