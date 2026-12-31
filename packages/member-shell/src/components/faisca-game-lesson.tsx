'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  parseFaiscaGameState,
} from '@sistemazero/core/activity-games'
import { lerVersao, reproduzir } from '@sistemazero/core/activity-games/simulador'
import {
  FAISCA_GAME_ANSWER_MOMENTO,
  faiscaGameAnswerKey,
  type LearningAnswers,
  type LearningResult,
  type PublicFaiscaGameActivity,
} from '@sistemazero/core/learning'
import { avancoDaDigitacao } from '@sistemazero/ui/kids/computador/avanco'
import { ArrowRight, BookOpen, History, RotateCcw, Star } from 'lucide-react'
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { FaiscaGameStage } from './activity-library/games/faisca-game-stage'
import { CadernoDeDecisoes } from './caderno-de-decisoes'
import { Botao, BotaoComFigura } from './kids'
import { OficinaDePratica } from './oficinas-de-pratica'
import { RetomadaRealizador } from './retomada-profissional'
import { MolduraDaMissao } from './simulador/na-aula'
import { praticaDireta } from './simulador/programas'
import { aulaPronta } from './simulador/rodada'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/** As mecânicas das aulas da Faísca: a criança ainda não lê, então a tela só mostra o que serve a ela. */
const DA_FAISCA: ReadonlySet<string> = new Set([
  'aula_computacao',
  'aula_financas',
  'aula_lugares',
  'aula_chegou',
  'aula_iguais',
  'aula_bloco',
  'aula_gira',
  'aula_passos',
  'aula_montar',
  'aula_fitas',
  'aula_semente',
  'aula_pistas',
  'aula_sacola',
  'aula_pares',
])

/**
 * O Rever fala assim que abre onde a criança ainda lê pouco: a Faísca (mecânicas de `DA_FAISCA`) e o
 * Explorador (as mecânicas `aula_exp_*`: Computação, Educação financeira e Matemática). Do
 * Construtor em diante o Rever abre o resumo para ler, com o Ouvir ao lado. O computador é o mesmo
 * em todas as faixas, então quem diz é a faixa dele.
 */
export function reverFalaAoAbrir(mechanic: string, faixa?: string): boolean {
  return (
    DA_FAISCA.has(mechanic) ||
    mechanic.startsWith('aula_exp_') ||
    faixa === 'faisca' ||
    faixa === 'explorador'
  )
}

/** O estado guardado do momento, ou o do começo (resposta antiga ou de outra mecânica: recomeça). */
function estadoDo(
  activity: PublicFaiscaGameActivity,
  answers: LearningAnswers,
  index: number,
): ActivityFaiscaGameState {
  const config = activity.momentos[index]?.interaction.config
  if (!config) throw new Error('Momento inexistente.')
  const raw = answers[faiscaGameAnswerKey(index)]
  if (typeof raw === 'string')
    try {
      const state = JSON.parse(raw) as ActivityFaiscaGameState
      if (
        config.mechanic === 'aula_computacao' ||
        config.mechanic === 'aula_exp_computacao' ||
        config.mechanic === 'aula_rl_computacao' ||
        config.mechanic === 'aula_vs_computacao' ||
        config.mechanic === 'aula_aq_computacao' ||
        config.mechanic === 'aula_iv_computacao' ||
        config.mechanic === 'sonora' ||
        config.mechanic === 'simulador' ||
        config.mechanic === 'aula_ct_computacao' ||
        config.mechanic === 'aula_financas' ||
        config.mechanic === 'aula_exp_financas' ||
        config.mechanic === 'aula_exp_ano' ||
        config.mechanic === 'aula_con_ano' ||
        config.mechanic === 'aula_ct_financas'
      )
        return parseFaiscaGameState(config, state)
      if (state?.kind === 'faisca_game' && state.play?.mechanic === config.mechanic) return state
    } catch {
      /* Começa de novo. */
    }
  return createFaiscaGameState(config)
}

