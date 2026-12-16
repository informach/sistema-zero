'use client'

import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'

/**
 * Os desenhos dos jogos de dinheiro da Faísca (os do canvas de 16/12/2026), em SVG fixo: nunca um
 * desenho vindo do conteúdo. Cada nome é um produto do core (`FAISCA_FIN_PRODUCTS`) ou uma peça
 * do cenário (moedinha, cofrinho, pote, cesta, carteira).
 */
const ART = {
  banana: (
    <>
      <path
        d="M24 44c4 36 34 58 70 46 6-2 6-8 2-10-26 6-48-10-56-40-2-6-16-4-16 4z"
        fill="#ffd23f"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M94 80l8-4" stroke="#0f1a33" strokeWidth="4" />
      <path d="M36 50c6 18 18 30 34 34" stroke="#e8a317" strokeWidth="4" />
    </>
  ),
  bola: (
    <>
      <circle cx="60" cy="60" r="44" fill="#fff" stroke="#0f1a33" strokeWidth="4" />
      <path d="M60 16c-10 14-10 30 0 44s10 30 0 44" stroke="#1b5cf3" strokeWidth="7" />
      <path d="M18 52c14-6 30-4 42 8s30 14 42 8" stroke="#cf3f36" strokeWidth="7" />
      <circle cx="60" cy="60" r="44" stroke="#0f1a33" strokeWidth="4" />
      <path d="M32 34a36 36 0 0 1 12-10" stroke="#d6deea" strokeWidth="5" />
    </>
  ),
  bolo: (
    <>
      <path d="M22 62h76v38H22z" fill="#f6c6dc" stroke="#0f1a33" strokeWidth="4" />
      <path
        d="M22 62c6 10 12 10 19 0 6 10 13 10 19 0 6 10 13 10 19 0 6 10 13 10 19 0"
        fill="#fff"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M22 80h76" stroke="#c8246f" strokeWidth="4" />
      <path d="M60 62V40" stroke="#0f1a33" strokeWidth="4" />
      <path
        d="M60 26c6 6 4 12 0 14-4-2-6-8 0-14z"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <circle cx="40" cy="92" r="3" fill="#0f1a33" />
      <circle cx="80" cy="92" r="3" fill="#0f1a33" />
    </>
  ),
  bota: (
    <>
      <path
        d="M34 18h30v52l26 8c8 2 12 8 12 16v8H30z"
        fill="#2fa36b"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M30 92h72" stroke="#0f1a33" strokeWidth="4" />
      <path d="M30 102h72" stroke="#0b7a54" strokeWidth="6" />
      <path d="M34 30h30" stroke="#dcf0e4" strokeWidth="4" />
    </>
  ),
  capa: (
    <>
      <path
        d="M44 24h32l10 10 18 62c2 6-2 10-8 10H24c-6 0-10-4-8-10l18-62z"
        fill="#ffc02e"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M44 24c4 14 28 14 32 0" fill="#e8a317" stroke="#0f1a33" strokeWidth="4" />
      <path d="M60 38v66" stroke="#0f1a33" strokeWidth="3" />
      <circle cx="54" cy="56" r="3" fill="#0f1a33" />
      <circle cx="54" cy="74" r="3" fill="#0f1a33" />
      <path d="M34 70l-8 30M86 70l8 30" stroke="#b55a00" strokeWidth="3" />
    </>
  ),
  carrinho: (
    <>
      <path
        d="M16 58h56l14 16h16c4 0 6 2 6 6v12H16z"
        fill="#cf3f36"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M28 58l8-16h28l8 16" fill="#e2ebff" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="36" cy="94" r="10" fill="#0f1a33" />
      <circle cx="88" cy="94" r="10" fill="#0f1a33" />
      <circle cx="36" cy="94" r="4" fill="#d6deea" />
      <circle cx="88" cy="94" r="4" fill="#d6deea" />
    </>
  ),
  guardachuva: (
    <>
      <path
        d="M12 60c4-26 24-40 48-40s44 14 48 40c-6-6-14-6-20 0-6-6-16-6-22 0-6-6-16-6-22 0-6-6-14-6-20 0-4-4-8-4-12 0z"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path
        d="M60 20c-10 12-12 26-10 40M60 20c10 12 12 26 10 40"
        stroke="#6e9bff"
        strokeWidth="4"
      />
      <path d="M60 60v38c0 8 12 8 12 0" stroke="#0f1a33" strokeWidth="4" />
    </>
  ),
  maca: (
    <>
      <path
        d="M60 36c-8-8-34-8-38 18-4 26 14 50 28 50 5 0 7-3 10-3s5 3 10 3c14 0 32-24 28-50-4-26-30-26-38-18z"
        fill="#e5463d"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M60 36c0-10 2-16 8-22" stroke="#0f1a33" strokeWidth="4" />
      <path
        d="M66 24c8-8 20-6 24-2-6 8-16 10-24 2z"
        fill="#2fa36b"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M34 52c2-8 8-12 14-12" stroke="#fff" strokeWidth="5" opacity=".7" />
    </>
  ),
  pao: (
    <>
      <path
        d="M18 74c0-26 20-40 42-40s42 14 42 40c0 10-6 16-16 16H34c-10 0-16-6-16-16z"
        fill="#e7a85a"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M40 52l8 14M58 48l6 16M76 52l4 14" stroke="#9a5b1c" strokeWidth="4" />
      <path d="M28 66c2-12 10-20 20-22" stroke="#fff3c4" strokeWidth="5" opacity=".8" />
    </>
  ),
  pipa: (
    <>
      <path d="M60 10l34 40-34 40-34-40z" fill="#6d3bf5" stroke="#0f1a33" strokeWidth="4" />
      <path d="M60 10v80M26 50h68" stroke="#e5e0f7" strokeWidth="4" />
      <path d="M60 90c-6 8 6 12 0 20M54 100l-8 4M62 108l8 2" stroke="#cf3f36" strokeWidth="4" />
    </>
  ),
  pirulito: (
    <>
      <path d="M60 70v42" stroke="#d6deea" strokeWidth="8" />
      <path d="M60 70v42" stroke="#0f1a33" strokeWidth="3" opacity=".3" />
      <circle cx="60" cy="44" r="30" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <path
        d="M60 44c0-8 8-12 14-6s2 18-10 18-20-10-18-20 12-18 24-16"
        stroke="#fff"
        strokeWidth="5"
      />
    </>
  ),
  sorvete: (
    <>
      <path d="M40 58l20 52 20-52z" fill="#e7a85a" stroke="#0f1a33" strokeWidth="4" />
      <path d="M46 70l22 10M52 86l14 6M66 64l-14 16" stroke="#9a5b1c" strokeWidth="3" />
      <circle cx="48" cy="48" r="16" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="72" cy="48" r="16" fill="#fff3c4" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="60" cy="30" r="16" fill="#8b5a3c" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="56" cy="24" r="3" fill="#fff" />
    </>
  ),
  suco: (
    <>
      <path d="M36 34h48l-6 72H42z" fill="#fff" stroke="#0f1a33" strokeWidth="4" />
      <path d="M38 54h44l-4 52H42z" fill="#ffa62b" />
      <path d="M36 34h48l-6 72H42z" stroke="#0f1a33" strokeWidth="4" />
      <path d="M64 34l10-24h12" stroke="#1b5cf3" strokeWidth="6" />
      <circle cx="52" cy="78" r="9" fill="#ffd66b" stroke="#0f1a33" strokeWidth="4" />
      <path d="M52 69v18M43 78h18" stroke="#0f1a33" strokeWidth="2" />
    </>
  ),
  moeda: (
    <>
      <circle cx="60" cy="64" r="46" fill="#c98a0c" />
      <circle cx="60" cy="58" r="46" fill="#ffc02e" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="60" cy="58" r="32" fill="#ffd66b" stroke="#e8a317" strokeWidth="4" />
      <path
        d="M60 38l6.5 13.2 14.5 2.1-10.5 10.2 2.5 14.5L60 71.2 47 78l2.5-14.5L39 53.3l14.5-2.1z"
        fill="#fff3c4"
        stroke="#b55a00"
        strokeWidth="3"
      />
      <path d="M30 40a34 34 0 0 1 14-14" stroke="#fff" strokeWidth="5" opacity=".8" />
    </>
  ),
  cofrinho: (
    <>
      <ellipse cx="60" cy="68" rx="44" ry="34" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="96" cy="64" r="11" fill="#f8a8c8" stroke="#0f1a33" strokeWidth="4" />
      <circle cx="93" cy="62" r="2" fill="#0f1a33" />
      <circle cx="99" cy="62" r="2" fill="#0f1a33" />
      <circle cx="80" cy="54" r="4" fill="#0f1a33" />
      <path d="M36 38l-4-14 16 8M64 36l6-14 6 16" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <path d="M48 38h22" stroke="#0f1a33" strokeWidth="6" />
      <path d="M34 98v10h12v-8M70 100v8h12v-10" fill="#f368a6" stroke="#0f1a33" strokeWidth="4" />
      <path d="M16 66c-8 0-8-10 0-8" stroke="#0f1a33" strokeWidth="4" />
      <path d="M34 56c4-8 12-12 20-12" stroke="#fff" strokeWidth="5" opacity=".7" />
    </>
  ),
  pote: (
    <>
      <path
        d="M28 30h64v6c8 4 10 10 10 18v46c0 8-6 12-12 12H30c-6 0-12-4-12-12V54c0-8 2-14 10-18z"
        fill="#e2ebff"
        fillOpacity=".55"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M24 24h72v12H24z" fill="#b9c6d9" stroke="#0f1a33" strokeWidth="4" />
      <path d="M28 52v44" stroke="#fff" strokeWidth="6" opacity=".9" />
    </>
  ),
  cesta: (
    <>
      <path
        d="M14 50h92l-10 52c-1 6-6 8-12 8H36c-6 0-11-2-12-8z"
        fill="#e7a85a"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M30 50c0-26 60-26 60 0" stroke="#0f1a33" strokeWidth="6" />
      <path d="M30 50c0-26 60-26 60 0" stroke="#b55a00" strokeWidth="3" />
      <path
        d="M20 68h80M24 86h72M44 50l-4 58M60 50v58M76 50l4 58"
        stroke="#9a5b1c"
        strokeWidth="3"
      />
      <path d="M14 50h92" stroke="#0f1a33" strokeWidth="4" />
    </>
  ),
  carteira: (
    <>
      <path
        d="M18 40h76c6 0 10 4 10 10v44c0 6-4 10-10 10H18c-6 0-10-4-10-10V50c0-6 4-10 10-10z"
        fill="#1b5cf3"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <path d="M18 40l50-22 10 22" fill="#6e9bff" stroke="#0f1a33" strokeWidth="4" />
      <path
        d="M80 62h26v20H80c-6 0-10-4-10-10s4-10 10-10z"
        fill="#0a2a7a"
        stroke="#0f1a33"
        strokeWidth="4"
      />
      <circle cx="82" cy="72" r="4" fill="#ffc02e" />
    </>
  ),
} as const satisfies Record<string, ReactNode>

export type FaiscaFinArtName = keyof typeof ART

export function FaiscaFinArt({
  name,
  className,
}: Readonly<{ name: FaiscaFinArtName; className?: string }>) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={cn('size-12', className)}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ART[name]}
    </svg>
  )
}
