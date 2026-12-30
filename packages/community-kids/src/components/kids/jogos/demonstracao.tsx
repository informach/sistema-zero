'use client'

import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { AreaDoJogo } from '@sistemazero/member-shell/components/activity-library/games/area-do-jogo'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { MaoDaDemonstracao } from '@sistemazero/member-shell/components/activity-library/games/mao-da-demonstracao'
import type { ExemploDaRodada } from '@sistemazero/member-shell/components/activity-library/games/tela-do-jogo'
import { type LugarDoPalco, Telinha } from '@sistemazero/ui/kids/jogo'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  type PassoDaDemonstracao,
  type RoteiroDaDemonstracao,
  roteiroNaRodada,
} from './demonstracoes'
import { Encaixe } from './encaixe'

const NENHUMA_MARCA: ReadonlySet<string> = new Set()
/** Os tempos de uma jogada: ler a frase, a mão chegar, o toque, ver o que mudou. */
const ANTES = 700
const ENTRE = 150
const CHEGAR = 950
const TOQUE = 260
const VER = 1500

/** A peça que o passo quer: a primeira (ou a `n`) com aquele nome que dá para tocar. */
export function acharAlvo(
  caixa: ParentNode,
  { alvo, n = 0 }: Pick<PassoDaDemonstracao, 'alvo' | 'n'>,
): Element | null {
  const serve = (peca: Element) => {
    const nome = (
      peca.getAttribute('aria-label') ??
      (peca.textContent?.trim() ||
        peca.querySelector('[aria-label]')?.getAttribute('aria-label') ||
        '')
    ).trim()
    return typeof alvo === 'string' ? nome === alvo : alvo.test(nome)
  }
  const pecas = [...caixa.querySelectorAll('button, [role="button"], [role="checkbox"]')]
  const boas = pecas.filter(serve)
  const livres = boas.filter((peca) => !peca.matches(':disabled, [aria-disabled="true"]'))
  return livres[n] ?? livres[0] ?? boas[0] ?? null
}

/** Um toque de verdade na peça: o jogo responde como responde à criança. */
export function tocar(peca: Element) {
  if (peca instanceof HTMLElement) peca.click()
  else peca.dispatchEvent(new MouseEvent('click', { bubbles: true }))
}

/**
 * O jogo de verdade numa rodada de exemplo, que nunca é a da criança, e a mãozinha que faz o passo
 * pedido. Os passos pulados saem de uma vez, sem a mão.
 */
