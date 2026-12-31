'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameClaim,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
  isExploradorGame,
  isFaiscaGameAnswered,
  leituraDasCartas,
} from '@sistemazero/core/activity-games'
import {
  conferirOficina,
  dicaDaOficina,
  falaDaOficina,
  praticaDaOficina,
  prontaParaConferir,
} from '@sistemazero/core/activity-games/oficina'
import type { Command } from '@sistemazero/core/activity-games/simulador'
import { juntaALetra, noLugarDoPedido } from '@sistemazero/ui/kids/computador/fala'
import { ConfereSozinho, Palco, PeDoJogo, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, Check, Lightbulb, RotateCcw, ToyBrick } from 'lucide-react'
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../lib/cn'
import { RespostaNoPe } from '../../atividade/resposta-no-pe'
import {
  AvisoCurto,
  Botao,
  BotaoComFigura,
  desde,
  FaixaDeResposta,
  usePecasDoKids,
} from '../../kids'
import { ZappyStill } from '../../lesson-ui/mascot'
import { DiarioDoComputador, temDiario } from '../../simulador/diario'
import { MissaoNaAula } from '../../simulador/na-aula'
import { OFICINA, praticaDireta } from '../../simulador/programas'
import { diaDe, escolhasDe, semAUltima, usePedidoDoComputador } from '../../simulador/registro'
import { ConferirSozinho, frasePronta, pedidoDe, RodadaDoPrograma } from '../../simulador/rodada'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { AreaDoJogo } from './area-do-jogo'
import { DecisaoStage } from './decisao-stage'
import { semQuebra, useEtapaDoCon } from './explorador/con-etapa'
import {
  avancouNoExplorador,
  marcasQueAbrem,
  PedidoDaVez,
  type PedidosDoJogo,
  SEM_PEDIDOS,
} from './explorador/pedido-da-vez'
import { LEITURA_DA_PLACA } from './faisca-av-kit'
import { CartaoOuvir, FaiscaCardOptions, leituraDoCartao } from './faisca-card'
import { faiscaCardFigure } from './faisca-card-figure'
import {
  dicasDaParte,
  falaDaRodada,
  faltaNoJogo,
  palavraSolta,
  pedidoDaVez,
  pedidoDoExplorador,
} from './faisca-fala'
import { FaiscaGameFields } from './faisca-game-fields'
import { EstrelasQueSobem, GameButton } from './faisca-game-kit'
import { PlanoStage } from './plano-stage'
import { useRecadoDoErro } from './recado-do-erro'
import {
  AcaoDaRodada,
  BalaoDaRodada,
  PeDaRodada,
  TelaDoExemplo,
  type TelaDoPlayer,
  useLargar,
  VerComo,
} from './tela-do-jogo'

/** Dica e Recomeçar: os quadrados grandes do canvas (72 × 80 no celular, 84 no computador). */
const CONTROLE =
  'h-20 w-[4.5rem] shrink-0 rounded-[1.5rem] px-0 sm:size-[5.25rem] sm:rounded-[1.75rem]'

/**
 * As aulas em duas partes que conferem a primeira sozinha (Faísca, Explorador e as finanças do
 * Construtor ao Realizador): o servidor marca `etapa-2` quando a primeira passou e falta a segunda.
 */
const EM_DUAS_PARTES: ReadonlySet<string> = new Set([
  'aula_computacao',
  'aula_financas',
  'aula_exp_computacao',
  'aula_exp_financas',
  'aula_exp_ano',
  'aula_ct_financas',
])
/**
 * A Computação do Construtor ao Realizador: o plano vai inteiro ao teste, escolha por escolha. A
 * recusa diz qual escolha parou (`passo-<i>`); de `passo-1` em diante a primeira já estava certa
 * (o Realizador também marca `avancou`), e o `tente` do Zappy começa pelo que está certo.
 */
const PLANO_EM_ESCOLHAS: ReadonlySet<string> = new Set([
  'aula_ct_computacao',
  'aula_iv_computacao',
  'aula_aq_computacao',
  'aula_vs_computacao',
  'aula_rl_computacao',
])
/**
 * Conferida e ainda não passou, a primeira parte está certa: o palco fica com a borda verde e o
 * Zappy falando. Na aula em duas partes, só enquanto falta a segunda (com `ajustar` a segunda veio
 * errada, e aí é engano); no plano em escolhas, quando a recusa veio de uma escolha depois da
 * primeira.
 */
export function avancouNaAula(mechanic: string, marks: readonly string[]): boolean {
  if (EM_DUAS_PARTES.has(mechanic)) return marks.includes('etapa-2') && !marks.includes('ajustar')
  if (mechanic === 'aula_con_ano') return marks.includes('avancou')
  if (PLANO_EM_ESCOLHAS.has(mechanic))
    return marks.includes('avancou') || marks.some((m) => /^passo-[1-9]\d*$/.test(m))
  return false
}

/**
 * Palco dos jogos da Faísca: o Zappy fala (balão + voz) e o jogo responde na hora, no movimento
 * que decide (a carta, a peça no buraco, o "Voar!"), como nos canvas; os jogos de montar e
 * arrumar mantêm o Conferir. Sem caixas de texto nem listas escritas: a dica sai no balão e conta
 * como apoio. Com a devolutiva só no fim (`delayed`), todo jogo tem o Conferir: lá ele só guarda.
 */
