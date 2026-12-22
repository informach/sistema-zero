/**
 * Os ícones do editor da Faísca, copiados do canvas aprovado (prancha 2): os mesmos traços, na
 * caixa de 24. Decorativos (`aria-hidden`): quem nomeia é o botão.
 */
import type { JSX, ReactNode } from 'react'
import type { TrilhoTool } from './faiscaEditor'
import {
  BOCA_24,
  CORACAO_24,
  ESTRELA_24,
  FAISCA_TINTA,
  type FaiscaForma,
  type FaiscaPeca,
  LINGUA_24,
  NUVEM_24,
} from './pecas'

function Linha({
  size = 30,
  width = 2.4,
  children,
}: {
  size?: number
  width?: number
  children: ReactNode
}): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function IconeVoltar(): JSX.Element {
  return (
    <Linha width={2.8}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </Linha>
  )
}

export function IconeDesfazer(): JSX.Element {
  return (
    <Linha size={32} width={2.6}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
    </Linha>
  )
}

export function IconeRefazer(): JSX.Element {
  return (
    <Linha size={32} width={2.6}>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9a5 5 0 0 0 0 10h3" />
    </Linha>
  )
}

export function IconeVisto(): JSX.Element {
  return (
    <Linha size={14} width={3}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Linha>
  )
}

export function IconeAjuda(): JSX.Element {
  return (
    <Linha size={28}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
      <path d="M12 17.5h.01" />
    </Linha>
  )
}

export function IconeEstrelaCheia(): JSX.Element {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
    </svg>
  )
}

export function IconeOuvir(): JSX.Element {
  return (
    <Linha size={24}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </Linha>
  )
}

const INSTRUMENTO: Record<TrilhoTool, ReactNode> = {
  lapis: (
    <>
      <path d="M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z" />
      <path d="M14 6l3 3" />
    </>
  ),
  balde: (
    <>
      <path d="M4 11 11 4l7 7-7 7z" />
      <path d="M4 11h14" />
      <path d="M20 15s2 2.5 2 3.6a2 2 0 0 1-4 0c0-1.1 2-3.6 2-3.6z" />
    </>
  ),
  formas: (
    <>
      <circle cx="7" cy="7" r="4" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" />
      <path d="M17 3l4 7h-8z" />
    </>
  ),
  pecas: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="1" />
      <circle cx="15" cy="10" r="1" />
      <path d="M8.5 15a4 4 0 0 0 7 0" />
    </>
  ),
  linha: (
    <>
      <path d="M5 19 19 5" />
      <path d="M5 19h.01M19 5h.01" />
    </>
  ),
  escolher: <path d="M5 3l14 7-6 2-2 6z" />,
  // O Pegar cor do Construtor (o conta-gotas do canvas).
  pegar: (
    <>
      <path d="M14 4l6 6" />
      <path d="M12 6l6 6-9 9H3v-6z" />
    </>
  ),
  mexer: (
    <>
      <path d="M12 3v18M3 12h18" />
      <path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </>
  ),
  apagar: (
    <>
      <path d="M8 20h12" />
      <path d="M4.5 14.5 14 5a2 2 0 0 1 2.8 0l2.7 2.7a2 2 0 0 1 0 2.8L11 19H8.5z" />
      <path d="M9 10l5 5" />
    </>
  ),
}

export function IconeInstrumento({ tool }: { tool: TrilhoTool }): JSX.Element {
  return <Linha>{INSTRUMENTO[tool]}</Linha>
}

const MEXER = {
  levar: <path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4" />,
  maior: <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />,
  menor: <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" />,
  copiar: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  frente: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" fill="currentColor" fillOpacity=".3" />
      <path d="M15 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h4" />
    </>
  ),
  atras: (
    <>
      <rect x="4" y="4" width="11" height="11" rx="2" fill="currentColor" fillOpacity=".3" />
      <path d="M9 15v4a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-9a1 1 0 0 0-1-1h-4" />
    </>
  ),
  girar: (
    <>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </>
  ),
  espelhar: (
    <>
      <path d="M12 3v18" />
      <path d="M8 7 3 12l5 5z" />
      <path d="m16 7 5 5-5 5z" fill="currentColor" />
    </>
  ),
  tirar: (
    <>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </>
  ),
} as const

export type FaiscaMexerAcao = keyof typeof MEXER

export function IconeMexer({ acao }: { acao: FaiscaMexerAcao }): JSX.Element {
  return <Linha>{MEXER[acao]}</Linha>
}

/**
 * O ícone de uma forma pronta (40 px), do jeito que ela vai nascer: só o contorno, na cor
 * escolhida (a Faísca e o "Contorno" do Explorador), ou cheia na cor com o contorno escuro (a
 * "Cheia" do Explorador). O contorno branco ganha um fio escuro por baixo, para não sumir na carta.
 */
