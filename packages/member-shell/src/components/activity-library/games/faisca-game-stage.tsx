'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import {
  type ActivityFaiscaGameState,
  type FaiscaGameConfig,
  faiscaGameClaim,
  faiscaGameDecides,
  faiscaGameHasCheckButton,
  isExploradorGame,
  isFaiscaGameAnswered,
  leituraDasCartas,
} from '@sistemazero/core/activity-games'
import { ArrowLeft, Check, Lightbulb, RotateCcw, Star, ToyBrick } from 'lucide-react'
import {
  type CSSProperties,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { DecisaoStage } from './decisao-stage'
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
import { FaiscaEscala, GameButton } from './faisca-game-kit'
import { PlanoStage } from './plano-stage'
import { useRecadoDoErro } from './recado-do-erro'

/** Dica e Recomeçar: os quadrados grandes do canvas (72 × 80 no celular, 84 no computador). */
const CONTROLE =
  'h-20 w-[4.5rem] shrink-0 rounded-[1.5rem] px-0 sm:size-[5.25rem] sm:rounded-[1.75rem]'

/**
 * Tela baixa (notebook de 720 a 800 px, celular pequeno), só na tela de jogo do Kids: o Zappy, o
 * balão, as margens e os botões encolhem um pouco, para o jogo caber sem a página rolar. Os botões
 * continuam com 64 px (alvo mínimo de 44). Pela altura da janela, e não pela conta da área, para o
 * encolher não mudar a conta e voltar.
 */
const BAIXA = {
  palco: '[@media(max-height:800px)]:gap-2',
  zappy: '[@media(max-height:800px)]:size-14 sm:[@media(max-height:800px)]:size-20',
  balao:
    '[@media(max-height:800px)]:min-h-0 [@media(max-height:800px)]:py-2 [@media(max-height:800px)]:text-lg sm:[@media(max-height:800px)]:py-2 sm:[@media(max-height:800px)]:text-2xl',
  painel: '[@media(max-height:800px)]:p-2 sm:[@media(max-height:800px)]:p-4',
  controles:
    '[@media(max-height:800px)]:mt-1.5 [@media(max-height:800px)]:gap-2 sm:[@media(max-height:800px)]:gap-3',
  controle:
    '[@media(max-height:800px)]:h-16 [@media(max-height:800px)]:w-16 sm:[@media(max-height:800px)]:size-16',
  conferir:
    '[@media(max-height:800px)]:min-h-16 [@media(max-height:800px)]:text-2xl max-[480px]:[@media(max-height:800px)]:text-[1.4rem] sm:[@media(max-height:800px)]:min-h-16 sm:[@media(max-height:800px)]:text-3xl',
} as const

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
  if (PLANO_EM_ESCOLHAS.has(mechanic))
    return marks.includes('avancou') || marks.some((m) => /^passo-[1-9]\d*$/.test(m))
  return false
}

/** Até quanto o desenho do jogo cresce, e a largura em que ele é montado antes de mudar. */
const ESCALA_MAX = 1.8
const LARGURA_BASE = 600
/** Até quanto ele diminui para caber na altura (só em tela muito baixa ele chega perto disso). */
const ESCALA_MIN = 0.4
/** O respiro embaixo da tela, depois dos botões. */
const FOLGA = 16

/** Quanto o desenho passa da largura em que foi montado, somando os dois lados (ele fica no meio). */
export function larguraQuePassa(inner: HTMLElement): number {
  const caixa = inner.getBoundingClientRect()
  let lado = 0
  for (const peca of inner.querySelectorAll<HTMLElement | SVGSVGElement>(
    'button, div, svg, span',
  )) {
    if ('ownerSVGElement' in peca && peca.ownerSVGElement) continue
    const r = peca.getBoundingClientRect()
    if (r.width < 6 || r.height < 6) continue
    const passa = Math.max(caixa.left - r.left, r.right - caixa.right)
    if (passa > lado && !recortada(peca, inner)) lado = passa
  }
  return Math.ceil(lado * 2)
}