export type GameStageProps = Readonly<{
  stepId: string
  /** Onde o Diário do computador fica guardado no aparelho. Na aula, não há Diário. */
  diario?: string
  prompt: string
  hints: readonly string[]
  config: FaiscaGameConfig
  state: ActivityFaiscaGameState
  /** A última conferência, só quando a tela não mudou desde ela. */
  result?: ActivityInteractionView
  disabled: boolean
  readOnly: boolean
  canCheck: boolean
  delayed: boolean
  hintCount: number
  onHint: () => void
  onChange: (state: ActivityFaiscaGameState) => void
  onReset: () => void
  onCheck: () => void
  /** A jogada que decide: guarda e confere já. */
  onDecide: (state: ActivityFaiscaGameState) => void
  /** A tela da biblioteca no Kids. Sem ela, o jogo está dentro de uma aula. */
  naAula?: boolean
  aoAlternarDica?: () => void
  /** O computador na aula: o que vem depois de acertar, no pé, onde estava o Conferir. */
  aoAcertar?: Readonly<{ comandos?: ReactNode; acao?: ReactNode; texto?: string }>
  tela?: TelaDoPlayer
  /** "Fazer de novo" de quem guarda o treino fora do palco: a Oficina de Ideias. */
  aoFazerDeNovo?: () => void
  /** Já valeu: esta vez é só treino, e nada vai para o registro. */
  treinando?: boolean
}>
export function FaiscaGameStage(props: GameStageProps) {
  if (props.config.mechanic === 'decisoes')
    return <DecisaoStage key={props.stepId} {...props} config={props.config} />
  if (props.config.mechanic === 'planejamento')
    return <PlanoStage key={props.stepId} {...props} config={props.config} />
  if (props.config.mechanic === 'simulador' && praticaDireta(props.config) === OFICINA)
    return <OficinaStage key={props.stepId} {...props} config={props.config} />
  return <GameStage {...props} />
}
/**
 * A rodada da Oficina de Ideias: tudo o que ela mostra e responde sai das escolhas de agora. O
 * "Fazer de novo" da biblioteca é um treino que fica nesta tela, porque a rodada já valeu.
 */
