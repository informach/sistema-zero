'use client'

import {
  type CSSProperties,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useRef,
  useState,
} from 'react'
import { ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { BALOO, FONTE_BALOO, FONTE_NUNITO } from '../games/explorador/m1-pecas'
import { FiguraDaProva } from './figuras/ilustracao'
import { ALGARISMOS_MAXIMOS, type Questao, type Simulado } from './modelo'
import { comUnidade, tocarTecla } from './modelo-construtor'
import { OuvirQueConta } from './pecas'

/**
 * As peças da casca do Construtor (canvas do simulado do Construtor, 17/12/2026): o chão azulado,
 * a barra branca, o plano da prova, a carta com degrau, os botões, a figura com o rabisco e o
 * teclado de números.
 */

/** As cores do protótipo do Construtor. */
export const C = {
  tinta: '#0f1a33',
  cinza: '#46536e',
  linha: '#d6deea',
  degrau: '#b9c6d9',
  acao: '#1b5cf3',
  acaoEscura: '#1343b8',
  sobre: '#e2ebff',
  sol: '#ffc02e',
  solEscuro: '#b98100',
  chao: '#e9eef6',
  vazio: '#dde5f0',
  trechoFundo: '#eff3f9',
  figuraFundo: '#f7f9fc',
  verde: '#0b7a54',
  verdeEscuro: '#005639',
  verdeClaro: '#dcf0e4',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#962620',
  vermelhoClaro: '#fde8e6',
  laranja: '#b55a00',
  rabisco: '#c8246f',
  rabiscoEscuro: '#8e1650',
  avisoFundo: '#fff3c4',
  avisoLinha: '#f0d27a',
  apagado: '#9aa6be',
} as const

export const CARTA: CSSProperties = {
  background: '#fff',
  borderRadius: 24,
  boxShadow: `0 0 0 2px ${C.linha}, 0 5px 0 2px ${C.degrau}`,
}
export const SOMBRA_BRANCA = `0 0 0 2px ${C.linha}, 0 5px 0 2px ${C.degrau}`
export const NUNITO_C: CSSProperties = { fontFamily: FONTE_NUNITO }

/** O botão com degrau do Construtor: azul (ação), branco (com borda) ou verde (entregar). */
export function BotaoC({
  children,
  onClick,
  tipo = 'acao',
  altura = 56,
  fonte = 19,
  largura,
  disabled,
  aria,
  pressed,
  style,
}: Readonly<{
  children: ReactNode
  onClick: () => void
  tipo?: 'acao' | 'branco' | 'verde'
  altura?: number
  fonte?: number
  largura?: number | string
  disabled?: boolean
  aria?: string
  pressed?: boolean
  style?: CSSProperties
}>) {
  const cores: CSSProperties =
    tipo === 'acao'
      ? { background: C.acao, color: '#fff', boxShadow: `0 5px 0 ${C.acaoEscura}` }
      : tipo === 'verde'
        ? { background: C.verde, color: '#fff', boxShadow: `0 5px 0 ${C.verdeEscuro}` }
        : { background: '#fff', color: C.acao, boxShadow: SOMBRA_BRANCA }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      aria-pressed={pressed}
      className="inline-flex shrink-0 cursor-pointer items-center justify-center active:translate-y-[3px] disabled:cursor-default disabled:opacity-60"
      style={{
        width: largura,
        minHeight: altura,
        border: 0,
        borderRadius: 16,
        padding: '0 20px',
        gap: 8,
        fontFamily: FONTE_NUNITO,
        fontWeight: 900,
        fontSize: fonte,
        lineHeight: 1.1,
        ...cores,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

// ── Ícones ────────────────────────────────────────────────────────────────────────────────

const icone = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round' } as const
export function IconeSair() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" {...icone} strokeWidth="3">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}
export function IconeBandeira({ tamanho = 22 }: Readonly<{ tamanho?: number }>) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...icone}
      strokeWidth="2.6"
      strokeLinejoin="round"
    >
      <path d="M5 21V4" />
      <path d="M5 4h11l-2 4 2 4H5" />
    </svg>
  )
}
export function IconeLapis() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...icone}
      strokeWidth="2.6"
      strokeLinejoin="round"
    >
      <path d="M4 20l4-1 11-11-3-3L5 16z" />
      <path d="M14 6l3 3" />
    </svg>
  )
}
function IconeMenu() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" {...icone} strokeWidth="3">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  )
}