export function IconeForma({
  forma,
  cor,
  cheia = false,
}: {
  forma: FaiscaForma | 'linha'
  cor: string
  cheia?: boolean
}): JSX.Element {
  const branco = /^#f{3}(?:f{3})?$/i.test(cor)
  const camadas: { fill: string; stroke: string; strokeWidth: number }[] = cheia
    ? [{ fill: cor, stroke: FAISCA_TINTA, strokeWidth: 1.5 }]
    : [
        ...(branco ? [{ fill: 'none', stroke: FAISCA_TINTA, strokeWidth: 3.4 }] : []),
        { fill: 'none', stroke: cor, strokeWidth: 2 },
      ]
  const desenho = (traco: (typeof camadas)[number]): ReactNode => {
    const props = { ...traco, strokeLinejoin: 'round' as const }
    switch (forma) {
      case 'linha':
        return <line x1="5" y1="19" x2="19" y2="5" strokeLinecap="round" {...props} />
      case 'bola':
        return <circle cx="12" cy="12" r="10" {...props} />
      case 'quadrado':
        return <rect x="2" y="2" width="20" height="20" {...props} />
      case 'triangulo':
        return <path d="M12 2 22 21H2z" {...props} />
      case 'estrela':
        return <polygon points={ESTRELA_24.map((p) => `${p.x},${p.y}`).join(' ')} {...props} />
      case 'coracao':
        return <path d={CORACAO_24} {...props} />
      case 'nuvem':
        return <path d={NUVEM_24} {...props} />
    }
  }
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {camadas.map((traco) => (
        <g key={traco.strokeWidth}>{desenho(traco)}</g>
      ))}
    </svg>
  )
}

/** O ícone de uma peça pronta, com as cores dela (44 px). */
export function IconePeca({ peca }: { peca: FaiscaPeca }): JSX.Element {
  const fio = { stroke: FAISCA_TINTA, strokeWidth: 1.5 }
  const desenho = ((): ReactNode => {
    switch (peca) {
      case 'olhos':
        return (
          <>
            <circle cx="7" cy="12" r="5" fill="#fff" {...fio} />
            <circle cx="17" cy="12" r="5" fill="#fff" {...fio} />
            <circle cx="8" cy="13" r="2.2" fill={FAISCA_TINTA} />
            <circle cx="18" cy="13" r="2.2" fill={FAISCA_TINTA} />
          </>
        )
      case 'boca':
        return (
          <>
            <path d={BOCA_24} fill="#CF3F36" {...fio} strokeLinejoin="round" />
            <path d={LINGUA_24} fill="#F368A6" />
          </>
        )
      case 'chapeu':
        return (
          <>
            <path d="M7 16V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10z" fill="#6D3BF5" {...fio} />
            <rect x="2" y="16" width="20" height="4" rx="2" fill="#6D3BF5" {...fio} />
            <rect x="7" y="12" width="10" height="3" fill="#FFC02E" />
          </>
        )
      case 'roda':
        return (
          <>
            <circle cx="12" cy="12" r="10" fill={FAISCA_TINTA} />
            <circle cx="12" cy="12" r="4.5" fill="#D6DEEA" />
          </>
        )
      case 'janela':
        return (
          <>
            <rect x="3" y="3" width="18" height="18" rx="2" fill="#BFE3FF" {...fio} />
            <path d="M12 3v18M3 12h18" {...fio} />
          </>
        )
      case 'flor':
        return (
          <>
            <g fill="#F368A6" stroke={FAISCA_TINTA} strokeWidth={1.1}>
              <circle cx="12" cy="5" r="4" />
              <circle cx="19" cy="11" r="4" />
              <circle cx="16" cy="19" r="4" />
              <circle cx="8" cy="19" r="4" />
              <circle cx="5" cy="11" r="4" />
            </g>
            <circle
              cx="12"
              cy="13"
              r="3.5"
              fill="#FFC02E"
              stroke={FAISCA_TINTA}
              strokeWidth={1.1}
            />
          </>
        )
    }
  })()
  return (
    <svg width="44" height="44" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {desenho}
    </svg>
  )
}

/** O olho das Partes: aberto (a parte aparece) ou riscado (escondida). */
export function IconeOlho({ aberto }: { aberto: boolean }): JSX.Element {
  return (
    <Linha size={20}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {aberto ? null : <path d="M4 4l16 16" />}
    </Linha>
  )
}

/** O "+" da Nova parte e do Novo quadro. */
export function IconeMais({ size = 18 }: { size?: number }): JSX.Element {
  return (
    <Linha size={size} width={2.6}>
      <path d="M12 5v14M5 12h14" />
    </Linha>
  )
}

/** O rolo de filme da faixa dos Quadros. */
export function IconeQuadros(): JSX.Element {
  return (
    <Linha size={26}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M8 4v16M16 4v16" />
    </Linha>
  )
}

/** As duas folhas do Papel de seda (a de trás clarinha). */
export function IconePapelDeSeda(): JSX.Element {
  return (
    <Linha size={22}>
      <rect x="3" y="6" width="12" height="12" rx="2" strokeOpacity=".45" />
      <rect x="9" y="6" width="12" height="12" rx="2" />
    </Linha>
  )
}

/** O play do Ver mexer e a pausa do Parar. */
export function IconeTocar({ tocando }: { tocando: boolean }): JSX.Element {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={tocando ? 'M6 5h4v14H6z M14 5h4v14h-4z' : 'M7 4.5v15l12.5-7.5z'} />
    </svg>
  )
}

/** O botão Cheia/Contorno: a bolinha cheia na cor ou só o contorno. */
export function IconeCheia({ cheia, cor }: { cheia: boolean; cor: string }): JSX.Element {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle
        cx="12"
        cy="12"
        r="8.5"
        fill={cheia ? cor : '#FFFFFF'}
        stroke={cheia ? FAISCA_TINTA : cor}
        strokeWidth={cheia ? 2 : 3}
      />
    </svg>
  )
}
