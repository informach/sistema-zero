'use client'

import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'

/**
 * Os desenhos dos jogos de dinheiro da Faísca, em SVG fixo no flat 2D da família (24/12/2026: sem
 * contorno preto, com sombra e brilho): nunca um
 * desenho vindo do conteúdo. Cada nome é um produto do core (`FAISCA_FIN_PRODUCTS`) ou uma peça
 * do cenário (moedinha, cofrinho, pote, cesta, carteira).
 */
const ART = {
  banana: (
    <>
      <path
        d="M20 26 C20 78 54 110 102 100 C108 98 108 90 102 88 C66 84 42 60 36 24 Z"
        fill="#ffcf3f"
      />
      <path d="M28 32 C32 74 60 96 98 95" stroke="#eda91c" strokeWidth="6" />
      <path d="M40 40 C48 62 62 76 82 84" stroke="#ffe48a" strokeWidth="6" />
      <path d="M18 12h18v14H18z M100 86l12 4-3 12-10 1z" fill="#8a5a2b" />
    </>
  ),
  bola: (
    <>
      <circle cx="60" cy="60" r="48" fill="#ffffff" />
      <path d="M60 12a48 48 0 0 1 42 25C84 48 66 44 60 60 52 40 50 26 60 12z" fill="#ef4444" />
      <path d="M102 37a48 48 0 0 1-10 58C82 82 78 66 60 60 70 46 86 46 102 37z" fill="#ffc928" />
      <path d="M92 95a48 48 0 0 1-57 6C46 88 52 76 60 60 78 66 82 82 92 95z" fill="#2f7df6" />
      <path d="M35 101a48 48 0 0 1-20-58C30 52 46 48 60 60 52 76 46 88 35 101z" fill="#3fb96b" />
      <circle cx="60" cy="60" r="10" fill="#fff" />
      <circle cx="60" cy="60" r="46.5" stroke="#0f1a33" strokeOpacity=".16" strokeWidth="3" />
      <path d="M28 34a42 42 0 0 1 12-11" stroke="#fff" strokeWidth="6" opacity=".85" />
    </>
  ),
  bolo: (
    <>
      <ellipse cx="60" cy="104" rx="52" ry="8" fill="#cbd8ea" />
      <path d="M18 62h84v34q0 8-8 8H26q-8 0-8-8z" fill="#f59ac0" />
      <path d="M84 62h18v34q0 8-8 8H80q6-20 4-42z" fill="#e273a3" />
      <path d="M18 80h84v8H18z" fill="#8a4b2d" opacity=".55" />
      <path
        d="M18 56q0-10 10-10h64q10 0 10 10v10q-7 12-14 0-7 12-14 0-7 12-14 0-7 12-14 0-7 12-14 0-7 12-14 0z"
        fill="#fff6e6"
      />
      <path d="M55 24h10v24H55z" fill="#56b4f5" />
      <path d="M55 32l10-5M55 42l10-5" stroke="#fff" strokeWidth="3" />
      <path d="M60 4c9 9 7 17 0 18-7-1-9-9 0-18z" fill="#ffa62b" />
      <path d="M60 11c4 5 3 9 0 10-3-1-4-5 0-10z" fill="#fff0a8" />
      <circle cx="34" cy="50" r="6" fill="#ef4444" />
      <circle cx="86" cy="50" r="6" fill="#ef4444" />
    </>
  ),
  bota: (
    <>
      <path d="M30 14h38v54l26 9q14 5 14 21v2H26z" fill="#37b36c" />
      <path d="M56 14h12v54l26 9q14 5 14 21v2H84q-4-16-28-22z" fill="#23935a" />
      <path d="M26 98h84v4q0 8-8 8H34q-8 0-8-8z" fill="#ffc928" />
      <path d="M26 14q0-6 6-6h34q6 0 6 6v10H26z" fill="#ffc928" />
      <path d="M38 34v36" stroke="#7fdca4" strokeWidth="6" />
    </>
  ),
  capa: (
    <>
      <path d="M40 32 14 66q-4 6 2 10l8 5 18-22zM80 32l26 34q4 6-2 10l-8 5-18-22z" fill="#eda91c" />
      <path
        d="M44 24h32q10 2 12 14l10 60q1 10-9 10H31q-10 0-9-10l10-60q2-12 12-14z"
        fill="#ffcf3f"
      />
      <path d="M62 24h14q10 2 12 14l10 60q1 10-9 10H64z" fill="#f6b92a" />
      <path d="M38 28q22-28 44 0-4 18-22 18T38 28z" fill="#eda91c" />
      <path d="M46 28q14-14 28 0-4 10-14 10T46 28z" fill="#8a5a1c" />
      <path d="M62 48v58" stroke="#c98a0c" strokeWidth="4" />
      <circle cx="54" cy="62" r="4" fill="#fff" />
      <circle cx="54" cy="80" r="4" fill="#fff" />
    </>
  ),
  carrinho: (
    <>
      <ellipse cx="60" cy="104" rx="50" ry="5" fill="#cbd8ea" />
      <path
        d="M8 66q0-10 10-10h10l10-20q3-6 10-6h24q7 0 11 6l12 20 13 3q8 2 8 11v14q0 8-8 8H16q-8 0-8-8z"
        fill="#ef4444"
      />
      <path d="M8 76h108v8q0 8-8 8H16q-8 0-8-8z" fill="#c92f3b" />
      <path d="M38 56l8-15q1-3 5-3h7v18zM65 38h8q4 0 6 4l8 14H65z" fill="#bfe3ff" />
      <path d="M44 52l6-10" stroke="#fff" strokeWidth="4" />
      <circle cx="108" cy="70" r="5" fill="#ffe48a" />
      {[34, 88].map((x) => (
        <g key={x}>
          <circle cx={x} cy="92" r="14" fill="#2b3a5c" />
          <circle cx={x} cy="92" r="6" fill="#d6e1f0" />
        </g>
      ))}
    </>
  ),
  guardachuva: (
    <>
      <path d="M60 52v46c0 14 20 14 20 0" stroke="#8a5a2b" strokeWidth="7" />
      <path d="M60 10v10" stroke="#8a5a2b" strokeWidth="6" />
      <path
        d="M8 62C10 32 32 16 60 16s50 16 52 46q-9-9-17 0-9-9-18 0-8-9-17 0-8-9-17 0-9-9-18 0-8-9-17 0z"
        fill="#2f7df6"
      />
      <path d="M60 16c-14 10-18 28-17 46q9-9 17 0 8-9 17 0c1-18-3-36-17-46z" fill="#ffc928" />
      <path d="M60 16c28 0 50 16 52 46q-9-9-17 0C94 40 82 24 60 16z" fill="#1d5fd0" />
      <path d="M22 44q6-12 16-17" stroke="#9cc6ff" strokeWidth="6" />
    </>
  ),
  maca: (
    <>
      <path d="M60 34q0-16 7-24" stroke="#7a4a21" strokeWidth="7" />
      <path d="M67 24q10-19 34-14-7 21-34 14z" fill="#4cb857" />
      <path
        d="M60 36q-19-14-36 0-19 19-5 48 15 29 31 26 10-3 20 0 16 3 31-26 14-29-5-48-17-14-36 0z"
        fill="#ef4444"
      />
      <path d="M86 31q34 10 20 50-15 31-36 29 36-26 16-79z" fill="#cf2b35" />
      <ellipse cx="33" cy="56" rx="7" ry="12" fill="#ff9d95" transform="rotate(20 33 56)" />
    </>
  ),
  pao: (
    <>
      <path d="M8 74c0-26 24-42 52-42s52 16 52 42q0 22-20 22H28Q8 96 8 74z" fill="#e6a052" />
      <path d="M8 78q0 18 20 18h64q20 0 20-18-8 8-22 8H30q-14 0-22-8z" fill="#c47a31" />
      <path d="M36 46q10 8 8 24M56 42q10 8 8 24M76 44q10 8 8 24" stroke="#fbe0b0" strokeWidth="8" />
      <path d="M22 60q3-9 10-13" stroke="#f6c88b" strokeWidth="6" />
    </>
  ),
  pipa: (
    <>
      <path d="M60 90c-14 6 12 10-2 24" stroke="#8b9bb8" strokeWidth="4" />
      <path d="M60 6v42H22z" fill="#8b5cf6" />
      <path d="M60 6l38 42H60z" fill="#ff7ab0" />
      <path d="M22 48h38v44z" fill="#ffc928" />
      <path d="M98 48L60 92V48z" fill="#38bdf8" />
      <path d="M60 6v86M22 48h76" stroke="#fff" strokeWidth="4" />
      <path d="M57 101l-14-6v12zM57 101l14-6v12z" fill="#ef4444" />
    </>
  ),
  pirulito: (
    <>
      <path d="M60 66v48" stroke="#c3d0e4" strokeWidth="9" />
      <path d="M46 78q14 8 28 0l6 14-20-8-20 8z" fill="#38bdf8" />
      <circle cx="60" cy="42" r="36" fill="#f9669f" />
      <path
        d="M60 42c0-10 10-13 16-5s0 23-14 22-23-14-19-27 17-20 31-15"
        stroke="#fff"
        strokeWidth="7"
      />
      <path d="M32 32q4-10 12-15" stroke="#ffc0d8" strokeWidth="6" />
    </>
  ),
  sorvete: (
    <>
      <path d="M34 58h52l-22 54q-4 6-8 0z" fill="#e6a052" />
      <path d="M62 58h24l-22 54q-2 3-4 3z" fill="#cd8536" />
      <path
        d="M42 66l30 26M52 60l26 22M78 66L52 96M66 60L46 84"
        stroke="#a5662a"
        strokeWidth="3"
        opacity=".7"
      />
      <circle cx="42" cy="46" r="20" fill="#ff8fb8" />
      <circle cx="78" cy="46" r="20" fill="#fff0c2" />
      <circle cx="60" cy="26" r="20" fill="#8a5237" />
      <path d="M26 54q8 12 17 3 8 9 17 0 9 9 17 0 9 9 17-3v6H26z" fill="#ff8fb8" />
      <path d="M60 58q9 9 17 0 9 9 17-3v5H60z" fill="#fff0c2" />
      <path d="M48 20q3-7 9-9" stroke="#c48a6a" strokeWidth="5" />
      <circle cx="66" cy="8" r="6" fill="#ef4444" />
    </>
  ),
  suco: (
    <>
      <path d="M66 36l10-28h16" stroke="#ff5f8f" strokeWidth="8" />
      <path d="M30 32h60l-7 72q-1 8-9 8H46q-8 0-9-8z" fill="#dcebfa" />
      <path d="M33 48h54l-5 54q-1 6-7 6H45q-6 0-7-6z" fill="#ff9f2e" />
      <path d="M72 48h15l-5 54q-1 6-7 6h-9q8-30 6-60z" fill="#ef8112" />
      <path d="M33 48q14 7 27 0t27 0v5q-13 7-27 0t-27 0z" fill="#ffc46b" />
      <circle cx="56" cy="80" r="14" fill="#ffd66b" />
      <circle cx="56" cy="80" r="10" fill="#ffb73d" />
      <path d="M56 71v18M47 80h18" stroke="#fff0c2" strokeWidth="3" />
      <path d="M41 58l3 34" stroke="#fff" strokeWidth="5" opacity=".6" />
    </>
  ),
  moeda: (
    <>
      <circle cx="60" cy="65" r="48" fill="#d08a10" />
      <circle cx="60" cy="58" r="48" fill="#ffc02e" />
      <circle cx="60" cy="58" r="37" fill="#ffd86f" />
      <path
        d="M60 32l8 16.5 18 2.6-13 12.7 3 18L60 73.3 44 81.8l3-18L34 51.1l18-2.6z"
        fill="#f0980f"
      />
      <path d="M24 48a38 38 0 0 1 18-25" stroke="#fff" strokeWidth="6" opacity=".85" />
    </>
  ),
  cofrinho: (
    <>
      <path d="M32 90h16v18q0 4-4 4h-8q-4 0-4-4zM72 90h16v18q0 4-4 4h-8q-4 0-4-4z" fill="#dc4f8a" />
      <path d="M16 62q-12 2-10-9" stroke="#dc4f8a" strokeWidth="6" />
      <path d="M72 36q2-20 20-20 2 16-6 26z" fill="#dc4f8a" />
      <ellipse cx="58" cy="68" rx="46" ry="36" fill="#ff7fb2" />
      <path d="M12 72q4 32 46 32t46-32q-14 16-46 16T12 72z" fill="#ee5f9a" />
      <rect x="90" y="56" width="24" height="24" rx="10" fill="#ffa9cb" />
      <circle cx="98" cy="68" r="2.8" fill="#a62c62" />
      <circle cx="107" cy="68" r="2.8" fill="#a62c62" />
      <circle cx="80" cy="56" r="5.5" fill="#0f1a33" />
      <circle cx="82" cy="54" r="2" fill="#fff" />
      <ellipse cx="74" cy="72" rx="6" ry="4" fill="#ff4f8f" opacity=".5" />
      <rect x="38" y="36" width="28" height="7" rx="3.5" fill="#8c2453" />
      <path d="M22 60q3-11 12-16" stroke="#ffd0e2" strokeWidth="6" />
    </>
  ),
  pote: (
    <>
      <path d="M28 32h64q12 6 12 20v46q0 12-12 12H28q-12 0-12-12V52q0-14 12-20z" fill="#cfe6fb" />
      <path d="M28 40h64q6 5 6 14v42q0 8-8 8H30q-8 0-8-8V54q0-9 6-14z" fill="#eef7ff" />
      <rect x="22" y="12" width="76" height="20" rx="7" fill="#ffb02e" />
      <path d="M22 24h76v2q0 6-6 6H28q-6 0-6-6z" fill="#dd8a12" />
      <path d="M32 54v38" stroke="#fff" strokeWidth="8" />
    </>
  ),
  cesta: (
    <>
      <path d="M26 54C26 4 94 4 94 54" stroke="#a5662a" strokeWidth="9" />
      <path d="M14 56h92l-9 44q-2 12-14 12H37q-12 0-14-12z" fill="#e6a052" />
      <path d="M82 56h24l-9 44q-2 12-14 12H70q12-26 12-56z" fill="#cd8536" />
      <path d="M20 76h80M24 94h72" stroke="#a5662a" strokeWidth="5" opacity=".55" />
      <path d="M42 62l5 46M60 62v46M78 62l-5 46" stroke="#a5662a" strokeWidth="5" opacity=".55" />
      <rect x="8" y="46" width="104" height="16" rx="8" fill="#f3bd78" />
    </>
  ),
  carteira: (
    <>
      <path d="M22 40l48-26q8-4 12 4l10 22z" fill="#4cb857" />
      <path d="M30 40l42-20q6-3 9 3l8 17z" fill="#8fdc98" />
      <rect x="8" y="34" width="96" height="74" rx="14" fill="#2f6bea" />
      <path d="M8 86h96v8q0 14-14 14H22q-14 0-14-14z" fill="#1c4cb8" />
      <path d="M20 46h72" stroke="#8db4ff" strokeWidth="4" strokeDasharray="8 8" />
      <path d="M78 58h28q8 0 8 8v12q0 8-8 8H78q-14 0-14-14t14-14z" fill="#173f9c" />
      <circle cx="80" cy="72" r="7" fill="#ffc928" />
    </>
  ),
} as const satisfies Record<string, ReactNode>

export type FaiscaFinArtName = keyof typeof ART
export const ehFaiscaFinArt = (nome: string): nome is FaiscaFinArtName => Object.hasOwn(ART, nome)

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