/** O Ouvir do Construtor: branco com a borda (no celular, só o ícone num círculo). */
const OUVIR_LARGO =
  'min-h-[50px] shrink-0 gap-2 !rounded-2xl !border-0 !bg-white px-[18px] font-black !text-[#1b5cf3] text-[17px] shadow-[0_0_0_2px_#d6deea,0_4px_0_2px_#b9c6d9] hover:!bg-[#f7f9fc] [&>svg]:size-6'
const OUVIR_REDONDO =
  '!size-[46px] shrink-0 !border-0 !bg-white !p-0 !text-[#1b5cf3] shadow-[0_0_0_2px_#d6deea,0_4px_0_2px_#b9c6d9] hover:!bg-[#f7f9fc] [&>svg]:size-6'

// ── A barra ───────────────────────────────────────────────────────────────────────────────

export type EstadoDaQuestao = Readonly<{
  estado: 'respondida' | 'pulada' | 'sem resposta' | 'certa' | 'errada'
  marcada: boolean
  atual: boolean
}>

/** O progresso segmentado por trecho (amarelo = marcada, azul = respondida, verde = certa). */
function Segmentos({
  estados,
  simulado,
  retrato,
}: Readonly<{ estados: readonly EstadoDaQuestao[]; simulado: Simulado; retrato: boolean }>) {
  return (
    <>
      {estados.map((e, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a questão é a posição
          key={i}
          data-segmento={e.marcada ? 'marcada' : e.estado}
          style={{
            flex: 1,
            height: retrato ? 10 : 14,
            borderRadius: 999,
            marginLeft:
              i > 0 && simulado.trechos.some((t) => t.inicio === i) ? (retrato ? 4 : 10) : 0,
            background:
              e.estado === 'certa'
                ? C.verde
                : e.marcada
                  ? C.sol
                  : e.estado === 'respondida'
                    ? C.acao
                    : C.vazio,
            boxShadow: e.atual ? `0 0 0 3px ${C.tinta}` : 'none',
          }}
        />
      ))}
    </>
  )
}

/**
 * A barra branca de cima: sair, "Simulado do Construtor" e a prova, o progresso por trecho,
 * "Questão N de M" e o Ouvir. No celular: sair, a prova, o contador "4/15 ≡" (abre o plano) e o
 * Ouvir redondo, com os segmentos embaixo.
 */
export function BarraDoConstrutor({
  retrato,
  simulado,
  estados,
  contador,
  contadorLongo,
  onPlano,
  ouvir,
  ouvirChave,
  onOuvir,
  onSair,
  saindo,
}: Readonly<{
  retrato: boolean
  simulado: Simulado
  estados: readonly EstadoDaQuestao[]
  /** "4/15" no celular; null sem questão aberta. */
  contador: string | null
  contadorLongo: string
  /** O contador do celular abre o plano da prova. */
  onPlano?: () => void
  ouvir: readonly string[]
  ouvirChave: string
  onOuvir?: () => void
  onSair: () => void
  saindo: boolean
}>) {
  const sair = (
    <button
      type="button"
      aria-label="Sair e continuar depois"
      onClick={onSair}
      disabled={saindo}
      className="grid shrink-0 cursor-pointer place-items-center disabled:opacity-60"
      style={{
        width: retrato ? 44 : 46,
        height: retrato ? 44 : 46,
        border: 0,
        borderRadius: 14,
        background: 'transparent',
        color: C.cinza,
      }}
    >
      <IconeSair />
    </button>
  )
  const botaoOuvir = (
    <OuvirQueConta key={ouvirChave} onOuvir={onOuvir}>
      <ZappyOuvirButton
        textos={ouvir}
        compacto={retrato}
        className={retrato ? OUVIR_REDONDO : OUVIR_LARGO}
      />
    </OuvirQueConta>
  )
  if (retrato)
    return (
      <div className="sticky top-0 z-10" style={{ background: C.chao }}>
        <div
          className="flex items-center"
          style={{
            height: 60,
            gap: 8,
            padding: '0 10px',
            background: '#fff',
            boxShadow: `0 2px 0 ${C.linha}`,
          }}
        >
          {sair}
          <b className="min-w-0 truncate" style={{ fontSize: 16 }}>
            {simulado.titulo}
          </b>
          <div className="flex-1" />
          {contador ? (
            <button
              type="button"
              onClick={onPlano}
              disabled={!onPlano}
              aria-label={`${contadorLongo}. Ver o plano da prova`}
              className="inline-flex shrink-0 cursor-pointer items-center active:translate-y-[3px]"
              style={{
                minHeight: 44,
                border: 0,
                borderRadius: 999,
                padding: '0 12px',
                gap: 6,
                fontWeight: 900,
                fontSize: 15,
                color: C.acaoEscura,
                background: C.sobre,
              }}
            >
              {contador}
              <IconeMenu />
            </button>
          ) : null}
          {botaoOuvir}
        </div>
        <div aria-hidden="true" className="flex" style={{ gap: 3, padding: '10px 12px 6px' }}>
          <Segmentos estados={estados} simulado={simulado} retrato />
        </div>
      </div>
    )
  return (
    <div
      className="flex items-center"
      style={{
        height: 72,
        gap: 16,
        padding: '0 24px',
        background: '#fff',
        boxShadow: `0 2px 0 ${C.linha}`,
        position: 'relative',
        zIndex: 5,
      }}
    >
      {sair}
      <div className="flex shrink-0 flex-col" style={{ gap: 1, whiteSpace: 'nowrap' }}>
        <span
          style={{
            fontWeight: 900,
            fontSize: 12,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
            color: C.cinza,
          }}
        >
          Simulado do Construtor
        </span>
        <b style={{ fontSize: 18 }}>{simulado.titulo}</b>
      </div>
      <div
        role="img"
        aria-label={contadorLongo}
        className="flex min-w-0 flex-1 items-center"
        style={{ gap: 4, padding: '0 8px' }}
      >
        <Segmentos estados={estados} simulado={simulado} retrato={false} />
      </div>
      <span
        aria-hidden="true"
        style={{ fontWeight: 900, fontSize: 16, color: C.cinza, whiteSpace: 'nowrap' }}
      >
        {contadorLongo}
      </span>
      {botaoOuvir}
    </div>
  )
}