/** Só a entrega da horta usa o relatório da etapa anterior. Nunca lê a solução. */
function relatorioDaHorta(
  activity: PublicFaiscaGameActivity,
  answers: LearningAnswers,
  index: number,
) {
  const painel = activity.momentos[index]?.interaction.config
  const fluxo = activity.momentos[index - 1]?.interaction.config
  if (
    painel?.mechanic !== 'simulador' ||
    painel.estudo !== 'painel' ||
    fluxo?.mechanic !== 'simulador' ||
    !fluxo.flow
  )
    return
  const anterior = estadoDo(activity, answers, index - 1).play
  const atual = estadoDo(activity, answers, index).play
  if (anterior.mechanic !== 'simulador' || atual.mechanic !== 'simulador') return
  const registro = reproduzir(fluxo, anterior.steps)?.values
  const raw = reproduzir(painel, atual.steps)?.values.producao
  const revisao = raw ? lerVersao('painel', raw) : null
  if (!registro || !revisao) return
  return {
    texto: revisao.texto,
    testes: fluxo.flow.entradas.map((entrada, i) => {
      const codigo = registro[`resultado:${i}`]
      const primeira = registro[`primeiro:${i}`]
      const acao =
        codigo === '2'
          ? 'Conferir sensor'
          : codigo === '1'
            ? 'Regar'
            : codigo === '0'
              ? 'Manter desligada'
              : 'Rever o teste'
      return { entrada, acao, codigo, primeira }
    }),
  }
}

/** O momento em que a criança está: o pedido na última conferência, adiante se ele já passou. */
function momentoInicial(
  activity: PublicFaiscaGameActivity,
  answers: LearningAnswers,
  result: LearningResult | null,
): number {
  const ultimo = activity.momentos.length - 1
  if (result?.passed) return ultimo
  const pedido = answers[FAISCA_GAME_ANSWER_MOMENTO]
  const index =
    typeof pedido === 'number' && Number.isInteger(pedido) && pedido >= 0 && pedido <= ultimo
      ? pedido
      : 0
  if (result?.momento?.index === index && result.momento.result === 'passed')
    return Math.min(index + 1, ultimo)
  return index
}

/**
 * "Faça você": o jogo da Faísca dentro da aula, um momento depois do outro (1 · como no vídeo,
 * 2 · agora outro caso). Cada momento é a mesma tela de rodada das bibliotecas (`FaiscaGameStage`):
 * o Zappy fala, a criança mexe, a jogada que decide já confere no servidor. Este componente só
 * guarda o estado de cada momento nas respostas do bloco e passa de um momento para o outro; a
 * conclusão da seção é a de sempre (o servidor diz `passed` quando os dois momentos passaram).
 */
