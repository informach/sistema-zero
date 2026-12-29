'use client'

import type { DesenhoDaPergunta } from '@sistemazero/core/activity-games'
import { ArrowRight, X } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { SaquinhoArte } from '../faisca-arte'
import { Dots, FAISCA_DAY_STYLE, FaiscaAlgarismos } from '../faisca-game-kit'
import { BALOO, COR } from './m1-pecas'
import { FiguraPergunta } from './pergunta-arte'
import type { ExploradorGameProps } from './tipos'

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/** Um cubinho visto de frente, com a luz em cima. */
const Cubinho = ({ x, y, cor }: Readonly<{ x: number; y: number; cor: string }>) => (
  <g>
    <rect x={x} y={y} width="15" height="15" rx="3" fill={cor} />
    <path d={`M${x + 3} ${y + 4}h9`} stroke="#fff" strokeWidth="2.4" opacity=".55" />
  </g>
)
/** A barra de dez cubinhos colados e os soltos, em duas colunas de no máximo cinco. */
function Dezena({ barras, soltos, alto }: { barras: number; soltos: number; alto: number }) {
  const inicio = barras * 24 + (barras ? 10 : 0)
  const largura = Math.max(inicio + (soltos ? (soltos > 5 ? 40 : 20) : 0), 20)
  return (
    <svg viewBox={`0 0 ${largura} 170`} style={{ height: alto, width: 'auto' }} aria-hidden="true">
      {Array.from({ length: barras }, (_, b) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: barras iguais
        <g key={b}>
          <rect x={b * 24} y={2} width="19" height="166" rx="5" fill="#1c55c4" />
          {Array.from({ length: 10 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: cubinhos iguais
            <Cubinho key={i} x={b * 24 + 2} y={5 + i * 16.2} cor="#4f8df5" />
          ))}
        </g>
      ))}
      {Array.from({ length: soltos }, (_, i) => (
        <Cubinho
          // biome-ignore lint/suspicious/noArrayIndexKey: cubinhos iguais
          key={i}
          x={inicio + Math.floor(i / 5) * 20}
          y={150 - (i % 5) * 20}
          cor="#ff8a3d"
        />
      ))}
    </svg>
  )
}

