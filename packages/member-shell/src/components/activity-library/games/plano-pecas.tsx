'use client'
import { type EtapaDoPlano, NOMES_DO_PLANO } from '@sistemazero/core/activity-games'
import { ArrowRight, Package } from 'lucide-react'
import { FaiscaFinArt } from './faisca-fin-art'

type Peca = EtapaDoPlano['scene'][number]
const extras = {
  ingresso: (
    <g transform="rotate(-14 60 60)">
      <path d="M12 27h96v21a12 12 0 0 0 0 24v21H12V72a12 12 0 0 0 0-24Z" fill="#ffc02e" />
      <path d="M79 27v66" strokeDasharray="4 7" />
      <path d="m49 39 6 14 15 2-11 10 3 14-13-7-13 7 3-14-11-10 15-2Z" fill="#fff3c4" />
    </g>
  ),
  cartao: (
    <g>
      <g transform="rotate(-12 60 60)">
        <rect x="9" y="25" width="102" height="71" rx="10" fill="#1b5cf3" />
        <path d="M10 42h100v11H10z" fill="#173a85" />
        <rect x="21" y="63" width="20" height="16" rx="4" fill="#ffc02e" />
        <path d="M51 77h15m8 0h18" stroke="white" />
      </g>
    </g>
  ),
  dia: (
    <g>
      <rect x="16" y="22" width="88" height="84" rx="12" fill="white" />
      <path d="M16 46V33q0-11 11-11h66q11 0 11 11v13Z" fill="#f368a6" />
      <path d="M37 13v19m46-19v19M36 72l14 13 30-25" strokeWidth="7" />
    </g>
  ),
  relogio: (
    <g>
      <circle cx="60" cy="61" r="48" fill="#f368a6" />
      <circle cx="60" cy="61" r="38" fill="white" />
      <path d="M60 34v27l17 10" strokeWidth="6" />
      <circle cx="60" cy="61" r="5" fill="#ffc02e" />
    </g>
  ),
  governo: (
    <g>
      <path d="M13 42 60 12l47 30v5H13zM14 92h92v12H14z" fill="#6e9bff" />
      <path d="M22 47h13v45H22zM53 47h14v45H53zM85 47h13v45H85z" fill="white" />
      <circle cx="60" cy="33" r="7" fill="#ffc02e" />
    </g>
  ),
  acao: (
    <g>
      <rect x="17" y="14" width="85" height="94" rx="10" fill="#fff3c4" />
      <circle cx="59" cy="51" r="24" fill="#ffc02e" />
      <path d="M59 51V27a24 24 0 0 1 24 24z" fill="#f368a6" />
      <path d="M39 87h42" />
    </g>
  ),
  emprestimo: (
    <g>
      <path d="M24 12h52l19 18v76H24z" fill="white" />
      <path d="M76 13v19h18M40 44h38M40 58h23" />
      <circle cx="80" cy="82" r="17" fill="#ffc02e" />
      <path d="M73 82l5 5 9-10" />
    </g>
  ),
  bolsa: (
    <g>
      <rect x="19" y="39" width="82" height="64" rx="5" fill="#ffd66b" />
      <path d="M62 64h25v39H62z" fill="#1b5cf3" />
      <path d="M30 64h21v22H30z" fill="white" />
      <path
        d="M22 20h76l12 24q-8 20-20 4-10 15-20 0-10 15-20 0-10 15-20 0-12 16-20-4z"
        fill="white"
      />
      <path
        d="M22 20h15l-7 28q-12 16-20-4zM53 20h14l3 28q-10 15-20 0zM83 20h15l12 24q-8 20-20 4z"
        fill="#e64b40"
      />
    </g>
  ),
  lia: (
    <g>
      <path d="M24 98Q26 76 60 74T96 98V109H24Z" fill="#f368a6" />
      <circle cx="30" cy="34" r="19" fill="#603a2c" />
      <circle cx="90" cy="34" r="19" fill="#603a2c" />
      <circle cx="60" cy="46" r="36" fill="#603a2c" />
      <path d="M31 43Q41 45 53 28Q65 45 89 43V55a29 29 0 0 1-58 0Z" fill="#c98254" />
      <path d="M46 53v4m28-4v4M53 66q7 6 14 0" />
      <path d="M36 22 22 11v22zm0 0 16-11v22z" fill="#ffc02e" />
    </g>
  ),
  protegida: (
    <g>
      <path d="M12 110 25 78Q8 61 24 33Q35 8 60 8T96 33Q112 61 95 78L108 110Z" fill="#ffc02e" />
      <circle cx="60" cy="49" r="33" fill="#603a2c" />
      <path d="M31 43Q41 45 53 28Q65 45 89 43V55a29 29 0 0 1-58 0Z" fill="#c98254" />
      <path d="M46 53v4m28-4v4M53 66q7 6 14 0M60 84v26" />
      <path d="M15 12 8 26M114 19l-7 14M9 49 4 59M115 65l-6 13" stroke="#1b5cf3" />
    </g>
  ),
  leo: (
    <g>
      <path d="M24 98Q26 76 60 74T96 98V109H24Z" fill="#6e9bff" />
      <circle cx="60" cy="49" r="33" fill="#814528" />
      <path d="M31 43Q41 45 53 28Q65 45 89 43V55a29 29 0 0 1-58 0Z" fill="#ffce97" />
      <path d="M46 53v4m28-4v4M53 66q7 6 14 0" />
      <path d="M25 33Q24 8 60 8T95 33H25Z" fill="#1b5cf3" />
      <path d="M55 33h52" strokeWidth="7" />
    </g>
  ),
  conta: (
    <g>
      <rect x="23" y="10" width="74" height="100" rx="12" fill="#1b5cf3" />
      <rect x="30" y="21" width="60" height="69" rx="6" fill="white" />
      <path d="M54 99h12" stroke="#fff" />
      <circle cx="60" cy="55" r="22" fill="#ffc02e" />
      <path
        d="m60 41 4 9 11 1-8 6 2 11-9-6-9 6 2-11-8-6 11-1Z"
        fill="#fff3c4"
        stroke="#b55a00"
        strokeWidth="2"
      />
    </g>
  ),
}
export function FiguraPlano({ icon, size = 52 }: { icon: Peca['icon']; size?: number }) {
  const prop = { width: size, height: size }
  if (icon === 'bau') return <Package {...prop} color="#714513" fill="#ffc02e" aria-hidden />
  if (icon in extras)
    return (
      <svg
        {...prop}
        viewBox="0 0 120 120"
        stroke="#0f1a33"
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
        name={icon as Exclude<Peca['icon'], keyof typeof extras | 'bau'>}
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
          <span className="sr-only">{value === 1 ? ' moeda' : ' moedas'}</span>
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
