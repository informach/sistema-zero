'use client'

import type { CSSProperties, ReactNode } from 'react'
import { type ZappyExpression, ZappyStill } from '../../lesson-ui/mascot'
import { ZappyOuvirButton } from '../../zappy-ouvir-button'
import { BALOO, FONTE_BALOO, NUNITO } from '../games/explorador/m1-pecas'
import { FAISCA_OUVIR_BARRA } from '../games/faisca-game-chrome'
import { AlternativaDesenho } from './figuras'
import type { Alternativa } from './modelo'

/** As cores do protótipo do simulado (canvas de 17/12/2026, tema azul do Explorador). */
export const T = {
  azul: '#1b5cf3',
  degrau: '#1343b8',
  fundo: '#dde7fb',
  claro: '#c4d5fb',
  linha: '#a9c0f0',
  noite: '#0a2a7a',
  tinta: '#0f1a33',
  cinza: '#46536e',
  papel: '#f4f7ff',
  folha: '#fffdf6',
  marcado: '#e6eefc',
  borda: '#d6deea',
  bordaFundo: '#b9c6d9',
  verde: '#0f9a55',
  verdeEscuro: '#0a6e3c',
  verdeClaro: '#d5f2e1',
  vermelho: '#cf3f36',
  vermelhoEscuro: '#9e2a22',
  vermelhoClaro: '#fde8e6',
  laranja: '#c2410c',
  laranjaLinha: '#eab08d',
  avisoFundo: '#fff7e6',
  avisoLinha: '#f6cdb3',
} as const

export const SOMBRA_BRANCA = `0 0 0 3px ${T.borda}, 0 7px 0 3px ${T.bordaFundo}`