// ── O plano da prova ──────────────────────────────────────────────────────────────────────

/** O nome que o leitor de tela diz de cada questão no plano. */
export function nomeDaQuestao(i: number, e: EstadoDaQuestao) {
  const estado =
    e.estado === 'certa' ? 'acertou' : e.estado === 'errada' ? 'vale treinar' : e.estado
  return `Questão ${i + 1}, ${estado}${e.marcada ? ', marcada para revisar' : ''}`
}

function Bolinha({ tamanho, lugar }: Readonly<{ tamanho: number; lugar: CSSProperties }>) {
  return (
    <span
      aria-hidden="true"
      data-bolinha=""
      style={{
        position: 'absolute',
        width: tamanho,
        height: tamanho,
        borderRadius: '50%',
        background: C.sol,
        boxShadow: `0 2px 0 ${C.solEscuro}`,
        ...lugar,
      }}
    />
  )
}

function Legenda({
  cor,
  redonda,
  texto,
}: Readonly<{ cor: CSSProperties; redonda?: boolean; texto: string }>) {
  return (
    <span className="inline-flex items-center" style={{ gap: 6 }}>
      <i
        style={{
          width: 14,
          height: 14,
          borderRadius: redonda ? '50%' : 4,
          display: 'inline-block',
          ...cor,
        }}
      />
      {texto}
    </span>
  )
}

/**
 * O plano da prova, sempre ao lado no computador: os trechos com um chip por questão
 * (respondida, sem resposta, a atual e a bolinha amarela das marcadas), a legenda e o Zappy com
 * a fala. Tocar num chip abre a questão (depois de entregar, a correção dela).
 */