function Calendario({ dias, comeca, hoje }: { dias: number; comeca: number; hoje: number }) {
  return (
    <div
      className="overflow-hidden rounded-2xl bg-white"
      style={{ boxShadow: `0 0 0 3px ${COR.borda}`, width: 336 }}
      aria-hidden="true"
    >
      <div className="grid grid-cols-7">
        {FAISCA_DAY_STYLE.map((dia) => (
          <span
            key={dia.short}
            className="py-1 text-center font-black text-white text-xs"
            style={{ background: dia.color }}
          >
            {dia.short}
          </span>
        ))}
        {Array.from({ length: comeca }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: casas vazias antes do dia 1
          <span key={`v${i}`} />
        ))}
        {Array.from({ length: dias }, (_, i) => {
          const dia = i + 1
          return (
            <span
              key={dia}
              className="m-0.5 flex h-7 items-center justify-center rounded-lg text-lg"
              style={{
                ...BALOO,
                background: dia === hoje ? COR.amarelo : COR.fundo,
                color: COR.tinta,
              }}
            >
              {dia}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function Onibus({ numero, pessoas, alto }: { numero: number; pessoas: number; alto: number }) {
  return (
    <svg
      viewBox="0 0 170 120"
      style={{ height: alto, width: 'auto', maxWidth: '100%' }}
      fill="none"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M6 28q0-14 14-14h126q18 0 18 22v62H6Z" fill="#ffc928" />
      <path d="M6 80h158v18H6z" fill="#eda91c" />
      {[0, 1, 2].map((janela) => (
        <g key={janela}>
          <rect x={14 + janela * 34} y="28" width="29" height="32" rx="6" fill="#bfe3ff" />
          {[0, 1].map((lugar) =>
            pessoas > janela * 2 + lugar ? (
              <g key={lugar}>
                <circle
                  cx={21.5 + janela * 34 + lugar * 14}
                  cy="50"
                  r="6.5"
                  fill={lugar ? '#c98254' : '#f0b88a'}
                />
                <path
                  d={`M${15 + janela * 34 + lugar * 14} 49a6.5 6.5 0 0 1 13 0q-6-3-13 0Z`}
                  fill={lugar ? '#2f221c' : '#7a4327'}
                />
              </g>
            ) : null,
          )}
        </g>
      ))}
      <circle cx="140" cy="46" r="21" fill="#fff" stroke="#2f7df6" strokeWidth="5" />
      <text
        x="140"
        y="57"
        textAnchor="middle"
        fontSize="32"
        fill={COR.tinta}
        style={{ fontFamily: BALOO.fontFamily, fontWeight: 800 }}
      >
        {numero}
      </text>
      <circle cx="42" cy="100" r="15" fill="#24345c" />
      <circle cx="42" cy="100" r="6" fill="#c3d0e4" />
      <circle cx="126" cy="100" r="15" fill="#24345c" />
      <circle cx="126" cy="100" r="6" fill="#c3d0e4" />
    </svg>
  )
}

/** O relógio de ponteiros: o pequeno mostra a hora e o grande, os minutos. */
function Relogio({ hora, minuto, lado }: { hora: number; minuto: number; lado: number }) {
  const ponta = (graus: number, raio: number) => {
    const t = ((graus - 90) * Math.PI) / 180
    return [60 + Math.cos(t) * raio, 60 + Math.sin(t) * raio] as const
  }
  const [hx, hy] = ponta(((hora % 12) + minuto / 60) * 30, 25)
  const [mx, my] = ponta(minuto * 6, 36)
  return (
    <svg width={lado} height={lado} viewBox="0 0 120 120" strokeLinecap="round" aria-hidden="true">
      <circle cx="60" cy="60" r="57" fill="#2f7df6" />
      <circle cx="60" cy="60" r="49" fill="#fff" />
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = ponta((i + 1) * 30, 41)
        return (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: os doze números, sempre na mesma ordem
            key={i}
            x={x}
            y={y + 5}
            textAnchor="middle"
            fontSize="14"
            fill={COR.tinta}
            style={{ fontFamily: BALOO.fontFamily, fontWeight: 800 }}
          >
            {i + 1}
          </text>
        )
      })}
      <path d={`M60 60 ${mx} ${my}`} stroke="#2f7df6" strokeWidth="5" />
      <path d={`M60 60 ${hx} ${hy}`} stroke="#f9669f" strokeWidth="8" />
      <circle cx="60" cy="60" r="5" fill={COR.tinta} />
    </svg>
  )
}

/** Quantas figuras por fileira, para o grupo ficar compacto. */
const fileiras = (total: number) => (total <= 4 ? total : Math.ceil(total / 2))

function Desenho({
  d,
  carta,
  sozinho,
}: Readonly<{ d: DesenhoDaPergunta; carta: boolean; sozinho?: boolean }>) {
  switch (d.tipo) {
    case 'figuras': {
      const todas = d.itens.flatMap(({ figura, quantas }) =>
        Array.from({ length: quantas ?? 1 }, () => figura),
      )
      const base = carta ? 104 : sozinho ? 176 : 132
      const lado = d.saquinho
        ? todas.length > 4
          ? 32
          : 38
        : todas.length === 1
          ? base
          : Math.min(base, 250 / fileiras(todas.length))
      const grupo = (
        <span
          className="flex flex-wrap items-center justify-center gap-1"
          style={{ maxWidth: (lado + 4) * (d.saquinho ? 3 : fileiras(todas.length)) }}
        >
          {todas.map((figura, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: figuras iguais, sem identidade própria
            <FiguraPergunta key={i} nome={figura} lado={lado} />
          ))}
        </span>
      )
      if (d.selo)
        return (
          <span className="relative inline-flex">
            {grupo}
            <b
              className="absolute -right-3 -bottom-2 flex size-14 items-center justify-center rounded-full border-4 border-white text-white"
              style={{
                ...BALOO,
                fontSize: 34,
                background: d.selo === 'nunca' ? '#e5484d' : '#8b5cf6',
              }}
              aria-hidden="true"
            >
              {d.selo === 'nunca' ? <X className="size-9" strokeWidth={5} /> : '?'}
            </b>
          </span>
        )
      if (!d.saquinho) return grupo
      return (
        <span className="relative inline-flex" style={{ width: 172, height: 165 }}>
          <SaquinhoArte className="absolute inset-0 size-full" />
          <span className="absolute inset-x-0 bottom-3 flex h-[104px] items-center justify-center">
            {grupo}
          </span>
        </span>
      )
    }
    case 'numero':
      return (
        <span className="flex flex-col items-center gap-2" style={{ color: COR.tinta }}>
          <b style={{ ...BALOO, fontSize: carta ? 60 : 84 }}>{d.valor}</b>
          {d.so ? null : d.valor > 10 ? (
            <Dezena barras={Math.floor(d.valor / 10)} soltos={d.valor % 10} alto={84} />
          ) : d.valor > 0 ? (
            <FaiscaAlgarismos.Provider value={false}>
              <Dots count={d.valor} className="text-sky-600" />
            </FaiscaAlgarismos.Provider>
          ) : null}
        </span>
      )
    case 'medida':
      return (
        <span className="flex items-center gap-2" aria-hidden="true">
          <FiguraPergunta nome={d.vasilha} lado={132} />
          <span className="grid grid-cols-3 gap-2">
            {Array.from({ length: d.copos }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: copos iguais, sem identidade própria
              <FiguraPergunta key={i} nome="copo" lado={62} />
            ))}
          </span>
        </span>
      )
    case 'grafico':
      return (
        <span
          className="flex items-end gap-4 border-[var(--sz-line,#d6deea)] border-b-4 px-4"
          aria-hidden="true"
        >
          {d.colunas.map(({ figura, quantas }) => (
            <span key={figura} className="flex flex-col items-center gap-1 pb-1">
              {Array.from({ length: quantas }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: votos iguais, sem identidade própria
                <FiguraPergunta key={i} nome={figura} lado={44} />
              ))}
            </span>
          ))}
        </span>
      )
    case 'dezena':
      return <Dezena barras={d.barras} soltos={d.soltos} alto={carta ? 128 : 200} />
    case 'calendario':
      return <Calendario {...d} />
    case 'relogio':
      return <Relogio hora={d.hora} minuto={d.minuto} lado={carta ? 140 : 190} />
    case 'mes':
      return (
        <span
          className="flex flex-col items-center overflow-hidden rounded-2xl bg-white"
          style={{ boxShadow: `0 0 0 3px ${COR.borda}`, width: 130 }}
          aria-hidden="true"
        >
          <span
            className="w-full py-1.5 text-center font-black text-white text-lg"
            style={{ background: '#f9669f' }}
          >
            {MESES[d.numero - 1]}
          </span>
          <b className="py-3" style={{ ...BALOO, fontSize: 56, color: COR.tinta }}>
            {d.numero}
          </b>
        </span>
      )
    case 'onibus':
      return <Onibus numero={d.numero} pessoas={d.pessoas} alto={carta ? 110 : 170} />
  }
}