/** O botão com degrau do Explorador (azul primário ou branco com borda). */
export function Botao3({
  children,
  onClick,
  primario = false,
  altura = 84,
  fonte = 26,
  largura,
  disabled,
  aria,
  style,
}: Readonly<{
  children: ReactNode
  onClick: () => void
  primario?: boolean
  altura?: number
  fonte?: number
  largura?: number | string
  disabled?: boolean
  aria?: string
  style?: CSSProperties
}>) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={aria}
      className="shrink-0 cursor-pointer active:translate-y-1 disabled:cursor-default disabled:opacity-60"
      style={{
        ...BALOO,
        width: largura,
        minHeight: altura,
        border: 0,
        borderRadius: Math.min(26, Math.floor(altura / 3)),
        padding: '0 22px',
        fontSize: fonte,
        lineHeight: 1.05,
        background: primario ? T.azul : '#fff',
        color: primario ? '#fff' : T.noite,
        boxShadow: primario
          ? `0 7px 0 ${T.degrau}`
          : `0 0 0 3px ${T.linha}, 0 7px 0 3px ${T.linha}`,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

function SetaDeSair() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M15 5l-7 7 7 7"
        stroke={T.tinta}
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export type Ponto = Readonly<{
  estado: 'respondida' | 'pulada' | 'vazia' | 'certa' | 'errada'
  atual: boolean
  /** Começa um trecho novo (um espaço antes). */
  inicioDeTrecho: boolean
}>

function Pontos({
  pontos,
  retrato,
  onPonto,
}: Readonly<{
  pontos: readonly Ponto[]
  retrato: boolean
  /** Voltar a uma questão que já passou. */
  onPonto?: (i: number) => void
}>) {
  const atual = pontos.findIndex((p) => p.atual)
  const muitos = pontos.length > 15
  const tamanho = retrato ? (muitos ? 6 : 8) : muitos ? 12 : 16
  const vao = retrato ? 3 : 6
  // A área do toque é maior do que a bolinha: vai até a do lado e sobra em cima e embaixo.
  const toque = retrato ? 36 : 44
  return (
    <>
      {pontos.map((p, i) => {
        const espaco = p.inicioDeTrecho ? (retrato ? 5 : 10) : 0
        const ponto: CSSProperties = {
          width: tamanho,
          height: tamanho,
          flex: 'none',
          borderRadius: '50%',
          background:
            p.estado === 'respondida'
              ? T.azul
              : p.estado === 'certa'
                ? T.verde
                : p.estado === 'errada'
                  ? T.vermelhoClaro
                  : '#fff',
          boxShadow: p.atual
            ? `0 0 0 3px ${T.tinta}`
            : p.estado === 'pulada'
              ? `inset 0 0 0 2px ${T.laranja}`
              : `inset 0 0 0 2px ${T.linha}`,
        }
        // Já passou por ela: a bolinha volta para a questão.
        if (onPonto && i < atual)
          return (
            <button
              // A ordem das questões não muda: o índice é a identidade do ponto.
              // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa
              key={i}
              type="button"
              aria-label={`Voltar à questão ${i + 1}`}
              onClick={() => onPonto(i)}
              className="grid shrink-0 cursor-pointer place-items-center"
              style={{
                width: tamanho + vao,
                height: toque,
                margin: `${(tamanho - toque) / 2}px ${-vao / 2}px`,
                marginLeft: espaco - vao / 2,
                border: 0,
                padding: 0,
                background: 'transparent',
              }}
            >
              <span aria-hidden="true" style={ponto} />
            </button>
          )
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa
            key={i}
            aria-hidden="true"
            style={{ ...ponto, marginLeft: espaco }}
          />
        )
      })}
    </>
  )
}

/**
 * O Ouvir que conta as leituras pedidas. O botão é compartilhado: a contagem fica num invólucro
 * sem caixa, na fase de captura (antes do clique mudar o botão), e só conta quando o toque começa
 * uma leitura (nem o "Parar" nem o que chega carregando).
 */
export function OuvirQueConta({
  onOuvir,
  children,
}: Readonly<{ onOuvir?: () => void; children: ReactNode }>) {
  return (
    <span
      className="contents"
      onClickCapture={(event) => {
        const botao = (event.target as Element | null)?.closest?.('button')
        if (!onOuvir || !botao || botao.disabled) return
        if (
          botao.getAttribute('aria-busy') === 'true' ||
          botao.getAttribute('aria-label') === 'Parar'
        )
          return
        onOuvir()
      }}
    >
      {children}
    </span>
  )
}

/** A barra de cima: sair, a prova, as bolinhas de progresso e o Ouvir (amarelo). */
export function BarraDoSimulado({
  retrato,
  olho = 'Simulado do Explorador',
  titulo,
  contador,
  contadorLongo,
  pontos,
  onPonto,
  ouvir,
  ouvirChave,
  onOuvir,
  onSair,
  saindo,
}: Readonly<{
  retrato: boolean
  /** O nome pequeno em cima do título (no computador). */
  olho?: string
  titulo: string
  contador: string | null
  contadorLongo: string
  pontos: readonly Ponto[]
  /** Tocar na bolinha de uma questão que já passou volta para ela. */
  onPonto?: (i: number) => void
  ouvir: readonly string[]
  ouvirChave: string
  /** Cada toque que PEDE a leitura (não o que para nem o que chega carregando). */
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
      className="grid shrink-0 cursor-pointer place-items-center active:translate-y-1 disabled:opacity-60"
      style={{
        width: retrato ? 56 : 68,
        height: retrato ? 56 : 68,
        border: 0,
        borderRadius: retrato ? 18 : 22,
        background: '#fff',
        boxShadow: `0 ${retrato ? 5 : 6}px 0 ${T.linha}`,
      }}
    >
      <SetaDeSair />
    </button>
  )
  const botaoOuvir = (
    <OuvirQueConta key={ouvirChave} onOuvir={onOuvir}>
      <ZappyOuvirButton textos={ouvir} className={FAISCA_OUVIR_BARRA} />
    </OuvirQueConta>
  )
  if (retrato)
    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2" style={{ minHeight: 56 }}>
          {sair}
          {contador ? (
            <span
              className="grid place-items-center"
              style={{
                ...BALOO,
                height: 56,
                padding: '0 14px',
                borderRadius: 18,
                background: T.azul,
                color: '#fff',
                fontSize: 22,
                boxShadow: `0 5px 0 ${T.degrau}`,
              }}
            >
              <span aria-hidden="true">{contador}</span>
              <span className="sr-only">{contadorLongo}</span>
            </span>
          ) : null}
          <div className="flex-1" />
          {botaoOuvir}
        </div>
        <div className="flex items-center gap-[10px] px-1">
          <span
            style={{ ...BALOO, fontSize: 17, color: T.noite, whiteSpace: 'nowrap' }}
            className="truncate"
          >
            {titulo}
          </span>
          <div className="flex flex-1 items-center justify-end gap-[3px]">
            <Pontos pontos={pontos} retrato onPonto={onPonto} />
          </div>
        </div>
      </div>
    )
  return (
    <div className="flex items-center gap-4" style={{ minHeight: 72 }}>
      {sair}
      <div className="flex min-w-0 flex-col gap-1">
        <span
          style={{
            ...NUNITO,
            fontSize: 14,
            color: T.degrau,
            textTransform: 'uppercase',
            letterSpacing: '.06em',
          }}
        >
          {olho}
        </span>
        <strong style={{ ...BALOO, fontSize: 28, color: T.tinta }}>{titulo}</strong>
      </div>
      <div className="flex-1" />
      <div
        role="group"
        aria-label={contadorLongo}
        className="flex flex-wrap items-center gap-[6px]"
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: '12px 16px',
          boxShadow: `0 0 0 2px ${T.linha}`,
        }}
      >
        <Pontos pontos={pontos} retrato={false} onPonto={onPonto} />
      </div>
      {botaoOuvir}
    </div>
  )
}

