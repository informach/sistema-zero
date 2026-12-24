'use client'

import type { SectionProgressView } from '@sistemazero/core/learning'
import type { LessonLearnerNote } from '@sistemazero/core/learning/lesson-learner-notes'
import type {
  LessonGame,
  ProjectCheckOutcome,
} from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Blocks,
  Check,
  CircleHelp,
  Coins,
  Eye,
  Flame,
  FlaskConical,
  Hand,
  Lightbulb,
  type LucideIcon,
  MessageCircle,
  Pencil,
  Target,
  X,
  Zap,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import type { GamificationDelta } from '@/lib/types'
import { DesenhoNoFim } from '../desenho-da-crianca'
import { corDa, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { RecadoDoTexto, TEXTO_DA_CRIANCA_MAX, useTextoDaCrianca } from '../texto-da-crianca'
import { ConviteVerMeuJogo, FaltaMostrarNoMural } from '../ver-meu-jogo'
import type { ParteDaAula } from './explorador-parts'
import { EscolhasComFigura } from './janela'
import { ConquistaDoExplorador, CursoFeitoDoExplorador } from './momentos'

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
  partes = [],
  aoPedirAjuda,
}: {
  cursoHref: string
  cursoNome: string
  percentual: number
  moedas: number | null
  /** O nome da aula, à esquerda da barra (Construtor). Com ele, o botão é o "Preciso de ajuda". */
  aulaNome?: string
  /** Um pedaço da barra por parte da aula (Explorador, 24/12/2026): a criança conta as que faltam. */
  partes?: readonly ParteDaAula['estado'][]
  /** Abre o pedido de ajuda da aula; devolve `false` quando a aula não oferece (vai ao Me ajuda). */
  aoPedirAjuda?: () => boolean
}) {
  const agora = partes.indexOf('agora')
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
      {partes.length > 1 ? (
        <ol
          aria-label={agora >= 0 ? `Parte ${agora + 1} de ${partes.length}` : 'As partes da aula'}
          className="m-0 flex min-w-0 flex-1 list-none gap-1.5 p-0 sm:gap-2"
        >
          {partes.map((estado, index) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é a da autoria
              key={index}
              aria-current={estado === 'agora' ? 'step' : undefined}
              className={cn(
                'h-5 min-w-2 flex-1 rounded-full',
                estado === 'feito'
                  ? 'bg-[#2fbf71] shadow-[inset_0_-4px_0_rgb(0_0_0/0.12)]'
                  : estado === 'agora'
                    ? 'bg-white shadow-[inset_0_0_0_4px_#2fbf71]'
                    : 'bg-white shadow-[inset_0_0_0_2px_#c3cfdf]',
              )}
            >
              <span className="sr-only">
                Parte {index + 1}
                {estado === 'feito' ? ', feita' : estado === 'agora' ? ', agora' : ''}
              </span>
            </li>
          ))}
        </ol>
      ) : (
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
      )}
      {moedas !== null ? (
        <span className="flex items-center gap-1.5 font-black text-[#8a6100] text-lg">
          <Coins className="size-6" aria-hidden />
          {moedas}
          <span className="sr-only"> moedas Zappy</span>
        </span>
      ) : null}
      {aulaNome ? <PrecisoDeAjuda /> : <MeAjuda aoPedirAjuda={aoPedirAjuda} />}
    </div>
  )
}

/** O "Me ajuda" da aula: abre a ajuda da parte; quando a aula não oferece, leva à página Me ajuda. */
function MeAjuda({ aoPedirAjuda }: { aoPedirAjuda?: () => boolean }) {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => {
        if (!aoPedirAjuda?.()) router.push('/como-fazer')
      }}
      className="fx-botao fx-botao--ex shrink-0 text-(--sz-ink) max-sm:size-13 max-sm:p-0"
      style={corDa('ajuda')}
    >
      <CircleHelp className="size-6" strokeWidth={2.6} aria-hidden />
      <span className="max-sm:sr-only">Me ajuda</span>
    </button>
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
 * qualquer aula. Desde 24/12/2026 cada uma tem uma figura.
 */
