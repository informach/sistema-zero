'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type {
  LessonGame,
  ProjectCheckOutcome,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Check, RotateCcw, X } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { estrelasDaAula } from '@/lib/faisca-stars'
import { KidsMascot } from '../mascot'
import { FALA_VER_MEU_JOGO, FaltaMostrarNoMural, VerMeuJogo } from '../ver-meu-jogo'
import { corDa, FaiscaEstrelas } from './faisca-parts'

/** As estrelas da aula, pelos fatos que a aula já confirma. */
export function estrelasDestaAula({
  progress,
  resposta,
  concluida,
}: {
  progress?: SectionProgressView
  resposta: ProjectCheckOutcome | null
  concluida: boolean
}): number {
  const secoes = progress?.sections ?? []
  return estrelasDaAula({
    primeiraParteConcluida: secoes[0]?.status === 'completed',
    objetivoCumprido:
      resposta?.passed === true ||
      (secoes.length > 1 && secoes[secoes.length - 1]?.status === 'completed'),
    aulaConcluida: concluida,
  })
}

/** Quanto da aula já foi feito (as partes concluídas, e a parte de agora conta pela metade). */
export function partesFeitas(
  progress: SectionProgressView | undefined,
  posicao: { index: number; total: number } | null,
): number {
  const secoes = progress?.sections ?? []
  const total = secoes.length || posicao?.total || 1
  const feitas = secoes.filter((secao) => secao.status === 'completed').length
  const agora = posicao ? Math.min(posicao.index + 0.5, total) : 0
  return Math.round((Math.max(feitas, agora) / total) * 100)
}

/**
 * A barra de cima da aula na Faísca (proposta visual de 11/12/2026, prancha P5): o X que volta ao
 * curso, a barra de progresso grossa e verde e as estrelas da aula.
 */
export function FaiscaAulaTopo({
  cursoHref,
  cursoNome,
  percentual,
  estrelas,
}: {
  cursoHref: string
  cursoNome: string
  percentual: number
  estrelas: number
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1100px] items-center gap-5">
      <Link
        href={cursoHref}
        prefetch={false}
        aria-label={`Sair da aula e voltar ao curso ${cursoNome}`}
        className="fx-botao fx-botao--branco size-16 shrink-0 p-0 text-(--sz-ink)"
      >
        <X className="size-8" strokeWidth={3} aria-hidden />
      </Link>
      <div
        role="progressbar"
        aria-label="Quanto da aula você já fez"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentual}
        className="h-6 min-w-0 flex-1 overflow-hidden rounded-full bg-[#dde5f0]"
      >
        <div
          className="h-full rounded-full bg-[#2fbf71] shadow-[inset_0_-5px_0_rgb(0_0_0/0.12),inset_0_5px_0_rgb(255_255_255/0.35)] transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${Math.max(percentual, 4)}%` }}
        />
      </div>
      <FaiscaEstrelas acesas={estrelas} className="size-10" />
    </div>
  )
}

/**
 * A faixa de resposta de cada "Verificar projeto" na Faísca, presa acima do rodapé da aula, como
 * no Duolingo: verde com "Isso!" quando cumpriu, amarela com "Quase!" e a dica quando falta. O
 * Continuar leva ao próximo passo do rodapé (a próxima parte, ou concluir a aula).
 */