function JogadaComMao({
  roteiro: { exemplo, passos, buscaInicial },
  passo,
  onFeito,
  moldura,
}: {
  roteiro: RoteiroDaDemonstracao
  passo: number
  onFeito: () => void
  /** O que dá o tamanho às peças: a telinha da abertura ou o palco da rodada. */
  moldura: (pecas: ReactNode) => ReactNode
}) {
  const palco = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<ActivityFaiscaGameState>(() => {
    const inicial = createFaiscaGameState(exemplo)
    if (buscaInicial && inicial.play.mechanic === 'simulador') {
      return { ...inicial, play: { ...inicial.play, steps: [['busca', buscaInicial]] } }
    }
    return inicial
  })
  const [feitos, setFeitos] = useState(0)
  const [mao, setMao] = useState<{ x: number; y: number } | null>(null)
  const [tocando, setTocando] = useState(false)
  const [pronto, setPronto] = useState(exemplo.mechanic !== 'simulador')
  // O computador é carregado sob demanda. Em uma conexão lenta a mão precisa esperar
  // a janela aparecer antes de começar a contar o tempo da primeira jogada.
  useEffect(() => {
    const caixa = palco.current
    if (pronto || !caixa) return
    const verificar = () => {
      if (caixa.querySelector('.kz-computador, .kz-dig, .kz-ofi')) setPronto(true)
    }
    const observador = new MutationObserver(verificar)
    observador.observe(caixa, { childList: true, subtree: true })
    verificar()
    return () => observador.disconnect()
  }, [pronto])
  const feito = useRef(onFeito)
  feito.current = onFeito
  const atual = passos[passo]
  const chegou = feitos >= passo
  const jogar = (qual: PassoDaDemonstracao | undefined) => {
    const peca = qual && palco.current && acharAlvo(palco.current, qual)
    if (peca && !qual.aponta) tocar(peca)
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: uma jogada por vez, depois de cada uma
  useEffect(() => {
    if (chegou) return
    jogar(passos[feitos])
    setFeitos(feitos + 1)
  }, [chegou, feitos])

  // biome-ignore lint/correctness/useExhaustiveDependencies: os relógios são os deste passo
  useEffect(() => {
    if (!pronto || !chegou || !atual) return
    const relogios: ReturnType<typeof setTimeout>[] = []
    const depois = (ms: number, acao: () => void) => relogios.push(setTimeout(acao, ms))
    const inicio = passo ? ENTRE : ANTES
    depois(inicio, () => {
      const caixa = palco.current
      const peca = caixa && acharAlvo(caixa, atual)
      if (!caixa || !peca) return
      const base = caixa.getBoundingClientRect()
      const box = peca.getBoundingClientRect()
      setMao({
        x: box.left - base.left + box.width / 2,
        y: box.top - base.top + box.height / 2,
      })
    })
    depois(inicio + CHEGAR, () => setTocando(true))
    depois(inicio + CHEGAR + TOQUE, () => {
      setTocando(false)
      jogar(atual)
      setFeitos(passo + 1)
    })
    depois(inicio + CHEGAR + TOQUE + (atual.espera ?? VER), () => feito.current())
    return () => {
      relogios.forEach(clearTimeout)
      setTocando(false)
    }
  }, [pronto, chegou, passo, atual])

  return (
    <div ref={palco} inert className="relative flex min-w-0 flex-1 flex-col self-stretch">
      {moldura(
        <FaiscaGameFields
          id="demonstracao"
          config={exemplo as FaiscaGameConfig}
          state={state}
          disabled={false}
          marks={NENHUMA_MARCA}
          onChange={setState}
          onSay={() => undefined}
        />,
      )}
      {mao && atual ? (
        <span
          aria-hidden
          className="fg-mao pointer-events-none absolute top-0 left-0"
          style={{ translate: `${mao.x - 10}px ${mao.y - 4}px` }}
        >
          <MaoDaDemonstracao
            className={`size-14 drop-shadow transition-transform duration-150 ${tocando ? 'scale-[0.8]' : ''}`}
          />
        </span>
      ) : null}
    </div>
  )
}

/**
 * "Veja como joga", na abertura: a mãozinha faz uma jogada só, com a frase de cada toque embaixo.
 * Toca uma vez e para, para o "Vamos!" ser a única coisa se mexendo; "Ver de novo" repete.
 */
export function DemonstracaoDoJogo({
  roteiro,
  lugar,
  onFim,
  onRever,
}: {
  roteiro: RoteiroDaDemonstracao
  lugar?: LugarDoPalco
  onFim: () => void
  onRever: () => void
}) {
  const [{ vez, passo }, setAndamento] = useState({ vez: 0, passo: 0 })
  const { exemplo, passos } = roteiro
  const acabou = passo >= passos.length
  const atual = passos[passo]
  // Os jogos do Explorador se arrumam deitados: na largura do celular eles ficariam altos e miúdos.
  const larga = isExploradorGame(exemplo) && exemplo.mechanic !== 'aula_exp_ano'
  return (
    <Telinha
      data-exemplo-laboratorio={exemplo.mechanic === 'simulador' || undefined}
      titulo={exemplo.mechanic === 'simulador' ? 'Veja como fazer' : undefined}
      data-demonstracao={acabou ? 'fim' : passo}
      data-aponta={atual?.aponta ? passo : undefined}
      legenda={(atual ?? passos.at(-1))?.fala}
      lugar={exemplo.mechanic === 'simulador' && exemplo.band === 'faisca' ? 'atelie' : lugar}
      deNovo={() => {
        onRever()
        setAndamento({ vez: vez + 1, passo: 0 })
      }}
    >
      <JogadaComMao
        key={vez}
        roteiro={roteiro}
        passo={passo}
        onFeito={() => {
          setAndamento({ vez, passo: passo + 1 })
          if (passo + 1 >= passos.length) onFim()
        }}
        moldura={(pecas) => (
          <Encaixe largura={larga ? 1000 : 620}>
            <div className="fg-stage">{pecas}</div>
          </Encaixe>
        )}
      />
    </Telinha>
  )
}

/** "Ver como", no meio da rodada: a mesma demonstração no palco, com os passos na mão da criança. */
function CenaDoExemplo({
  roteiro,
  passo,
  seguir,
}: {
  roteiro: RoteiroDaDemonstracao
  passo: number
  seguir: () => void
}) {
  // A volta a um passo começa o jogo outra vez e refaz as jogadas de antes dele.
  const [volta, setVolta] = useState({ passo, vez: 0 })
  if (volta.passo !== passo)
    setVolta({ passo, vez: passo < volta.passo ? volta.vez + 1 : volta.vez })
  return (
    <JogadaComMao
      key={volta.vez}
      roteiro={roteiro}
      passo={passo}
      onFeito={seguir}
      moldura={(pecas) => <AreaDoJogo>{pecas}</AreaDoJogo>}
    />
  )
}

/** O exemplo de uma rodada para o player; `null` quando o jogo não tem demonstração. */
export function exemploDaRodada(config: FaiscaGameConfig): ExemploDaRodada | null {
  const roteiro = roteiroNaRodada(config)
  return (
    roteiro && {
      falas: roteiro.passos.map(({ fala }) => fala),
      cena: (vez) => <CenaDoExemplo roteiro={roteiro} {...vez} />,
    }
  )
}
