'use client'

import {
  CASAS_DO_ANO,
  type CenaDoAno,
  casasNoLugar,
  type QuadroDoAno,
  relogioDigital,
  valorDosBlocos,
} from '@sistemazero/core/activity-games'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { ZappyOuvirButton } from '../../../zappy-ouvir-button'
import { SaquinhoArte } from '../faisca-arte'
import { useFaiscaDrag } from '../faisca-game-kit'
import { ANO_NOME, FiguraDoAno } from './ano-figuras'
import { ANEL_ACESO, BALOO, COR, NUNITO } from './m1-pecas'

/**
 * Os quadros do conteúdo do ano (`aula_exp_ano`), um por material. Cada um recebe a lista de números
 * da jogada e devolve a nova; nenhum conhece a resposta. Tudo em HTML que quebra linha (celular em
 * pé) com alvos de 56 px ou mais; todo arraste tem o par tocar e tocar.
 */

type Tipo = QuadroDoAno['tipo']
export type PropsDoQuadro<T extends Tipo> = Readonly<{
  q: Extract<QuadroDoAno, { tipo: T }>
  v: readonly number[]
  travado: boolean
  parado: boolean
  marks: ReadonlySet<string>
  mudar: (valores: readonly number[]) => void
  dizer: (texto: string) => void
}>

const cartao: CSSProperties = {
  borderRadius: 22,
  background: '#fff',
  boxShadow: `inset 0 0 0 3px ${COR.borda}`,
}
const troca = (v: readonly number[], i: number, novo: number) =>
  v.map((n, j) => (j === i ? novo : n))
export const HEX: Readonly<Record<string, string>> = {
  vermelho: '#ef4444',
  azul: '#3b82f6',
  amarelo: '#facc15',
  verde: '#22c55e',
  roxo: '#8b5cf6',
  laranja: '#fb923c',
}
const PLURAL_DA_COR: Readonly<Record<string, string>> = {
  vermelho: 'vermelhas',
  azul: 'azuis',
  amarelo: 'amarelas',
  verde: 'verdes',
  roxo: 'roxas',
  laranja: 'laranjas',
}

/** O botão pequeno dos quadros. */
export function Botao({
  children,
  label,
  onClick,
  disabled,
  claro = false,
  style,
}: Readonly<{
  children: ReactNode
  label: string
  onClick: () => void
  disabled: boolean
  claro?: boolean
  style?: CSSProperties
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="shrink-0 transition active:translate-y-1 disabled:opacity-45"
      style={{
        ...BALOO,
        minWidth: 60,
        minHeight: 56,
        padding: '0 16px',
        border: 0,
        borderRadius: 18,
        fontSize: 24,
        cursor: 'pointer',
        color: claro ? COR.ilhaEscura : '#fff',
        background: claro ? '#fff' : COR.ilha,
        boxShadow: claro
          ? `inset 0 0 0 3px ${COR.ilhaLinha}, 0 5px 0 ${COR.ilhaLinha}`
          : `0 5px 0 ${COR.ilhaEscura}`,
        ...style,
      }}
    >
      {children}
    </button>
  )
}

/** Menos, o número e mais. */
function Contador({
  nome,
  valor,
  min,
  max,
  disabled,
  onChange,
  mostra = true,
  compacto = false,
}: Readonly<{
  nome: string
  valor: number
  min: number
  max: number
  disabled: boolean
  onChange: (n: number) => void
  mostra?: boolean
  compacto?: boolean
}>) {
  const tamanho = compacto ? { minWidth: 'clamp(42px,14cqw,60px)', padding: '0 4px' } : undefined
  return (
    <div
      role="group"
      aria-label={nome}
      className={compacto ? 'flex items-center gap-1' : 'flex items-center gap-2'}
    >
      <Botao
        label={`Tirar: ${nome}`}
        claro
        style={tamanho}
        disabled={disabled || valor <= min}
        onClick={() => onChange(valor - 1)}
      >
        −
      </Botao>
      {mostra ? (
        <output
          aria-label={`${nome}: ${valor}`}
          style={{
            ...BALOO,
            fontSize: compacto ? 28 : 34,
            minWidth: compacto ? 31 : 46,
            textAlign: 'center',
            color: COR.tinta,
          }}
        >
          {valor}
        </output>
      ) : null}
      <Botao
        label={`Pôr: ${nome}`}
        style={tamanho}
        disabled={disabled || valor >= max}
        onClick={() => onChange(valor + 1)}
      >
        +
      </Botao>
    </div>
  )
}

function Legenda({ children }: Readonly<{ children: ReactNode }>) {
  return <span style={{ ...NUNITO, fontSize: 19, color: COR.cinzaTexto }}>{children}</span>
}

type Item = Readonly<{
  texto?: string
  figura?: Parameters<typeof FiguraDoAno>[0]['nome']
  gira?: number
}>
export const nomeDoItem = (item: Item) =>
  item.texto ?? (item.figura ? `${ANO_NOME[item.figura]}${item.gira ? ', girada' : ''}` : '')
export function DesenhoDoItem({ item, lado = 72 }: Readonly<{ item: Item; lado?: number }>) {
  return (
    <span className="flex flex-col items-center justify-center gap-1">
      {item.figura ? <FiguraDoAno nome={item.figura} lado={lado} gira={item.gira} /> : null}
      {item.texto ? (
        <span style={{ ...BALOO, fontSize: 24, lineHeight: 1.1, color: COR.tinta }}>
          {item.texto}
        </span>
      ) : null}
    </span>
  )
}

// ── Relógio ─────────────────────────────────────────────────────────────────────────────────