function OficinaStage(
  props: Omit<GameStageProps, 'config'> & {
    config: Extract<FaiscaGameConfig, { mechanic: 'simulador' }>
  },
) {
  const { config } = props
  const dia = diaDe(config) ?? 0
  const [treino, treinar] = useState<{
    state: ActivityFaiscaGameState
    result?: ActivityInteractionView
  } | null>(null)
  const guardado = treino?.state ?? props.state
  const jogado = guardado.play.mechanic === 'simulador' ? guardado.play : null
  const semEscolha = !jogado?.steps.length
  // Sem nenhuma escolha, vale o quadro como ele abre: dá para conferir o plano que já veio pronto.
  const state = useMemo(
    () =>
      jogado && semEscolha
        ? {
            ...guardado,
            play: { ...jogado, steps: [['oficina', escolhasDe(config, jogado)] as Command] },
          }
        : guardado,
    [guardado, jogado, semEscolha, config],
  )
  const valor = state.play.mechanic === 'simulador' ? escolhasDe(config, state.play) : ''
  const conferido = treino ? treino.result : props.result
  const result = useMemo(
    () =>
      conferido?.result === 'passed' || conferido?.result === 'not_yet'
        ? { ...conferido, feedback: conferirOficina(config.band, dia, valor).fala.join('\n') }
        : conferido,
    [conferido, config.band, dia, valor],
  )
  const comecar = () => treinar({ state: createFaiscaGameState(config) })
  const corrigir = (next: ActivityFaiscaGameState) =>
    treinar({
      state: next,
      result: {
        stepId: props.stepId,
        state: next,
        result: conferirOficina(
          config.band,
          dia,
          next.play.mechanic === 'simulador' ? escolhasDe(config, next.play) : '',
        ).certo
          ? 'passed'
          : 'not_yet',
        feedback: '',
        summary: '',
        withSupport: false,
        recordedAt: new Date().toISOString(),
      },
    })
  return (
    <GameStage
      {...props}
      state={state}
      result={result}
      canCheck={!props.disabled && prontaParaConferir(config.band, dia, valor)}
      onCheck={() =>
        treino ? corrigir(state) : semEscolha ? props.onDecide(state) : props.onCheck()
      }
      {...(treino
        ? {
            treinando: true,
            onHint: () => {},
            onChange: (next) => treinar({ state: next }),
            onDecide: corrigir,
            onReset: comecar,
          }
        : {})}
      aoFazerDeNovo={props.tela && comecar}
    />
  )
}
function GameStage({
  stepId,
  diario,
  prompt,
  hints,
  config,
  state,
  result: conferido,
  disabled,
  readOnly,
  canCheck,
  delayed,
  hintCount,
  onHint,
  onChange,
  onReset,
  onCheck,
  onDecide,
  naAula = false,
  aoAlternarDica,
  aoAcertar,
  tela,
  aoFazerDeNovo,
  treinando = false,
}: GameStageProps) {
  const [said, falar] = useState<string | null>(null)
  const [mesa, reiniciarMesa] = useState(0)
  const noPrograma = config.mechanic === 'simulador' || config.mechanic === 'sonora'
  const programa =
    config.mechanic === 'sonora'
      ? 'Sonora'
      : config.mechanic === 'simulador'
        ? praticaDireta(config)
        : null
  /** A frase de digitar confere sozinha na última letra: não há Conferir. */
  const digitando = programa === 'Digitação'
  const naOficina = programa === OFICINA
  const faixaDoPrograma = config.mechanic === 'simulador' ? config.band : 'faisca'
  const certo = digitando
    ? (aoAcertar?.texto ?? (config.mechanic === 'simulador' ? frasePronta(config) : ''))
    : null
  const result = useMemo(
    () => (certo && conferido?.result === 'passed' ? { ...conferido, feedback: certo } : conferido),
    [certo, conferido],
  )
  /** "Fazer de novo" na biblioteca: a rodada já valeu, e esta vez é só treino. */
  const [repetindo, repetir] = useState(false)
  /** O que o Zappy disse por último: a pista e o que falta contam como recado marcado. */
  const [tipo, setTipo] = useState<'dica' | 'quase' | undefined>()
  /**
   * Nas bibliotecas a pergunta fica no alto do balão o tempo todo e o recado entra embaixo. As
   * peças das aulas (`aula_*`) seguem com a fala no lugar da pergunta: os vídeos já mostram assim.
   * Os jogos do ano do Explorador (`aula_exp_ano`) são da biblioteca, apesar do nome.
   */
  const doAno = config.mechanic === 'aula_exp_ano'
  const fixa = doAno || !config.mechanic.startsWith('aula_')
  const setSaid = (texto: string | null, novo?: 'dica' | 'quase') => {
    // Uma palavra solta ("bola", "3") já está no desenho: no balão ela não diz nada.
    if (fixa && texto !== null && palavraSolta(texto)) return
    falar(texto)
    setTipo(novo)
  }
  const card = config.card
  /** No cartão de desafio: a criança está no cartão ou testando no brinquedo. */
  const [view, setView] = useState<'cartao' | 'brinquedo'>('cartao')
  const toy = Boolean(card) && view === 'brinquedo'
  const aulaPorEtapas =
    config.mechanic === 'aula_computacao' ||
    config.mechanic === 'aula_exp_computacao' ||
    config.mechanic === 'aula_rl_computacao' ||
    config.mechanic === 'aula_vs_computacao' ||
    config.mechanic === 'aula_aq_computacao' ||
    config.mechanic === 'aula_iv_computacao' ||
    config.mechanic === 'aula_ct_computacao' ||
    config.mechanic === 'aula_financas' ||
    config.mechanic === 'aula_exp_financas' ||
    config.mechanic === 'aula_exp_ano' ||
    config.mechanic === 'aula_con_ano' ||
    config.mechanic === 'aula_ct_financas'
  /** O conteúdo do ano do Construtor anda em etapas próprias (`useEtapaDoCon`). */
  const doCon = useEtapaDoCon(config, state, delayed ? undefined : result)
  /**
   * A parte aberta pela última conferência (a segunda pergunta, o porquê) não fecha quando a criança
   * pede a dica: a dica apaga o resultado, mas a jogada é a mesma.
   */
  const aberta = useRef<Readonly<{ play: unknown; marks: readonly string[] }> | null>(null)
  if (fixa && result?.marks)
    aberta.current = { play: state.play, marks: marcasQueAbrem(result.marks) }
  const partes = fixa && !result && aberta.current?.play === state.play ? aberta.current.marks : []
  /** As perguntas que o próprio jogo pôs no balão (`usePedidoDaVez`). */
  const [pedidos, setPedidos] = useState<PedidosDoJogo>(SEM_PEDIDOS)
  const pedir = useCallback(
    (qual: keyof PedidosDoJogo, texto: string | null) =>
      setPedidos((antes) => (antes[qual] === texto ? antes : { ...antes, [qual]: texto })),
    [],
  )
  const segundoGesto =
    aulaPorEtapas && !doCon && (result?.marks?.includes('etapa-2') || partes.includes('etapa-2'))
  const prever =
    config.mechanic === 'aula_ct_financas' &&
    config.previsao &&
    state.play.mechanic === 'aula_ct_financas' &&
    state.play.previsao == null
      ? config.previsao.pergunta
      : null
  const mudar =
    config.mechanic === 'aula_ct_financas' && result?.marks?.includes('revisar')
      ? config.revisao?.pergunta
      : undefined
  /** A pergunta do segundo gesto. No jogo do Construtor ela vem com os cartões, e quem a põe no balão é o `doCon`. */
  const depois = 'depois' in config && typeof config.depois === 'string' ? config.depois : undefined
  const asked =
    toy && card
      ? card.toyPrompt
      : falaDaRodada(
          doCon?.pergunta ?? prever ?? mudar ?? (segundoGesto ? (depois ?? prompt) : prompt),
        )
  const passed = !delayed && !repetindo && result?.result === 'passed'
  // A missão que já estava certa ao abrir a aula não solta as estrelas de novo.
  const [jaCerta, setJaCerta] = useState(passed)
  if (jaCerta && !passed) setJaCerta(false)
  const checked =
    !delayed && !repetindo && (result?.result === 'passed' || result?.result === 'not_yet')
  useEffect(() => {
    if (checked && result?.feedback) falar(null)
  }, [checked, result?.feedback])
  const balloon =
    said ?? (checked && result?.feedback && !toy ? falaDaRodada(result.feedback) : asked)
  /** A primeira parte está certa e falta o resto: é avanço, não engano (`avancouNaAula`). */
  const avancou =
    checked &&
    !passed &&
    (avancouNaAula(config.mechanic, result?.marks ?? []) ||
      avancouNoExplorador(result?.marks ?? [], pedidos.porque !== null))
  // No jogo do ano, a dica da segunda pergunta é outra: a do quadro já não serve.
  const noAno = doAno && state.play.mechanic === 'aula_exp_ano' && depois
  const segundaDoAno =
    noAno &&
    (segundoGesto || (state.play.mechanic === 'aula_exp_ano' && state.play.resposta !== null))
      ? noAno
      : null
  // Na Faísca, a rodada que troca de pedido no meio também pode trazer a dica do segundo.
  const segundoPedido = fixa ? pedidoDaVez(config, state) : null
  const aDica = useMemo(
    () =>
      naOficina && config.mechanic === 'simulador'
        ? [
            praticaDaOficina(config.band, diaDe(config) ?? 0)?.dica ??
              dicaDaOficina[config.band].join(' '),
          ]
        : null,
    [naOficina, config],
  )
  const dicas = aDica
    ? aDica
    : segundaDoAno || (segundoPedido && hints.length > 1)
      ? hints.slice(1)
      : dicasDaParte(config, hints, pedidos)
  /** No computador, o pedido e a dica são os do passo da vez. */
  const doComputador = usePedidoDoComputador(config, state.play)
  const retorno = useRecadoDoErro(checked ? result : undefined, dicas, avancou)
  const etapa =
    !fixa || doComputador
      ? null
      : segundaDoAno
        ? { feita: falaDaRodada(prompt), pergunta: segundaDoAno }
        : (pedidoDoExplorador(config, state, prompt, pedidos) ?? segundoPedido)
  // Os ninhos têm dois gestos. A pergunta de contagem entra junto com as cartas.
  const montandoNinhos =
    config.mechanic === 'ninhos' &&
    state.play.mechanic === 'ninhos' &&
    state.play.nestOf.filter((n) => n !== null).length < Math.min(config.birds, config.nests)
  const escrita = (t: string) => (digitando || naOficina ? juntaALetra(t) : t)
  /** Na digitação e na Oficina, a segunda linha da resposta vem depois da quebra. */
  const lida = (t: string) => t.replace('\n', ' ')
  const responder = (tipo: 'dica' | 'certa' | 'quase' | undefined, texto: string) =>
    (digitando || naOficina) && (tipo === 'certa' || tipo === 'quase')
      ? noLugarDoPedido(tipo, texto.split('\n'))
      : { tipo, texto: escrita(texto) }
  // Enquanto o programa carrega, o balão já diz o pedido dele.
  const daFrase =
    config.mechanic !== 'simulador' || state.play.mechanic !== 'simulador'
      ? null
      : digitando
        ? pedidoDe(config)
        : naOficina
          ? falaDaOficina(config.band, diaDe(config) ?? 0, escolhasDe(config, state.play))
          : null
  const apoio = pedidos.parte === null ? daFrase?.[1] : pedidos.apoio
  const pergunta =
    (doComputador && pedidos.parte) ??
    daFrase?.[0] ??
    doComputador?.pergunta ??
    etapa?.pergunta ??
    falaDaRodada(montandoNinhos ? prompt.replace(/([.!])\s+Quantos? [^?]+\?$/u, '$1') : prompt)
  const dito = said === pergunta ? null : said
  const devolvido = checked && retorno && retorno !== pergunta ? falaDaRodada(retorno) : null
  const recado = toy ? (dito ?? asked) : (dito ?? devolvido)
  const resposta = dito
    ? tipo
    : !toy && checked && recado
      ? passed || avancou
        ? 'certa'
        : 'quase'
      : undefined
  /**
   * Na página da biblioteca o palco encolhe em tela baixa: os botões do cartão (Testar, Voltar e o
   * Ouvir das alternativas) e a letra deles crescem na mesma medida, para ficarem com pelo menos
   * 56 px e letra de 17 px na tela, e os dois ficam juntos. Dentro da aula o palco não encolhe, e o
   * cartão da Faísca continua como nos vídeos gravados.
   */
  const explorador = isExploradorGame(config)
  const comandosJuntos = explorador || Boolean(tela)
  // As duas medidas desfazem a escala pelo CSS (`--fg-escala`, ver `AreaDoJogo`), e não por um
  // número do React: assim cada tentativa de escala já é medida com o botão e a letra dela. É
  // `height`, e não `minHeight`, para não trocar o mínimo do tema por um menor.
  const medidasDoCartao = Boolean(tela)
  const alvoDoCartao: CSSProperties | undefined = medidasDoCartao
    ? { fontSize: 'var(--fg-letra)', height: 'var(--fg-ouvir)' }
    : undefined
  const marks = new Set(
    !delayed && result?.result === 'not_yet' ? (result.marks ?? []) : delayed ? [] : partes,
  )
  if (!passed) for (const mark of doCon?.marks ?? []) marks.add(mark)
  if (aulaPorEtapas && passed) {
    marks.add('concluida')
    if (config.mechanic === 'aula_ct_financas' && config.previsao) {
      for (const mark of result?.marks ?? []) marks.add(mark)
    }
  }
  // No quadro numérico, a conta e as ações podem ficar uma tela abaixo da pergunta.
  // Repita a orientação junto aos controles, com uma única região de anúncio.
  const retornoLocal =
    config.mechanic === 'aula_ct_financas' &&
    config.revisao &&
    'unidade' in config.revisao &&
    (passed || marks.has('ajustar') || said) &&
    balloon !== asked
      ? balloon
      : null
  const retornoRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (retornoLocal && !disabled) retornoRef.current?.scrollIntoView?.({ block: 'nearest' })
  }, [retornoLocal, disabled])
  const locked = disabled || readOnly || passed
  const [largou, largar] = useLargar(result)
  const [vendo, setVendo] = useState(false)
  const pedirExemplo = tela?.exemplo
  const exemplo = useMemo(() => pedirExemplo?.(config) ?? null, [pedirExemplo, config])
  /** A rodada como estava antes do Recomeçar, enquanto dá para voltar atrás. */
  const [antes, setAntes] = useState<ActivityFaiscaGameState | null>(null)
  useEffect(() => {
    if (!antes) return
    const relogio = setTimeout(() => setAntes(null), 8000)
    return () => clearTimeout(relogio)
  }, [antes])
  /** A última jogada devolvida e quando: o toque duplo não troca o recado antes da leitura. */
  const devolvida = useRef<Readonly<{ jogada: string; em: number }> | null>(null)
  const jogada = JSON.stringify(state)
  useEffect(() => {
    if (checked && !passed && result?.recordedAt) devolvida.current = { jogada, em: Date.now() }
  }, [checked, passed, result?.recordedAt, jogada])
  // Na biblioteca a criança pode ouvir e trocar a carta antes de confirmar.
  const escolherCarta = tela?.desafio && config.mechanic === 'pergunta'
  // Nos ninhos da aula, deixa a criança rever a contagem antes de enviar.
  const contarNaAula = naAula && config.mechanic === 'ninhos'
  const kids = usePecasDoKids()
  // Na aula de correspondência um a um, a montagem vem antes da carta de contagem.
  // Preserve os ninhos preenchidos e só envie quando houver uma resposta à pergunta.
  const faltaUmPassarinho =
    kids &&
    contarNaAula &&
    config.mechanic === 'ninhos' &&
    !config.perNest &&
    !config.theme &&
    config.birds === config.nests &&
    state.play.mechanic === 'ninhos' &&
    state.play.nestOf.filter((n) => n === null).length === 1
  const reverNinho = faltaUmPassarinho && tipo === 'quase' && Boolean(dito)
  // Nessas oficinas, Testar percorre a simulação. Só Conferir envia o plano.
  // Uma nova escolha invalida o teste anterior, inclusive ao desfazer.
  const simularNaAula =
    kids &&
    naAula &&
    ((config.mechanic === 'aula_aq_computacao' && config.cena === 'arvore') ||
      (config.mechanic === 'aula_vs_computacao' && config.cena === 'limiar') ||
      (config.mechanic === 'aula_rl_computacao' && config.cena === 'saldo'))
  const [teste, setTeste] = useState<string | null>(null)
  const confirmarNaAula = contarNaAula || simularNaAula
  const confirmar = escolherCarta || confirmarNaAula
  /** Cada mudança do jogo: a que decide já confere (no brinquedo do cartão, nada confere). */
  function play(next: ActivityFaiscaGameState, decided = false) {
    // A mesma resposta de novo, depois de devolvida: confere outra vez, em vez de só apagar o recado.
    // Nos jogos com Conferir nada mudou: o recado fica, e o botão é que confere de novo.
    if (simularNaAula) setTeste(decided ? JSON.stringify(next) : null)
    const deNovo = fixa && devolvida.current?.jogada === jogada && JSON.stringify(next) === jogada
    if (deNovo && (confirmar || faiscaGameHasCheckButton(config))) return
    if (deNovo && checked && Date.now() - (devolvida.current?.em ?? 0) < 1200) return
    setSaid(null)
    setAntes(null)
    if (
      !confirmar &&
      (!delayed || digitando) &&
      !toy &&
      (decided || deNovo || faiscaGameDecides(config, state, next))
    )
      onDecide(next)
    else onChange(next)
  }
  /** Na Oficina o Conferir acende quando já há o que conferir: uma fruta na cesta, as duas partes. */
  const nadaAConferir = naOficina && !canCheck
  const temConferir =
    confirmar ||
    (delayed && !digitando) ||
    (faiscaGameHasCheckButton(config) &&
      !(config.mechanic === 'aula_exp_ano' && segundoGesto) &&
      // A estimativa, o registro e as cartas conferem no próprio toque.
      (!doCon || doCon.etapa === 'quadro'))
  function pedirDica() {
    if (aDica) {
      if (hintCount < hints.length) onHint()
      setSaid(aDica[0] ?? null, 'dica')
      return
    }
    if (doComputador?.dica) {
      if (hintCount < hints.length) onHint()
      setSaid(doComputador.dica, 'dica')
      return
    }
    // As dicas do momento falam do quadro; nas outras etapas a dica é a da etapa.
    if (doCon?.dica) {
      setSaid(doCon.dica, 'dica')
      return
    }
    const index =
      aulaPorEtapas && !doCon && depois
        ? segundoGesto
          ? result?.marks?.includes('revisada') && hints.length > 2
            ? 2
            : 1
          : 0
        : Math.min(hintCount, dicas.length - 1)
    if (hintCount < hints.length) onHint()
    setSaid((segundoGesto ? hints : dicas)[index] ?? null, 'dica')
  }
  function recomecar() {
    if (noPrograma) reiniciarMesa((n) => n + 1)
    setTeste(null)
    setSaid(null)
    setView('cartao')
    if (!repetindo) onReset()
  }
  const fazerDeNovo = () => {
    reiniciarMesa((n) => n + 1)
    setSaid(null)
    repetir(true)
  }
  const resultado: 'certa' | 'quase' | undefined = passed ? 'certa' : checked ? 'quase' : undefined
  /** Um só objeto por vez, para a frase não ser desenhada a cada fala. */
  const dicaAVista = tipo === 'dica' && said !== null
  const rodada = useMemo(
    () => ({ ajuda: dicaAVista, repetindo, aoTerminar: () => repetir(false), resultado }),
    [dicaAVista, repetindo, resultado],
  )
  /** Do Construtor em diante, o computador volta uma ação de cada vez. */
  const desfazer =
    config.mechanic === 'simulador' &&
    state.play.mechanic === 'simulador' &&
    desde(config.band, 'construtor')
      ? {
          // O primeiro quadro da Oficina é o de quando ela abre: não há o que desfazer.
          disabled: locked || state.play.steps.length <= (naOficina ? 1 : 0),
          onClick: () => {
            if (state.play.mechanic !== 'simulador') return
            play({ ...state, play: semAUltima(state.play) })
            if (!naOficina) setSaid('Última ação desfeita.')
          },
        }
      : null
  function conferir() {
    // Ligado sempre: antes da jogada ele diz o que falta.
    if (faltaUmPassarinho) {
      setSaid('Um passarinho ainda está sem ninho.', 'quase')
      return
    }
    if (fixa && !isFaiscaGameAnswered(config, state)) setSaid(faltaNoJogo(config, state), 'quase')
    else if (canCheck) onCheck()
  }
  /** O que está escrito nas peças, para quem ainda não lê. */
  const leituras = fixa
    ? [
        ...(faiscaGameClaim(config) && !state.verdict ? [LEITURA_DA_PLACA] : []),
        ...(card && !toy && !passed ? [leituraDoCartao(config, card)] : []),
        ...(config.mechanic === 'pergunta' && !passed ? [leituraDasCartas(config)] : []),
      ]
    : []
  const falas = fixa
    ? [...(recado ? [recado] : []), ...(passed ? [] : [pergunta]), ...leituras]
    : [balloon]
  const pecas = (
    <RodadaDoPrograma.Provider value={rodada}>
      <PedidoDaVez.Provider value={fixa ? pedir : null}>
        {card ? (
          <div
            className="fg-cartao flex flex-col gap-4"
            data-fg-expedicao={comandosJuntos && !toy ? '' : undefined}
            data-fg-brinquedo={comandosJuntos && toy ? '' : undefined}
            style={
              medidasDoCartao
                ? ({
                    '--fg-ouvir': 'max(56px, calc(56px / var(--fg-escala, 1)))',
                    '--fg-letra': 'calc(17px / var(--fg-escala, 1))',
                  } as CSSProperties)
                : undefined
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-violet-100 px-4 py-1 text-base font-black text-violet-700">
                {toy ? 'Brinquedo do cartão' : 'Cartão de desafio'}
              </span>
              {toy ? (
                <GameButton
                  label="Voltar ao cartão"
                  tone="violet"
                  style={alvoDoCartao}
                  onClick={() => setView('cartao')}
                >
                  <ArrowLeft className="size-6" aria-hidden="true" /> Voltar ao cartão
                </GameButton>
              ) : (
                <GameButton
                  label="Testar no brinquedo"
                  tone="violet"
                  style={alvoDoCartao}
                  disabled={locked}
                  onClick={() => {
                    setSaid(null)
                    setView('brinquedo')
                    if (!state.tested) {
                      onChange({ ...state, tested: true })
                      onHint()
                    }
                  }}
                >
                  <ToyBrick className="size-6" aria-hidden="true" />{' '}
                  {comandosJuntos ? 'Testar' : 'Testar no brinquedo'}
                </GameButton>
              )}
              {comandosJuntos && !toy ? (
                <CartaoOuvir config={config} card={card} style={alvoDoCartao} />
              ) : null}
            </div>
            <div data-fg-view={toy ? 'brinquedo' : 'cartao'}>
              {(!toy && faiscaCardFigure(config)) || (
                <FaiscaGameFields
                  id={stepId}
                  config={config}
                  state={state}
                  disabled={locked}
                  marks={toy ? new Set() : marks}
                  mode={toy ? 'toy' : 'still'}
                  onChange={(next) => {
                    setSaid(null)
                    onChange(next)
                  }}
                  onDecide={(next) => {
                    setSaid(null)
                    onChange(next)
                  }}
                  onSay={setSaid}
                />
              )}
            </div>
            {toy ? null : (
              <FaiscaCardOptions
                config={config}
                choice={state.choice ?? null}
                disabled={locked}
                marks={marks}
                onChoose={(choice) => play({ ...state, choice })}
                semOuvir={comandosJuntos}
              />
            )}
          </div>
        ) : (
          <FaiscaGameFields
            key={noPrograma ? mesa : undefined}
            id={stepId}
            config={config}
            state={state}
            disabled={locked}
            marks={marks}
            onChange={(next) => play(next)}
            onDecide={(next) => play(next, true)}
            onSay={setSaid}
          />
        )}
      </PedidoDaVez.Provider>
    </RodadaDoPrograma.Provider>
  )
  if (tela && exemplo && vendo)
    return <TelaDoExemplo tela={tela} exemplo={exemplo} onMinhaVez={() => setVendo(false)} />
  if (tela) {
    const perguntaAVista = fixa ? pergunta : asked
    const quase = checked && !passed && !avancou && !largou
    const dizendo = fixa ? recado : balloon === asked ? null : balloon
    const texto =
      tela.falha?.texto ??
      (quase || passed || avancou || dito || toy ? dizendo : null) ??
      (delayed && result ? 'Guardado! Você vê como foi no final.' : null)
    const tipoDaResposta = tela.falha
      ? 'quase'
      : fixa
        ? resposta
        : passed || avancou
          ? 'certa'
          : (tipo ?? (quase ? 'quase' : undefined))
    const verComo = exemplo
      ? () => <VerComo disabled={locked} onClick={() => setVendo(true)} />
      : undefined
    const dicaAberta = tipo === 'dica' && said !== null
    return (
      <TelaDoJogo
        data-mecanica={config.mechanic}
        data-controles-compactos={
          escolherCarta ||
          ['balanca', 'pesos', 'ninhos', 'cobrir', 'mercado'].includes(config.mechanic) ||
          undefined
        }
        data-historia={escolherCarta || undefined}
        aria-label="Jogo"
        barra={tela.barra(verComo)}
        fala={
          <BalaoDaRodada
            tela={tela}
            largo
            pose={passed ? 'celebrating' : texto && !quase ? 'speaking' : 'thinking'}
            antes={etapa && !passed ? `✓ ${etapa.feita}` : null}
            ouvir={
              tela.falha
                ? [tela.falha.texto]
                : [
                    ...(texto ? [lida(texto)] : []),
                    ...(passed ? [] : [perguntaAVista]),
                    ...(apoio && !texto ? [apoio] : []),
                    ...leituras,
                  ]
            }
            apoio={apoio && escrita(apoio)}
            resposta={texto ? responder(tipoDaResposta, texto) : null}
          >
            {escrita(perguntaAVista)}
          </BalaoDaRodada>
        }
        pe={
          passed && escolherCarta ? (
            <PeDoJogo acao={tela.adiante} />
          ) : (
            <PeDaRodada
              dica={
                delayed || !hints.length
                  ? null
                  : {
                      aberta: dicaAberta,
                      onClick: () => (dicaAberta ? setSaid(null) : pedirDica()),
                    }
              }
              recomecar={() => {
                if (tela.comDesfazer && !digitando) setAntes(state)
                recomecar()
              }}
              deNovo={passed && !readOnly ? (digitando ? fazerDeNovo : aoFazerDeNovo) : undefined}
              verComo={verComo}
              desligado={locked}
              acao={
                digitando &&
                (repetindo || !tela.adiante) &&
                !tela.falha &&
                !readOnly &&
                !tela.conferindo ? (
                  <ConfereSozinho faixa={faixaDoPrograma} />
                ) : (
                  <AcaoDaRodada
                    // No treino, o Conferir volta com a primeira escolha.
                    tela={
                      treinando && !passed && state.play.mechanic === 'simulador' && canCheck
                        ? { ...tela, adiante: undefined }
                        : tela
                    }
                    passou={passed || readOnly}
                    quase={quase && !dito}
                    onTentar={largar}
                    desligado={disabled || toy || nadaAConferir}
                    onConferir={temConferir ? conferir : undefined}
                  />
                )
              }
            >
              {desfazer && !digitando && !(naOficina && passed) ? (
                <BotaoComFigura acao="desfazer" {...desfazer} />
              ) : null}
              {diario && !programa && config.mechanic === 'simulador' && temDiario(config) ? (
                <DiarioDoComputador guardado={diario} faixa={config.band} />
              ) : null}
            </PeDaRodada>
          )
        }
      >
        <Palco
          lugar={digitando || naOficina ? undefined : tela.lugar}
          solto={noPrograma}
          aviso={
            antes ? (
              <AvisoCurto
                icone={RotateCcw}
                acao={{
                  nome: 'Desfazer',
                  onClick: () => {
                    setSaid(null)
                    setAntes(null)
                    onChange(antes)
                  },
                }}
              >
                A rodada voltou ao começo.
              </AvisoCurto>
            ) : (
              tela.aviso
            )
          }
        >
          {/* A balança e o encaixe já medem as peças pela largura disponível (M3Quadro).
              As cartas se reorganizam por largura, sem encolher os botões de áudio. */}
          {config.mechanic === 'sonora' ||
          config.mechanic === 'simulador' ||
          config.mechanic === 'pesos' ||
          config.mechanic === 'cobrir' ||
          escolherCarta ? (
            <div className="fg-stage w-full min-w-0">{pecas}</div>
          ) : (
            <AreaDoJogo congelada={passed}>{pecas}</AreaDoJogo>
          )}
          {passed ? <EstrelasQueSobem /> : null}
        </Palco>
      </TelaDoJogo>
    )
  }
  if (noPrograma) {
    const pedido = digitando || naOficina ? pergunta : asked
    const quase = checked && !passed && !largou
    const texto = passed || quase || dito ? balloon : null
    const respondido = texto === asked ? null : texto
    return (
      <MissaoNaAula
        programa={programa}
        faixa={config.band}
        fala={{
          pose: passed ? 'celebrating' : respondido && !quase ? 'speaking' : 'thinking',
          ouvir: respondido
            ? [lida(respondido), ...(passed ? [] : [pedido])]
            : [pedido, ...(apoio ? [apoio] : [])],
          apoio: apoio && escrita(apoio),
          resposta: respondido
            ? responder(passed ? 'certa' : (tipo ?? (quase ? 'quase' : undefined)), respondido)
            : null,
          children: escrita(pedido),
        }}
        comandos={
          passed ? (
            aoAcertar?.comandos
          ) : (
            <>
              {hints.length ? (
                <BotaoComFigura
                  acao="dica"
                  emPeNoCelular
                  aria-pressed={tipo === 'dica' && said !== null}
                  disabled={locked}
                  onClick={() => {
                    aoAlternarDica?.()
                    if (tipo === 'dica' && said !== null) setSaid(null)
                    else pedirDica()
                  }}
                />
              ) : null}
              <BotaoComFigura
                acao="recomecar"
                emPeNoCelular
                disabled={locked}
                onClick={recomecar}
              />
              {desfazer && !digitando ? (
                <BotaoComFigura acao="desfazer" emPeNoCelular {...desfazer} />
              ) : null}
            </>
          )
        }
        acao={
          passed ? (
            aoAcertar?.acao
          ) : readOnly ? null : digitando ? (
            <ConferirSozinho
              faixa={config.band}
              pronta={state.play.mechanic === 'simulador' && state.play.steps.length > 0}
              conferindo={disabled}
              onConferir={conferir}
            />
          ) : quase && !dito ? (
            <Botao papel="denovo" onClick={largar}>
              Tentar de novo
            </Botao>
          ) : (
            <Botao papel="terminar" disabled={disabled || !canCheck} onClick={conferir}>
              Conferir
            </Botao>
          )
        }
      >
        {pecas}
        {passed && !jaCerta ? <EstrelasQueSobem /> : null}
      </MissaoNaAula>
    )
  }
  return (
    <section className="fg-stage flex flex-col gap-4" aria-label="Jogo">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label={
            config.mechanic === 'aula_ct_financas' ||
            config.mechanic === 'aula_computacao' ||
            config.mechanic === 'aula_exp_computacao' ||
            config.mechanic === 'aula_rl_computacao' ||
            config.mechanic === 'aula_vs_computacao' ||
            config.mechanic === 'aula_aq_computacao' ||
            config.mechanic === 'aula_iv_computacao' ||
            config.mechanic === 'aula_ct_computacao'
              ? 'Mostrar a pergunta de novo'
              : 'Ouvir a pergunta de novo'
          }
          onClick={() => setSaid(fixa ? null : asked)}
          className="fg-zappy shrink-0 rounded-full"
        >
          <ZappyStill
            expression={passed ? 'celebrating' : said || avancou ? 'speaking' : 'thinking'}
            className={cn('size-[4.5rem] sm:size-[6.5rem]', passed && 'fg-hop')}
          />
        </button>
        <div
          role={fixa ? undefined : 'status'}
          className={cn(
            'fg-balloon sz-display relative flex min-h-20 min-w-0 flex-1 flex-wrap items-center gap-3 rounded-3xl border-4 bg-white p-3 text-xl leading-[1.15] sm:px-6 sm:py-4 sm:text-[1.75rem]',
            passed || avancou
              ? 'border-emerald-300'
              : checked
                ? 'border-amber-300'
                : 'border-sky-200',
          )}
        >
          {/* A palavra comprida nunca entra embaixo do Ouvir: sem espaço, o botão desce de linha. */}
          {fixa ? (
            <div className="min-w-min flex-1">
              {etapa && !passed && <small className="block">✓ {etapa.feita}</small>}
              <p className={recado ? 'mb-2 text-base font-bold text-slate-700' : undefined}>
                {pergunta}
              </p>
              <div role="status" data-resposta={resposta}>
                {recado && !reverNinho && <p>{recado}</p>}
              </div>
            </div>
          ) : (
            <p className="min-w-min flex-1">
              {config.mechanic === 'aula_ct_financas' && !passed && balloon !== asked && (
                <span className="mb-2 block text-base font-bold text-slate-700">{asked}</span>
              )}
              {config.mechanic === 'aula_con_ano' ? semQuebra(balloon) : balloon}
            </p>
          )}
          <ZappyOuvirButton
            key={fixa ? `${pergunta} ${recado}` : balloon}
            textos={falas}
            rotulo="Ouvir o Zappy"
            className={explorador ? 'min-h-14 min-w-14' : undefined}
          />
        </div>
      </div>
      <div
        className={cn(
          'fg-painel relative flex flex-col justify-center rounded-[1.75rem] bg-white p-3 sm:rounded-[2.25rem] sm:p-6',
          passed && 'pointer-events-none',
        )}
        style={{
          boxShadow: '0 0 0 3px var(--fg-ilha-linha, #e2e8f0), 0 8px 0 3px var(--fg-ilha, #cbd5e1)',
          boxSizing: 'content-box',
        }}
      >
        <div data-fg-palco="">{pecas}</div>
        {passed ? <EstrelasQueSobem /> : null}
      </div>
      {retornoLocal && (
        <p
          ref={retornoRef}
          aria-hidden="true"
          className={cn(
            'rounded-2xl border-l-4 p-3 text-base font-bold',
            passed
              ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
              : 'border-amber-500 bg-amber-50 text-amber-950',
          )}
        >
          {retornoLocal}
        </p>
      )}
      {!readOnly && !passed ? (
        confirmarNaAula ? (
          <div
            className="fg-controles flex flex-wrap items-center justify-center gap-3"
            data-ninhos-aula={contarNaAula || undefined}
            data-simulacao-aula={simularNaAula || undefined}
          >
            {!delayed && hints.length ? (
              <BotaoComFigura acao="dica" disabled={disabled} onClick={pedirDica} />
            ) : null}
            <BotaoComFigura acao="recomecar" disabled={disabled} onClick={recomecar} />
            {reverNinho ? (
              <RespostaNoPe dentroDoBloco>
                <FaixaDeResposta
                  certa={false}
                  titulo={`Quase! ${dito}`}
                  ouvir={<ZappyOuvirButton compacto textos={[`Quase! ${dito}`]} />}
                  acao={
                    <Botao papel="denovo" onClick={() => setSaid(null)}>
                      Tentar de novo
                    </Botao>
                  }
                />
              </RespostaNoPe>
            ) : (
              <Botao
                papel="terminar"
                disabled={disabled || !canCheck || (simularNaAula && teste !== jogada)}
                onClick={conferir}
              >
                Conferir
              </Botao>
            )}
          </div>
        ) : (
          <div className="fg-controles flex items-center justify-center gap-2.5 sm:gap-4">
            {!delayed && hints.length ? (
              <GameButton
                label="Dica"
                tone="amber"
                className={CONTROLE}
                disabled={disabled}
                onClick={pedirDica}
              >
                <Lightbulb className="size-9 sm:size-10" aria-hidden="true" />
              </GameButton>
            ) : null}
            <GameButton
              label="Recomeçar"
              tone="rose"
              className={CONTROLE}
              disabled={disabled}
              onClick={recomecar}
            >
              <RotateCcw className="size-9 sm:size-10" aria-hidden="true" />
            </GameButton>
            {temConferir ? (
              <GameButton
                label="Conferir"
                tone="ilha"
                disabled={fixa ? disabled || toy : !canCheck || toy}
                onClick={conferir}
                className="sz-display min-h-20 min-w-0 flex-1 rounded-[1.6rem] px-4 text-3xl max-[480px]:px-2 max-[480px]:text-[1.4rem] sm:min-h-24 sm:max-w-[24rem] sm:rounded-[2rem] sm:px-8 sm:text-[2.5rem]"
              >
                <Check
                  className="size-9 shrink-0 max-[480px]:size-7 sm:size-11"
                  strokeWidth={3}
                  aria-hidden="true"
                />{' '}
                Conferir
              </GameButton>
            ) : null}
          </div>
        )
      ) : null}
      {delayed && result ? (
        <p role="status" className="text-center font-semibold">
          Guardado! Você vê como foi no final.
        </p>
      ) : null}
    </section>
  )
}