/** O Zappy embaixo, com o balão do que ele diz (lido pelo leitor de tela). */
export function ZappyDoSimulado({
  fala,
  retrato,
  expressao = 'happy',
}: Readonly<{ fala: string; retrato: boolean; expressao?: ZappyExpression }>) {
  return (
    <div className="flex min-w-0 items-center" style={{ gap: retrato ? 10 : 18 }}>
      <ZappyStill className={retrato ? 'size-16' : 'size-[104px]'} expression={expressao} />
      <div
        className="flex min-w-0 flex-1 items-center"
        style={{
          background: '#fff',
          borderRadius: retrato ? 20 : 24,
          padding: retrato ? '8px 12px' : '12px 20px',
          minHeight: retrato ? 72 : 64,
          boxShadow: `0 0 0 2px ${T.borda}, 0 ${retrato ? 4 : 5}px 0 2px ${T.bordaFundo}`,
          maxWidth: retrato ? undefined : 460,
        }}
      >
        <span
          aria-live="polite"
          style={{
            fontFamily: FONTE_BALOO,
            fontWeight: 700,
            fontSize: retrato ? 17 : 22,
            lineHeight: 1.12,
          }}
        >
          {fala}
        </span>
      </div>
    </div>
  )
}

/** O conteúdo da alternativa: o desenho (forma ou seta) ou o texto grande. */
export function ConteudoDaAlternativa({
  alternativa,
  tamanho,
  fonte,
  largura,
}: Readonly<{ alternativa: Alternativa; tamanho: number; fonte: number; largura?: number }>) {
  if (alternativa.visual)
    return <AlternativaDesenho visual={alternativa.visual} tamanho={tamanho} />
  const longo = alternativa.label.length > 10
  const maiorPalavra = Math.max(...alternativa.label.split(' ').map((palavra) => palavra.length))
  const daLinha = longo ? Math.round(fonte * 0.66) : fonte
  // No cartão estreito, a palavra mais comprida cabe inteira ("vermelha" não se parte).
  const letra = largura ? Math.min(daLinha, Math.floor((largura * 1.7) / maiorPalavra)) : daLinha
  return (
    <span
      aria-hidden="true"
      style={{
        ...BALOO,
        fontSize: letra,
        lineHeight: 1,
        color: T.noite,
        overflowWrap: 'anywhere',
      }}
    >
      {alternativa.label}
    </span>
  )
}

/** A alternativa que é uma frase (Computação): quebra em linhas, sempre na mesma letra. */
export function FraseDaAlternativa({
  texto,
  tamanho,
}: Readonly<{ texto: string; tamanho: number }>) {
  return (
    <span
      aria-hidden="true"
      style={{ ...BALOO, fontSize: tamanho, lineHeight: 1.12, color: T.noite }}
    >
      {texto}
    </span>
  )
}

