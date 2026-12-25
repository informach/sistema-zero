'use client'
import { type EtapaDoPlano, NOMES_DO_PLANO } from '@sistemazero/core/activity-games'
import { ArrowRight } from 'lucide-react'
import { FaiscaFinArt } from './faisca-fin-art'

type Peca = EtapaDoPlano['scene'][number]
const extras = {
  bau: (
    <g>
      <path d="M10 52h100v46q0 10-10 10H20q-10 0-10-10Z" fill="#c47a31" />
      <path d="M10 52V40q0-26 26-26h48q26 0 26 26v12Z" fill="#e6a052" />
      <path d="M10 48h100v12H10z" fill="#8a5a2b" />
      <path d="M24 16h12v92H24zM84 16h12v92H84z" fill="#ffc928" />
      <rect x="48" y="44" width="24" height="28" rx="6" fill="#ffc928" />
      <circle cx="60" cy="55" r="4" fill="#8a5a1c" />
      <path d="M60 57v7" stroke="#8a5a1c" />
    </g>
  ),
  /** A volta para casa. O carrinho é só brinquedo. */
  onibus: (
    <g>
      <path d="M8 34q0-14 14-14h78q12 0 12 14v56H8Z" fill="#ffc928" />
      <path d="M8 74h104v16H8z" fill="#eda91c" />
      <path d="M8 74h104" stroke="#fff3c4" strokeWidth="5" />
      <rect x="16" y="32" width="22" height="26" rx="5" fill="#bfe3ff" />
      <rect x="44" y="32" width="22" height="26" rx="5" fill="#bfe3ff" />
      <rect x="73" y="32" width="26" height="50" rx="5" fill="#e6f1ff" />
      <path d="M86 32v50" stroke="#8aa0c2" />
      <circle cx="33" cy="92" r="14" fill="#24345c" />
      <circle cx="33" cy="92" r="6" fill="#c3d0e4" />
      <circle cx="86" cy="92" r="14" fill="#24345c" />
      <circle cx="86" cy="92" r="6" fill="#c3d0e4" />
    </g>
  ),
  /** A entrega: a moto com a caixa atrás. */
  moto: (
    <g>
      <rect x="6" y="18" width="46" height="42" rx="7" fill="#dcae6e" />
      <path d="M6 32h46" stroke="#a9763a" />
      <path d="M22 18h14v18H22z" fill="#f3d58a" />
      <path d="M14 66h50q10 0 14-10l4-12h10l10 34" stroke="#ef4444" strokeWidth="13" />
      <path d="M80 40V26h16" stroke="#24345c" strokeWidth="8" />
      <path d="M34 64h32q-2 12-14 12H34Z" fill="#24345c" />
      <circle cx="28" cy="92" r="18" fill="#24345c" />
      <circle cx="28" cy="92" r="8" fill="#c3d0e4" />
      <circle cx="98" cy="92" r="18" fill="#24345c" />
      <circle cx="98" cy="92" r="8" fill="#c3d0e4" />
      <path d="M46 92h34" stroke="#8aa0c2" strokeWidth="8" />
      <circle cx="96" cy="48" r="6" fill="#ffc928" />
    </g>
  ),
  ingresso: (
    <g transform="rotate(-14 60 60)">
      <path d="M8 27h104v20a13 13 0 0 0 0 26v20H8V73a13 13 0 0 0 0-26Z" fill="#ffb02e" />
      <path d="M84 27h28v20a13 13 0 0 0 0 26v20H84Z" fill="#ef8112" />
      <path d="M84 31v58" stroke="#fff3c4" strokeDasharray="4 9" />
      <path d="m48 37 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="#fff3c4" />
    </g>
  ),
  cartao: (
    <g transform="rotate(-12 60 60)">
      <rect x="7" y="25" width="106" height="72" rx="12" fill="#2f7df6" />
      <path d="M7 78h106v7q0 12-12 12H19q-12 0-12-12Z" fill="#1c55c4" />
      <path d="M7 40h106v13H7z" fill="#173a85" />
      <rect x="19" y="61" width="22" height="17" rx="5" fill="#ffc928" />
      <path d="M52 72h15m9 0h18" stroke="#cfe0ff" strokeWidth="6" />
    </g>
  ),
  dia: (
    <g>
      <rect x="12" y="20" width="96" height="90" rx="16" fill="#d3deee" />
      <path d="M12 46h96v44q0 16-16 16H28q-16 0-16-16Z" fill="#f1f6fd" />
      <path d="M12 48V34q0-14 14-14h68q14 0 14 14v14Z" fill="#f9669f" />
      <path d="M36 10v20m48-20v20" stroke="#8b2c5a" strokeWidth="8" />
      <path d="M38 76l15 14 30-28" stroke="#37b36c" strokeWidth="10" />
    </g>
  ),
  relogio: (
    <g>
      <path d="M28 100l-8 12m72-12 8 12" stroke="#b83a72" strokeWidth="8" />
      <circle cx="26" cy="22" r="14" fill="#ffc928" />
      <circle cx="94" cy="22" r="14" fill="#ffc928" />
      <circle cx="60" cy="62" r="50" fill="#f9669f" />
      <circle cx="60" cy="62" r="39" fill="#fff" />
      <path d="M60 30v5M60 89v5M28 62h5M87 62h5" stroke="#9aa9c2" strokeWidth="5" />
      <path d="M60 38v24l16 10" stroke="#24345c" strokeWidth="7" />
      <circle cx="60" cy="62" r="6" fill="#ffc928" />
    </g>
  ),
  governo: (
    <g>
      <path d="M22 48h76v44H22z" fill="#c9ddfb" />
      <path d="M20 48h15v44H20zM52 48h16v44H52zM85 48h15v44H85z" fill="#fff" />
      <path d="M29 48h6v44h-6zM61 48h7v44h-7zM94 48h6v44h-6z" fill="#dce8f8" />
      <path d="M8 44 60 8l52 36q2 6-5 6H13q-7 0-5-6Z" fill="#4f8df5" />
      <path d="M60 8l52 36q2 6-5 6H60Z" fill="#3672dd" />
      <rect x="10" y="92" width="100" height="16" rx="5" fill="#4f8df5" />
      <circle cx="60" cy="33" r="8" fill="#ffc928" />
    </g>
  ),
  acao: (
    <g>
      <rect x="14" y="10" width="92" height="102" rx="14" fill="#f3d58a" />
      <rect x="14" y="10" width="92" height="96" rx="14" fill="#fff3cf" />
      <circle cx="58" cy="52" r="28" fill="#ffb02e" />
      <path d="M62 48V20a28 28 0 0 1 28 28z" fill="#f9669f" />
      <path d="M36 92h48" stroke="#d9a53a" strokeWidth="7" />
    </g>
  ),
  emprestimo: (
    <g>
      <path d="M20 18q0-10 10-10h46l24 24v70q0 10-10 10H30q-10 0-10-10Z" fill="#dfe8f5" />
      <path d="M76 8l24 24H84q-8 0-8-8Z" fill="#a9bcd8" />
      <path d="M36 46h46M36 62h34M36 78h18" stroke="#8aa0c2" strokeWidth="6" />
      <circle cx="82" cy="86" r="22" fill="#37b36c" />
      <path d="M71 86l8 8 15-16" stroke="#fff" strokeWidth="7" />
    </g>
  ),
  /** A bolsa de valores: o painel do preço que sobe e desce, e a troca da moeda pela ação. */
  bolsa: (
    <g>
      <rect x="10" y="8" width="100" height="66" rx="12" fill="#24345c" />
      <rect x="17" y="15" width="86" height="52" rx="7" fill="#e6f1ff" />
      <path d="M26 56 44 36l14 12 18-24" stroke="#37b36c" strokeWidth="7" />
      <path d="M66 22h12v12" stroke="#37b36c" strokeWidth="7" />
      <path d="M84 30v22m-8-8 8 9 8-9" stroke="#ef4444" strokeWidth="7" />
      <circle cx="28" cy="96" r="17" fill="#e89a14" />
      <circle cx="28" cy="94" r="16" fill="#ffc02e" />
      <path d="m28 84 3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#fff3c4" />
      <path d="M50 88h20m-6-6 7 6-7 6M70 104H50m6-6-7 6 7 6" stroke="#5b7bb5" strokeWidth="5" />
      <rect x="78" y="78" width="32" height="36" rx="6" fill="#fff3cf" />
      <circle cx="94" cy="93" r="10" fill="#ffb02e" />
      <path d="M95 92V82a10 10 0 0 1 10 10z" fill="#f9669f" />
      <path d="M86 108h16" stroke="#d9a53a" />
    </g>
  ),
  /** A loja e a barraca da feira. */
  loja: (
    <g>
      <path d="M16 40h88v64q0 6-6 6H22q-6 0-6-6Z" fill="#ffd66b" />
      <path d="M64 64h26v46H64z" fill="#2f6bea" />
      <circle cx="84" cy="88" r="3" fill="#ffc928" />
      <rect x="26" y="64" width="28" height="24" rx="4" fill="#bfe3ff" />
      <path d="M31 80l10-11" stroke="#fff" />
      <path
        d="M20 14h80l14 30v6q-9 14-22 0-10 14-21 0-11 14-22 0-11 14-21 0-13 14-22 0v-6Z"
        fill="#fff6e6"
      />
      <path
        d="M20 14h16l-8 36q-13 14-22 0v-6ZM52 14h16l3 36q-11 14-22 0ZM84 14h16l14 30v6q-9 14-22 0Z"
        fill="#ef4444"
      />
    </g>
  ),
  lia: (
    <g>
      <path d="M20 112Q20 82 60 80T100 112Z" fill="#f9669f" />
      <path d="M50 72h20v12q-10 8-20 0Z" fill="#b06f45" />
      <circle cx="24" cy="34" r="19" fill="#5a3527" />
      <circle cx="96" cy="34" r="19" fill="#5a3527" />
      <circle cx="60" cy="46" r="37" fill="#5a3527" />
      <circle cx="60" cy="52" r="29" fill="#c98254" />
      <path d="M29 50Q28 18 60 16T91 50Q78 44 70 30 54 46 29 50Z" fill="#5a3527" />
      <circle cx="49" cy="55" r="4.5" fill="#0f1a33" />
      <circle cx="71" cy="55" r="4.5" fill="#0f1a33" />
      <ellipse cx="41" cy="64" rx="5" ry="3" fill="#ef6a6a" opacity=".5" />
      <ellipse cx="79" cy="64" rx="5" ry="3" fill="#ef6a6a" opacity=".5" />
      <path d="M53 65q7 7 14 0" stroke="#5c2316" />
      <path d="M30 20 14 9v22zm0 0 16-11v22z" fill="#ffc928" />
      <circle cx="30" cy="20" r="5" fill="#ef9a12" />
    </g>
  ),
  protegida: (
    <g>
      <path d="M10 112 22 82Q6 62 20 34 32 6 60 6T100 34Q114 62 98 82L110 112Z" fill="#ffcf3f" />
      <path d="M60 6Q88 6 100 34 114 62 98 82L110 112H60Z" fill="#f2b526" />
      <circle cx="60" cy="50" r="34" fill="#5a3527" />
      <circle cx="60" cy="54" r="28" fill="#c98254" />
      <path d="M31 50Q32 22 60 22T89 50Q78 44 70 32 54 46 31 50Z" fill="#5a3527" />
      <circle cx="49" cy="56" r="4.5" fill="#0f1a33" />
      <circle cx="71" cy="56" r="4.5" fill="#0f1a33" />
      <path d="M53 66q7 7 14 0" stroke="#5c2316" />
      <path d="M60 90v22" stroke="#c98a0c" />
      <path d="M13 12 7 25M114 14l-6 13M7 50 3 60M117 62l-5 12" stroke="#38a3f5" strokeWidth="6" />
    </g>
  ),
  leo: (
    <g>
      <path d="M20 112Q20 82 60 80T100 112Z" fill="#4f8df5" />
      <path d="M50 72h20v12q-10 8-20 0Z" fill="#e8ad75" />
      <circle cx="60" cy="48" r="35" fill="#7a4327" />
      <circle cx="60" cy="54" r="29" fill="#ffd0a0" />
      <circle cx="49" cy="56" r="4.5" fill="#0f1a33" />
      <circle cx="71" cy="56" r="4.5" fill="#0f1a33" />
      <ellipse cx="41" cy="65" rx="5" ry="3" fill="#fb7185" opacity=".55" />
      <ellipse cx="79" cy="65" rx="5" ry="3" fill="#fb7185" opacity=".55" />
      <path d="M53 66q7 7 14 0" stroke="#8c3a22" />
      <path d="M24 38Q24 6 60 6T96 38Z" fill="#2f6bea" />
      <path d="M52 34h54q6 0 6 5t-6 5H52Z" fill="#1c4cb8" />
      <circle cx="60" cy="8" r="5" fill="#ffc928" />
    </g>
  ),
  chuva: (
    <g>
      <path d="M36 84l-8 18m33-18-8 18m33-18-8 18" stroke="#38a3f5" strokeWidth={8} />
      <path d="M30 78C-2 78 0 38 27 36 38 2 80 8 86 37 121 34 119 78 91 78Z" fill="#c3d5ec" />
      <path d="M86 37c35-3 33 41 5 41H50q38-6 36-41Z" fill="#a6bfdf" />
      <path d="M36 40q6-16 20-18" stroke="#fff" strokeWidth={6} opacity={0.8} />
    </g>
  ),
  /** Duas maçãs num saquinho só: quem leva, leva as duas. */
  saquinho: (
    <g>
      {[34, 74].map((x) => (
        <g key={x} transform={`translate(${x - 26} 2) scale(.46)`}>
          <path d="M60 34q0-16 7-24" stroke="#7a4a21" strokeWidth="9" />
          <path d="M67 24q10-19 34-14-7 21-34 14z" fill="#4cb857" />
          <path
            d="M60 36q-19-14-36 0-19 19-5 48 15 29 31 26 10-3 20 0 16 3 31-26 14-29-5-48-17-14-36 0z"
            fill="#ef4444"
          />
          <ellipse cx="33" cy="56" rx="7" ry="12" fill="#ff9d95" transform="rotate(20 33 56)" />
        </g>
      ))}
      <path
        d="M14 42l8-7 9 7 9-7 10 7 10-7 10 7 10-7 9 7 9-7 8 7-6 64q-1 8-9 8H29q-8 0-9-8Z"
        fill="#dcae6e"
      />
      <path d="M16 58l88 0-5 48q-1 8-9 8H29q-8 0-9-8Z" fill="#cf9b57" />
    </g>
  ),
  sim: (
    <g>
      <circle cx="60" cy="60" r="50" fill="#37b36c" />
      <path d="M36 62l17 17 32-36" stroke="#fff" strokeWidth="13" />
    </g>
  ),
  nao: (
    <g>
      <circle cx="60" cy="60" r="50" fill="#ef4444" />
      <path d="M42 42l36 36M78 42 42 78" stroke="#fff" strokeWidth="13" />
    </g>
  ),
  ninguem: (
    <g>
      <circle cx="60" cy="60" r="46" fill="#f1f6fd" stroke="#8aa0c2" strokeDasharray="12 12" />
      <path d="M42 60h36" stroke="#8aa0c2" strokeWidth="11" />
    </g>
  ),
  conta: (
    <g>
      <rect x="22" y="6" width="76" height="108" rx="15" fill="#24345c" />
      <rect x="29" y="17" width="62" height="78" rx="7" fill="#e6f1ff" />
      <circle cx="60" cy="104" r="4" fill="#8fa3c8" />
      <circle cx="60" cy="58" r="25" fill="#e89a14" />
      <circle cx="60" cy="55" r="25" fill="#ffc02e" />
      <path d="m60 39 5 10 12 2-9 8 3 12-11-6-11 6 3-12-9-8 12-2Z" fill="#fff3c4" />
    </g>
  ),
}
export function FiguraPlano({ icon, size = 52 }: { icon: Peca['icon']; size?: number }) {
  const prop = { width: size, height: size }
  if (icon in extras)
    return (
      <svg
        {...prop}
        viewBox="0 0 120 120"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        strokeWidth={4}
        aria-hidden
      >
        {extras[icon as keyof typeof extras]}
      </svg>
    )
  return (
    <span
      style={{ ['--fp-size' as string]: `${size}px` }}
      className="fp-piece inline-flex shrink-0"
    >
      <FaiscaFinArt
        name={icon as Exclude<Peca['icon'], keyof typeof extras>}
        className="size-full"
      />
    </span>
  )
}
const dots = [1, 2, 3, 4, 5, 6]
export function Preco({ value, day = false }: { value: number; day?: boolean }) {
  return (
    <span className="fp-price">
      {day && 'Dia '}
      <b>{value}</b>
      {!day && (
        <>
          <span className="sr-only">{value === 1 ? ' moedinha' : ' moedinhas'}</span>
          {dots.slice(0, value).map((n) => (
            <i key={n} />
          ))}
        </>
      )}
    </span>
  )
}
export function PecasPlano({
  pieces,
  compact = false,
  horizontal = false,
}: {
  pieces: readonly Peca[]
  compact?: boolean
  horizontal?: boolean
}) {
  return (
    <span className="fp-pieces" data-small={compact}>
      {pieces.map(({ icon, value }, i) => (
        <span key={icon + String(i)}>
          {i === 1 &&
            pieces.length === 2 &&
            ['lia', 'governo'].includes(pieces[0]?.icon ?? '') &&
            value === undefined && <ArrowRight className="size-6" />}
          <span className={horizontal ? 'fp-across' : 'fp-stack'}>
            <FiguraPlano icon={icon} size={compact ? 56 : 72} />
            <span className="sr-only">{NOMES_DO_PLANO[icon]}</span>
            {value !== undefined && <Preco value={value} day={icon === 'dia'} />}
          </span>
        </span>
      ))}
    </span>
  )
}
