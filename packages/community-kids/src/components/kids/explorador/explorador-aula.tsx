'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type { LessonLearnerNote } from '@sistemazero/core/learning/lesson-learner-notes'
import type {
  LessonGame,
  ProjectCheckOutcome,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Check,
  CircleHelp,
  Coins,
  Flame,
  FlaskConical,
  MessageCircle,
  Target,
  X,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { GamificationDelta } from '@/lib/types'
import { DesenhoNoFim } from '../desenho-da-crianca'
import { corDa } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { ContarNoFim } from '../texto-da-crianca'
import { ConviteVerMeuJogo, FaltaMostrarNoMural } from '../ver-meu-jogo'

/**
 * A barra de cima da aula do Explorador (proposta visual de 11/12/2026, pranchas P5 a P7): o X que
 * volta ao curso, a barra de progresso, as moedas e o Me ajuda sempre à vista.
 *
 * O Construtor (prancha P5 da proposta dele) mostra também o nome da aula, e o botão é o "Preciso
 * de ajuda" da própria aula (o pedido que vai para a equipe), levado para cima.
 */
export function ExploradorAulaTopo({
  cursoHref,
  cursoNome,
  percentual,
  moedas,
  aulaNome,
}: {
  cursoHref: string
  cursoNome: string
  percentual: number
  moedas: number | null
  /** O nome da aula, à esquerda da barra (Construtor). Com ele, o botão é o "Preciso de ajuda". */
  aulaNome?: string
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
      {aulaNome ? (
        <b className="hidden max-w-[16rem] shrink truncate font-black md:block">{aulaNome}</b>
      ) : null}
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
      {aulaNome ? (
        <PrecisoDeAjuda />
      ) : (
        <Link
          href="/como-fazer"
          prefetch={false}
          className="fx-botao fx-botao--ex min-h-12 shrink-0 px-4 text-base text-(--sz-ink)"
          style={corDa('ajuda')}
        >
          <CircleHelp className="size-5" aria-hidden />
          <span className="hidden sm:inline">Me ajuda</span>
        </Link>
      )}
    </div>
  )
}

/**
 * O "Preciso de ajuda" no alto da aula do Construtor: abre o pedido de ajuda da parte (o botão do
 * rodapé da aula). Sem ele na tela (a aula não oferece o pedido), leva ao Como fazer.
 */
function PrecisoDeAjuda() {
  const [temPedido, setTemPedido] = useState(true)
  useEffect(() => {
    setTemPedido(document.querySelector('.sz-lesson-nav-help') !== null)
  }, [])
  const classe = 'fx-botao fx-botao--co fx-botao--branco min-h-11 shrink-0 px-4 text-base'
  if (!temPedido)
    return (
      <Link href="/como-fazer" prefetch={false} className={classe}>
        <CircleHelp className="size-5" aria-hidden />
        <span className="hidden sm:inline">Como fazer</span>
      </Link>
    )
  return (
    <button
      type="button"
      className={classe}
      onClick={() => {
        const pedido = document.querySelector<HTMLButtonElement>('.sz-lesson-nav-help')
        if (!pedido) return setTemPedido(false)
        if (pedido.getAttribute('aria-expanded') !== 'true') pedido.click()
        pedido.scrollIntoView({ block: 'center' })
      }}
    >
      <MessageCircle className="size-5" aria-hidden />
      <span className="hidden sm:inline">Preciso de ajuda</span>
    </button>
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
 * As frases prontas do "Conte o que você mudou" (prancha P7): curtas, para 7–8 anos, e servem a
 * qualquer aula (a prancha mostrava as de uma aula só, com o gato e o Repetir).
 */
export const FRASES_DO_EXPLORADOR = [
  'Troquei um bloco',
  'Mudei o número',
  'Aconteceu outra coisa',
  'Errei e descobri',
] as const

/**
 * O "Conte o que você mudou" do fim da aula do Explorador (prancha P7): a reflexão da aula, escrita
 * ou falada (o guia aceita relato oral, desenho e palavras curtas), guardada na conta (11/12/2026).
 * O aparelho fica só como reserva se a gravação falhar. Com `desenhar`, a criança também pode
 * responder com um desenho no quadro pequeno do Pinta, guardado na conta (`DesenhoNoFim`). O
 * "Escolher uma frase" da prancha são as `FRASES_DO_EXPLORADOR`: a frase vai para a caixa, a criança
 * pode completar e guarda como o texto (a mesma reflexão que o Família lê).
 */
export function ExploradorConte({
  lessonId,
  viewerId,
  contexto,
  voz,
  inicial = '',
  aoGuardar,
  desenhar = false,
}: {
  lessonId: string
  viewerId: string | null
  contexto: string
  /** A fala ligada pelos pais (a mesma capacidade do "Preciso de ajuda"). */
  voz: boolean
  inicial?: string
  aoGuardar?: (nota: LessonLearnerNote) => void
  /** O desenho como resposta (a aula do Explorador; o Construtor segue com texto e voz). */
  desenhar?: boolean
}) {
  const contar = (
    <ContarNoFim
      titulo="Conte o que você mudou"
      destino={viewerId ? { lessonId, sectionId: null, kind: 'reflexao' } : null}
      reserva={viewerId ? `sz:reflexao:${viewerId}:${lessonId}` : null}
      viewerId={viewerId}
      contexto={contexto}
      voz={voz}
      inicial={inicial}
      aoGuardar={aoGuardar}
      placeholder="Eu mudei…"
      frases={FRASES_DO_EXPLORADOR}
    />
  )
  if (!desenhar) return contar
  return (
    <>
      {contar}
      <DesenhoNoFim lessonId={lessonId} viewerId={viewerId} />
    </>
  )
}

/**
 * O fim da aula do Explorador (proposta visual de 11/12/2026, prancha P7): o Zappy comemorando, os
 * três ladrilhos (XP, moedas e previsões certas) e o "Conte o que você mudou" (`conte`), antes do
 * Continuar. O guia: aceitar relato oral, desenho ou palavras curtas para mostrar o que aprendeu.
 *
 * No Construtor (prancha P7) os ladrilhos são XP, moedas, casos testados e a sequência de dias, e o
 * `conte` é o "O que você aprendeu a fazer?".
 */
export function ExploradorAulaConcluida({
  ganhos,
  previsoes,
  publicacaoPendente = false,
  proximaHref,
  cursoHref,
  conte,
  onFechar,
  casos = null,
  sequencia = false,
  investigacao = null,
  jogo = null,
}: {
  /** O jogo feito na aula, para o "Ver meu jogo". */
  jogo?: LessonGame | null
  ganhos: GamificationDelta | null
  previsoes: { certas: number; total: number } | null
  /** Os casos que bateram na última verificação (Construtor). */
  casos?: { batem: number; total: number } | null
  /** Mostra a sequência de dias (Construtor, quando os pais deixam). */
  sequencia?: boolean
  /**
   * Os testes e as hipóteses confirmadas da aula, do diário de testes (Inventor, prancha P7). Com
   * algum teste, o título vira "Investigação concluída!".
   */
  investigacao?: { testes: number; confirmadas: number } | null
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
        {investigacao && investigacao.testes > 0 ? 'Investigação concluída!' : 'Aula concluída!'}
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
        {casos && casos.total > 0 ? (
          <Ladrilho
            cor="#58a700"
            rotulo="Casos testados"
            valor={`${casos.batem} de ${casos.total}`}
            icone={<Check className="size-7" strokeWidth={3} aria-hidden />}
          />
        ) : null}
        {investigacao && investigacao.testes > 0 ? (
          <>
            <Ladrilho
              cor="#6b3fd1"
              rotulo="Testes"
              valor={String(investigacao.testes)}
              icone={<FlaskConical className="size-7" aria-hidden />}
            />
            <Ladrilho
              cor="#58a700"
              rotulo="Hipóteses"
              valor={`${investigacao.confirmadas} de ${investigacao.testes}`}
              icone={<Target className="size-7" aria-hidden />}
            />
          </>
        ) : null}
        {sequencia && ganhos && ganhos.streak.current > 0 ? (
          <Ladrilho
            cor="#ff9600"
            rotulo="Sequência"
            valor={ganhos.streak.current === 1 ? '1 dia' : `${ganhos.streak.current} dias`}
            icone={<Flame className="size-7" fill="currentColor" strokeWidth={1.5} aria-hidden />}
          />
        ) : null}
      </div>
      {publicacaoPendente ? (
        <FaltaMostrarNoMural
          cursoHref={cursoHref}
          onFechar={onFechar}
          botaoClassName="fx-botao--ex"
        />
      ) : null}
      {conte}
      <footer className="fixed inset-x-0 bottom-0 flex items-center justify-end gap-4 bg-white px-6 py-5 shadow-[0_-2px_0_var(--sz-line)] md:px-11">
        {jogo ? <ConviteVerMeuJogo jogo={jogo} botaoClassName="fx-botao--ex" /> : null}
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