/** Alternativa em frase não cabe no cartão estreito: a questão usa linhas largas. */
export const alternativasEmFrase = (alternativas: readonly Alternativa[]) =>
  alternativas.some((a) => !a.visual && a.label.length > 12)

/** Uma alternativa da questão: tocar marca (e dá para mudar). */
export function CartaoDaAlternativa({
  alternativa,
  marcada,
  retrato,
  emFrases = false,
  emFrase,
  disabled,
  onEscolher,
}: Readonly<{
  alternativa: Alternativa
  marcada: boolean
  retrato: boolean
  /** A alternativa é uma frase: a linha inteira, e a altura acompanha o texto. */
  emFrases?: boolean
  emFrase?: boolean
  disabled?: boolean
  onEscolher: () => void
}>) {
  const linha = retrato && emFrase && !emFrases
  return (
    <button
      type="button"
      aria-label={`${alternativa.letra}: ${alternativa.label}`}
      aria-pressed={marcada}
      disabled={disabled}
      onClick={onEscolher}
      className="relative flex cursor-pointer items-center active:translate-y-1 disabled:cursor-default"
      style={{
        width: retrato && !linha && !emFrases ? 108 : '100%',
        ...(emFrases
          ? { minHeight: retrato ? 64 : 86 }
          : { height: linha ? 58 : retrato ? 92 : 86 }),
        border: 0,
        borderRadius: retrato ? 20 : 24,
        padding: emFrases
          ? retrato
            ? '10px 14px 10px 58px'
            : '12px 20px 12px 84px'
          : linha
            ? '0 10px 0 44px'
            : retrato
              ? '20px 4px 0'
              : '0 16px 0 84px',
        justifyContent: retrato && !linha && !emFrases ? 'center' : 'flex-start',
        textAlign: linha || emFrases ? 'left' : undefined,
        background: marcada ? T.marcado : '#fff',
        boxShadow: marcada ? `0 0 0 5px ${T.azul}, 0 7px 0 5px ${T.degrau}` : SOMBRA_BRANCA,
      }}
    >
      <span
        aria-hidden="true"
        className="absolute grid place-items-center"
        style={{
          ...BALOO,
          left: retrato ? (emFrases ? 12 : 7) : 16,
          top: emFrases ? '50%' : linha ? 16 : retrato ? 7 : 19,
          transform: emFrases ? 'translateY(-50%)' : undefined,
          width: retrato ? (emFrases ? 34 : 26) : 48,
          height: retrato ? (emFrases ? 34 : 26) : 48,
          borderRadius: '50%',
          background: marcada ? T.azul : T.tinta,
          color: '#fff',
          fontSize: retrato ? 16 : 26,
        }}
      >
        {alternativa.letra}
      </span>
      {emFrases ? (
        <FraseDaAlternativa texto={alternativa.label} tamanho={retrato ? 19 : 25} />
      ) : (
        <ConteudoDaAlternativa
          alternativa={alternativa}
          tamanho={linha ? 40 : retrato ? 46 : 58}
          fonte={retrato ? 30 : 40}
          largura={retrato && !linha ? 100 : undefined}
        />
      )}
    </button>
  )
}

/** O rótulo pequeno em cima do palco ("Trecho 1 de 3 · Questão 1 de 15"). */
export function Rotulo({ children, retrato }: Readonly<{ children: ReactNode; retrato: boolean }>) {
  return (
    <span
      style={{
        ...NUNITO,
        fontSize: retrato ? 13 : 15,
        color: T.degrau,
        textTransform: 'uppercase',
        letterSpacing: retrato ? '.05em' : '.06em',
      }}
    >
      {children}
    </span>
  )
}

/** Dedé e Debinha, lado a lado (abertura e pausa). */
export function DedeEDebinha({ altura }: Readonly<{ altura: number }>) {
  return (
    <div className="flex items-end gap-1" aria-hidden="true">
      <img src="/ilustra/dede-flat.webp" alt="" style={{ height: altura, width: 'auto' }} />
      <img
        src="/ilustra/debinha-flat.webp"
        alt=""
        style={{ height: Math.round(altura * 0.94), width: 'auto' }}
      />
    </div>
  )
}