export function FaiscaRespostaFaixa({
  resposta,
  onFechar,
  continuationAction,
}: {
  resposta: ProjectCheckOutcome
  onFechar: () => void
  continuationAction: ReactNode
}) {
  const faixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    faixa.current?.focus()
  }, [])
  const obrigatorios = resposta.objectives.filter((objetivo) => !objetivo.optional)
  const falta = obrigatorios.find((objetivo) => !objetivo.passed)
  const feito = [...obrigatorios].reverse().find((objetivo) => objetivo.passed)
  const texto = resposta.passed
    ? `Isso! ${feito?.label ?? 'Você conseguiu.'}`
    : `Quase! ${falta?.hint ?? falta?.label ?? 'Olhe de novo e tente outra vez.'}`
  return (
    <div
      ref={faixa}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 z-[45] flex flex-wrap items-center gap-5 px-6 py-5 outline-none md:px-12 ${resposta.passed ? 'bg-[#d7ffb8] shadow-[0_-2px_0_#a5e37a]' : 'bg-[#fff3c4] shadow-[0_-2px_0_#f1d98a]'}`}
      style={{ bottom: 'var(--sz-lesson-nav-height, 0px)' }}
    >
      <span
        aria-hidden
        className={`grid size-20 shrink-0 place-items-center rounded-full bg-white ${resposta.passed ? 'text-[#58a700]' : 'text-[#b98100]'}`}
      >
        {resposta.passed ? (
          <Check className="size-12" strokeWidth={3.5} />
        ) : (
          <RotateCcw className="size-11" strokeWidth={3} />
        )}
      </span>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <p
          className={`sz-display text-2xl md:text-3xl ${resposta.passed ? 'text-[#2b7000]' : 'text-[#5c4400]'}`}
        >
          {texto}
        </p>
        <ZappyOuvirButton textos={[texto]} className="fx-ouvir shrink-0" />
      </div>
      {resposta.passed ? (
        continuationAction
      ) : (
        <button
          type="button"
          onClick={onFechar}
          className="fx-botao fx-botao--g"
          style={corDa('ajuda')}
        >
          <span className="text-(--sz-ink)">Tentar de novo</span>
        </button>
      )}
    </div>
  )
}

/**
 * A festa do fim da aula na Faísca (proposta visual de 11/12/2026, prancha P6): o Zappy
 * comemorando, as três estrelas, o que a criança fez (os objetivos cumpridos da última
 * verificação) e, na aula com jogo, o "Ver meu jogo": é assim que ela mostra a quem quiser.
 */
export function FaiscaAulaConcluida({
  feitos,
  proximaHref,
  cursoHref,
  publicacaoPendente = false,
  jogo = null,
  onFechar,
}: {
  feitos: readonly string[]
  /** O jogo feito na aula; sem ele (Matemática, por exemplo) não há convite. */
  jogo?: LessonGame | null
  /** O curso pede o jogo publicado no Mural e isso ainda falta (o mesmo aviso da festa de sempre). */
  publicacaoPendente?: boolean
  proximaHref: string | null
  cursoHref: string
  onFechar: () => void
}) {
  const dialog = useModalA11y({ open: true, onClose: onFechar })
  const titleId = useId()
  const fala = feitos.length ? `Você conseguiu! ${feitos.join('. ')}.` : 'Você conseguiu!'
  return (
    <div
      ref={dialog}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[80] overflow-y-auto bg-white text-center outline-none"
    >
      <div className="flex min-h-full flex-col items-center justify-center gap-6 px-6 pt-8 pb-36">
        <KidsMascot expression="celebrating" className="size-40" />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <h2 id={titleId} className="sz-display text-5xl text-[#b98100] outline-none md:text-6xl">
            Você conseguiu!
          </h2>
          <ZappyOuvirButton
            textos={jogo ? [fala, FALA_VER_MEU_JOGO] : [fala]}
            className="fx-ouvir"
          />
        </div>
        <FaiscaEstrelas acesas={3} className="size-20" />
        {feitos.length ? (
          <section
            aria-label="O que você fez"
            className="w-full max-w-xl overflow-hidden rounded-[1.75rem] bg-white shadow-[0_0_0_3px_#ffc02e,0_6px_0_3px_#b98100]"
          >
            <p className="bg-(--sz-yellow) py-2.5 font-black text-[#3d2a00] text-base uppercase tracking-[0.08em]">
              O que você fez
            </p>
            <ul className="m-0 flex list-none flex-col gap-2 p-5 text-left">
              {feitos.map((feito) => (
                <li key={feito} className="flex items-center gap-3 font-extrabold text-xl">
                  <Check className="size-7 shrink-0 text-[#58a700]" strokeWidth={3.5} aria-hidden />
                  {feito}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {publicacaoPendente ? (
          <FaltaMostrarNoMural cursoHref={cursoHref} onFechar={onFechar} />
        ) : null}
      </div>
      {/* Fixo: na tela baixa do tablet os botões não podem depender de rolar. */}
      <footer className="fixed inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-5 bg-white px-6 py-4 shadow-[0_-2px_0_var(--sz-line)]">
        {jogo ? (
          <VerMeuJogo jogo={jogo} className="fx-botao fx-botao--g fx-botao--amarelo" />
        ) : null}
        <Link
          href={proximaHref || cursoHref}
          prefetch={false}
          className="fx-botao fx-botao--g"
          style={corDa('aprender')}
          onClick={onFechar}
        >
          Continuar
        </Link>
      </footer>
    </div>
  )
}