export function PlanoDaProva({
  simulado,
  estados,
  trechoAtual,
  encerrada,
  fala,
  onAbrir,
}: Readonly<{
  simulado: Simulado
  estados: readonly EstadoDaQuestao[]
  /** O trecho da questão aberta (null fora da questão). */
  trechoAtual: number | null
  encerrada: boolean
  fala: string
  /** Sem ele (a ficha, a entrega em curso), os chips não abrem nada. */
  onAbrir?: (i: number) => void
}>) {
  const varios = simulado.trechos.length > 1
  return (
    <aside
      aria-label="Plano da prova"
      className="flex shrink-0 flex-col"
      style={{
        width: 290,
        background: '#fff',
        boxShadow: `2px 0 0 ${C.linha}`,
        padding: '20px 18px',
        gap: 12,
      }}
    >
      <span
        style={{
          fontSize: 13,
          fontWeight: 900,
          color: C.cinza,
          textTransform: 'uppercase',
          letterSpacing: '.08em',
        }}
      >
        Plano da prova
      </span>
      {simulado.trechos.map((trecho, t) => {
        const atual = trechoAtual === t
        const nome = `${varios ? `Trecho ${t + 1} · q` : 'Q'}uestões ${trecho.inicio + 1} a ${trecho.fim + 1}`
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: o trecho é a posição
            key={t}
            className="flex flex-col"
            style={{
              gap: 8,
              padding: 12,
              borderRadius: 18,
              background: atual ? C.sobre : C.trechoFundo,
              boxShadow: atual ? `inset 0 0 0 2px ${C.acao}` : 'none',
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 900,
                color: atual ? C.acaoEscura : C.cinza,
                textTransform: 'uppercase',
                letterSpacing: '.06em',
              }}
            >
              {nome}
            </span>
            <div className="flex flex-wrap" style={{ gap: 6 }}>
              {estados.slice(trecho.inicio, trecho.fim + 1).map((e, k) => {
                const i = trecho.inicio + k
                const feita = e.estado === 'respondida'
                const certa = e.estado === 'certa'
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={nomeDaQuestao(i, e)}
                    aria-current={e.atual ? 'step' : undefined}
                    disabled={!onAbrir}
                    onClick={() => onAbrir?.(i)}
                    className="relative cursor-pointer active:translate-y-[3px] disabled:cursor-default"
                    style={{
                      width: 40,
                      height: 44,
                      border: 0,
                      borderRadius: 12,
                      padding: 0,
                      fontWeight: 900,
                      fontSize: 17,
                      background: certa ? C.verde : feita ? C.sobre : '#fff',
                      color: certa ? '#fff' : feita ? C.acaoEscura : C.tinta,
                      boxShadow: e.atual
                        ? `0 0 0 3px ${C.tinta}`
                        : certa
                          ? `0 3px 0 ${C.verdeEscuro}`
                          : feita
                            ? `inset 0 0 0 2px ${C.acao}`
                            : `inset 0 0 0 2px ${C.linha}`,
                    }}
                  >
                    {i + 1}
                    {e.marcada && !encerrada ? (
                      <Bolinha tamanho={18} lugar={{ right: -4, top: -6 }} />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      <div
        className="flex flex-wrap"
        style={{ gap: '6px 12px', fontSize: 13, fontWeight: 800, color: C.cinza }}
      >
        {encerrada ? (
          <>
            <Legenda cor={{ background: C.verde }} texto="acertou" />
            <Legenda
              cor={{ background: '#fff', boxShadow: `inset 0 0 0 2px ${C.linha}` }}
              texto="vale treinar"
            />
          </>
        ) : (
          <>
            <Legenda
              cor={{ background: C.sobre, boxShadow: `inset 0 0 0 2px ${C.acao}` }}
              texto="respondida"
            />
            <Legenda cor={{ background: C.sol }} redonda texto="revisar" />
            <Legenda
              cor={{ background: '#fff', boxShadow: `inset 0 0 0 2px ${C.linha}` }}
              texto="sem resposta"
            />
          </>
        )}
      </div>
      <div className="flex-1" />
      <ZappyComFala fala={fala} />
    </aside>
  )
}

/** O Zappy com o balão do que ele diz (lido pelo leitor de tela). */
export function ZappyComFala({ fala }: Readonly<{ fala: string }>) {
  return (
    <div className="flex items-end" style={{ gap: 8 }}>
      <ZappyStill className="size-16 shrink-0" expression="happy" />
      <div
        className="flex-1"
        style={{
          background: '#fff',
          borderRadius: 18,
          padding: '10px 12px',
          boxShadow: SOMBRA_BRANCA,
        }}
      >
        <span aria-live="polite" style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.3 }}>
          {fala}
        </span>
      </div>
    </div>
  )
}

/** A bolinha amarela no canto de um quadradinho (o plano em tela cheia). */
export { Bolinha }

// ── A figura com o rabisco ────────────────────────────────────────────────────────────────

type Traco = readonly (readonly [number, number])[]
const caminho = (pts: Traco) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ') +
  (pts.length === 1 ? ' l0.1 0' : '')

/**
 * A figura da questão (520 × 300) numa moldura clara, com o rabisco por cima: "Rabiscar na
 * figura" liga um lápis que risca com o mouse, a caneta ou o dedo (pointer events). O rabisco é
 * só do aparelho: fica no estado deste componente (quem hospeda troca a `key` a cada questão, e
 * ele some), nunca vai ao servidor nem à correção.
 */
export function FiguraDaQuestao({
  questao,
  retrato,
  comRabisco,
  largura,
  sobre,
  acoes,
}: Readonly<{
  questao: Questao
  retrato: boolean
  /** A questão aberta tem o lápis; a correção não. */
  comRabisco: boolean
  /** A largura máxima da moldura (532 na questão do computador, 440 na correção). */
  largura: number
  /** Realizador: o que cobre a figura ("Ler em partes"), por cima do desenho e do rabisco. */
  sobre?: ReactNode
  /** Realizador: um botão a mais ao lado do "Rabiscar na figura". */
  acoes?: ReactNode
}>) {
  const [ativo, setAtivo] = useState(false)
  const [tracos, setTracos] = useState<Traco[]>([])
  const [atual, setAtual] = useState<Traco | null>(null)
  const atualRef = useRef<Traco | null>(null)
  if (!questao.figura) return null
  const ponto = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.width > 0 ? ((e.clientX - r.left) / r.width) * 520 : e.clientX - r.left
    const y = r.height > 0 ? ((e.clientY - r.top) / r.height) * 300 : e.clientY - r.top
    return [Math.round(x), Math.round(y)]
  }
  const mudarAtual = (valor: Traco | null) => {
    atualRef.current = valor
    setAtual(valor)
  }
  const soltar = () => {
    const feito = atualRef.current
    if (!feito) return
    mudarAtual(null)
    setTracos((antes) => [...antes, feito])
  }
  const visiveis = atual ? [...tracos, atual] : tracos
  const moldura = (
    <div
      className="relative w-full"
      style={{
        maxWidth: largura,
        aspectRatio: '532 / 312',
        borderRadius: retrato ? 16 : 18,
        background: C.figuraFundo,
        boxShadow: ativo ? `inset 0 0 0 3px ${C.rabisco}` : `inset 0 0 0 2px ${C.linha}`,
        padding: 6,
      }}
    >
      <FiguraDaProva figure={questao.figura} />
      {comRabisco ? (
        <svg
          viewBox="0 0 520 300"
          role={ativo ? 'img' : undefined}
          aria-label={ativo ? 'Área de rascunho sobre a figura' : undefined}
          aria-hidden={ativo ? undefined : true}
          data-rabisco={ativo ? 'ligado' : 'desligado'}
          onPointerDown={(e) => {
            if (!ativo) return
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId)
            } catch {
              // Sem captura (navegador antigo): o traço termina ao sair da figura.
            }
            mudarAtual([ponto(e)])
          }}
          onPointerMove={(e) => {
            const a = atualRef.current
            if (!a) return
            const p = ponto(e)
            const u = a[a.length - 1] as readonly [number, number]
            if (Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]) < 4) return
            mudarAtual([...a, p])
          }}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onPointerLeave={soltar}
          style={{
            position: 'absolute',
            inset: 6,
            width: 'calc(100% - 12px)',
            height: 'calc(100% - 12px)',
            pointerEvents: ativo ? 'auto' : 'none',
            cursor: 'crosshair',
            touchAction: ativo ? 'none' : 'auto',
          }}
        >
          {visiveis.map((pts, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem
              key={i}
              d={caminho(pts)}
              fill="none"
              stroke={C.rabisco}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      ) : null}
      {sobre}
    </div>
  )
  if (!comRabisco) return moldura
  return (
    <div className="flex w-full flex-col" style={{ gap: retrato ? 8 : 10, maxWidth: largura }}>
      {moldura}
      <div className="flex flex-wrap items-center" style={{ gap: retrato ? 8 : 10 }}>
        <button
          type="button"
          aria-pressed={ativo}
          onClick={() => {
            soltar()
            setAtivo(!ativo)
          }}
          className="inline-flex cursor-pointer items-center active:translate-y-[3px]"
          style={{
            minHeight: 44,
            border: 0,
            borderRadius: 14,
            padding: '0 14px',
            gap: 8,
            fontWeight: 900,
            fontSize: retrato ? 15 : 16,
            background: ativo ? C.rabisco : '#fff',
            color: ativo ? '#fff' : C.rabisco,
            boxShadow: ativo
              ? `0 4px 0 ${C.rabiscoEscuro}`
              : `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
          }}
        >
          <IconeLapis />
          {ativo ? 'Parar de rabiscar' : 'Rabiscar na figura'}
        </button>
        {acoes}
        {tracos.length ? (
          <button
            type="button"
            onClick={() => setTracos([])}
            className="cursor-pointer active:translate-y-[3px]"
            style={{
              minHeight: 44,
              border: 0,
              borderRadius: 14,
              padding: '0 14px',
              fontWeight: 900,
              fontSize: retrato ? 15 : 16,
              whiteSpace: 'nowrap',
              background: '#fff',
              color: C.cinza,
              boxShadow: `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
            }}
          >
            Apagar rabiscos
          </button>
        ) : null}
        {retrato || acoes ? null : (
          <span style={{ fontSize: 14, fontWeight: 700, color: C.cinza }}>
            {ativo ? 'Risque por cima do desenho.' : 'Marque e faça contas por cima dela.'}
          </span>
        )}
      </div>
    </div>
  )
}

// ── O teclado de números ──────────────────────────────────────────────────────────────────

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'limpar', '0', 'apagar'] as const

/**
 * A resposta em número: o visor grande (com a unidade ao lado) e o teclado da tela (1–9,
 * Limpar, 0, Apagar), até 4 algarismos. Cada toque muda a resposta (quem hospeda salva).
 */
export function TecladoDeNumero({
  valor,
  unidade,
  retrato,
  disabled,
  onMudar,
}: Readonly<{
  valor: string
  unidade: string | null
  retrato: boolean
  disabled?: boolean
  onMudar: (valor: string) => void
}>) {
  const guardado = valor !== ''
  return (
    <div className="flex flex-col" style={{ gap: retrato ? 8 : 12 }}>
      <span
        style={{
          fontSize: 13,
          fontWeight: 900,
          color: C.cinza,
          textTransform: 'uppercase',
          letterSpacing: '.08em',
        }}
      >
        Sua resposta
      </span>
      <div
        role="status"
        aria-label={guardado ? `Sua resposta: ${comUnidade(valor, unidade)}` : 'Sem resposta ainda'}
        className="flex items-baseline justify-center"
        style={{
          height: retrato ? 68 : 84,
          alignItems: 'center',
          gap: 10,
          borderRadius: 18,
          background: guardado ? C.sobre : '#fff',
          boxShadow: guardado ? `0 0 0 3px ${C.acao}` : SOMBRA_BRANCA,
        }}
      >
        <span
          aria-hidden="true"
          data-visor=""
          style={{
            ...BALOO,
            fontSize: retrato ? 40 : 50,
            letterSpacing: '.04em',
            color: guardado ? C.tinta : C.apagado,
          }}
        >
          {valor || '?'}
        </span>
        {unidade ? (
          <span
            aria-hidden="true"
            style={{
              fontFamily: FONTE_BALOO,
              fontWeight: 700,
              fontSize: retrato ? 22 : 26,
              color: C.cinza,
            }}
          >
            {unidade}
          </span>
        ) : null}
      </div>
      <div
        role="group"
        aria-label="Teclado de números"
        className="grid"
        style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: retrato ? 8 : 12 }}
      >
        {TECLAS.map((tecla) => {
          const palavra = tecla === 'limpar' || tecla === 'apagar'
          const cheio = !palavra && valor.length >= ALGARISMOS_MAXIMOS
          return (
            <button
              key={tecla}
              type="button"
              aria-label={
                tecla === 'limpar'
                  ? 'Limpar'
                  : tecla === 'apagar'
                    ? 'Apagar o último número'
                    : tecla
              }
              disabled={disabled || cheio || (palavra && !guardado)}
              onClick={() => onMudar(tocarTecla(valor, tecla))}
              className="cursor-pointer active:translate-y-[3px] disabled:cursor-default disabled:opacity-50"
              style={{
                minHeight: retrato ? 52 : 64,
                border: 0,
                borderRadius: 16,
                background: '#fff',
                color: palavra ? C.cinza : C.tinta,
                fontFamily: palavra ? FONTE_NUNITO : FONTE_BALOO,
                fontWeight: palavra ? 900 : 800,
                fontSize: palavra ? (retrato ? 16 : 18) : retrato ? 26 : 30,
                boxShadow: SOMBRA_BRANCA,
              }}
            >
              {tecla === 'limpar' ? 'Limpar' : tecla === 'apagar' ? 'Apagar' : tecla}
            </button>
          )
        })}
      </div>
      <span style={{ fontSize: retrato ? 14 : 15, fontWeight: 700, color: C.cinza }}>
        {guardado
          ? 'Guardado. Dá para mudar até entregar; a correção vem depois.'
          : `Toque nos números. Até ${ALGARISMOS_MAXIMOS} algarismos.`}
      </span>
    </div>
  )
}
