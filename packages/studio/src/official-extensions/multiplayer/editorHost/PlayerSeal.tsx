import type { JSX } from 'react'

/**
 * O selo de cada lugar da sala (MP-45): número, forma e cor juntos, para quem não distingue cores
 * (1 círculo azul, 2 triângulo rosa, 3 quadrado verde-água, 4 losango laranja). As cores são as
 * partes da paleta da plataforma (`--sz-action`, `--sz-parte-*`), com o mesmo tom de reserva.
 * Decorativo: quem usa o selo escreve o nome ou "Jogador N" ao lado.
 */
const COLORS = [
  'var(--sz-action, #1b5cf3)',
  'var(--sz-parte-criar, #b4235f)',
  'var(--sz-parte-comunidade, #00727a)',
  'var(--sz-parte-familia, #a64b00)',
] as const

const SHAPES: readonly JSX.Element[] = [
  <circle key="1" cx="12" cy="12" r="7" />,
  <path key="2" d="M12 5l7 13H5z" />,
  <rect key="3" x="5" y="5" width="14" height="14" rx="2" />,
  <path key="4" d="M12 4l8 8-8 8-8-8z" />,
]

export function playerSealColor(slot: number): string {
  return COLORS[(Math.max(1, Math.min(4, Math.trunc(slot))) - 1) as 0 | 1 | 2 | 3]
}

export function PlayerSeal({ slot, size = 40 }: { slot: number; size?: number }): JSX.Element {
  const index = (Math.max(1, Math.min(4, Math.trunc(slot))) - 1) as 0 | 1 | 2 | 3
  const color = COLORS[index]
  const badge = Math.max(14, Math.round(size * 0.42))
  return (
    <span
      aria-hidden="true"
      data-player-seal={index + 1}
      style={{
        position: 'relative',
        flex: 'none',
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        background: color,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <svg
        aria-hidden="true"
        width={Math.round(size * 0.6)}
        height={Math.round(size * 0.6)}
        viewBox="0 0 24 24"
        fill="#fff"
        stroke="#fff"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        {SHAPES[index]}
      </svg>
      <b
        style={{
          position: 'absolute',
          right: -Math.round(badge * 0.3),
          bottom: -Math.round(badge * 0.3),
          width: badge,
          height: badge,
          borderRadius: '50%',
          background: '#fff',
          border: `2px solid ${color}`,
          color,
          display: 'grid',
          placeItems: 'center',
          fontSize: Math.round(badge * 0.62),
          fontWeight: 900,
          lineHeight: 1,
        }}
      >
        {index + 1}
      </b>
    </span>
  )
}