const FRASES: readonly { id: string; texto: string; icone: LucideIcon; cor: FaiscaParte }[] = [
  { id: 'Troquei um bloco', texto: 'Troquei um bloco', icone: Blocks, cor: 'criar' },
  { id: 'Mudei o número', texto: 'Mudei o número', icone: Hand, cor: 'inicio' },
  { id: 'Aconteceu outra coisa', texto: 'Aconteceu outra coisa', icone: Eye, cor: 'aprender' },
  { id: 'Errei e descobri', texto: 'Errei e descobri', icone: Lightbulb, cor: 'ajuda' },
]
export const FRASES_DO_EXPLORADOR = FRASES.map((frase) => frase.texto)

/**
 * O "Conte o que você mudou" do fim da aula do Explorador (pranchas P7 e AulaFim): a reflexão da
 * aula num cartão só. A criança toca numa frase, escreve, fala ou desenha (o guia aceita relato
 * oral, desenho e palavras curtas), e tudo fica guardado na conta. O aparelho só guarda como
 * reserva quando a gravação falha.
 */
export function ExploradorConte({
  lessonId,
  viewerId,
  contexto,
  voz,
  inicial = '',
  aoGuardar,
}: {
  lessonId: string
  viewerId: string | null
  contexto: string
  /** A fala ligada pelos pais (a mesma capacidade do "Preciso de ajuda"). */
  voz: boolean
  inicial?: string
  aoGuardar?: (nota: LessonLearnerNote) => void
}) {
  const id = useId()
  const contado = useTextoDaCrianca({
    destino: viewerId ? { lessonId, sectionId: null, kind: 'reflexao' } : null,
    viewerId,
    inicial,
    reserva: viewerId ? `sz:reflexao:${viewerId}:${lessonId}` : null,
    aoGuardar,
  })
  const [ocupado, setOcupado] = useState(false)
  const [desenhando, setDesenhando] = useState(false)
  if (!viewerId) return null
  return (
    <section className="fx-carta flex w-full max-w-3xl flex-col gap-4 p-5 md:p-6">
      <div className="flex items-center gap-3.5">
        <label htmlFor={`${id}-texto`} className="sz-display flex-1 text-[1.75rem] leading-tight">
          Conte o que você mudou
        </label>
        <ZappyOuvirButton
          compacto
          textos={['Conte o que você mudou.', ...FRASES_DO_EXPLORADOR]}
          className="fx-ouvir shrink-0"
        />
      </div>
      <EscolhasComFigura
        rotulo="Escolha uma frase"
        opcoes={FRASES}
        escolhidas={[contado.texto]}
        onEscolher={contado.mudar}
      />
      <div className="flex flex-wrap items-stretch gap-3">
        <textarea
          id={`${id}-texto`}
          value={contado.texto}
          maxLength={TEXTO_DA_CRIANCA_MAX}
          rows={1}
          placeholder="Eu mudei…"
          onChange={(event) => contado.mudar(event.target.value)}
          className="min-h-15 min-w-0 flex-[1_1_14rem] resize-none rounded-[1.125rem] bg-white px-5 py-4 font-extrabold text-xl shadow-[inset_0_0_0_3px_#b9c6d9] outline-none [field-sizing:content] focus-visible:shadow-[inset_0_0_0_4px_var(--sz-action)]"
        />
        {voz ? (
          <VoiceInputButton
            viewerId={viewerId}
            context={contexto}
            value={contado.texto}
            maxLength={TEXTO_DA_CRIANCA_MAX}
            onChange={contado.mudar}
            onSpoken={contado.falou}
            onBusyChange={setOcupado}
            textareaId={`${id}-texto`}
          />
        ) : null}
        <button
          type="button"
          aria-expanded={desenhando}
          onClick={() => setDesenhando((aberto) => !aberto)}
          className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)"
        >
          <Pencil className="size-6" strokeWidth={2.4} aria-hidden />
          Desenhar
        </button>
        <button
          type="button"
          disabled={ocupado || contado.estado === 'guardando' || !contado.texto.trim()}
          onClick={() => void contado.guardar()}
          className="fx-botao fx-botao--ex disabled:opacity-55"
          style={corDa('inicio')}
        >
          <Check className="size-6" strokeWidth={3} aria-hidden />
          Guardar
        </button>
      </div>
      <RecadoDoTexto estado={contado.estado} guardadoTexto="Guardado." />
      <DesenhoNoFim
        lessonId={lessonId}
        viewerId={viewerId}
        dentro={{ aberto: desenhando, onAberto: setDesenhando }}
      />
    </section>
  )
}

