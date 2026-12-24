'use client'

import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
  isExploradorGame,
} from '@sistemazero/core/activity-games'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { MaoDaDemonstracao } from '@sistemazero/member-shell/components/activity-library/games/mao-da-demonstracao'
import { RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PassoDaDemonstracao, RoteiroDaDemonstracao } from './demonstracoes'
import { Encaixe } from './encaixe'

const NENHUMA_MARCA: ReadonlySet<string> = new Set()
/** Os tempos de uma jogada: ler a frase, a mão chegar, o toque, ver o que mudou. */
const ANTES = 700
const CHEGAR = 950
const TOQUE = 260
const VER = 1500

/** A peça que o passo quer: a primeira (ou a `n`) com aquele nome que dá para tocar. */
export function acharAlvo(
  caixa: ParentNode,
  { alvo, n = 0 }: Pick<PassoDaDemonstracao, 'alvo' | 'n'>,
): Element | null {
  const serve = (peca: Element) => {
    const nome = (peca.getAttribute('aria-label') ?? peca.textContent ?? '').trim()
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
 * "Veja como joga": uma telinha com o jogo de verdade numa rodada de exemplo. A mãozinha faz uma
 * jogada só, com a frase de cada toque embaixo; o exemplo nunca é a rodada da criança. Toca uma vez
 * e para, para o "Vamos!" ser a única coisa se mexendo; "Ver de novo" repete.
 */
export function DemonstracaoDoJogo({
  roteiro,
  alturaMax,
  onFim,
}: {
  roteiro: RoteiroDaDemonstracao
  alturaMax: number
  onFim: () => void
}) {
  const [vez, setVez] = useState(0)
  return (
    <Telinha
      key={vez}
      roteiro={roteiro}
      alturaMax={alturaMax}
      onFim={onFim}
      deNovo={() => setVez(vez + 1)}
    />
  )
}

function Telinha({
  roteiro: { exemplo, passos },
  alturaMax,
  onFim,
  deNovo,
}: {
  roteiro: RoteiroDaDemonstracao
  alturaMax: number
  onFim: () => void
  deNovo: () => void
}) {
  const palco = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<ActivityFaiscaGameState>(() => createFaiscaGameState(exemplo))
  const [passo, setPasso] = useState(0)
  const [mao, setMao] = useState<{ x: number; y: number } | null>(null)
  const [tocando, setTocando] = useState(false)
  const [montada, setMontada] = useState(false)
  // A telinha guarda a maior altura que já teve: o "Vamos!" embaixo dela não sai do lugar no meio.
  const [alta, setAlta] = useState(0)
  const aoMedir = useCallback((caixa: HTMLDivElement) => {
    setMontada(true)
    setAlta((antes) => Math.max(antes, caixa.offsetHeight))
  }, [])
  const fim = useRef(onFim)
  fim.current = onFim
  // Os jogos do Explorador se arrumam deitados: na largura do celular eles ficariam altos e miúdos.
  const larga = isExploradorGame(exemplo) && exemplo.mechanic !== 'aula_exp_ano'
  const atual = passos[passo]
  const acabou = passo >= passos.length

  useEffect(() => {
    if (!montada) return
    if (!atual) {
      fim.current()
      return
    }
    const relogios: ReturnType<typeof setTimeout>[] = []
    const depois = (ms: number, acao: () => void) => relogios.push(setTimeout(acao, ms))
    const inicio = passo ? 150 : ANTES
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
      const peca = palco.current && acharAlvo(palco.current, atual)
      if (peca && !atual.aponta) tocar(peca)
    })
    depois(inicio + CHEGAR + TOQUE + (atual.espera ?? VER), () => setPasso(passo + 1))
    return () => relogios.forEach(clearTimeout)
  }, [montada, passo, atual])

  const fala = (atual ?? passos.at(-1))?.fala
  return (
    <figure
      aria-label="Veja como joga"
      data-demonstracao={acabou ? 'fim' : passo}
      data-aponta={atual?.aponta ? passo : undefined}
      className="m-0 flex w-full flex-col overflow-hidden rounded-[1.75rem] bg-[#0f1a33] p-2.5 shadow-[0_8px_0_#0a1226] sm:rounded-[2rem] sm:p-3"
    >
      <figcaption className="flex min-h-11 items-center gap-2.5 px-2 pb-2 text-white">
        <span aria-hidden className="size-3 rounded-full bg-[#ff5470]" />
        <span className="sz-display flex-1 text-lg sm:text-xl">Veja como joga</span>
        <button
          type="button"
          onClick={deNovo}
          className="flex min-h-11 items-center gap-2 rounded-xl bg-white/15 px-3 font-extrabold text-sm text-white hover:bg-white/25"
        >
          <RotateCcw className="size-5" aria-hidden />
          Ver de novo
        </button>
      </figcaption>
      <div
        ref={palco}
        inert
        className="relative overflow-hidden rounded-[1.25rem] bg-white px-3 py-4 sm:px-5"
      >
        <Encaixe
          largura={larga ? 1000 : 620}
          alturaMax={alturaMax}
          onMedida={aoMedir}
          alturaMin={Math.min(alta, alturaMax)}
        >
          <div className="fg-stage">
            <FaiscaGameFields
              id="demonstracao"
              config={exemplo as FaiscaGameConfig}
              state={state}
              disabled={false}
              marks={NENHUMA_MARCA}
              onChange={setState}
              onSay={() => undefined}
            />
          </div>
        </Encaixe>
        {mao && !acabou ? (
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
      {fala ? (
        <p className="m-0 px-2 pt-2.5 pb-1 text-center font-extrabold text-base text-white leading-tight sm:text-lg">
          {fala}
        </p>
      ) : null}
    </figure>
  )
}
