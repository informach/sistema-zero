/**
 * Os desenhos da prancha 3 do canvas (16/12/2026), copiados do mock: os ícones de linha da barra,
 * das setas e das ações, e os desenhos cheios dos ladrilhos do trilho. Sempre `aria-hidden`: quem
 * dá nome é o botão.
 */
import type { JSX, ReactNode } from 'react'
import type { FaiscaPieceId } from '../../../../core/faiscaSceneCopy'

function Line({
  size,
  width,
  children,
}: {
  size: number
  width: number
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
    >
      {children}
    </svg>
  )
}

export const FaiscaIcon = {
  back: () => (
    <Line size={30} width={2.8}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </Line>
  ),
  undo: () => (
    <Line size={32} width={2.6}>
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h11a5 5 0 0 1 0 10h-3" />
    </Line>
  ),
  help: () => (
    <Line size={28} width={2.4}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14" />
      <path d="M12 17.5h.01" />
    </Line>
  ),
  star: () => (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
    </svg>
  ),
  check: () => (
    <Line size={14} width={3}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Line>
  ),
  speaker: () => (
    <Line size={24} width={2.4}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </Line>
  ),
  turnLeft: () => (
    <Line size={32} width={2.6}>
      <path d="M4 12a8 8 0 1 0 2.3-5.6" />
      <path d="M4 4v5h5" />
    </Line>
  ),
  turnRight: () => (
    <Line size={32} width={2.6}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </Line>
  ),
  left: () => (
    <Line size={30} width={2.8}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Line>
  ),
  up: () => (
    <Line size={30} width={2.8}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </Line>
  ),
  down: () => (
    <Line size={30} width={2.8}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </Line>
  ),
  right: () => (
    <Line size={30} width={2.8}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </Line>
  ),
  bigger: () => (
    <Line size={30} width={2.4}>
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </Line>
  ),
  smaller: () => (
    <Line size={30} width={2.4}>
      <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7" />
    </Line>
  ),
  tip: () => (
    <Line size={30} width={2.2}>
      <rect x="3" y="4" width="6" height="16" rx="2" />
      <path d="M13 4q7 0 7 7m-3-3 3 3 3-3M13 15h8v5h-8z" />
    </Line>
  ),
  rotate: () => (
    <Line size={30} width={2.4}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </Line>
  ),
  copy: () => (
    <Line size={30} width={2.4}>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </Line>
  ),
  remove: () => (
    <Line size={28} width={2.4}>
      <path d="M4 7h16" />
      <path d="M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </Line>
  ),
  // O Explorador (17/12/2026, canvas do Explorador): Refazer, Mexer, Olhar, Ver de 3 jeitos e
  // os desenhos dos três jeitos de mexer.
  redo: () => (
    <Line size={32} width={2.6}>
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H9a5 5 0 0 0 0 10h3" />
    </Line>
  ),
  hand: () => (
    <Line size={22} width={2.4}>
      <path d="M9 11V5a2 2 0 0 1 4 0v6" />
      <path d="M13 10a2 2 0 0 1 4 0v2" />
      <path d="M17 11a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-2a7 7 0 0 1-6-3.4L3.5 14a2 2 0 0 1 3.3-2.2L9 14" />
    </Line>
  ),
  eye: () => (
    <Line size={22} width={2.4}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </Line>
  ),
  three: () => (
    <Line size={22} width={2.4}>
      <rect x="2" y="7" width="6" height="10" rx="1.5" />
      <rect x="9" y="7" width="6" height="10" rx="1.5" />
      <rect x="16" y="7" width="6" height="10" rx="1.5" />
    </Line>
  ),
  moveWay: () => (
    <Line size={22} width={2.4}>
      <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </Line>
  ),
  sizeWay: () => (
    <Line size={22} width={2.4}>
      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
    </Line>
  ),
  turnWay: () => (
    <Line size={22} width={2.4}>
      <path d="M20 12a8 8 0 1 1-2.3-5.6" />
      <path d="M20 4v5h-5" />
    </Line>
  ),
  /** O cubo com a bolinha amarela da miniatura da barra. */
  model: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12 12 15.5v7L5 19z" fill="#1B5CF3" />
      <path d="M12 15.5 19 12v7l-7 3.5z" fill="#1343B8" />
      <path d="M5 12l7-3.5 7 3.5-7 3.5z" fill="#6E9BFF" />
      <circle cx="12" cy="5.5" r="4" fill="#FFC02E" />
    </svg>
  ),
}

/** O desenho do ladrilho de cada peça do trilho (34 px na Faísca, 24 no Explorador; cheio). */
export function FaiscaPieceDrawing({
  piece,
  size = 34,
}: {
  piece: FaiscaPieceId
  size?: number
}): JSX.Element {
  const common = { width: size, height: size, viewBox: '0 0 24 24' } as const
  switch (piece) {
    case 'bloco':
      return (
        <svg {...common} aria-hidden="true">
          <path d="M3 7.5 12 12v10l-9-4.5z" fill="#fff" fillOpacity=".75" />
          <path d="M12 12l9-4.5v10L12 22z" fill="#fff" fillOpacity=".5" />
          <path d="M3 7.5 12 3l9 4.5-9 4.5z" fill="#fff" />
        </svg>
      )
    case 'bola':
      return (
        <svg {...common} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#fff" />
          <circle cx="9" cy="9" r="3" fill="#FFB4AE" />
        </svg>
      )
    case 'tubo':
      return (
        <svg {...common} aria-hidden="true">
          <path d="M6 5v14a6 2.6 0 0 0 12 0V5" fill="#fff" fillOpacity=".75" />
          <ellipse cx="12" cy="5" rx="6" ry="2.6" fill="#fff" />
        </svg>
      )
    case 'cone':
      return (
        <svg {...common} aria-hidden="true">
          <path d="M12 2 5 19a7 2.6 0 0 0 14 0z" fill="#fff" />
          <path d="M12 2l7 17a7 2.6 0 0 1-7 2.6z" fill="#fff" fillOpacity=".6" />
        </svg>
      )
    case 'telhado':
      return (
        <svg {...common} aria-hidden="true">
          <path d="M2 18 8 6l6 12z" fill="#0F1A33" fillOpacity=".85" />
          <path d="M8 6h9l6 12h-9z" fill="#0F1A33" fillOpacity=".45" />
        </svg>
      )
    case 'rampa':
      return (
        <svg {...common} aria-hidden="true">
          <path d="M3 19h18V7z" fill="#fff" />
        </svg>
      )
    case 'anel':
      return (
        <svg {...common} aria-hidden="true">
          <path
            d="M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16z M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6z"
            fill="#fff"
            fillRule="evenodd"
          />
        </svg>
      )
  }
}