/**
 * Dentro de uma caixa que recorta ou rola: não aparece fora do desenho. O quadro que tem escala
 * própria (`data-fg-quadro`) conta como recortado: na hora da medida, o de dentro ainda está com a
 * escala da largura anterior, e contar com ele fazia o jogo trocar de tamanho a cada quadro.
 */
function recortada(peca: Element, inner: Element): boolean {
  for (let acima = peca.parentElement; acima && acima !== inner; acima = acima.parentElement)
    if (acima.dataset.fgQuadro !== undefined || getComputedStyle(acima).overflowX !== 'visible')
      return true
  return false
}

/**
 * A área do jogo ocupa a altura da tela, sem rolar (a tela de jogo do Kids): o painel vai até o fim
 * da janela e o desenho muda de tamanho junto. Cresce até ESCALA_MAX quando sobra lugar e diminui
 * quando falta (notebook baixo, celular): a tela de jogo não rola. Nas telas baixas a barra, o balão
 * e os botões de baixo ficam mais compactos antes (`BAIXA`), para o desenho diminuir pouco. Cada
 * medida parte do zero (a altura do desenho montado em cada largura), então não oscila. A sobra vem
 * da posição do painel na janela e do que fica abaixo do palco (medido quando a página rola; vale
 * até a janela mudar de tamanho).
 */