function Mostrador({
  minutos,
  acesa,
}: Readonly<{ minutos: number; acesa: 'hora' | 'minuto' | null }>) {
  const ponta = (graus: number, raio: number) => {
    const r = ((graus - 90) * Math.PI) / 180
    return [150 + raio * Math.cos(r), 150 + raio * Math.sin(r)] as const
  }
  const [hx, hy] = ponta((minutos % 720) / 2, 61)
  const [mx, my] = ponta((minutos % 60) * 6, 86)
  return (
    <svg
      viewBox="0 0 300 300"
      className="h-auto w-[12rem] max-w-full sm:w-[17rem]"
      role="img"
      aria-label="Relógio de ponteiros"
    >
      <circle cx="150" cy="150" r="144" fill="#fff" stroke={COR.ilha} strokeWidth="10" />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = ponta(i * 6, i % 5 ? 132 : 126)
        const [x2, y2] = ponta(i * 6, 137)
        return (
          <line
            // biome-ignore lint/suspicious/noArrayIndexKey: os sessenta risquinhos fixos
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={COR.cinzaTexto}
            strokeWidth={i % 5 ? 2 : 4}
          />
        )
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = ponta((i + 1) * 30, 108)
        return (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: os doze números fixos
            key={i}
            x={x}
            y={y + 9}
            textAnchor="middle"
            style={{ ...BALOO, fontSize: 26, fill: COR.tinta }}
          >
            {i + 1}
          </text>
        )
      })}
      <line
        x1="150"
        y1="150"
        x2={hx}
        y2={hy}
        stroke={acesa === 'hora' ? COR.vermelho : COR.tinta}
        strokeWidth="13"
        strokeLinecap="round"
      />
      <line
        x1="150"
        y1="150"
        x2={mx}
        y2={my}
        stroke={acesa === 'minuto' ? COR.vermelho : COR.laranja}
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="150" cy="150" r="10" fill={COR.tinta} />
    </svg>
  )
}
function Digital({ hora, titulo }: Readonly<{ hora: string; titulo: string }>) {
  return (
    <div className="flex flex-col items-center gap-1">
      <Legenda>{titulo}</Legenda>
      <output
        aria-label={`${titulo}: ${hora}`}
        style={{
          ...BALOO,
          fontSize: 'clamp(34px, 8vw, 56px)',
          letterSpacing: 3,
          color: '#a7f3d0',
          background: '#13233f',
          borderRadius: 18,
          padding: 'clamp(6px, 2vw, 14px) 26px',
        }}
      >
        {hora}
      </output>
    </div>
  )
}
export function QuadroRelogio({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'relogio'>) {
  const agora = v[0] ?? 0
  const anda = (n: number) => mudar([(agora + n + 1440) % 1440])
  const acesa = marks.has('hora') ? 'hora' : marks.has('minuto') ? 'minuto' : null
  const digital = q.modo === 'digital'
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-6">
      <Mostrador minutos={digital ? q.alvo : agora} acesa={acesa} />
      <div className="flex flex-col items-center gap-2 sm:gap-4">
        {digital ? <Digital hora={relogioDigital(agora)} titulo="Relógio digital" /> : null}
        {!digital && q.mostraAlvo ? (
          <Digital hora={relogioDigital(q.alvo)} titulo="Faça marcar" />
        ) : null}
        {parado ? null : (
          <div className="grid grid-cols-2 gap-3">
            <Botao label="Voltar 1 hora" claro disabled={travado} onClick={() => anda(-60)}>
              − 1 h
            </Botao>
            <Botao label="Andar 1 hora" disabled={travado} onClick={() => anda(60)}>
              + 1 h
            </Botao>
            <Botao
              label={`Voltar ${q.passo} min`}
              claro
              disabled={travado}
              onClick={() => anda(-q.passo)}
            >
              − {q.passo} min
            </Botao>
            <Botao label={`Andar ${q.passo} min`} disabled={travado} onClick={() => anda(q.passo)}>
              + {q.passo} min
            </Botao>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Medidas ─────────────────────────────────────────────────────────────────────────────────

function Dinheiro({ rotulo }: Readonly<{ rotulo: string }>) {
  const moeda = /centavo|R\$ ?1$|^1 real/.test(rotulo)
  return (
    <span
      style={{
        ...BALOO,
        display: 'grid',
        placeItems: 'center',
        width: moeda ? 66 : 104,
        height: moeda ? 66 : 56,
        borderRadius: moeda ? 99 : 10,
        fontSize: moeda ? (/centavo/.test(rotulo) ? 13 : 15) : 22,
        textAlign: 'center',
        color: COR.tinta,
        background: moeda ? '#fde68a' : '#bbf7d0',
        boxShadow: `inset 0 0 0 3px ${moeda ? '#b98100' : '#15803d'}`,
      }}
    >
      {rotulo}
    </span>
  )
}
function Fita({
  partes,
  alvo,
  rotulo,
  tempo,
}: Readonly<{
  partes: readonly Readonly<{ valor: number; rotulo: string; id: string }>[]
  alvo: number
  rotulo: string
  tempo: boolean
}>) {
  const escala = 560 / (alvo * 1.25)
  return (
    <div className="flex w-full max-w-[36rem] flex-col gap-2" aria-hidden="true">
      <div
        style={{
          ...BALOO,
          width: '80%',
          height: 48,
          borderRadius: 10,
          display: 'grid',
          placeItems: 'center',
          fontSize: 22,
          color: '#fff',
          background: tempo ? '#6d3bf5' : '#c2410c',
        }}
      >
        {rotulo}
      </div>
      <div
        style={{
          display: 'flex',
          height: 48,
          borderRadius: 10,
          background: COR.fundo3,
          overflow: 'hidden',
          boxShadow: `inset 0 0 0 3px ${COR.borda}`,
        }}
      >
        {partes.map((p) => {
          const largura = ((p.valor * escala) / 560) * 100
          return (
            <span
              key={p.id}
              style={{
                ...BALOO,
                flex: `0 0 ${largura}%`,
                display: 'grid',
                placeItems: 'center',
                fontSize: 15,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                color: COR.tinta,
                background: tempo ? '#ddd6fe' : '#fed7aa',
                boxShadow: `inset 0 0 0 1.5px ${tempo ? '#6d3bf5' : '#c2410c'}`,
              }}
            >
              {largura > 11 ? p.rotulo : ''}
            </span>
          )
        })}
      </div>
    </div>
  )
}
export function QuadroMedidas({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'medidas'>) {
  const total = q.pecas.reduce((t, p, i) => t + p.valor * (v[i] ?? 0), 0)
  const postas = q.pecas.flatMap((p, i) =>
    Array.from({ length: v[i] ?? 0 }, (_, n) => ({ ...p, id: `${i}-${n}` })),
  )
  const nivel = Math.min(1, total / (q.alvo * 1.25)) * 190
  const jarra = q.desenho === 'jarra'
  const fita = q.desenho === 'regua'
  const unidade = jarra ? 'mL' : 'cm'
  const inclina = total === q.alvo ? 0 : total < q.alvo ? -9 : 9
  return (
    <div
      className={cn(
        'flex w-full flex-wrap items-center justify-center',
        jarra || fita ? 'gap-2' : 'gap-6',
      )}
    >
      {q.desenho === 'jarra' ? (
        <svg
          viewBox="0 0 220 240"
          className="h-auto w-36 sm:w-44"
          role="img"
          aria-label={`Jarra com a marca de ${q.rotulo}`}
        >
          <path d="M160 74c46-8 46 84 0 78" fill="none" stroke="#a9cdf0" strokeWidth="13" />
          <path
            d="M30 20h134q4 0 0 5l-4 6v176q0 18-18 18H52q-18 0-18-18V31l-8-7q-2-4 4-4z"
            fill="#eaf5ff"
            stroke="#a9cdf0"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <rect
            x="37"
            y={221 - nivel}
            width="120"
            height={nivel}
            rx={nivel > 18 ? 15 : 4}
            fill="#38bdf8"
            style={{ transition: 'all .3s' }}
          />
          <path d="M50 92v104" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity="0.6" />
          <path d="M34 69h126" stroke={COR.vermelho} strokeWidth="5" strokeDasharray="9 6" />
          <text
            x="97"
            y="58"
            textAnchor="middle"
            style={{ ...BALOO, fontSize: 26, fill: COR.vermelhoEscuro }}
          >
            {q.rotulo}
          </text>
        </svg>
      ) : null}
      {q.desenho === 'balanca' ? (
        <svg
          viewBox="-30 0 380 230"
          className="h-auto w-96 max-w-full"
          role="img"
          aria-label={`Balança: ${q.rotulo} de um lado`}
        >
          <path d="M153 60h14l8 136h-30z" fill="#8a94a8" />
          <path d="M160 60h7l8 136h-15z" fill="#6f7a90" />
          <path d="M108 212q0-18 52-18t52 18z" fill="#6f7a90" />
          <g
            style={{
              transform: `rotate(${inclina}deg)`,
              transformOrigin: '160px 60px',
              transition: 'transform .3s',
            }}
          >
            <path d="M50 60h220" stroke="#f2b01e" strokeWidth="12" strokeLinecap="round" />
            <circle cx="160" cy="60" r="12" fill="#ffd34d" stroke="#f2b01e" strokeWidth="4" />
            {[50, 270].map((x) => (
              <g key={x}>
                <path
                  d={`M${x} 62l-38 72M${x} 62l38 72`}
                  stroke="#b9853a"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <path d={`M${x - 46} 134h92a46 24 0 0 1-92 0z`} fill="#ffc928" />
                <path d={`M${x + 14} 134h32a46 24 0 0 1-46 24q14-8 14-24z`} fill="#e5a512" />
              </g>
            ))}
            <text
              x="50"
              // O rótulo comprido (“2 kg e 500 g”) não cabe no prato: vai embaixo dele.
              y={q.rotulo.length > 6 ? 178 : 126}
              textAnchor="middle"
              style={{ ...BALOO, fontSize: 25, fill: COR.tinta }}
            >
              {q.rotulo}
            </text>
            {postas.slice(0, 12).map((p, i) => (
              <circle
                key={p.id}
                cx={246 + (i % 4) * 16}
                cy={124 - Math.floor(i / 4) * 15}
                r="8"
                fill="#94a3b8"
                stroke={COR.tinta}
                strokeWidth="2.5"
              />
            ))}
          </g>
        </svg>
      ) : null}
      {q.desenho === 'regua' || q.desenho === 'tempo' ? (
        <Fita partes={postas} alvo={q.alvo} rotulo={q.rotulo} tempo={q.desenho === 'tempo'} />
      ) : null}
      {q.desenho === 'dinheiro' ? (
        <div
          className="flex min-h-36 w-full max-w-[34rem] flex-wrap content-center items-center justify-center gap-2 p-4"
          style={{ ...cartao, ...(marks.has('total') ? { boxShadow: ANEL_ACESO } : {}) }}
        >
          <span
            style={{
              ...BALOO,
              fontSize: 28,
              color: '#fff',
              background: COR.vermelho,
              borderRadius: 12,
              padding: '10px 18px',
            }}
          >
            {q.rotulo}
          </span>
          {postas.map((p) => (
            <Dinheiro key={p.id} rotulo={p.rotulo} />
          ))}
        </div>
      ) : null}
      {jarra || fita ? (
        <output
          aria-label="Total"
          className="w-full text-center"
          style={{ ...BALOO, color: total > q.alvo ? COR.vermelhoEscuro : COR.tinta, fontSize: 25 }}
        >
          {total} {unidade}
          {total > q.alvo ? ' · passou da marca' : ''}
        </output>
      ) : null}
      {parado ? null : (
        <div className="flex flex-wrap items-center justify-center gap-4">
          {q.pecas.map((p, i) => (
            <div
              key={p.rotulo}
              className={cn(
                'flex flex-col items-center gap-2 p-3',
                (jarra || fita) &&
                  'max-sm:flex-row max-sm:justify-between max-sm:flex-wrap max-sm:p-1',
              )}
              style={cartao}
            >
              {q.desenho === 'dinheiro' ? (
                <Dinheiro rotulo={p.rotulo} />
              ) : (
                <span
                  className="flex items-center gap-2"
                  style={{ ...BALOO, fontSize: 24, color: COR.tinta }}
                >
                  {jarra ? (
                    <svg
                      className="max-sm:hidden"
                      width="38"
                      height="46"
                      viewBox="0 0 40 48"
                      aria-hidden="true"
                    >
                      <path
                        d="M3 3H37L32 45H8Z"
                        fill="#e5f7ff"
                        stroke={COR.tinta}
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                      <path
                        d={p.valor >= 500 ? 'M6 9H34L30 42H10Z' : 'M8 25H32L30 42H10Z'}
                        fill="#38bdf8"
                      />
                      <path d="M11 11L13 34" stroke="white" strokeWidth="3" strokeLinecap="round" />
                    </svg>
                  ) : null}
                  {p.rotulo}
                </span>
              )}
              <Contador
                nome={p.rotulo}
                compacto={jarra || fita}
                valor={v[i] ?? 0}
                min={0}
                max={20}
                disabled={travado}
                onChange={(n) => mudar(troca(v, i, n))}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Blocos de base dez ──────────────────────────────────────────────────────────────────────

const PESO = [1000, 100, 10, 1] as const
const COR_DA_CASA = ['#a78bfa', '#f472b6', '#38bdf8', '#fbbf24'] as const
// Uma centena tem dez linhas de dez. O cubo mostra a mesma placa em dez camadas.
function PecaDecimal({ casa }: Readonly<{ casa: number }>) {
  const cor = COR_DA_CASA[casa]
  const malha = Array.from(
    { length: 9 },
    (_, i) => `M${10 * i + 10} 0v100M0 ${10 * i + 10}h100`,
  ).join('')
  const cubo = casa === 0
  const bloco = cubo ? 52 : 44
  if (casa < 2)
    return (
      <svg
        aria-hidden="true"
        width={bloco}
        height={bloco}
        viewBox={cubo ? '-3 -35 140 140' : '-3 -3 106 106'}
        stroke={COR.tinta}
        strokeWidth="3"
        strokeLinejoin="round"
        fill={cor}
      >
        {cubo && (
          <>
            <path d="M0 0L32 -32H132L100 0Z" fill="#d9ceff" />
            <path d="M100 0L132 -32V68L100 100Z" fill="#8561d1" />
            <path
              d={Array.from(
                { length: 9 },
                (_, i) =>
                  `M${10 * i + 10} 0l32 -32M100 ${10 * i + 10}l32 -32M${3.2 * (i + 1)} -${3.2 * (i + 1)}h100v100`,
              ).join('')}
              strokeWidth="1.25"
              fill="none"
            />
          </>
        )}
        <rect width="100" height="100" rx="2" />
        <path d={malha} strokeWidth="1.45" fill="none" />
      </svg>
    )
  return casa === 2 ? (
    <svg aria-hidden="true" width="13" height="75" viewBox="0 0 13 75">
      <rect
        x="1"
        y="1"
        width="11"
        height="73"
        rx="2"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth="1.8"
      />
      <path
        d={Array.from({ length: 9 }, (_, i) => `M1 ${1 + (i + 1) * 7.3}h11`).join('')}
        stroke={COR.tinta}
        strokeWidth="1.1"
      />
    </svg>
  ) : (
    <svg aria-hidden="true" width="19" height="19">
      <rect
        x="1"
        y="1"
        width="17"
        height="17"
        rx="3"
        stroke={COR.tinta}
        strokeWidth="2"
        fill={cor}
      />
    </svg>
  )
}
function Material({ casa, n }: Readonly<{ casa: number; n: number }>) {
  return (
    <span
      className="flex w-full flex-wrap content-start justify-center gap-1"
      style={{ minHeight: 94 }}
      aria-hidden="true"
    >
      {Array.from({ length: n }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: peças iguais
        <PecaDecimal key={i} casa={casa} />
      ))}
    </span>
  )
}
// Na montagem livre, manter as casas em uma linha até no celular. As trocas com
// números de dois dígitos e os botões de abrir só entram nas contas armadas.
function MontarNumero({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'blocos'>) {
  return (
    <div className="@container w-full max-w-3xl mx-auto">
      <div
        className="grid items-stretch gap-1.5 @lg:gap-3"
        style={{ gridTemplateColumns: `repeat(${q.casas},minmax(0,1fr))` }}
      >
        {CASAS_DO_ANO.map((nome, i) => {
          if (i < 4 - q.casas) return null
          const n = v[i] ?? 0
          return (
            <div
              key={nome}
              className="flex min-w-0 flex-col items-center gap-1 px-1 py-2 @lg:gap-2 @lg:py-3"
              style={{ ...cartao, ...(marks.has(`casa-${i}`) ? { boxShadow: ANEL_ACESO } : {}) }}
            >
              <span style={{ ...BALOO, color: COR.tinta, fontSize: 'clamp(12px,3.9cqw,22px)' }}>
                {nome}
              </span>
              <span
                style={{
                  ...BALOO,
                  fontSize: 21,
                  background: COR_DA_CASA[i],
                  color: COR.tinta,
                  padding: '0 5px',
                  borderRadius: 9,
                }}
              >
                {PESO[i]}
              </span>
              <Material casa={i} n={n} />
              <div
                role="group"
                aria-label={nome}
                className="mt-auto flex flex-col items-center gap-1.5"
              >
                {!parado && (
                  <Botao
                    label={`Pôr: ${nome}`}
                    disabled={travado || n >= 9}
                    onClick={() => mudar(troca(v, i, n + 1))}
                    style={{ minWidth: 56 }}
                  >
                    +
                  </Botao>
                )}
                <output
                  aria-label={`${nome}: ${n}`}
                  style={{ ...BALOO, fontSize: 34, lineHeight: 1.25, color: COR.tinta }}
                >
                  {n}
                </output>
                {!parado && (
                  <Botao
                    label={`Tirar: ${nome}`}
                    claro
                    disabled={travado || !n}
                    onClick={() => mudar(troca(v, i, n - 1))}
                    style={{ minWidth: 56 }}
                  >
                    −
                  </Botao>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
function ContaArmada({
  conta,
  v,
  casas,
}: Readonly<{
  conta: Readonly<{ a: number; b: number; op: '+' | '-' }>
  v: readonly number[]
  casas: number
}>) {
  const linha = (n: number) => String(n).padStart(casas, ' ').split('')
  const total = conta.op === '+' ? conta.a + conta.b : conta.a - conta.b
  const pronta = v.every((d) => d < 10) && valorDosBlocos(v) === total
  // Se as unidades ainda têm um grupo de dez, a dezena também vai mudar.
  const resultado = pronta ? linha(total) : linha(0).map(() => '?')
  const celula: CSSProperties = {
    ...BALOO,
    fontSize: 'clamp(24px,6cqw,36px)',
    lineHeight: 1.2,
    width: 'clamp(28px,7cqw,38px)',
    textAlign: 'center',
    color: COR.tinta,
  }
  return (
    <div
      className="shrink-0 p-2 @2xl:p-4"
      style={cartao}
      role="img"
      aria-label={`Conta armada: ${conta.a} ${conta.op === '+' ? 'mais' : 'menos'} ${conta.b}`}
    >
      <div className="flex justify-end">
        {linha(conta.a).map((d, i) => (
          <span key={PESO[i + 4 - casas]} style={celula}>
            {d}
          </span>
        ))}
      </div>
      <div className="flex items-center justify-end">
        <span style={{ ...celula, color: COR.vermelho }}>{conta.op === '+' ? '+' : '−'}</span>
        {linha(conta.b).map((d, i) => (
          <span key={PESO[i + 4 - casas]} style={celula}>
            {d}
          </span>
        ))}
      </div>
      <div className="flex justify-end pt-2" style={{ borderTop: `5px solid ${COR.tinta}` }}>
        {resultado.map((d, i) => (
          <span
            key={PESO[i + 4 - casas]}
            style={{ ...celula, color: d === '?' ? COR.vermelho : COR.ilhaEscura }}
          >
            {d}
          </span>
        ))}
      </div>
    </div>
  )
}
export function QuadroBlocos({
  q,
  v,
  travado,
  parado,
  marks,
  mudar,
  dizer,
}: PropsDoQuadro<'blocos'>) {
  if (!q.conta)
    return (
      <MontarNumero
        dizer={dizer}
        q={q}
        v={v}
        travado={travado}
        parado={parado}
        marks={marks}
        mudar={mudar}
      />
    )
  const somar = q.conta.op === '+'
  const primeira = 4 - q.casas
  const trocar = (i: number) => mudar(v.map((n, j) => (j === i ? n - 10 : j === i - 1 ? n + 1 : n)))
  const abrir = (i: number) => mudar(v.map((n, j) => (j === i ? n - 1 : j === i + 1 ? n + 10 : n)))
  return (
    <div className="@container w-full max-w-3xl mx-auto">
      <div className="flex flex-col items-center justify-center gap-2 @2xl:flex-row @2xl:gap-4">
        <ContaArmada conta={q.conta} v={v} casas={q.casas} />
        <div
          className="grid w-full min-w-0 max-w-[28rem] gap-1.5 @lg:gap-3"
          style={{ gridTemplateColumns: `repeat(${q.casas},minmax(0,1fr))` }}
        >
          {CASAS_DO_ANO.map((nome, i) => {
            if (i < primeira) return null
            const n = v[i] ?? 0
            const abre = !somar && i < 3 && n > 0 && (v[i + 1] ?? 0) < 10
            // Só na soma. Na subtração, trocar logo após abrir desfaria o passo anterior.
            const troca10 = somar && i > primeira && n >= 10
            return (
              <div
                key={nome}
                className="@container flex min-w-0 flex-col items-center gap-2 px-1 py-3"
                style={{ ...cartao, ...(marks.has(`casa-${i}`) ? { boxShadow: ANEL_ACESO } : {}) }}
              >
                <span style={{ ...BALOO, fontSize: 'clamp(14px,16cqw,22px)', color: COR.tinta }}>
                  {nome}
                </span>
                <Material casa={i} n={n} />
                <div className="mt-auto flex w-full flex-col @[126px]:flex-row items-center justify-center gap-0.5">
                  {!parado && !somar && (
                    <Botao
                      label={`Tirar: ${nome}`}
                      claro
                      disabled={travado || !n}
                      onClick={() => mudar(troca(v, i, n - 1))}
                      style={{ minWidth: 42, padding: 0 }}
                    >
                      −
                    </Botao>
                  )}
                  <output
                    aria-label={`${nome}: ${n}`}
                    style={{
                      ...BALOO,
                      fontSize: 'clamp(25px,18cqw,34px)',
                      minWidth: 34,
                      textAlign: 'center',
                      color: COR.tinta,
                    }}
                  >
                    {n}
                  </output>
                  {!parado && !somar && (
                    <Botao
                      label={`Pôr: ${nome}`}
                      disabled={travado || n >= 19}
                      onClick={() => mudar(troca(v, i, n + 1))}
                      style={{ minWidth: 42, padding: 0 }}
                    >
                      +
                    </Botao>
                  )}
                </div>
                {!parado && (
                  <div className="flex min-h-14 gap-2">
                    {troca10 ? (
                      <Botao
                        label={`Trocar 10 de ${nome} por 1 de ${CASAS_DO_ANO[i - 1]}`}
                        disabled={travado || (v[i - 1] ?? 0) > 18}
                        onClick={() => trocar(i)}
                        style={{
                          fontSize: 'clamp(14px,13cqw,18px)',
                          maxWidth: '100cqw',
                          padding: '0 6px',
                          background: COR.verde,
                          boxShadow: `0 5px 0 ${COR.verdeEscuro}`,
                        }}
                      >
                        ← Trocar 10
                      </Botao>
                    ) : abre ? (
                      <Botao
                        label={`Abrir 1 de ${nome} em 10 de ${CASAS_DO_ANO[i + 1]}`}
                        claro
                        disabled={travado}
                        onClick={() => abrir(i)}
                        style={{
                          fontSize: 'clamp(14px,14cqw,19px)',
                          padding: '0 4px',
                          maxWidth: '100cqw',
                        }}
                      >
                        Abrir 1 →
                      </Botao>
                    ) : null}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Reta numérica ───────────────────────────────────────────────────────────────────────────

/** A reta em pé, com os graus: sobe quando esquenta, desce quando esfria. */
function Termometro({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'reta'>) {
  const lugar = v[0] ?? q.min
  const y = (n: number) => 278 - ((n - q.min) / (q.max - q.min)) * 250
  const marcas = Array.from(
    { length: Math.floor((q.max - q.min) / q.marcas) + 1 },
    (_, i) => q.min + i * q.marcas,
  )
  const cor = marks.has('pino') ? COR.vermelhoEscuro : COR.vermelho
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-6">
      <svg
        viewBox="0 0 420 356"
        className="h-auto w-[25rem] max-w-full"
        role="img"
        aria-label={`Termômetro de ${q.min} até ${q.max} graus, marcando ${lugar}${(q.pontos ?? []).map((p) => `. ${p.nome}: ${p.valor}`).join('')}`}
      >
        <path
          d="M184 32a26 26 0 0 1 52 0v248a42 42 0 1 1-52 0z"
          fill="#fff"
          stroke={COR.tinta}
          strokeWidth="6"
        />
        <circle cx="210" cy="308" r="27" fill={cor} />
        <rect
          x="198"
          y={y(lugar)}
          width="24"
          height={308 - y(lugar)}
          rx="6"
          fill={cor}
          style={{ transition: 'all .3s' }}
        />
        {marcas.map((n) => (
          <g key={n}>
            <path d={`M244 ${y(n)}h20`} stroke={COR.tinta} strokeWidth="4" strokeLinecap="round" />
            <text x="274" y={y(n) + 9} style={{ ...BALOO, fontSize: 26, fill: COR.tinta }}>
              {n}
            </text>
          </g>
        ))}
        {(q.pontos ?? []).map((p) => (
          <g key={p.nome}>
            <path
              d={`M176 ${y(p.valor)}h-24`}
              stroke={COR.ilha}
              strokeWidth="5"
              strokeLinecap="round"
            />
            <text
              x="144"
              y={y(p.valor) + 8}
              textAnchor="end"
              style={{ ...BALOO, fontSize: 24, fill: COR.ilhaEscura }}
            >
              {p.nome}
            </text>
          </g>
        ))}
      </svg>
      <div className="flex flex-col items-center gap-3">
        <output
          aria-label={`O termômetro marca ${lugar} graus`}
          style={{ ...BALOO, fontSize: 40, color: COR.tinta }}
        >
          {lugar} graus
        </output>
        {parado
          ? null
          : q.saltos.map((s) => (
              <div key={s} className="flex gap-3">
                <Botao
                  label={`Descer ${s}`}
                  claro
                  disabled={travado || lugar - s < q.min}
                  onClick={() => mudar([lugar - s])}
                >
                  ↓ {s}
                </Botao>
                <Botao
                  label={`Subir ${s}`}
                  disabled={travado || lugar + s > q.max}
                  onClick={() => mudar([lugar + s])}
                >
                  ↑ {s}
                </Botao>
              </div>
            ))}
      </div>
    </div>
  )
}

export function QuadroReta(props: PropsDoQuadro<'reta'>) {
  return props.q.desenho === 'termometro' ? <Termometro {...props} /> : <RetaDeitada {...props} />
}
function RetaDeitada({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'reta'>) {
  const lugar = v[0] ?? q.min
  const x = (n: number) => 50 + ((n - q.min) / (q.max - q.min)) * 900
  const marcas = Array.from(
    { length: Math.floor((q.max - q.min) / q.marcas) + 1 },
    (_, i) => q.min + i * q.marcas,
  )
  const salta = marcas.length > 11 ? 2 : 1
  // Na reta curta, compense a redução do SVG em telas estreitas sem aproximar os algarismos.
  const curta = q.min >= 0 && q.max <= 9 && q.marcas >= 1
  const passo = Math.min(...q.saltos)
  const subdividir = passo < q.marcas && (q.max - q.min) / passo <= 100
  const intermediarias = subdividir
    ? Array.from(
        { length: Math.floor((q.max - q.min) / passo) },
        (_, i) => q.min + i * passo,
      ).filter((n) => (n - q.min) % q.marcas !== 0)
    : []
  const chegou = q.mostraAlvo && lugar === q.alvo
  return (
    <div className="@container flex w-full flex-col items-center gap-3">
      <svg
        viewBox={curta ? '0 0 1000 250' : '0 0 1000 210'}
        className="h-auto w-full max-w-[60rem]"
        role="img"
        aria-label={`Reta numérica de ${q.min} até ${q.max}, marcando ${lugar}`}
      >
        <path
          d="M20 140H980M966 126l16 14-16 14"
          fill="none"
          stroke={COR.tinta}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {intermediarias.map((n) => (
          <path
            key={n}
            d={`M${x(n)} 131v18`}
            stroke={COR.tinta}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        ))}
        {subdividir && !q.mostraAlvo && (
          <g style={{ transform: `translateX(${x(lugar)}px)`, transition: 'transform .35s' }}>
            <rect x="-49" y="5" width="98" height="59" rx="18" fill={COR.ilha} />
            <text
              x="0"
              y="48"
              textAnchor="middle"
              style={{ ...BALOO, fontSize: 39, fill: 'white' }}
            >
              {lugar}
            </text>
          </g>
        )}
        {marcas.map((n, i) => (
          <g key={n}>
            <path d={`M${x(n)} 122v36`} stroke={COR.tinta} strokeWidth="5" strokeLinecap="round" />
            {i % salta === 0 ? (
              <text
                x={x(n)}
                y={curta ? 218 : 196}
                textAnchor="middle"
                style={{
                  ...BALOO,
                  fontSize: curta
                    ? 'clamp(30px, 96px - 10cqw, 64px)'
                    : subdividir && marcas.length <= 8
                      ? 38
                      : 30,
                  fill: COR.tinta,
                }}
              >
                {n}
              </text>
            ) : null}
          </g>
        ))}
        {q.mostraAlvo ? (
          <g transform={`translate(${x(q.alvo)} 140)`}>
            <path
              d="M0 0V-125M2 -123h68l-16 22 16 22H2z"
              fill={chegou ? COR.verde : COR.amarelo}
              stroke={COR.tinta}
              strokeWidth="4"
            />
          </g>
        ) : null}
        <g style={{ transform: `translateX(${x(lugar)}px)`, transition: 'transform .35s' }}>
          <path
            d="M0 138l-17-32a19 19 0 1 1 34 0z"
            fill={chegou ? COR.verde : marks.has('pino') ? COR.vermelho : COR.ilha}
            stroke="#fff"
            strokeWidth="4"
          />
          <circle cy="96" r="7" fill="#fff" />
        </g>
      </svg>
      {q.mostraAlvo && !parado && (
        <output style={{ ...BALOO, color: chegou ? COR.verdeEscuro : COR.tinta, fontSize: 22 }}>
          {chegou ? 'Cheguei!' : lugar > q.alvo ? 'Passei da bandeira.' : 'Ainda falta.'}
        </output>
      )}
      {parado ? null : (
        <div className="flex flex-wrap justify-center gap-3">
          {q.saltos.map((s) => (
            <div key={s} className="flex gap-2">
              <Botao
                label={`Voltar ${s}`}
                claro
                disabled={travado || lugar - s < q.min}
                onClick={() => mudar([lugar - s])}
              >
                ← {s}
              </Botao>
              <Botao
                label={`Andar ${s}`}
                disabled={travado || lugar + s > q.max}
                onClick={() => mudar([lugar + s])}
              >
                {s} →
              </Botao>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Grupos, partes e pintar ─────────────────────────────────────────────────────────────────

export function QuadroGrupos({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'grupos'>) {
  const grupos = v[0] ?? 0
  const cada = v[1] ?? 0
  const lado = grupos > 6 || cada > 7 ? 30 : 42
  const [nomeDosGrupos, nomeDeCada] = q.nomes ?? ['grupos', 'em cada grupo']
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="@container flex min-h-40 w-full max-w-md items-center justify-center p-2"
        style={cartao}
      >
        <div className="flex flex-col items-center gap-2">
          {!parado && !grupos && q.mexe !== 'cada' && (
            <p style={{ ...BALOO, fontSize: 21, color: COR.ilhaEscura, textAlign: 'center' }}>
              Toque no + de {nomeDosGrupos} para começar.
            </p>
          )}
          {Array.from({ length: grupos }, (_, g) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: fileiras iguais
              key={g}
              className="flex items-center justify-center gap-0.5 px-2"
              style={{
                minHeight: lado + 8,
                minWidth: 70,
                borderRadius: 14,
                background: COR.fundo3,
                boxShadow: `inset 0 0 0 2px ${COR.azulLinha}`,
              }}
            >
              {Array.from({ length: cada }, (_, i) => (
                <FiguraDoAno
                  // biome-ignore lint/suspicious/noArrayIndexKey: figuras iguais
                  key={i}
                  nome={q.figura}
                  lado={lado}
                  style={{
                    width: `min(${lado}px, calc((100cqw - 18px) / ${cada} - 2px))`,
                    height: 'auto',
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      {parado ? null : (
        <div className="@container w-full flex flex-wrap justify-center gap-1">
          {q.mexe !== 'cada' ? (
            <div
              className="flex flex-col items-center gap-1 px-0.5 py-2"
              style={{
                borderRadius: 18,
                ...(marks.has('grupos') ? { boxShadow: ANEL_ACESO } : {}),
              }}
            >
              <span
                style={{
                  ...NUNITO,
                  fontSize: 'clamp(15px,5cqw,19px)',
                  color: COR.cinzaTexto,
                  textAlign: 'center',
                }}
              >
                {nomeDosGrupos}
              </span>
              <Contador
                compacto
                nome={nomeDosGrupos}
                valor={grupos}
                min={0}
                max={10}
                disabled={travado}
                onChange={(n) => mudar([n, cada])}
              />
            </div>
          ) : null}
          {q.mexe !== 'grupos' ? (
            <div
              className="flex flex-col items-center gap-1 px-0.5 py-2"
              style={{ borderRadius: 18, ...(marks.has('cada') ? { boxShadow: ANEL_ACESO } : {}) }}
            >
              <span
                style={{
                  ...NUNITO,
                  fontSize: 'clamp(15px,5cqw,19px)',
                  color: COR.cinzaTexto,
                  textAlign: 'center',
                }}
              >
                {nomeDeCada}
              </span>
              <Contador
                compacto
                nome={nomeDeCada}
                valor={cada}
                min={0}
                max={10}
                disabled={travado}
                onChange={(n) => mudar([grupos, n])}
              />
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

const Monte = ({
  q,
  n,
  lado = 34,
}: Readonly<{
  q: Readonly<{ figura: Parameters<typeof FiguraDoAno>[0]['nome'] }>
  n: number
  lado?: number
}>) => (
  <span className="flex flex-wrap items-center justify-center gap-1" aria-hidden="true">
    {Array.from({ length: n }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: figuras iguais
      <FiguraDoAno key={i} nome={q.figura} lado={lado} />
    ))}
  </span>
)
export function QuadroPartes({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'partes'>) {
  const resto = q.total - v.reduce((a, b) => a + b, 0)
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        role="img"
        aria-label={`Para repartir: ${resto}`}
        className="flex min-h-20 w-full max-w-[44rem] items-center justify-center p-3"
        style={{
          ...cartao,
          background: COR.amareloClaro,
          ...(marks.has('resto') ? { boxShadow: ANEL_ACESO } : {}),
        }}
      >
        <Monte q={q} n={resto} />
      </div>
      <div className="flex w-full flex-wrap items-stretch justify-center gap-2">
        {v.map((n, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: partes na ordem
            key={i}
            className="@container flex min-w-0 max-w-40 flex-col items-center gap-2 p-1.5"
            style={{
              ...cartao,
              width:
                q.partes <= 3
                  ? `calc((100% - ${8 * (q.partes - 1)}px)/${q.partes})`
                  : 'min(9rem,46%)',
              ...(marks.has(`parte-${i}`) ? { boxShadow: ANEL_ACESO } : {}),
            }}
          >
            <button
              type="button"
              aria-label={`Pôr uma na parte ${i + 1} (tem ${n})`}
              disabled={travado || resto < 1}
              onClick={() => mudar(troca(v, i, n + 1))}
              className="flex w-full cursor-pointer items-center justify-center border-0 p-1.5"
              style={{
                aspectRatio: '1',
                minHeight: 70,
                borderRadius: '50%',
                background: COR.fundo3,
                boxShadow: `inset 0 0 0 3px ${COR.azulLinha}, inset 0 0 0 7px white, inset 0 0 0 9px ${COR.azulLinha}`,
              }}
            >
              {n === 0 ? (
                <span aria-hidden="true" style={{ ...BALOO, fontSize: 34, color: COR.ilha }}>
                  +
                </span>
              ) : (
                <span className="flex w-[84%] flex-wrap justify-center" aria-hidden="true">
                  {Array.from({ length: n }, (_, k) => (
                    <FiguraDoAno
                      // biome-ignore lint/suspicious/noArrayIndexKey: peças idênticas
                      key={k}
                      nome={q.figura}
                      lado={36}
                      style={{
                        width: `min(38px, ${100 / Math.max(2, Math.ceil(Math.sqrt(q.total / q.partes)), Math.ceil(Math.sqrt(n)))}%)`,
                        height: 'auto',
                      }}
                    />
                  ))}
                </span>
              )}
            </button>
            {parado ? null : (
              <Botao
                style={{ minWidth: 46, padding: '0 4px', minHeight: 46 }}
                label={`Tirar uma da parte ${i + 1}`}
                claro
                disabled={travado || n < 1}
                onClick={() => mudar(troca(v, i, n - 1))}
              >
                −
              </Botao>
            )}
          </div>
        ))}
      </div>
      {parado ? null : (
        <Botao
          label="Dar uma para cada parte"
          disabled={travado || resto < q.partes}
          onClick={() => mudar(v.map((n) => n + 1))}
        >
          + 1 para cada
        </Botao>
      )}
    </div>
  )
}

export function QuadroPintar({ q, v, travado, marks, mudar }: PropsDoQuadro<'pintar'>) {
  const toca = (i: number) => {
    if (!travado) mudar(v.includes(i) ? v.filter((n) => n !== i) : [...v, i])
  }
  const colunas = q.forma === 'barra' ? q.partes : (q.colunas ?? Math.ceil(Math.sqrt(q.partes)))
  const pele = { borderRadius: 26, ...(marks.has('pintar') ? { boxShadow: ANEL_ACESO } : {}) }
  if (q.forma === 'roda') {
    const ponto = (i: number) => {
      const a = (i / q.partes) * 2 * Math.PI - Math.PI / 2
      return `${150 + 130 * Math.cos(a)} ${150 + 130 * Math.sin(a)}`
    }
    return (
      <div className="flex justify-center">
        <svg
          viewBox="0 0 300 300"
          className="h-auto w-72 max-w-full"
          style={{ ...pele, borderRadius: 999 }}
          role="group"
          aria-label={`Roda em ${q.partes} partes iguais`}
        >
          <circle cx="150" cy="150" r="148" fill="#d98f45" />
          <circle cx="150" cy="150" r="140" fill="#f0b368" />
          {Array.from({ length: q.partes }, (_, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: fatias fixas
              key={i}
              role="button"
              tabIndex={travado ? -1 : 0}
              aria-label={`Parte ${i + 1}`}
              aria-pressed={v.includes(i)}
              d={`M150 150L${ponto(i)}A130 130 0 0 1 ${ponto(i + 1)}Z`}
              fill={v.includes(i) ? COR.laranja : '#fff6df'}
              stroke="#a8642a"
              strokeWidth="5"
              strokeLinejoin="round"
              style={{ cursor: travado ? 'default' : 'pointer' }}
              onClick={() => toca(i)}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return
                e.preventDefault()
                toca(i)
              }}
            />
          ))}
        </svg>
      </div>
    )
  }
  return (
    <div className="flex justify-center">
      <div
        role="group"
        aria-label={`Figura em ${q.partes} partes iguais`}
        className="grid max-w-full overflow-hidden"
        style={{
          // A largura vem das partes: o palco se ajusta ao conteúdo, e em 100% a figura virava um risco.
          width: `min(${Math.min(608, colunas * (q.forma === 'barra' ? 120 : 84))}px, 78vw)`,
          gridTemplateColumns: `repeat(${colunas}, 1fr)`,
          border: `5px solid ${q.forma === 'barra' ? '#6b3e1f' : COR.tinta}`,
          ...pele,
          borderRadius: 18,
        }}
      >
        {Array.from({ length: q.partes }, (_, i) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: partes fixas
            key={i}
            type="button"
            aria-label={q.nomes?.[i] ?? `Parte ${i + 1}`}
            aria-pressed={v.includes(i)}
            disabled={travado}
            onClick={() => toca(i)}
            className="cursor-pointer"
            style={{
              height: q.forma === 'barra' ? 120 : 72,
              border: `2.5px solid ${q.forma === 'barra' ? '#6b3e1f' : COR.tinta}`,
              background: v.includes(i) ? COR.laranja : q.forma === 'barra' ? '#b97f52' : '#fff',
              // Os gomos do chocolate têm um alto-relevo; pintado, o gomo fica laranja.
              ...(q.forma === 'barra'
                ? {
                    boxShadow:
                      'inset 6px 6px 0 rgb(255 255 255 / 0.28), inset -6px -6px 0 rgb(0 0 0 / 0.14)',
                  }
                : {}),
              ...(q.nomes ? { ...BALOO, fontSize: 36, color: COR.tinta } : {}),
            }}
          >
            {q.nomes?.[i] ??
              (v.includes(i) && (
                <svg aria-hidden="true" className="mx-auto w-8 max-w-full" viewBox="0 0 32 32">
                  <path
                    d="M5 16l7 7L27 8"
                    fill="none"
                    stroke={COR.tinta}
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ))}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Separar, ordenar e pistas ───────────────────────────────────────────────────────────────

// A leitura usa a pista original. Só desenhe compras cujas quantidades cabem na fileira.
function CompraIlustrada({ pista }: Readonly<{ pista: string }>) {
  const compra = /^1 caderno e ([1-3]) lápis: (\d+) reais\.$/.exec(pista)
  if (!compra) return <>{pista}</>
  return (
    <>
      <span className="sr-only">{pista}</span>
      <span aria-hidden="true" className="flex items-center gap-1">
        <Caderno lado={42} /> +
        <span className="flex w-[108px]">
          {['a', 'b', 'c'].slice(0, Number(compra[1])).map((k) => (
            <FiguraDoAno key={k} nome="lapis" lado={36} />
          ))}
        </span>
        <span className="whitespace-nowrap">= R$ {compra[2]}</span>
      </span>
    </>
  )
}
function Caderno({ lado }: Readonly<{ lado: number }>) {
  return (
    <svg width={lado} height={lado} viewBox="0 0 100 100" aria-hidden="true">
      <rect
        x="19"
        y="7"
        width="67"
        height="86"
        rx="8"
        fill="#fff"
        stroke="#1f3059"
        strokeWidth="5"
      />
      <rect
        x="19"
        y="6"
        width="67"
        height="79"
        rx="8"
        fill="#4365db"
        stroke="#1f3059"
        strokeWidth="5"
      />
      <rect x="35" y="21" width="38" height="24" rx="5" fill="#fff" />
      <path d="M43 30h23m-23 7h15" stroke="#9cb1ea" strokeWidth="4" strokeLinecap="round" />
      <path
        d="M11 21h15M11 37h15M11 53h15M11 69h15"
        stroke="#1f3059"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path d="m60 57 8 7 12-16v21l-11 8-12-12Z" fill="#ffce49" />
    </svg>
  )
}

export function Pistas({
  pistas,
  compacto = false,
  compras = false,
}: Readonly<{ pistas: readonly string[]; compacto?: boolean; compras?: boolean }>) {
  // O palco encolhe em tela baixa: o Ouvir cresce na mesma medida e fica com 56 px no dedo.
  return (
    <div
      className={cn('flex w-full max-w-[46rem] items-center gap-3 p-3', compras && 'flex-wrap')}
      style={
        {
          ...cartao,
          background: COR.amareloClaro,
          '--alvo-pistas': 'max(56px, calc(56px / var(--fg-escala, 1)))',
        } as CSSProperties
      }
    >
      <ol className="m-0 flex flex-1 list-none flex-col gap-1 p-0">
        {pistas.map((pista, i) => (
          <li
            key={pista}
            style={{ ...BALOO, fontWeight: 700, fontSize: 21, lineHeight: 1.25, color: COR.tinta }}
          >
            {compras ? (
              <CompraIlustrada pista={pista} />
            ) : (
              <>
                {pistas.length > 1 ? `${i + 1}. ` : ''}
                {pista}
              </>
            )}
          </li>
        ))}
      </ol>
      <ZappyOuvirButton
        textos={[...pistas]}
        rotulo="Ouvir as pistas"
        compacto={compacto}
        className="h-[var(--alvo-pistas)] min-w-[var(--alvo-pistas)]"
      />
    </div>
  )
}
export function QuadroSeparar({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'separar'>) {
  const lados = q.destinos.length === 2 && q.destinos.every((d) => d.texto?.endsWith(' lados'))
  const ilustrados = q.unico && q.destinos.every((destino) => destino.figura && destino.texto)
  const compacto = ilustrados || lados
  const compras =
    q.itens.length === 2 &&
    q.itens.some((i) => i.texto === 'caderno') &&
    q.itens.some((i) => i.texto === 'lápis') &&
    q.destinos.length === 3 &&
    q.destinos.every((i) => i.texto?.endsWith(' reais'))
  const [mao, pegar] = useState<number | null>(null)
  const levar = (i: number, destino: number) => {
    if (travado) return
    mudar(v.map((d, j) => (j === i ? destino : q.unico && destino >= 0 && d === destino ? -1 : d)))
    pegar(null)
  }
  const drag = useFaiscaDrag((id, destino) => levar(Number(id), Number(destino)))
  const peca = (i: number) => {
    const item = q.itens[i]
    if (!item) return null
    const naMao = mao === i
    return (
      <button
        key={i}
        type="button"
        aria-label={nomeDoItem(item)}
        aria-pressed={naMao}
        disabled={travado}
        {...drag.bind(String(i), travado)}
        onClick={drag.tap(() => pegar(naMao ? null : i))}
        className={cn('cursor-pointer border-0 p-2', marks.has(`item-${i}`) && 'fg-wrong')}
        style={{
          ...drag.bind(String(i), travado).style,
          minWidth: compacto ? 52 : compras ? 58 : 76,
          minHeight: 64,
          padding: compras || compacto ? 4 : undefined,
          borderRadius: 18,
          touchAction: 'none',
          background: naMao ? COR.amareloClaro : '#fff',
          boxShadow: marks.has(`item-${i}`)
            ? `0 0 0 5px ${COR.vermelho}`
            : naMao
              ? `0 0 0 5px ${COR.amarelo}`
              : `inset 0 0 0 3px ${COR.borda}, 0 4px 0 ${COR.bordaFundo}`,
        }}
      >
        {ilustrados && item.figura && item.texto ? (
          <span
            className="flex flex-col items-center"
            style={{ ...BALOO, fontSize: 16, color: COR.tinta, lineHeight: 1.1, maxWidth: 114 }}
          >
            <FiguraDoAno nome={item.figura} lado={49} />
            {item.texto}
          </span>
        ) : ilustrados && item.texto ? (
          <span style={{ ...BALOO, fontSize: 17, lineHeight: 1.1, color: COR.tinta }}>
            {item.texto}
          </span>
        ) : q.notas ? (
          <span style={{ ...BALOO, fontSize: 19, color: COR.tinta }}>{item.texto}</span>
        ) : compras ? (
          <span
            className="flex flex-col items-center"
            style={{ ...BALOO, color: COR.tinta, fontSize: compras && v[i] !== -1 ? 14 : 17 }}
          >
            {item.texto === 'caderno' ? (
              <Caderno lado={44} />
            ) : (
              <FiguraDoAno nome="lapis" lado={44} />
            )}
            {item.texto}
          </span>
        ) : (
          <DesenhoDoItem item={item} lado={compacto ? 54 : 64} />
        )}
      </button>
    )
  }
  const soltos = v.flatMap((d, i) => (d < 0 ? [i] : []))
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {q.pistas ? (
        <Pistas pistas={q.pistas} compacto={compras || ilustrados} compras={compras} />
      ) : null}
      {q.notas ? (
        <div
          className="flex gap-2"
          role="img"
          aria-label={`Notas disponíveis em reais: ${q.notas.join(', ')}`}
        >
          {q.notas.map((valor, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: as cédulas permanecem na mesa
              key={i}
              style={{
                ...BALOO,
                fontSize: 21,
                borderRadius: 8,
                border: '3px solid currentColor',
                color: valor === 2 ? '#155588' : valor === 5 ? '#6338aa' : '#9f3139',
                background: valor === 2 ? '#b2e7fd' : valor === 5 ? '#e3d5ff' : '#ffcfbc',
                padding: '5px 9px',
                boxShadow: 'inset 0 0 0 3px #ffffffaa',
              }}
            >
              R$ {valor}
            </span>
          ))}
        </div>
      ) : null}
      {soltos.length || !parado ? (
        <div
          data-fg-drop="-1"
          className="flex min-h-20 w-full flex-wrap items-center justify-center gap-3"
        >
          {soltos.map(peca)}
        </div>
      ) : null}
      <div
        className={
          lados
            ? 'grid w-full max-w-[668px] grid-cols-2 gap-2'
            : ilustrados
              ? q.destinos.length === 4
                ? 'grid w-full grid-cols-2 gap-2 sm:grid-cols-4'
                : 'grid w-full grid-cols-3 gap-1'
              : 'flex w-full flex-wrap items-stretch justify-center gap-3'
        }
      >
        {q.destinos.map((destino, d) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: grupos na ordem
            key={d}
            data-fg-drop={d}
            // Cinco lugares em fila (anteontem… depois de amanhã) cabem no tablet em pé.
            className={
              compacto
                ? 'relative flex min-w-0 flex-1 flex-col items-center justify-start gap-1 p-1'
                : compras
                  ? 'flex min-w-0 flex-1 flex-col items-center gap-1 p-1'
                  : q.destinos.length > 4 || q.notas
                    ? 'flex min-w-32 flex-1 flex-col items-center gap-2 p-2'
                    : 'flex min-w-44 flex-1 flex-col items-center gap-2 p-2'
            }
            style={{
              maxWidth: 330,
              borderRadius: 24,
              background: COR.fundo3,
              boxShadow: `inset 0 0 0 3px ${mao === null ? COR.ilhaLinha : COR.ilha}`,
            }}
          >
            <button
              type="button"
              aria-label={`Pôr em ${nomeDoItem(destino)}`}
              disabled={travado || mao === null}
              onClick={() => mao !== null && levar(mao, d)}
              className={cn(
                'flex min-h-14 w-full cursor-pointer items-center justify-center border-0 p-2',
                // O espaço vazio sob o desenho também recebe o objeto selecionado.
                compacto &&
                  mao !== null &&
                  !v.includes(d) &&
                  "after:absolute after:inset-0 after:content-['']",
              )}
              style={{ borderRadius: 18, background: mao === null ? 'transparent' : COR.ilhaClara }}
            >
              {ilustrados && destino.figura ? (
                <span
                  className="flex flex-col items-center"
                  style={{ ...BALOO, fontSize: 17, color: COR.tinta, lineHeight: 1.1 }}
                >
                  <FiguraDoAno nome={destino.figura} lado={54} />
                  {destino.texto}
                </span>
              ) : q.notas || compras ? (
                <span style={{ ...BALOO, fontSize: 19, color: COR.tinta, lineHeight: 1.1 }}>
                  {destino.texto}
                </span>
              ) : (
                <DesenhoDoItem item={destino} lado={58} />
              )}
            </button>
            <div
              className={cn(
                'flex flex-wrap items-center justify-center gap-2',
                compacto ? 'min-h-16' : 'min-h-20',
              )}
            >
              {v.flatMap((onde, i) => (onde === d ? [peca(i)] : []))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** As figuras coladas no vidro da janela; o botão leva o olho para o outro lado. */
function Vidro({ itens }: Readonly<{ itens: readonly Item[] }>) {
  const [fora, virar] = useState(false)
  const vistos = fora ? itens.map((_, i) => itens[itens.length - 1 - i] ?? {}) : itens
  return (
    <div className="flex flex-col items-center gap-3">
      <div
        role="img"
        aria-label={`${fora ? 'Por fora' : 'Por dentro'} da janela, da esquerda para a direita: ${vistos.map(nomeDoItem).join(', ')}`}
        className="flex items-center gap-4"
        style={{
          padding: '18px 22px',
          borderRadius: 16,
          background: fora ? '#c9e8ff' : '#eaf5ff',
          border: '12px solid #d98f45',
        }}
      >
        {vistos.map((item, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: as figuras na ordem do vidro
            key={i}
            style={{ transform: fora ? 'scaleX(-1)' : undefined }}
          >
            <DesenhoDoItem item={item} lado={74} />
          </span>
        ))}
      </div>
      <Legenda>{fora ? 'Do lado de fora' : 'Do lado de dentro'}</Legenda>
      <Botao label="Ver do outro lado" claro disabled={false} onClick={() => virar(!fora)}>
        Ver do outro lado
      </Botao>
    </div>
  )
}

/** A roleta: cada fatia tem um número e uma letra; embaixo, o código que a criança troca. */
function Roleta({
  itens,
  codigo,
  quantas,
}: Readonly<{ itens: readonly Item[]; codigo: readonly number[]; quantas: number }>) {
  const n = itens.length
  const em = (i: number, raio: number) => {
    const r = ((i / n) * 360 - 90) * (Math.PI / 180)
    return [120 + raio * Math.cos(r), 120 + raio * Math.sin(r)] as const
  }
  const cores = Object.values(HEX)
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg
        viewBox="0 0 240 240"
        className="h-auto w-60 max-w-full"
        role="img"
        aria-label={`Roleta: ${itens.map((item, i) => `${i + 1} é ${nomeDoItem(item)}`).join(', ')}`}
      >
        {itens.map((item, i) => {
          const [x1, y1] = em(i - 0.5, 112)
          const [x2, y2] = em(i + 0.5, 112)
          const [nx, ny] = em(i, 88)
          const [tx, ty] = em(i, 48)
          return (
            <g key={nomeDoItem(item)}>
              <path
                d={`M120 120L${x1} ${y1}A112 112 0 0 1 ${x2} ${y2}Z`}
                fill={cores[i % cores.length]}
                stroke={COR.tinta}
                strokeWidth="4"
              />
              <circle cx={nx} cy={ny} r="16" fill="#fff" stroke={COR.tinta} strokeWidth="3" />
              <text
                x={nx}
                y={ny + 8}
                textAnchor="middle"
                style={{ ...BALOO, fontSize: 23, fill: COR.tinta }}
              >
                {i + 1}
              </text>
              <text
                x={tx}
                y={ty + 13}
                textAnchor="middle"
                style={{ ...BALOO, fontSize: 40, fill: COR.tinta }}
              >
                {nomeDoItem(item)}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="flex gap-2" role="img" aria-label={`Código: ${codigo.join(', ')}`}>
        {codigo.map((numero, i) => (
          <span
            key={numero}
            style={{
              ...BALOO,
              display: 'grid',
              placeItems: 'center',
              width: 60,
              height: 68,
              borderRadius: 16,
              fontSize: 36,
              color: COR.tinta,
              background: i === quantas ? COR.amareloClaro : '#fff',
              boxShadow: `inset 0 0 0 3px ${i === quantas ? COR.amarelo : COR.borda}`,
            }}
          >
            {numero}
          </span>
        ))}
      </div>
    </div>
  )
}

export function QuadroOrdenar({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'ordenar'>) {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-5">
      {q.pistas ? <Pistas pistas={q.pistas} /> : null}
      {q.vidro ? <Vidro itens={q.itens} /> : null}
      {q.roleta ? <Roleta itens={q.itens} codigo={q.roleta} quantas={v.length} /> : null}
      {q.folhas ? (
        <svg
          viewBox="-4 -4 388 288"
          className="h-auto w-80 max-w-full"
          role="img"
          aria-label="Folhas de papel, uma por cima da outra"
        >
          {q.folhas.map((f) => (
            <rect
              key={f.item}
              x={f.x * 38}
              y={f.y * 40}
              width={f.w * 38}
              height={f.h * 40}
              rx="8"
              fill={HEX[f.cor]}
              stroke={COR.tinta}
              strokeWidth="5"
            />
          ))}
        </svg>
      ) : null}
      <div className="flex flex-wrap items-stretch justify-center gap-3">
        {q.itens.map((item, i) => {
          const ordem = v.indexOf(i)
          const cor = q.folhas?.find((f) => f.item === i)?.cor
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: itens na ordem da config
              key={i}
              type="button"
              aria-label={`${nomeDoItem(item)}${ordem >= 0 ? `, lugar ${ordem + 1}` : ''}`}
              aria-pressed={ordem >= 0}
              disabled={travado}
              onClick={() => mudar(ordem >= 0 ? v.slice(0, ordem) : [...v, i])}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-2 border-0 p-3 transition active:translate-y-1',
                marks.has(`item-${i}`) && 'fg-wrong',
              )}
              style={{
                minWidth: 96,
                minHeight: 118,
                borderRadius: 20,
                background: ordem >= 0 ? COR.ilhaClara : '#fff',
                boxShadow: marks.has(`item-${i}`)
                  ? `0 0 0 5px ${COR.vermelho}`
                  : `inset 0 0 0 3px ${ordem >= 0 ? COR.ilha : COR.borda}, 0 5px 0 ${COR.bordaFundo}`,
              }}
            >
              {cor ? (
                <span
                  aria-hidden="true"
                  style={{
                    width: 46,
                    height: 34,
                    borderRadius: 8,
                    background: HEX[cor],
                    border: `3px solid ${COR.tinta}`,
                  }}
                />
              ) : null}
              <DesenhoDoItem item={item} lado={62} />
              {parado ? null : (
                <span
                  aria-hidden="true"
                  style={{
                    ...BALOO,
                    display: 'grid',
                    placeItems: 'center',
                    width: 36,
                    height: 36,
                    borderRadius: 99,
                    fontSize: 22,
                    color: '#fff',
                    background: ordem >= 0 ? COR.ilha : COR.borda,
                  }}
                >
                  {ordem >= 0 ? ordem + 1 : ''}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Malha ───────────────────────────────────────────────────────────────────────────────────

export function QuadroMalha({ q, v, travado, marks, mudar }: PropsDoQuadro<'malha'>) {
  const furo = q.modo === 'dobra'
  const lado = Math.min(76, 560 / q.colunas, 330 / q.linhas)
  const eixoV = q.modo !== 'deslizar' && q.eixo !== 'h'
  const eixoH = q.modo !== 'deslizar' && q.eixo !== 'v'
  return (
    <div className="flex justify-center">
      <div
        role="group"
        aria-label={
          furo
            ? 'Papel aberto com a marca da dobra'
            : q.modo === 'espelho'
              ? 'Malha com a linha do espelho'
              : 'Malha'
        }
        className="relative grid"
        style={{
          // No celular a malha encolhe junto com a tela, com as casas sempre quadradas.
          width: `min(${lado * q.colunas + 8}px, 78vw)`,
          gridTemplateColumns: `repeat(${q.colunas}, 1fr)`,
          border: `4px solid ${COR.tinta}`,
          borderRadius: 12,
          background: furo ? '#fff7d6' : '#fff',
        }}
      >
        {Array.from({ length: q.colunas * q.linhas }, (_, i) => {
          const dado = q.modelo.includes(i)
          const posto = v.includes(i)
          const cheio = dado || posto
          const cor = dado ? COR.ilha : marks.has(`malha-${i}`) ? COR.vermelho : COR.laranja
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: casas fixas da malha
              key={i}
              type="button"
              aria-label={`Linha ${Math.floor(i / q.colunas) + 1}, coluna ${(i % q.colunas) + 1}${dado ? ', já pintada' : ''}`}
              aria-pressed={cheio}
              disabled={travado || dado}
              onClick={() => mudar(posto ? v.filter((n) => n !== i) : [...v, i])}
              className="grid cursor-pointer place-items-center p-0"
              style={{
                width: '100%',
                aspectRatio: '1',
                border: `1.5px solid ${furo ? '#ecd9a8' : COR.borda}`,
                background: cheio && !furo ? cor : 'transparent',
              }}
            >
              {posto && marks.has(`malha-${i}`) ? (
                <svg
                  aria-hidden="true"
                  className="w-1/2 rounded-full"
                  style={{ background: COR.vermelho }}
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M5 5L19 19M5 19L19 5"
                    fill="none"
                    stroke="white"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              ) : null}
              {cheio && furo && !marks.has(`malha-${i}`) ? (
                <span
                  style={{
                    width: '55%',
                    aspectRatio: '1',
                    borderRadius: 99,
                    background: dado ? COR.tinta : cor,
                  }}
                />
              ) : null}
            </button>
          )
        })}
        {eixoV ? (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              pointerEvents: 'none',
              left: '50%',
              top: -12,
              bottom: -12,
              borderLeft: `6px ${furo ? 'dashed' : 'solid'} ${COR.rosa}`,
              marginLeft: -3,
            }}
          />
        ) : null}
        {eixoH ? (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              pointerEvents: 'none',
              top: '50%',
              left: -12,
              right: -12,
              borderTop: `6px ${furo ? 'dashed' : 'solid'} ${COR.rosa}`,
              marginTop: -3,
            }}
          />
        ) : null}
      </div>
    </div>
  )
}

// ── Sobrepor ────────────────────────────────────────────────────────────────────────────────

/** Uma figura parada e outra que anda por cima dela: o que as duas cobrem fica roxo. */
export function QuadroSobrepor({ q, v, travado, parado, mudar }: PropsDoQuadro<'sobrepor'>) {
  const [x, y] = [v[0] ?? 0, v[1] ?? 0]
  const fixa = casasNoLugar(q, q.fixa.casas, q.fixa.lugar) ?? []
  const anda = casasNoLugar(q, q.anda.casas, [x, y]) ?? []
  const lado = Math.min(64, 560 / q.colunas, 330 / q.linhas)
  const vai = (dx: number, dy: number, seta: string, para: string) => {
    const cabe = x + dx >= 0 && y + dy >= 0 && casasNoLugar(q, q.anda.casas, [x + dx, y + dy])
    return (
      <Botao
        label={`Levar para ${para}`}
        disabled={travado || !cabe}
        onClick={() => mudar([x + dx, y + dy])}
      >
        {seta}
      </Botao>
    )
  }
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-6">
      <div
        role="img"
        aria-label={`Malha com a figura ${q.fixa.nome} e a figura ${q.anda.nome}. ${anda.filter((casa) => fixa.includes(casa)).length} quadradinhos cobertos.`}
        className="grid"
        style={{
          width: `min(${lado * q.colunas + 8}px, 78vw)`,
          gridTemplateColumns: `repeat(${q.colunas}, 1fr)`,
          border: `4px solid ${COR.tinta}`,
          borderRadius: 12,
          background: '#fff',
        }}
      >
        {Array.from({ length: q.colunas * q.linhas }, (_, i) => {
          const [a, b] = [fixa.includes(i), anda.includes(i)]
          return (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: casas fixas da malha
              key={i}
              style={{
                aspectRatio: '1',
                border: `1.5px solid ${COR.borda}`,
                background:
                  a && b ? HEX.roxo : a ? HEX[q.fixa.cor] : b ? HEX[q.anda.cor] : 'transparent',
              }}
            />
          )
        })}
      </div>
      {parado ? null : (
        <div className="grid grid-cols-3 gap-2">
          <span />
          {vai(0, -1, '↑', 'cima')}
          <span />
          {vai(-1, 0, '←', 'a esquerda')}
          <span />
          {vai(1, 0, '→', 'a direita')}
          <span />
          {vai(0, 1, '↓', 'baixo')}
          <span />
        </div>
      )}
    </div>
  )
}

// ── Chance, pesquisa, pares e a figura parada ───────────────────────────────────────────────

const SIGLA_BOLA: Readonly<Record<string, string>> = {
  azul: 'Az',
  vermelho: 'Vm',
  amarelo: 'Am',
  verde: 'Vd',
  roxo: 'R',
  laranja: 'L',
}
function BolaDeSorteio({ cor }: Readonly<{ cor: string }>) {
  return (
    <g>
      <circle r="18" fill={HEX[cor]} stroke={COR.tinta} strokeWidth="2" />
      <circle cx="-6" cy="-10" r="3" fill="#fff" opacity=".78" />
      <text x="0" y="8" textAnchor="middle" style={{ ...BALOO, fontSize: 17, fill: COR.tinta }}>
        {SIGLA_BOLA[cor]}
      </text>
    </g>
  )
}
export function QuadroSaco({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'saco'>) {
  const colunas = q.total <= 6 ? 3 : 4
  const bolas = q.cores.flatMap((cor, i) =>
    Array.from({ length: v[i] ?? 0 }, (_, n) => ({ cor, id: `${cor}-${n}` })),
  )
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg
        viewBox="0 0 240 250"
        className="h-auto w-56"
        style={{
          borderRadius: 26,
          boxShadow: marks.has('saco') || marks.has('total') ? ANEL_ACESO : undefined,
        }}
        role="img"
        aria-label={`Saco com ${bolas.length} bolas`}
      >
        <svg x="0" y="10" width="240" height="230" aria-hidden="true">
          <SaquinhoArte className="size-full" />
        </svg>
        <rect x="35" y="102" width="170" height="116" rx="36" fill="#fff" opacity=".95" />
        <text
          x="120"
          y="95"
          textAnchor="middle"
          style={{ ...BALOO, fontSize: 24, fill: COR.tinta }}
        >
          {bolas.length} de {q.total}
        </text>
        {Array.from({ length: q.total }, (_, i) => {
          const k = q.total <= 6 ? 47 : 34
          const x = 120 + ((i % colunas) - (colunas - 1) / 2) * k
          const y = 160 + (Math.floor(i / colunas) - (Math.ceil(q.total / colunas) - 1) / 2) * k
          const bola = bolas[i]
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: os lugares no saco são fixos
            <g key={i} transform={`translate(${x} ${y}) scale(${k / 44})`}>
              {bola ? (
                <BolaDeSorteio cor={bola.cor} />
              ) : (
                <circle
                  r="17"
                  fill="#e5edf8"
                  stroke="#7391b8"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              )}
            </g>
          )
        })}
      </svg>
      {parado ? null : (
        <div className="flex flex-col gap-3">
          {q.cores.map((cor, i) => (
            <div key={cor} className="flex items-center gap-3">
              <svg width="42" height="42" viewBox="-21 -21 42 42" aria-hidden="true">
                <BolaDeSorteio cor={cor} />
              </svg>
              <Contador
                nome={`bolas ${PLURAL_DA_COR[cor]}`}
                valor={v[i] ?? 0}
                min={0}
                max={(v[i] ?? 0) + Math.max(0, q.total - bolas.length)}
                disabled={travado}
                onChange={(n) => mudar(troca(v, i, n))}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const coresPesquisa: Readonly<Record<string, string | undefined>> = {
  maca: HEX.vermelho,
  banana: HEX.amarelo,
  uva: HEX.roxo,
}
export function QuadroPesquisa({
  q,
  v,
  travado,
  parado,
  marks,
  mudar,
  compacto = false,
}: PropsDoQuadro<'pesquisa'> &
  Readonly<{
    /** As respostas e o gráfico lado a lado numa área estreita, com o mais em cima do menos. */
    compacto?: boolean
  }>) {
  const [contadas, contar] = useState<readonly number[]>([])
  // Um voto conserva a mesma altura quando outra coluna cresce.
  const teto = Math.max(6, q.respostas.length, ...v)
  const cheio = v.reduce((soma, n) => soma + n, 0) >= q.respostas.length
  return (
    <div
      className={cn(
        'flex w-full items-center justify-center',
        compacto ? 'gap-3' : 'flex-wrap gap-5',
      )}
    >
      <div
        className={cn(
          'flex flex-wrap justify-center p-3',
          compacto ? 'max-w-[20rem] gap-1.5' : 'max-w-[24rem] gap-2',
        )}
        style={cartao}
        role="group"
        aria-label="Respostas da turma"
      >
        {q.respostas.map((r, i) => {
          const item = q.categorias[r]
          if (!item) return null
          const on = contadas.includes(i)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: respostas na ordem
              key={i}
              type="button"
              aria-label={`${nomeDoItem(item)}${on ? ', já contada' : ''}`}
              aria-pressed={on}
              disabled={travado}
              onClick={() => contar(on ? contadas.filter((n) => n !== i) : [...contadas, i])}
              className="relative grid min-h-14 min-w-14 cursor-pointer place-items-center border-0 p-1"
              style={{
                borderRadius: 14,
                background: on ? COR.verdeClaro : COR.fundo3,
                boxShadow: on ? 'inset 0 0 0 3px ' + COR.verdeEscuro : undefined,
              }}
            >
              <DesenhoDoItem item={item.figura ? { figura: item.figura } : item} lado={42} />
              {on && (
                <span
                  aria-hidden="true"
                  className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full text-base font-black leading-none text-white"
                  style={{ background: COR.verdeEscuro }}
                >
                  ✓
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div
        className={cn('flex items-end justify-center gap-1', compacto ? '' : 'sm:gap-3')}
        role="group"
        aria-label="Gráfico"
      >
        {q.categorias.map((item, i) => (
          <div
            key={nomeDoItem(item)}
            className={cn(
              'flex flex-col items-center gap-1 px-1',
              compacto ? 'py-1' : 'py-2 sm:gap-2 sm:px-2',
            )}
            style={{
              borderRadius: 18,
              ...(marks.has(`coluna-${i}`) ? { boxShadow: ANEL_ACESO } : {}),
            }}
          >
            <span style={{ ...BALOO, fontSize: 26, color: COR.tinta }}>{v[i] ?? 0}</span>
            <div
              aria-hidden="true"
              className="flex flex-col-reverse"
              style={{
                height: 161,
                width: 62,
                background: COR.fundo3,
                borderRadius: '6px 6px 0 0',
                borderBottom: `5px solid ${COR.tinta}`,
              }}
            >
              {Array.from({ length: v[i] ?? 0 }, (_, n) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais
                  key={n}
                  style={{
                    height: 156 / teto - 2,
                    marginTop: 2,
                    borderRadius: 5,
                    background: coresPesquisa[item.figura ?? ''] ?? Object.values(HEX)[i],
                  }}
                />
              ))}
            </div>
            <DesenhoDoItem item={item} lado={42} />
            {parado ? null : (
              <div
                className={cn('flex flex-col-reverse gap-2', !compacto && 'sm:flex-row sm:gap-1')}
              >
                <Botao
                  label={`Tirar da coluna ${nomeDoItem(item)}`}
                  claro
                  disabled={travado || !v[i]}
                  onClick={() => mudar(troca(v, i, (v[i] ?? 0) - 1))}
                  style={{ minWidth: 54, minHeight: compacto ? 54 : 72, padding: 0 }}
                >
                  −
                </Botao>
                <Botao
                  label={`Pôr na coluna ${nomeDoItem(item)}`}
                  disabled={travado || cheio}
                  onClick={() => mudar(troca(v, i, (v[i] ?? 0) + 1))}
                  style={{ minWidth: 54, minHeight: compacto ? 54 : 72, padding: 0 }}
                >
                  +
                </Botao>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export function QuadroTabela({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'tabela'>) {
  const [linha, coluna] = v
  const titulo: CSSProperties = {
    ...BALOO,
    fontSize: 'clamp(16px, 4.4vw, 22px)',
    lineHeight: 1.1,
    color: COR.tinta,
  }
  const cabeca = (acesa: boolean): CSSProperties => ({
    borderRadius: 16,
    background: COR.fundo3,
    ...(acesa ? { boxShadow: ANEL_ACESO } : {}),
  })
  return (
    <div className="max-w-full p-1.5 sm:p-4" style={cartao}>
      <table className="border-separate border-spacing-1 sm:border-spacing-1.5">
        <thead>
          <tr>
            <td />
            {q.colunas.map((nome) => (
              <th
                key={nome}
                scope="col"
                className="px-1 py-2 text-center sm:px-3"
                style={{ ...titulo, ...cabeca(marks.has('coluna')) }}
              >
                {nome}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {q.linhas.map((item, l) => (
            <tr key={nomeDoItem(item)}>
              <th
                scope="row"
                className="px-1 py-1.5 text-center sm:px-4"
                style={{ ...titulo, ...cabeca(marks.has('linha')) }}
              >
                <DesenhoDoItem item={item} lado={44} />
              </th>
              {q.colunas.map((nome, c) => {
                const aqui = l === linha && c === coluna
                const caminho = !aqui && (linha ?? -1) >= 0 && (l === linha || c === coluna)
                return (
                  <td key={nome} className="p-0">
                    <button
                      type="button"
                      aria-label={`${nomeDoItem(item)}, ${nome}: ${q.valores[l]?.[c]}`}
                      aria-pressed={aqui}
                      disabled={travado || parado}
                      onClick={() => mudar([l, c])}
                      className="min-h-14 w-full min-w-14 cursor-pointer border-0 px-2 sm:min-w-24"
                      style={{
                        ...BALOO,
                        fontSize: 30,
                        borderRadius: 16,
                        color: COR.tinta,
                        background: aqui ? COR.amarelo : caminho ? COR.amareloClaro : '#fff',
                        boxShadow: `inset 0 0 0 3px ${aqui ? COR.tinta : COR.borda}`,
                      }}
                    >
                      {q.valores[l]?.[c]}
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function QuadroPares({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'pares'>) {
  const pares = v[0] ?? 0
  const soltas = q.quantos - pares * 2
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="flex min-h-40 max-w-[46rem] flex-wrap items-center justify-center gap-3 p-4"
        style={{ ...cartao, ...(marks.has('pares') ? { boxShadow: ANEL_ACESO } : {}) }}
        role="img"
        aria-label={`${pares} pares formados e ${soltas} sem par`}
      >
        {Array.from({ length: pares }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: pares iguais
            key={i}
            className="flex gap-1 p-2"
            style={{
              borderRadius: 99,
              background: COR.verdeClaro,
              boxShadow: `inset 0 0 0 3px ${COR.verde}`,
            }}
          >
            <FiguraDoAno nome={q.figura} lado={42} />
            <FiguraDoAno nome={q.figura} lado={42} />
          </span>
        ))}
        <Monte q={q} n={soltas} lado={46} />
      </div>
      {parado ? null : (
        <div className="flex gap-3">
          <Botao
            label="Separar um par"
            claro
            disabled={travado || pares < 1}
            onClick={() => mudar([pares - 1])}
          >
            Separar
          </Botao>
          <Botao
            label="Formar um par"
            disabled={travado || soltas < 2}
            onClick={() => mudar([pares + 1])}
          >
            Formar par
          </Botao>
        </div>
      )}
    </div>
  )
}

/** Linhas e colunas sem repetir: escolher a figura embaixo e tocar na casa (tocar de novo tira). */
export function QuadroLatino({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'latino'>) {
  const [mao, pegar] = useState(0)
  const lado = q.figuras.length
  const nome = (i: number) => (q.figuras[i] ? ANO_NOME[q.figuras[i]] : 'vazia')
  const dada = (casa: number) => q.dadas.some(([c]) => c === casa)
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="grid w-full gap-2 p-3"
        style={{
          ...cartao,
          maxWidth: lado * 100,
          gridTemplateColumns: `repeat(${lado}, minmax(0, 1fr))`,
        }}
      >
        {v.map((n, casa) => {
          const figura = q.figuras[n]
          const fixa = dada(casa)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: as casas não mudam de lugar
              key={casa}
              type="button"
              aria-label={`Linha ${Math.floor(casa / lado) + 1}, coluna ${(casa % lado) + 1}: ${nome(n)}`}
              disabled={travado || fixa}
              onClick={() => mudar(troca(v, casa, n === mao ? -1 : mao))}
              className={cn(
                'grid aspect-square min-h-14 cursor-pointer place-items-center border-0 p-1',
                marks.has(`casa-${casa}`) && 'fg-wrong',
              )}
              style={{
                borderRadius: 16,
                background: fixa ? COR.fundo3 : '#fff',
                boxShadow: marks.has(`casa-${casa}`)
                  ? `0 0 0 5px ${COR.vermelho}`
                  : `inset 0 0 0 3px ${fixa ? COR.azulLinha : COR.borda}`,
              }}
            >
              {figura ? <FiguraDoAno nome={figura} lado={56} /> : null}
            </button>
          )
        })}
      </div>
      {parado ? null : (
        <div className="flex flex-wrap justify-center gap-3" role="group" aria-label="Figuras">
          {q.figuras.map((figura, i) => (
            <button
              key={figura}
              type="button"
              aria-label={`Escolher: ${ANO_NOME[figura]}`}
              aria-pressed={mao === i}
              disabled={travado}
              onClick={() => pegar(i)}
              className="grid cursor-pointer place-items-center border-0 p-2 transition active:translate-y-1"
              style={{
                minWidth: 76,
                minHeight: 72,
                borderRadius: 20,
                background: mao === i ? COR.amareloClaro : '#fff',
                boxShadow:
                  mao === i
                    ? `0 0 0 5px ${COR.amarelo}`
                    : `inset 0 0 0 3px ${COR.borda}, 0 4px 0 ${COR.bordaFundo}`,
              }}
            >
              <FiguraDoAno nome={figura} lado={50} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function QuadroMostra({ q }: PropsDoQuadro<'mostra'>) {
  if (q.itens.every((item) => item.texto && item.figura)) {
    return (
      <div className="flex w-full flex-col items-center justify-center gap-3 sm:flex-row sm:items-stretch">
        {q.itens.map((item) => (
          <div
            key={nomeDoItem(item)}
            className="flex w-full max-w-sm items-center gap-2 p-2 sm:max-w-52 sm:flex-col sm:gap-3 sm:p-3 sm:text-center"
            style={{
              ...cartao,
              ...BALOO,
              fontSize: 'clamp(18px, 2.2vw, 23px)',
              lineHeight: 1.16,
              color: COR.tinta,
            }}
          >
            {item.figura && <FiguraDoAno nome={item.figura} lado={80} />}
            {item.texto}
          </div>
        ))}
      </div>
    )
  }
  const lado = q.itens.length === 1 ? 210 : q.itens.length < 4 ? 140 : 104
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      {q.itens.map((item, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: figuras na ordem
          key={i}
          role="img"
          aria-label={nomeDoItem(item)}
          className="grid place-items-center p-4"
          style={cartao}
        >
          <DesenhoDoItem item={item} lado={lado} />
        </span>
      ))}
    </div>
  )
}

/** O cartão A–E parado: as coisas da pergunta em fileiras, só para olhar. */
export function CenaDoCartao({
  cena,
}: Readonly<{ cena: Extract<CenaDoAno, { fileiras: unknown }> }>) {
  const { fileiras, legenda } = cena
  const maior = Math.max(...fileiras.map((fileira) => fileira.length))
  const lado =
    fileiras.length > 4 ? 34 : maior > 4 || fileiras.length > 2 ? 72 : maior > 1 ? 104 : 190
  const nomes =
    fileiras.length > 4
      ? `${fileiras.length} fileiras com ${maior} em cada uma, como na pergunta`
      : fileiras.map((fileira) => fileira.map(nomeDoItem).join(', ')).join('. ')
  return (
    <div
      className="flex flex-col items-center gap-2 p-4"
      style={cartao}
      role="img"
      aria-label={legenda ? `${nomes}. ${legenda}` : nomes}
    >
      {/* Alinhadas à esquerda: as fileiras se comparam uma embaixo da outra. */}
      <div className={cn('flex flex-col items-start', fileiras.length > 4 ? 'gap-0.5' : 'gap-2')}>
        {fileiras.map((fileira, f) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: fileiras na ordem
            key={f}
            className={cn('flex', fileira.some((i) => i.texto && i.figura) ? 'gap-7' : 'gap-3')}
          >
            {fileira.map((item, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: coisas na ordem
                key={i}
                className="flex flex-col items-center gap-1"
              >
                {item.figura ? (
                  <FiguraDoAno nome={item.figura} lado={lado} gira={item.gira} />
                ) : null}
                {item.texto ? (
                  <span
                    style={{
                      ...BALOO,
                      fontSize: item.figura ? 28 : 48,
                      lineHeight: 1.1,
                      color: COR.tinta,
                    }}
                  >
                    {item.texto}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        ))}
      </div>
      {legenda ? <Legenda>{legenda}</Legenda> : null}
    </div>
  )
}

// ── A planta, as contas de mesmo resultado e o problema inventado ───────────────────────────

type Desenho = NonNullable<Extract<QuadroDoAno, { tipo: 'planta' }>['fixos']>[number]['desenho']
/** As coisas da planta, vistas de cima. */
function DesenhoDaPlanta({ desenho, saida }: Readonly<{ desenho: Desenho; saida?: boolean }>) {
  const traco = { stroke: COR.tinta, strokeWidth: 4, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 80 80" className="block size-full" aria-hidden="true">
      {desenho === 'porta' ? (
        <>
          <path d="M14 66V14a52 52 0 0 1 52 52z" fill="#fff1d6" {...traco} strokeDasharray="7 6" />
          <path d="M14 12v56" stroke="#b45309" strokeWidth="9" strokeLinecap="round" />
        </>
      ) : desenho === 'portao' ? (
        <>
          <path d="M8 22v36M72 22v36" stroke={COR.tinta} strokeWidth="9" strokeLinecap="round" />
          <path
            d="M20 40h36m-12-13 13 13-13 13"
            fill="none"
            stroke={saida ? '#dc2626' : '#16a34a'}
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : desenho === 'janela' ? (
        <>
          <rect x="6" y="30" width="68" height="20" rx="3" fill="#bae6fd" {...traco} />
          <path d="M40 30v20M6 40h68" fill="none" {...traco} strokeWidth="3" />
        </>
      ) : desenho === 'cama' ? (
        <>
          <rect x="16" y="6" width="48" height="68" rx="7" fill="#93c5fd" {...traco} />
          <rect x="24" y="12" width="32" height="16" rx="6" fill="#fff" {...traco} />
          <path d="M16 36h48" fill="none" {...traco} />
        </>
      ) : desenho === 'mesa' ? (
        <>
          <rect x="12" y="18" width="56" height="44" rx="6" fill="#e7b777" {...traco} />
          <circle cx="40" cy="40" r="11" fill="#fff" {...traco} />
        </>
      ) : desenho === 'armario' ? (
        <>
          <rect x="8" y="20" width="64" height="40" rx="4" fill="#c4a07a" {...traco} />
          <path d="M40 20v40M34 40h1M46 40h1" fill="none" {...traco} strokeLinecap="round" />
        </>
      ) : desenho === 'sofa' ? (
        <>
          <rect x="6" y="14" width="68" height="52" rx="12" fill="#c4b5fd" {...traco} />
          <path d="M20 66V32h40v34M40 32v34" fill="none" {...traco} />
        </>
      ) : desenho === 'arvore' ? (
        <>
          <path
            d="M40 8c10 0 14 7 14 10 10 0 17 8 15 17 6 8 0 20-10 21-3 10-15 14-22 8-10 5-21-1-22-11C6 50 4 38 12 31 11 20 20 14 27 16c2-5 7-8 13-8z"
            fill="#4ade80"
            {...traco}
          />
          <circle cx="40" cy="39" r="7" fill="#92400e" />
        </>
      ) : desenho === 'bebedouro' ? (
        <>
          <rect x="14" y="14" width="52" height="52" rx="10" fill="#e2e8f0" {...traco} />
          <path
            d="M40 24c9 11 12 16 12 21a12 12 0 0 1-24 0c0-5 3-10 12-21z"
            fill="#38bdf8"
            {...traco}
          />
        </>
      ) : (
        <rect x="2" y="2" width="76" height="76" fill="#94a3b8" />
      )}
    </svg>
  )
}

export function QuadroPlanta({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'planta'>) {
  const [mao, pegar] = useState<number | null>(null)
  const montar = q.modo === 'montar'
  const pecas = q.pecas ?? []
  const fixos = q.fixos ?? []
  const entrada = fixos.find((f) => f.papel === 'entrada')?.casa ?? 0
  const trajeto = [entrada, ...v]
  const aqui = trajeto[trajeto.length - 1] ?? entrada
  const lado = Math.min(78, 600 / q.colunas, 330 / q.linhas)
  const levar = (i: number, casa: number) => {
    if (travado || !pecas[i]) return
    mudar(v.map((onde, j) => (j === i ? casa : casa >= 0 && onde === casa ? -1 : onde)))
    pegar(null)
  }
  const drag = useFaiscaDrag((id, destino) => levar(Number(id), Number(destino)))
  const vizinha = (casa: number) => {
    const dx = Math.abs((casa % q.colunas) - (aqui % q.colunas))
    const dy = Math.abs(Math.floor(casa / q.colunas) - Math.floor(aqui / q.colunas))
    return dx + dy === 1
  }
  const tocar = (casa: number) => {
    if (montar) {
      const dona = v.indexOf(casa)
      if (mao !== null) levar(mao, casa)
      else if (dona >= 0) pegar(dona)
      return
    }
    // Tocar num quadradinho já andado volta o caminho até ele.
    const ja = trajeto.indexOf(casa)
    if (ja >= 0) mudar(v.slice(0, ja))
    else mudar([...v, casa])
  }
  const soltas = v.flatMap((casa, i) => (montar && casa < 0 ? [i] : []))
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {q.pistas ? <Pistas pistas={q.pistas} compacto={montar} /> : null}
      {soltas.length && !parado ? (
        <div
          data-fg-drop="-1"
          role="group"
          aria-label="Peças da planta"
          className="flex w-full flex-wrap items-center justify-center gap-2"
        >
          {soltas.map((i) => {
            const peca = pecas[i]
            if (!peca) return null
            const naMao = mao === i
            return (
              <button
                key={peca.nome}
                type="button"
                aria-label={`Peça: ${peca.nome}`}
                aria-pressed={naMao}
                disabled={travado}
                {...drag.bind(String(i), travado)}
                onClick={drag.tap(() => pegar(naMao ? null : i))}
                className="flex cursor-pointer flex-col items-center border-0 p-2"
                style={{
                  ...drag.bind(String(i), travado).style,
                  ...BALOO,
                  minWidth: 60,
                  padding: '6px 3px',
                  width: 'min(21.5%, 90px)',
                  borderRadius: 14,
                  touchAction: 'none',
                  fontSize: 16,
                  color: COR.tinta,
                  background: naMao ? COR.amareloClaro : '#fff',
                  boxShadow: marks.has(`peca-${i}`)
                    ? `0 0 0 5px ${COR.vermelho}`
                    : naMao
                      ? `0 0 0 5px ${COR.amarelo}`
                      : `inset 0 0 0 3px ${COR.borda}, 0 4px 0 ${COR.bordaFundo}`,
                }}
              >
                <span className="block size-13">
                  <DesenhoDaPlanta desenho={peca.desenho} />
                </span>
                {peca.nome}
              </button>
            )
          })}
        </div>
      ) : null}
      <div
        role="group"
        aria-label="Planta vista de cima"
        className="grid"
        style={{
          width: `min(${lado * q.colunas + 16}px, 74vw)`,
          gridTemplateColumns: `repeat(${q.colunas}, 1fr)`,
          border: `8px solid ${COR.tinta}`,
          borderRadius: 10,
          background: montar ? '#fff7e6' : '#ecfccb',
        }}
      >
        {Array.from({ length: q.colunas * q.linhas }, (_, casa) => {
          const fixo = fixos.find((f) => f.casa === casa)
          const dona = montar ? v.indexOf(casa) : -1
          const coisa = fixo ?? pecas[dona]
          const passo = montar ? -1 : trajeto.indexOf(casa)
          const livre = montar
            ? mao !== null || dona >= 0
            : passo >= 0 || (vizinha(casa) && fixo?.papel !== 'movel')
          const errado = marks.has(`casa-${casa}`)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: casas fixas da planta
              key={casa}
              type="button"
              data-fg-drop={montar ? casa : undefined}
              aria-label={`Linha ${Math.floor(casa / q.colunas) + 1}, coluna ${(casa % q.colunas) + 1}${coisa ? `, ${coisa.nome}` : ''}${passo >= 0 ? ', no caminho' : ''}`}
              aria-pressed={dona >= 0 ? mao === dona : passo >= 0}
              disabled={travado || !livre}
              {...(dona >= 0 ? drag.bind(String(dona), travado) : {})}
              onClick={drag.tap(() => tocar(casa))}
              className="relative grid place-items-center overflow-hidden p-0"
              style={{
                aspectRatio: '1',
                width: '100%',
                touchAction: dona >= 0 ? 'none' : undefined,
                cursor: livre ? 'pointer' : 'default',
                border: `1.5px solid ${montar ? '#ecd9a8' : '#bbdc7a'}`,
                background:
                  dona >= 0 && mao === dona ? COR.amarelo : passo >= 0 ? '#fdba74' : 'transparent',
                boxShadow: errado ? `inset 0 0 0 5px ${COR.vermelho}` : undefined,
              }}
            >
              {coisa ? (
                <span className="block size-[88%]">
                  <DesenhoDaPlanta desenho={coisa.desenho} saida={fixo?.papel === 'saida'} />
                </span>
              ) : passo >= 0 ? (
                <span
                  aria-hidden="true"
                  style={{ ...BALOO, fontSize: 'clamp(17px, 3.4vw, 26px)', color: COR.tinta }}
                >
                  {passo}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      {montar ? null : (
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
          {fixos
            .filter((f, i) => fixos.findIndex((g) => g.nome === f.nome) === i)
            .map((f) => (
              <span
                key={f.nome}
                className="flex items-center gap-2"
                style={{ ...BALOO, fontWeight: 700, fontSize: 20, color: COR.tinta }}
              >
                <span className="block size-9">
                  <DesenhoDaPlanta desenho={f.desenho} saida={f.papel === 'saida'} />
                </span>
                {f.nome}
              </span>
            ))}
        </div>
      )}
    </div>
  )
}

export function QuadroContas({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'contas'>) {
  const mexer = (i: number, soma: number) =>
    mudar(troca(v, i, Math.max(0, Math.min(q.max - (q.max % q.passo), (v[i] ?? 0) + soma))))
  const sinal = q.op === '-' ? '−' : q.op
  const numero = (i: number, nome: string) => (
    <div
      role="group"
      aria-label={nome}
      className="flex flex-col-reverse items-center gap-1.5 rounded-2xl p-1 @min-[570px]:flex-row"
      style={{ background: COR.fundo3 }}
    >
      {parado ? null : (
        <Botao
          label={`Tirar: ${nome}`}
          claro
          disabled={travado || !v[i]}
          onClick={() => mexer(i, -q.passo)}
          style={{ minWidth: 56, padding: 0 }}
        >
          −
        </Botao>
      )}
      <output
        className="text-center text-[28px] @min-[570px]:text-[36px]"
        style={{ ...BALOO, minWidth: 56, color: COR.tinta }}
      >
        {v[i] || '?'}
      </output>
      {parado ? null : (
        <Botao
          label={`Pôr: ${nome}`}
          disabled={travado || (v[i] ?? 0) + q.passo > q.max}
          onClick={() => mexer(i, q.passo)}
          style={{ minWidth: 56, padding: 0 }}
        >
          +
        </Botao>
      )}
    </div>
  )
  return (
    <div className="@container flex w-full flex-col items-center gap-3">
      {Array.from({ length: q.quantas }, (_, i) => {
        const ruim = marks.has(`conta-${i}`)
        return (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: contas na ordem
            key={i}
            role="group"
            aria-label={`Conta ${i + 1}`}
            className="flex w-full max-w-[42rem] flex-wrap items-center justify-center gap-1 p-1.5 text-[24px] @min-[570px]:gap-3 @min-[570px]:p-3 @min-[570px]:text-[36px]"
            style={{ ...cartao, ...(ruim ? { boxShadow: `0 0 0 5px ${COR.vermelho}` } : {}) }}
          >
            {numero(2 * i, `primeiro número da conta ${i + 1}`)}
            <span style={{ ...BALOO, color: COR.ilhaEscura }}>{sinal}</span>
            {numero(2 * i + 1, `segundo número da conta ${i + 1}`)}
            <span style={{ ...BALOO, color: COR.tinta }}>= {q.alvo}</span>
          </div>
        )
      })}
    </div>
  )
}

export function QuadroProblema({ q, v, travado, parado, marks, mudar }: PropsDoQuadro<'problema'>) {
  /** Um pedaço por vez: o que a conferência apontou, o que a criança reabriu ou o próximo vazio. */
  const [reaberto, reabrir] = useState<number | null>(null)
  const apontado = v.findIndex((_, i) => marks.has(`lacuna-${i}`))
  const vazio = v.indexOf(-1)
  const atual = apontado >= 0 ? apontado : (reaberto ?? (vazio >= 0 ? vazio : v.length - 1))
  let lacuna = -1
  const partes = q.partes.map((parte) => {
    if ('opcoes' in parte) lacuna++
    return { parte, i: 'opcoes' in parte ? lacuna : -1 }
  })
  const frase = partes.map(({ parte, i }, n) => {
    const texto = 'opcoes' in parte ? parte.opcoes[v[i] ?? -1] : parte.texto
    const espaco = n && !/^[.,?]/.test(texto ?? '') ? ' ' : ''
    return { i, texto, espaco, n }
  })
  const dita = partes
    .map(({ parte, i }) => ('opcoes' in parte ? (parte.opcoes[v[i] ?? -1] ?? '…') : parte.texto))
    .join(' ')
    .replace(/ ([.,?])/g, '$1')
  const pronta = v.every((n) => n >= 0)
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div
        className="flex w-full max-w-[52rem] items-center gap-3 p-4"
        style={{ ...cartao, background: COR.amareloClaro }}
      >
        <p
          data-historia
          className="m-0 flex-1"
          style={{ ...BALOO, fontWeight: 700, fontSize: 25, lineHeight: 1.6, color: COR.tinta }}
        >
          {frase.map(({ i, texto, espaco, n }) => (
            <span key={n}>
              {espaco}
              {i < 0 ? (
                texto
              ) : (
                <button
                  type="button"
                  aria-label={texto ? `Trocar: ${texto}` : `Pedaço ${i + 1}, ainda vazio`}
                  disabled={travado || parado || !texto}
                  onClick={() => reabrir(i)}
                  className="border-0 text-left"
                  style={{
                    font: 'inherit',
                    display: 'inline-block',
                    padding: '0 10px',
                    borderRadius: 10,
                    background: '#fff',
                    color: texto ? COR.ilhaEscura : '#64748b',
                    boxShadow: `inset 0 0 0 2px ${texto ? COR.ilha : COR.borda}`,
                  }}
                >
                  {texto ?? i + 1}
                </button>
              )}
            </span>
          ))}
        </p>
        {pronta ? (
          <ZappyOuvirButton
            textos={[dita]}
            rotulo="Ouvir o meu problema"
            className="min-h-14 min-w-14"
          />
        ) : null}
      </div>
      {parado ? null : (
        <div className="grid w-full max-w-[52rem] grid-cols-1 gap-2.5">
          {partes.map(({ parte, i }) =>
            'opcoes' in parte && i === atual ? (
              <div
                key={i}
                role="group"
                aria-label={`Pedaço ${i + 1} da história`}
                className="flex items-center gap-2 p-2"
                style={{
                  ...cartao,
                  ...(marks.has(`lacuna-${i}`) ? { boxShadow: `0 0 0 5px ${COR.vermelho}` } : {}),
                }}
              >
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-full"
                  style={{ ...BALOO, fontSize: 20, color: '#fff', background: COR.ilha }}
                >
                  {i + 1}
                </span>
                <span className="flex flex-1 flex-wrap gap-2">
                  {parte.opcoes.map((texto, n) => (
                    <button
                      key={texto}
                      type="button"
                      aria-label={texto}
                      aria-pressed={v[i] === n}
                      disabled={travado}
                      onClick={() => {
                        // Com tudo escolhido, o pedaço continua aberto: dá para mudar de ideia.
                        reabrir(v.some((escolha, k) => k !== i && escolha < 0) ? null : i)
                        mudar(troca(v, i, n))
                      }}
                      className="flex-auto cursor-pointer border-0 px-2.5"
                      style={{
                        ...BALOO,
                        fontWeight: 700,
                        minHeight: 56,
                        minWidth: 64,
                        borderRadius: 16,
                        fontSize: 21,
                        lineHeight: 1.1,
                        color: COR.tinta,
                        background: v[i] === n ? COR.amarelo : COR.fundo3,
                        boxShadow: `inset 0 0 0 3px ${v[i] === n ? COR.tinta : COR.borda}`,
                      }}
                    >
                      {texto}
                    </button>
                  ))}
                </span>
              </div>
            ) : null,
          )}
        </div>
      )}
    </div>
  )
}