export interface DepoisDaAula {
  /** Os slugs das conquistas que a aula destravou. */
  conquistas: readonly string[]
  /** A última aula do curso. */
  curso: {
    titulo: string
    entrega: string | null
    capa: string | null
    certificado: boolean
  } | null
}

/** Uma de cada vez: as conquistas, a festa do curso e, no fim, o destino do "Continuar". */
function FestasDepoisDaAula({
  depois: { conquistas, curso },
  destino,
  onFechar,
}: {
  depois: DepoisDaAula
  destino: string
  onFechar: () => void
}) {
  const router = useRouter()
  const [vez, setVez] = useState(0)
  const conquista = conquistas[vez]
  if (conquista)
    return (
      <ConquistaDoExplorador
        key={conquista}
        slug={conquista}
        onClose={() => {
          if (vez + 1 < conquistas.length || curso) return setVez(vez + 1)
          router.push(destino)
          onFechar()
        }}
      />
    )
  return curso ? <CursoFeitoDoExplorador {...curso} onClose={onFechar} /> : null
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
  ouvir = false,
  depois = null,
  jogo = null,
}: {
  /** O Ouvir ao lado do título (Explorador). */
  ouvir?: boolean
  /** O que vem depois do "Continuar": as conquistas novas e, na última aula, a festa do curso. */
  depois?: DepoisDaAula | null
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
  const [seguindo, setSeguindo] = useState(false)
  const temDepois = depois !== null && (depois.conquistas.length > 0 || depois.curso !== null)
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
      <div className="flex items-center gap-4">
        <h2
          id="explorador-aula-concluida"
          ref={titulo}
          tabIndex={-1}
          className="sz-display text-5xl text-[#8a6100] outline-none"
        >
          {investigacao && investigacao.testes > 0 ? 'Investigação concluída!' : 'Aula concluída!'}
        </h2>
        {ouvir ? (
          <ZappyOuvirButton
            compacto
            textos={[
              'Aula concluída!',
              `Você ganhou ${ganhos?.xpAwarded ?? 0} XP e ${ganhos?.coinsAwarded ?? 0} moedas.`,
            ]}
            className="fx-ouvir shrink-0"
          />
        ) : null}
      </div>
      <div className="flex w-full max-w-3xl flex-wrap gap-4">
        <Ladrilho
          cor="#9a6200"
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
            cor="#0b7a54"
            rotulo="Previsões"
            valor={`${previsoes.certas} de ${previsoes.total}`}
            icone={<Target className="size-7" aria-hidden />}
          />
        ) : null}
        {casos && casos.total > 0 ? (
          <Ladrilho
            cor="#0b7a54"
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
              cor="#0b7a54"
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
          onClick={(event) => {
            if (!temDepois) return onFechar()
            event.preventDefault()
            setSeguindo(true)
          }}
        >
          Continuar
        </Link>
      </footer>
      {seguindo && depois ? (
        <FestasDepoisDaAula
          depois={depois}
          destino={proximaHref ?? cursoHref}
          onFechar={onFechar}
        />
      ) : null}
    </div>
  )
}