function usePreencher(
  ligado: boolean,
  congelado: boolean,
  palco: RefObject<HTMLElement | null>,
  painel: RefObject<HTMLDivElement | null>,
  dentro: RefObject<HTMLDivElement | null>,
) {
  const [medida, setMedida] = useState({ escala: 1, largura: 0, montagem: 0, altura: 0, painel: 0 })
  /** O que fica abaixo do palco na página, medido quando ela rola (zera quando a janela muda). */
  const extra = useRef({ janela: '', px: 0 })
  useLayoutEffect(() => {
    if (!ligado) return
    const medir = () => {
      // Na festa os botões somem: a área fica como estava, sem pular.
      if (congelado) return
      const section = palco.current
      const box = painel.current
      const inner = dentro.current
      if (!section || !box || !inner) return
      const estilo = getComputedStyle(box)
      const padX = Number.parseFloat(estilo.paddingLeft) + Number.parseFloat(estilo.paddingRight)
      const padY = Number.parseFloat(estilo.paddingTop) + Number.parseFloat(estilo.paddingBottom)
      const largura = box.clientWidth - padX
      if (largura <= 0 || !inner.offsetHeight) return
      const janela = `${window.innerWidth}x${window.innerHeight}`
      if (extra.current.janela !== janela) extra.current = { janela, px: 0 }
      const caixa = box.getBoundingClientRect()
      const fundoDoPalco = section.getBoundingClientRect().bottom
      // Quando a página rola, a altura dela é a do conteúdo: o que passa do fim do palco é o que
      // fica abaixo dele na tela (sem rolar, a página só preenche a janela e não diz nada). O próprio
      // desenho pode passar da caixa por um instante (o jogo mudou de tamanho): isso não conta.
      const pagina = document.documentElement.scrollHeight
      const fundo = Math.max(fundoDoPalco, inner.getBoundingClientRect().bottom)
      if (pagina > window.innerHeight + 1)
        extra.current.px = Math.max(0, pagina - (fundo + window.scrollY) - FOLGA)
      const abaixo = fundoDoPalco - caixa.bottom
      const topo = caixa.top + window.scrollY
      const sobra = window.innerHeight - topo - abaixo - FOLGA - padY - extra.current.px
      // A altura do desenho montado numa largura (medida na hora, sem a escala, e desfeita). As
      // letras e os botões que desfazem a escala leem `--fg-escala`: cada tentativa é medida com a
      // escala dela, senão o tamanho de um muda o do outro e a tela fica oscilando.
      const estiloAntes = inner.style.cssText
      const altoCom = (montagem: number, cada: number) => {
        inner.style.setProperty('--fg-escala', String(cada))
        inner.style.width = `${montagem}px`
        inner.style.transform = 'none'
        inner.style.marginLeft = '0px'
        return inner.offsetHeight
      }
      // A largura só limita o crescer (no celular, o desenho começa do tamanho dele); a altura
      // limita os dois lados.
      const teto = Math.min(ESCALA_MAX, Math.max(1, largura / LARGURA_BASE))
      const maiorQueCabe = (alto: number) => Math.max(ESCALA_MIN, Math.min(teto, sobra / alto))
      let naLargura = maiorQueCabe(altoCom(largura, 1))
      for (let passo = 0; passo < 7; passo++) {
        const antes = naLargura
        naLargura = maiorQueCabe(altoCom(largura, antes))
        if (Math.abs(naLargura - antes) < 0.004) break
      }
      let escala = naLargura
      let montagem = largura
      if (naLargura >= 1) {
        // Para crescer, o desenho é montado mais estreito (largura ÷ escala) e ampliado.
        escala = Math.max(1, Math.min(teto, sobra / altoCom(largura / naLargura, naLargura)))
        montagem = largura / escala
      } else {
        // Para diminuir há dois jeitos: montar na largura (o desenho fica mais estreito, no meio) ou
        // mais largo (largura ÷ escala), para ocupar a largura toda. No mais largo a maior escala que
        // cabe é achada por busca (o que corre em linhas fica mais baixo quando alarga: os cartões).
        // Fica o que deixa o jogo maior; o da largura serve ao que tem a altura presa à largura (a
        // folha de desenhar em pé, as malhas).
        const cabe = (cada: number) => altoCom(largura / cada, cada) * cada <= sobra
        if (cabe(ESCALA_MIN)) {
          let baixo = ESCALA_MIN
          let acima = 1
          for (let passo = 0; passo < 7; passo++) {
            const meio = (baixo + acima) / 2
            if (cabe(meio)) baixo = meio
            else acima = meio
          }
          if (baixo >= naLargura - 0.01) {
            escala = baixo
            montagem = largura / baixo
          }
        }
      }
      // O desenho de largura fixa que não cabe na montagem (as cobrinhas com as setas) passaria da
      // caixa: ele é montado na largura de que precisa e diminui na mesma medida.
      let alto = altoCom(montagem, escala)
      for (let passo = 0; passo < 3; passo++) {
        const passa = larguraQuePassa(inner)
        if (passa <= 1) break
        montagem += passa
        escala = Math.min(escala, largura / montagem)
        alto = altoCom(montagem, escala)
        if (alto * escala > sobra) escala = Math.max(ESCALA_MIN, sobra / alto)
        if (montagem * escala > largura) escala = largura / montagem
      }
      // A letra que cresceu para desfazer a escala pode ter deixado o desenho mais alto.
      for (let passo = 0; passo < 5; passo++) {
        alto = altoCom(montagem, escala)
        if (alto * escala <= sobra + 0.5 || escala <= ESCALA_MIN) break
        escala = Math.max(ESCALA_MIN, sobra / alto)
      }
      inner.style.cssText = estiloAntes
      const altura = alto * escala
      const painelAltura = Math.max(sobra, altura)
      setMedida((antes) =>
        Math.abs(antes.escala - escala) < 0.01 &&
        Math.abs(antes.largura - largura) < 1 &&
        Math.abs(antes.montagem - montagem) < 1 &&
        Math.abs(antes.altura - altura) < 1 &&
        Math.abs(antes.painel - painelAltura) < 1
          ? antes
          : { escala, largura, montagem, altura, painel: painelAltura },
      )
    }
    medir()
    window.addEventListener('resize', medir)
    const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir)
    if (painel.current) observador?.observe(painel.current)
    if (dentro.current) observador?.observe(dentro.current)
    if (palco.current) observador?.observe(palco.current)
    return () => {
      window.removeEventListener('resize', medir)
      observador?.disconnect()
    }
  }, [ligado, congelado, palco, painel, dentro])
  return ligado && medida.largura ? medida : null
}