export function FaiscaGameMomentos({
  rotulo,
  cabecalho,
  activity,
  answers,
  result,
  busy,
  podeConferir,
  onAnswers,
  onCheck,
}: {
  /** Com o computador num dos momentos: o selo que vai na barra do cartão. */
  rotulo?: ReactNode
  /** O selo e o título, para o momento que não é no computador. */
  cabecalho?: ReactNode
  activity: PublicFaiscaGameActivity
  answers: LearningAnswers
  result: LearningResult | null
  busy: boolean
  /** Sem execução nem prévia de autoria, não há quem confira. */
  podeConferir: boolean
  onAnswers: (next: LearningAnswers) => void
  onCheck: () => void
}) {
  const [index, setIndex] = useState(() => momentoInicial(activity, answers, result))
  /** A tela mudou depois da última conferência: a fala dela não vale mais. */
  const [mexeu, setMexeu] = useState(false)
  const [reinicios, reiniciar] = useState(0)
  const [dicas, setDicas] = useState(0)
  const [orientando, setOrientando] = useState(false)
  const cartao = useRef<HTMLDivElement>(null)
  const retomar = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (retomar.current !== index) return
    retomar.current = null
    cartao.current?.querySelector<HTMLElement>('.kz-dig')?.focus()
  }, [index])
  const [revendo, setRevendo] = useState(false)
  const momento = activity.momentos[index]
  if (!momento) return null
  // A "história" de cada momento é a fala inteira do vídeo em texto (até 800 caracteres): na tela
  // do Faça você ela repete o que a criança acabou de ver, longe do jogo. Quem quer lembrar toca em
  // Rever, que é o resumo curto (Faísca e Explorador: fala ao abrir). Fica só a "orientação" da
  // Oficina do Bairro (`aula_rl_computacao`, Realizador, 18+): o mesmo jogo serve às formações dos
  // pais e dos educadores, que não têm o vídeo, e ali o texto é a única forma da cena.
  const narrativas = activity.momentos.flatMap((m) => {
    const c = m.interaction.config
    return c.mechanic === 'aula_rl_computacao'
      ? [{ key: m.key, titulo: c.titulo, texto: c.historia }]
      : []
  })
  const total = activity.momentos.length
  const ultimo = index === total - 1
  const state = estadoDo(activity, answers, index)
  const conferido = !mexeu && result?.momento?.index === index ? result.momento : undefined
  const passou = conferido?.result === 'passed'
  const view: ActivityInteractionView | undefined = conferido
    ? {
        stepId: momento.key,
        state,
        result: conferido.result,
        feedback: conferido.feedback,
        summary: '',
        withSupport: dicas > 0,
        recordedAt: new Date(0).toISOString(),
        ...(conferido.marks?.length ? { marks: conferido.marks } : {}),
      }
    : undefined

  const guardar = (next: ActivityFaiscaGameState, i = index) => {
    setMexeu(true)
    setRevendo(false)
    onAnswers({
      ...answers,
      [FAISCA_GAME_ANSWER_MOMENTO]: i,
      [faiscaGameAnswerKey(i)]: JSON.stringify(next),
    })
  }
  const conferir = () => {
    setMexeu(false)
    onCheck()
  }
  const irPara = (i: number) => {
    setOrientando(false)
    setIndex(i)
    setMexeu(true)
    setDicas(0)
    setRevendo(false)
  }
  const deNovo = () => {
    const limpo: LearningAnswers = { ...answers, [FAISCA_GAME_ANSWER_MOMENTO]: 0 }
    for (let i = 0; i < total; i++) delete limpo[faiscaGameAnswerKey(i)]
    onAnswers(limpo)
    irPara(0)
  }
  const momentoFeito = (i: number) =>
    i < index || (i === index && passou) || Boolean(result?.passed)

  // No computador, o que vem depois mora na mesma fileira, no lugar do Conferir.
  const config = momento.interaction.config
  const comMoldura = config.mechanic === 'simulador' || config.mechanic === 'sonora'
  const programa =
    config.mechanic === 'sonora'
      ? 'Sonora'
      : config.mechanic === 'simulador'
        ? praticaDireta(config)
        : null
  // Depois da Dica e do Rever, devolva o teclado a esta rodada.
  const retomarTeclado =
    programa === 'Digitação'
      ? () => {
          cartao.current?.querySelector<HTMLElement>('.kz-dig')?.focus({ preventScroll: true })
        }
      : undefined
  const proximo = activity.momentos[index + 1]?.title ?? 'Continuar'
  const falaAoAbrir = reverFalaAoAbrir(
    momento.interaction.config.mechanic,
    comMoldura ? config.band : undefined,
  )
  /** Os botões redondos da linha dos momentos (Rever e Orientação). */
  const botaoDaLinha =
    'fg-rever flex min-h-14 min-w-14 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-border bg-background px-4 font-bold text-lg sm:px-5'

  /** No celular, os momentos e o Rever cabem numa linha: só o momento atual diz o nome. */
  const linha = (
    <div
      className={cn(
        'flex items-center justify-between gap-2 sm:gap-3',
        comMoldura && 'kz-missao-momentos',
      )}
      data-pratica={
        activity.momentos.some(
          ({ interaction: { config: rodada } }) =>
            rodada.mechanic === 'simulador' && praticaDireta(rodada),
        ) || undefined
      }
      data-compridos={activity.momentos.reduce((n, m) => n + m.title.length, 0) > 45 || undefined}
    >
      <ol className="flex min-w-0 items-center gap-2" aria-label="Momentos">
        {activity.momentos.map((m, i) => (
          <li
            key={m.key}
            aria-current={i === index ? 'step' : undefined}
            className={cn(
              'flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border-2 px-3 font-bold text-base sm:px-4',
              i === index
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-background text-muted-foreground',
            )}
          >
            <Star
              aria-hidden
              className={cn('size-5', momentoFeito(i) && 'fill-current text-amber-400')}
            />
            <span className={cn(!comMoldura && i !== index && 'sr-only sm:not-sr-only')}>
              {m.interaction.config.mechanic === 'aula_rl_computacao' && m.title === 'Como no vídeo'
                ? 'Primeiro teste'
                : m.title}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* A orientação mora na linha dos momentos (antes era uma faixa inteira acima deles). */}
        {narrativas.length ? (
          <button
            type="button"
            onClick={() => {
              setOrientando((v) => !v)
              setRevendo(false)
            }}
            aria-expanded={orientando}
            className={botaoDaLinha}
          >
            <BookOpen aria-hidden className="size-6" />
            <span className="sr-only sm:not-sr-only">Orientação</span>
          </button>
        ) : null}
        {momento.rever ? (
          <button
            type="button"
            onClick={() => {
              retomarTeclado?.()
              setRevendo((v) => !v)
              setOrientando(false)
            }}
            aria-pressed={revendo}
            className={botaoDaLinha}
          >
            <History aria-hidden className="size-6" />
            <span className="sr-only sm:not-sr-only">Rever</span>
          </button>
        ) : null}
      </div>
    </div>
  )

  const conteudo = (
    <div
      className={cn('sz-faisca-faca', !comMoldura && 'space-y-4')}
      ref={cartao}
      data-momento={momento.key}
      // A Faísca tem a tela dela; as outras faixas ficam mais enxutas no tablet deitado
      // (`faisca-games.css`).
      data-faca-da-faisca={DA_FAISCA.has(momento.interaction.config.mechanic) ? '' : undefined}
    >
      {comMoldura ? null : linha}
      {orientando && narrativas.length ? (
        <div className="space-y-2 rounded-3xl bg-primary/10 p-4" data-orientacao>
          <p className="font-bold">Ouvir ou ler a orientação</p>
          {narrativas.map((item, i) => (
            <div key={item.key} className="flex items-start justify-between gap-3">
              <details className="min-w-0 flex-1 leading-relaxed">
                <summary className="cursor-pointer font-bold">
                  {i + 1} · {item.titulo}
                </summary>
                <span>{item.texto}</span>
              </details>
              <ZappyOuvirButton textos={[item.texto]} rotulo={`Ouvir ${item.titulo}`} compacto />
            </div>
          ))}
        </div>
      ) : null}
      {revendo && momento.rever ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-3xl bg-primary/10 p-4 text-lg leading-relaxed"
        >
          <span>
            <strong className="mr-2">
              {comMoldura || momento.interaction.config.mechanic === 'aula_rl_computacao'
                ? 'Para lembrar'
                : 'No vídeo:'}
            </strong>
            {momento.rever.replace(/^\s*No vídeo:\s*/i, '')}
          </span>
          <ZappyOuvirButton textos={[momento.rever]} compacto falarAoAbrir={falaAoAbrir} />
        </div>
      ) : null}
      {index === 0 && activity.momentos[0]?.percursoRealizador && (
        <RetomadaRealizador
          key={activity.momentos[0].percursoRealizador}
          id={activity.momentos[0].percursoRealizador}
          answers={answers}
          onAnswers={onAnswers}
          busy={busy}
        />
      )}
      {activity.momentos[0]?.desafio ? (
        <CadernoDeDecisoes
          key={activity.momentos[0].desafio}
          etapa={momentoFeito(0) ? 'aprofundar' : conferido ? 'rever' : 'prever'}
          painel={relatorioDaHorta(activity, answers, index)}
          desafio={activity.momentos[0].desafio}
          apoio={momento.interaction.hints[0] ?? momento.rever ?? momento.interaction.prompt}
          answers={answers}
          onAnswers={onAnswers}
          busy={busy}
        />
      ) : null}
      <OficinaDePratica activity={activity} />
      <FaiscaGameStage
        naAula
        aoAlternarDica={retomarTeclado}
        aoAcertar={
          !comMoldura
            ? undefined
            : ultimo
              ? {
                  texto: aulaPronta(
                    activity.momentos.map(({ interaction: { config: c } }) =>
                      c.mechanic === 'simulador' && praticaDireta(c) === 'Digitação' ? c : null,
                    ),
                  ),
                  comandos: (
                    <BotaoComFigura acao="recomecar" emPeNoCelular onClick={deNovo}>
                      Fazer de novo
                    </BotaoComFigura>
                  ),
                }
              : {
                  acao: (
                    <Botao
                      papel="seguir"
                      icone={ArrowRight}
                      iconeNoFim
                      {...(programa === 'Digitação' ? avancoDaDigitacao : {})}
                      onClick={() => {
                        retomar.current = programa === 'Digitação' ? index + 1 : null
                        irPara(index + 1)
                      }}
                    >
                      {proximo}
                    </Botao>
                  ),
                }
        }
        key={`${momento.key}:${index}:${reinicios}`}
        stepId={momento.key}
        prompt={momento.interaction.prompt}
        hints={momento.interaction.hints}
        config={momento.interaction.config}
        state={state}
        result={view}
        disabled={busy || !podeConferir}
        readOnly={false}
        canCheck={podeConferir && !busy}
        delayed={false}
        hintCount={dicas}
        onHint={() => setDicas((n) => n + 1)}
        onChange={(next) => guardar(next)}
        onReset={() => {
          // Desmontar também cancela o temporizador da demonstração de transferência.
          if (
            momento.interaction.config.mechanic === 'aula_computacao' ||
            momento.interaction.config.mechanic === 'aula_exp_computacao' ||
            momento.interaction.config.mechanic === 'aula_rl_computacao' ||
            momento.interaction.config.mechanic === 'aula_vs_computacao' ||
            momento.interaction.config.mechanic === 'aula_aq_computacao' ||
            momento.interaction.config.mechanic === 'aula_iv_computacao' ||
            momento.interaction.config.mechanic === 'aula_ct_computacao' ||
            momento.interaction.config.mechanic === 'aula_financas' ||
            momento.interaction.config.mechanic === 'aula_exp_financas' ||
            momento.interaction.config.mechanic === 'aula_exp_ano' ||
            momento.interaction.config.mechanic === 'aula_con_ano' ||
            momento.interaction.config.mechanic === 'aula_ct_financas'
          ) {
            reiniciar((n) => n + 1)
            setDicas(0)
          }
          guardar(createFaiscaGameState(momento.interaction.config))
        }}
        onCheck={conferir}
        onDecide={(next) => {
          guardar(next)
          conferir()
        }}
      />
      {passou && !comMoldura ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {!ultimo ? (
            <button
              type="button"
              onClick={() => irPara(index + 1)}
              className="flex min-h-16 items-center gap-3 rounded-full bg-primary px-7 font-bold text-primary-foreground text-xl"
            >
              {proximo}
              <ArrowRight aria-hidden className="size-6" />
            </button>
          ) : (
            <button
              type="button"
              onClick={deNovo}
              className="flex min-h-14 items-center gap-2 rounded-full border-2 border-border bg-background px-5 font-bold text-lg"
            >
              <RotateCcw aria-hidden className="size-5" />
              Fazer de novo
            </button>
          )}
        </div>
      ) : null}
    </div>
  )
  return comMoldura ? (
    <MolduraDaMissao
      rotulo={rotulo}
      programa={programa}
      momentos={linha}
      faixa={config.band}
      concluiu={ultimo && passou}
    >
      {conteudo}
    </MolduraDaMissao>
  ) : cabecalho ? (
    <div className="space-y-5">
      {cabecalho}
      {conteudo}
    </div>
  ) : (
    conteudo
  )
}