/** Só o desenho da pergunta: o quadro grande, com as setas e o espaço do que falta. */
function CenaDaPergunta({
  cena,
}: Readonly<{ cena: ExploradorGameProps<'pergunta'>['config']['cena'] }>) {
  const quadros: ReactNode[] = cena.quadros.map((d, i) => (
    <Desenho
      // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos quadros é a da história
      key={i}
      d={d}
      carta={cena.quadros.length > 3}
      sozinho={cena.quadros.length === 1 && !cena.falta}
    />
  ))
  if (cena.falta)
    quadros.push(
      <span
        key="falta"
        className="flex size-24 shrink-0 items-center justify-center rounded-3xl border-4 border-[var(--sz-card-step,#b9c6d9)] border-dashed text-[var(--sz-ink-muted,#46536e)]"
        style={{ ...BALOO, fontSize: 60 }}
        aria-hidden="true"
      >
        ?
      </span>,
    )
  return (
    <div className="flex min-h-40 flex-wrap items-center justify-center gap-3" data-cena="">
      {quadros.map((quadro, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos quadros é a da história
        <span key={i} className="flex items-center gap-3">
          {i > 0 && cena.setas ? (
            <ArrowRight
              className="size-9 text-[var(--sz-action,#1b5cf3)]"
              strokeWidth={4}
              aria-hidden="true"
            />
          ) : null}
          {quadro}
        </span>
      ))}
    </div>
  )
}

/**
 * Faísca · a pergunta com três cartas: o desenho grande em cima e três cartas desenhadas embaixo,
 * cada uma com legenda e seu próprio botão de áudio.
 */
export function Pergunta({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
}: ExploradorGameProps<'pergunta'>) {
  const [ouvida, setOuvida] = useState<number | null>(null)
  return (
    <div className="flex flex-col items-center gap-5">
      <CenaDaPergunta cena={config.cena} />
      {mode === 'still' ? null : (
        <div className="grid w-full grid-cols-3 gap-3" role="group" aria-label="Cartas">
          {config.cartas.map(({ fala, desenho }, i) => {
            const escolhida = play.carta === i
            return (
              <div
                key={fala}
                className="fg-carta-historia relative flex min-w-0 flex-col items-center gap-2"
              >
                <button
                  type="button"
                  aria-pressed={escolhida}
                  aria-label={fala}
                  disabled={disabled}
                  onClick={() => (onDecide ?? onPlay)({ ...play, carta: i })}
                  className={cn(
                    'fg-card flex min-h-40 w-full min-w-0 items-center justify-center rounded-3xl border-4 bg-white p-2 shadow-[0_5px_0_var(--sz-card-step,#b9c6d9)] transition',
                    escolhida || ouvida === i
                      ? 'border-[var(--sz-action,#1b5cf3)] bg-[var(--kz-acao-suave,#e1ebff)]'
                      : 'border-[var(--sz-line,#d6deea)]',
                    escolhida && marks.has(`carta-${i}`) && 'fg-wrong border-rose-400',
                  )}
                >
                  <span className="fg-desenho-historia contents">
                    <Desenho d={desenho} carta />
                  </span>
                  <span className="fg-legenda-historia hidden">{fala}</span>
                </button>
                <span onClickCapture={() => setOuvida(i)}>
                  <ZappyOuvirButton
                    textos={[fala]}
                    rotulo={`Ouvir a carta: ${fala}`}
                    compacto
                    className="size-14"
                  />
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