/**
 * Palco dos jogos da Faísca: o Zappy fala (balão + voz) e o jogo responde na hora, no movimento
 * que decide (a carta, a peça no buraco, o "Voar!"), como nos canvas; os jogos de montar e
 * arrumar mantêm o Conferir. Sem caixas de texto nem listas escritas: a dica sai no balão e conta
 * como apoio. Com a devolutiva só no fim (`delayed`), todo jogo tem o Conferir: lá ele só guarda.
 */
export type GameStageProps = Readonly<{
  stepId: string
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
  /** A tela de jogo do Kids: a área do jogo vai até o fim da tela e o desenho cresce junto. */
  preencher?: boolean
}>
export function FaiscaGameStage(props: GameStageProps) {
  if (props.config.mechanic === 'decisoes')
    return <DecisaoStage key={props.stepId} {...props} config={props.config} />
  if (props.config.mechanic === 'planejamento')
    return <PlanoStage key={props.stepId} {...props} config={props.config} />
  return <GameStage {...props} />
}
function GameStage({
  stepId,
  prompt,
  hints,
  config,
  state,
  result,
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
  preencher = false,
}: GameStageProps) {
  const [said, falar] = useState<string | null>(null)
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
    config.mechanic === 'aula_ct_financas'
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
    aulaPorEtapas && (result?.marks?.includes('etapa-2') || partes.includes('etapa-2'))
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
  const asked =
    toy && card
      ? card.toyPrompt
      : falaDaRodada(
          prever ??
            mudar ??
            (segundoGesto && 'depois' in config ? (config.depois ?? prompt) : prompt),
        )
  const passed = !delayed && result?.result === 'passed'
  const checked = !delayed && (result?.result === 'passed' || result?.result === 'not_yet')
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
  const noAno =
    doAno && state.play.mechanic === 'aula_exp_ano' && 'depois' in config && config.depois
  const segundaDoAno =
    noAno &&
    (segundoGesto || (state.play.mechanic === 'aula_exp_ano' && state.play.resposta !== null))
      ? noAno
      : null
  // Na Faísca, a rodada que troca de pedido no meio também pode trazer a dica do segundo.
  const segundoPedido = fixa ? pedidoDaVez(config, state) : null
  const dicas =
    segundaDoAno || (segundoPedido && hints.length > 1)
      ? hints.slice(1)
      : dicasDaParte(config, hints, pedidos)
  const retorno = useRecadoDoErro(checked ? result : undefined, dicas, avancou)
  const etapa = !fixa
    ? null
    : segundaDoAno
      ? { feita: falaDaRodada(prompt), pergunta: segundaDoAno }
      : (pedidoDoExplorador(config, state, prompt, pedidos) ?? segundoPedido)
  const pergunta = etapa?.pergunta ?? falaDaRodada(prompt)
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
  const palco = useRef<HTMLElement>(null)
  const painel = useRef<HTMLDivElement>(null)
  const dentro = useRef<HTMLDivElement>(null)
  const area = usePreencher(preencher, passed, palco, painel, dentro)
  /**
   * Na página da biblioteca o palco encolhe em tela baixa: os botões do cartão (Testar, Voltar e o
   * Ouvir das alternativas) e a letra deles crescem na mesma medida, para ficarem com pelo menos
   * 56 px e letra de 17 px na tela, e os dois ficam juntos. Dentro da aula o palco não encolhe, e o
   * cartão da Faísca continua como nos vídeos gravados.
   */
  const explorador = isExploradorGame(config)
  const comandosJuntos = explorador || preencher
  // As duas medidas desfazem a escala pelo CSS (`--fg-escala`, ver `usePreencher`), e não por um
  // número do React: assim cada tentativa de escala já é medida com o botão e a letra dela. É
  // `height`, e não `minHeight`, para não trocar o mínimo do tema por um menor.
  const medidasDoCartao = preencher
  const alvoDoCartao: CSSProperties | undefined = medidasDoCartao
    ? { fontSize: 'var(--fg-letra)', height: 'var(--fg-ouvir)' }
    : undefined
  const marks = new Set(
    !delayed && result?.result === 'not_yet' ? (result.marks ?? []) : delayed ? [] : partes,
  )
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
  /** A última jogada devolvida e quando: o toque duplo não troca o recado antes da leitura. */
  const devolvida = useRef<Readonly<{ jogada: string; em: number }> | null>(null)
  const jogada = JSON.stringify(state)
  useEffect(() => {
    if (checked && !passed && result?.recordedAt) devolvida.current = { jogada, em: Date.now() }
  }, [checked, passed, result?.recordedAt, jogada])
  /** Cada mudança do jogo: a que decide já confere (no brinquedo do cartão, nada confere). */
  function play(next: ActivityFaiscaGameState, decided = false) {
    // A mesma resposta de novo, depois de devolvida: confere outra vez, em vez de só apagar o recado.
    // Nos jogos com Conferir nada mudou: o recado fica, e o botão é que confere de novo.
    const deNovo = fixa && devolvida.current?.jogada === jogada && JSON.stringify(next) === jogada
    if (deNovo && faiscaGameHasCheckButton(config)) return
    if (deNovo && checked && Date.now() - (devolvida.current?.em ?? 0) < 1200) return
    setSaid(null)
    if (!delayed && !toy && (decided || deNovo || faiscaGameDecides(config, state, next)))
      onDecide(next)
    else onChange(next)
  }
  return (
    <section
      ref={palco}
      className={cn('fg-stage flex flex-col gap-4', preencher && BAIXA.palco)}
      aria-label="Jogo"
    >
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
            className={cn(
              'size-[4.5rem] sm:size-[6.5rem]',
              preencher && BAIXA.zappy,
              passed && 'fg-hop',
            )}
          />
        </button>
        <div
          role={fixa ? undefined : 'status'}
          className={cn(
            'fg-balloon sz-display relative flex min-h-20 min-w-0 flex-1 flex-wrap items-center gap-3 rounded-3xl border-4 bg-white p-3 text-xl leading-[1.15] sm:px-6 sm:py-4 sm:text-[1.75rem]',
            preencher && BAIXA.balao,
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
                {recado && <p>{recado}</p>}
              </div>
            </div>
          ) : (
            <p className="min-w-min flex-1">
              {config.mechanic === 'aula_ct_financas' && !passed && balloon !== asked && (
                <span className="mb-2 block text-base font-bold text-slate-700">{asked}</span>
              )}
              {balloon}
            </p>
          )}
          <ZappyOuvirButton
            key={fixa ? `${pergunta} ${recado}` : balloon}
            textos={
              fixa
                ? [
                    ...(recado ? [recado] : []),
                    ...(passed ? [] : [pergunta]),
                    ...(faiscaGameClaim(config) && !state.verdict ? [LEITURA_DA_PLACA] : []),
                    ...(card && !toy && !passed ? [leituraDoCartao(config, card)] : []),
                    ...(config.mechanic === 'pergunta' && !passed
                      ? [leituraDasCartas(config)]
                      : []),
                  ]
                : [balloon]
            }
            rotulo="Ouvir o Zappy"
            className={explorador ? 'min-h-14 min-w-14' : undefined}
          />
        </div>
      </div>
      <div
        ref={painel}
        className={cn(
          'fg-painel relative flex flex-col justify-center rounded-[1.75rem] bg-white p-3 sm:rounded-[2.25rem] sm:p-6',
          preencher && BAIXA.painel,
          passed && 'pointer-events-none',
        )}
        style={{
          boxShadow: '0 0 0 3px var(--fg-ilha-linha, #e2e8f0), 0 8px 0 3px var(--fg-ilha, #cbd5e1)',
          minHeight: area ? area.painel : undefined,
          boxSizing: 'content-box',
          // "Menos movimento" põe uma transição curtinha em tudo: aqui ela atrasaria a medida.
          transitionProperty: 'none',
        }}
      >
        {/* A largura de montagem (mais larga que a caixa ao diminuir) não alarga a caixa: senão a
            próxima medida leria outra largura e a área ficaria trocando de tamanho. */}
        <div
          style={
            area
              ? { height: area.altura, contain: 'inline-size', transitionProperty: 'none' }
              : { transitionProperty: 'none' }
          }
        >
          <div
            ref={dentro}
            data-fg-palco=""
            data-fg-escala={area ? area.escala.toFixed(2) : undefined}
            style={
              area && area.escala !== 1
                ? ({
                    '--fg-escala': area.escala,
                    width: area.montagem,
                    marginLeft: (area.largura - area.montagem * area.escala) / 2,
                    transform: `scale(${area.escala})`,
                    transformOrigin: 'top left',
                    transitionProperty: 'none',
                  } as CSSProperties)
                : { transitionProperty: 'none' }
            }
          >
            <PedidoDaVez.Provider value={fixa ? pedir : null}>
              <FaiscaEscala.Provider value={area?.escala ?? 1}>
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
              </FaiscaEscala.Provider>
            </PedidoDaVez.Provider>
          </div>
        </div>
        {passed ? (
          <div
            className="fg-celebrate pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center"
            aria-hidden="true"
          >
            {[0, 1, 2, 3, 4].map((index) => (
              <Star
                key={index}
                className="fg-star absolute size-14 fill-yellow-300 text-yellow-500"
                style={{ ['--fg-i' as string]: index }}
              />
            ))}
          </div>
        ) : null}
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
        <div
          className={cn(
            'fg-controles flex items-center justify-center gap-2.5 sm:gap-4',
            preencher && BAIXA.controles,
          )}
        >
          {!delayed && hints.length ? (
            <GameButton
              label="Dica"
              tone="amber"
              className={cn(CONTROLE, preencher && BAIXA.controle)}
              disabled={disabled}
              onClick={() => {
                const index =
                  aulaPorEtapas && 'depois' in config && config.depois
                    ? segundoGesto
                      ? result?.marks?.includes('revisada') && hints.length > 2
                        ? 2
                        : 1
                      : 0
                    : Math.min(hintCount, dicas.length - 1)
                if (hintCount < hints.length) onHint()
                setSaid((segundoGesto ? hints : dicas)[index] ?? null, 'dica')
              }}
            >
              <Lightbulb className="size-9 sm:size-10" aria-hidden="true" />
            </GameButton>
          ) : null}
          <GameButton
            label="Recomeçar"
            tone="rose"
            className={cn(CONTROLE, preencher && BAIXA.controle)}
            disabled={disabled}
            onClick={() => {
              setSaid(null)
              setView('cartao')
              onReset()
            }}
          >
            <RotateCcw className="size-9 sm:size-10" aria-hidden="true" />
          </GameButton>
          {delayed ||
          (faiscaGameHasCheckButton(config) &&
            !(config.mechanic === 'aula_exp_ano' && segundoGesto)) ? (
            <GameButton
              label="Conferir"
              tone="ilha"
              disabled={fixa ? disabled || toy : !canCheck || toy}
              onClick={() => {
                // Ligado sempre: antes da jogada ele diz o que falta.
                if (fixa && !isFaiscaGameAnswered(config, state))
                  setSaid(faltaNoJogo(config, state), 'quase')
                else if (canCheck) onCheck()
              }}
              className={cn(
                'sz-display min-h-20 min-w-0 flex-1 rounded-[1.6rem] px-4 text-3xl max-[480px]:px-2 max-[480px]:text-[1.4rem] sm:min-h-24 sm:max-w-[24rem] sm:rounded-[2rem] sm:px-8 sm:text-[2.5rem]',
                preencher && BAIXA.conferir,
              )}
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
      ) : null}
      {delayed && result ? (
        <p role="status" className="text-center font-semibold">
          Guardado! Você vê como foi no final.
        </p>
      ) : null}
    </section>
  )
}
