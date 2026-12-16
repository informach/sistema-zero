'use client'

import { figurinhasTotal } from '@sistemazero/core/activity-games/explorador/m1'
import { type CSSProperties, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { Crianca } from '../av-a-parque'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL_ACESO,
  BALOO,
  CartasDeAlgarismo,
  Cena,
  COR,
  em,
  extenso,
  maiuscula,
  NUNITO,
  Quadro,
} from './m1-pecas'
import type { ExploradorGameProps } from './tipos'

/**
 * E01 · A loja de figurinhas (protótipo `E01-Figurinhas`). A loja (R1 e o brinquedo do cartão):
 * figurinhas soltas na mesa e envelopes que fecham com 10; tocar numa figurinha leva para o
 * envelope aberto, arrastar leva para o envelope de baixo do dedo. Comparar (R2): Dedé fixo e a
 * Debinha ganha pacotes de dez e soltas da loja até ficar igual.
 */
export function FigurinhasView(props: ExploradorGameProps<'figurinhas'>) {
  return props.config.stage === 'desenho' ? <Comparar {...props} /> : <Loja {...props} />
}

const CORES = ['#ffc02e', '#f368a6', '#1b5cf3', '#0f9a55', '#ff8a3d', '#6d3bf5']

/** A figurinha: cartãozinho com estrela colorida (46 × 58). */
function Figurinha({ cor }: Readonly<{ cor: string }>) {
  return (
    <svg width="46" height="58" viewBox="0 0 46 58" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="42"
        height="54"
        rx="8"
        fill="#fff"
        stroke={COR.tinta}
        strokeWidth="3"
      />
      <path
        d="M23 12l4.2 9 9.8 1.2-7.2 6.6 2 9.8-8.8-5-8.8 5 2-9.8-7.2-6.6 9.8-1.2z"
        fill={cor}
        stroke={COR.tinta}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** A casa de cada figurinha na mesa, com o tremidinho do protótipo. */
const casa = (i: number) => ({
  x: 28 + (i % 8) * 72 + ((i * 37) % 19) - 9,
  y: 66 + Math.floor(i / 8) * 90 + ((i * 53) % 23) - 11,
})

/**
 * Quais figurinhas já foram guardadas: a jogada guarda só quantas; a tela lembra quais (as
 * tocadas somem), e completa com as do fim quando a jogada muda por fora (recomeçar).
 */
function guardadasDe(ordem: readonly number[], quantas: number, total: number): number[] {
  const lista = ordem.filter((id) => id < total).slice(0, quantas)
  for (let id = total - 1; lista.length < quantas && id >= 0; id--)
    if (!lista.includes(id)) lista.push(id)
  return lista
}

function Loja({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: ExploradorGameProps<'figurinhas'>) {
  const loose = config.loose ?? 0
  const full = config.full ?? 0
  const packed = play.packed ?? []
  const stored = packed.reduce((sum, count) => sum + count, 0) - full * 10
  const [ordem, setOrdem] = useState<number[]>([])
  const guardadas = guardadasDe(ordem, stored, loose)
  const aberto = packed.findIndex((count) => count < 10)
  const tres = packed.length > 4
  const envH = tres ? 110 : 132
  const linhas = Math.ceil(loose / 8)
  const mesaH = Math.max(tres ? 280 : 300, 66 + (linhas - 1) * 90 + 68 + 22)
  const temCartas = mode !== 'toy' && Boolean(config.options?.length)
  const envRows = Math.ceil(packed.length / (tres ? 3 : 2))
  const direitaH = Math.max(mesaH, envRows * (envH + 18) + (temCartas ? 150 : 0))

  function guardar(id: number, alvo: number) {
    if (disabled || guardadas.includes(id)) return
    if (alvo < 0) {
      onSay('Todos os envelopes estão cheios!')
      return
    }
    if ((packed[alvo] ?? 10) >= 10) {
      onSay('Esse envelope já tem 10. Ele está fechado!')
      return
    }
    const next = packed.map((count, k) => (k === alvo ? count + 1 : count))
    setOrdem([...guardadas, id])
    onPlay({ ...play, packed: next })
    if (next[alvo] !== 10) return
    const cheios = next.filter((count) => count === 10).length
    const resto = loose - (stored + 1)
    if (mode === 'toy' && next.every((count) => count === 10))
      onSay(
        `Fechou mais um envelope! Conte: ${extenso(cheios)} dezenas e ${extenso(resto)} soltas. Volte ao cartão e escolha.`,
      )
    else if (resto < 10)
      onSay(
        `${maiuscula(extenso(cheios))} envelopes cheios! As que sobraram não fecham outro. Quantas figurinhas há?`,
      )
    else onSay('Fechou! Dez figurinhas.')
  }

  const drag = useFaiscaDrag((item, target) => {
    if (!item.startsWith('fig-') || !target.startsWith('env-')) return
    guardar(Number(item.slice(4)), Number(target.slice(4)))
  })
  const acesoEnv = marks.has('envelopes')
  const acesoSoltas = marks.has('soltas')

  return (
    <Cena>
      <Quadro largura={640} altura={mesaH} fundo={COR.madeira}>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ borderRadius: 28, boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}` }}
        />
        <span style={{ ...em(22, 20), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
          Mesa da loja
        </span>
        {Array.from({ length: loose }, (_, id) => id)
          .filter((id) => !guardadas.includes(id))
          .map((id) => {
            const p = casa(id)
            const b = drag.bind(`fig-${id}`, disabled)
            const arrastando = drag.dragging === `fig-${id}`
            const style: CSSProperties = {
              ...em(p.x, p.y, 58, 68),
              padding: '5px 6px',
              borderRadius: 12,
              touchAction: 'none',
              cursor: 'grab',
              zIndex: arrastando ? 30 : 2,
              transform: b.style?.transform,
              filter: acesoSoltas ? 'drop-shadow(0 0 6px #f36a2b)' : undefined,
            }
            return (
              <button
                key={id}
                type="button"
                aria-label={`Figurinha solta ${id + 1}`}
                disabled={disabled}
                onPointerDown={b.onPointerDown}
                onPointerMove={b.onPointerMove}
                onPointerUp={b.onPointerUp}
                onPointerCancel={b.onPointerCancel}
                onClick={drag.tap(() => guardar(id, aberto))}
                style={style}
              >
                <Figurinha cor={CORES[id % CORES.length] ?? COR.amarelo} />
              </button>
            )
          })}
      </Quadro>
      <Quadro largura={448} altura={direitaH} fundo="transparent" borda={false}>
        <div
          className={cn('absolute top-0 left-0 grid', acesoEnv && 'fg-wrong')}
          style={{
            width: 448,
            gap: 18,
            gridTemplateColumns: `repeat(${tres ? 3 : 2}, minmax(0, 1fr))`,
            padding: 6,
            boxSizing: 'border-box',
          }}
        >
          {packed.map((count, k) => {
            const cheio = count === 10
            const eAberto = k === aberto
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: o envelope é a posição
                key={k}
                type="button"
                data-fg-drop={`env-${k}`}
                aria-label={
                  cheio
                    ? `Envelope ${k + 1}: fechado com 10`
                    : `Envelope ${k + 1}: ${count}${eAberto ? ', aberto' : ''}`
                }
                disabled={disabled}
                onClick={() =>
                  onSay(
                    cheio
                      ? 'Esse envelope já tem 10. Ele está fechado!'
                      : 'Toque nas figurinhas da mesa: elas vêm para o envelope aberto.',
                  )
                }
                className="relative"
                style={{
                  height: envH - 6,
                  borderRadius: 20,
                  background: cheio ? COR.azul : '#fff',
                  boxShadow: acesoEnv
                    ? ANEL_ACESO
                    : eAberto
                      ? `0 0 0 5px ${COR.amarelo}, 0 6px 0 5px ${COR.amareloEscuro}`
                      : `0 0 0 3px ${COR.tinta}, 0 6px 0 3px ${COR.tinta}`,
                }}
              >
                <svg
                  aria-hidden="true"
                  width="100%"
                  height="100%"
                  viewBox="0 0 215 132"
                  preserveAspectRatio="none"
                  style={{ position: 'absolute', inset: 0 }}
                >
                  <path
                    d={`M12 30 L107 ${cheio ? 84 : 30} L203 30`}
                    fill="none"
                    stroke={cheio ? '#fff' : COR.tinta}
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                </svg>
                <span
                  aria-hidden="true"
                  style={{
                    ...BALOO,
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 10,
                    textAlign: 'center',
                    fontSize: 40,
                    color: cheio ? '#fff' : COR.noite,
                  }}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
        {temCartas ? (
          <div style={em(6, envRows * (envH + 18) + 8)}>
            <span
              style={{
                ...NUNITO,
                fontSize: 22,
                color: COR.noite,
                display: 'block',
                marginBottom: 14,
              }}
            >
              Quantas figurinhas?
            </span>
            <CartasDeAlgarismo
              options={config.options ?? []}
              value={play.answer ?? null}
              disabled={disabled}
              marks={marks}
              label="Quantas figurinhas há?"
              onPick={(answer) => onPlay({ ...play, answer })}
            />
          </div>
        ) : null}
      </Quadro>
    </Cena>
  )
}

// ── Comparar: Dedé e Debinha ─────────────────────────────────────────────────────────────

const BARRA = { w: 236, h: 44 }
const BOLA = 44

/** Um pacote de dez (barra com dez risquinhos) ou uma figurinha solta (bolinha). */
function Peca({ barra, cor, riscos }: Readonly<{ barra: boolean; cor: string; riscos: string }>) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 4,
        borderRadius: barra ? 8 : '50%',
        background: cor,
        boxShadow: `0 0 0 3px ${COR.tinta}`,
        backgroundImage: barra
          ? `repeating-linear-gradient(90deg, transparent 0 20px, ${riscos} 20px 22.8px)`
          : undefined,
      }}
    />
  )
}

const barraEm = (linha: number, k: number) => ({ x: 128, y: linha + k * 46 })
const bolaEm = (linha: number, k: number) => ({
  x: 388 + (k % 6) * 44,
  y: linha + Math.floor(k / 6) * 44,
})
const LINHA_DEDE = 10
const LINHA_DEB = 278

function Comparar({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: ExploradorGameProps<'figurinhas'>) {
  const goal = config.goal ?? 0
  const have = config.have ?? 0
  const shop = config.shop ?? { tens: 0, ones: 0 }
  const tens = play.tens ?? 0
  const ones = play.ones ?? 0
  const total = figurinhasTotal(config, play)
  const deb = { tens: Math.floor(have / 10), ones: have % 10 }
  const dede = { tens: Math.floor(goal / 10), ones: goal % 10 }

  function mudar(next: { tens: number; ones: number }) {
    if (disabled) return
    if (next.tens < 0 || next.ones < 0 || next.tens > shop.tens || next.ones > shop.ones) return
    onPlay({ ...play, ...next })
    const agora = have + next.tens * 10 + next.ones
    if (agora > goal)
      onSay(`Passou! Agora a Debinha tem ${agora}. Toque numa peça dela para devolver.`)
  }
  const dar = (barra: boolean) => mudar(barra ? { tens: tens + 1, ones } : { tens, ones: ones + 1 })
  const devolver = (barra: boolean) =>
    mudar(barra ? { tens: tens - 1, ones } : { tens, ones: ones - 1 })
  const drag = useFaiscaDrag((item, target) => {
    const [de, tipo] = item.split('-')
    if (de === 'loja' && target === 'debinha') dar(tipo === 'barra')
    if (de === 'deb' && target === 'loja') devolver(tipo === 'barra')
  })

  type Item = { key: string; x: number; y: number; barra: boolean }
  const fixos: (Item & { cor: string })[] = []
  for (let k = 0; k < dede.tens; k++)
    fixos.push({ key: `dt${k}`, ...barraEm(LINHA_DEDE, k), barra: true, cor: COR.noite })
  for (let k = 0; k < dede.ones; k++)
    fixos.push({ key: `do${k}`, ...bolaEm(LINHA_DEDE, k), barra: false, cor: COR.noite })
  for (let k = 0; k < deb.tens; k++)
    fixos.push({ key: `bt${k}`, ...barraEm(LINHA_DEB, k), barra: true, cor: '#7ea0ee' })
  for (let k = 0; k < deb.ones; k++)
    fixos.push({ key: `bo${k}`, ...bolaEm(LINHA_DEB, k), barra: false, cor: '#7ea0ee' })
  const ganhos: Item[] = [
    ...Array.from({ length: tens }, (_, k) => ({
      key: `deb-barra-${k}`,
      ...barraEm(LINHA_DEB, deb.tens + k),
      barra: true,
    })),
    ...Array.from({ length: ones }, (_, k) => ({
      key: `deb-bola-${k}`,
      ...bolaEm(LINHA_DEB, deb.ones + k),
      barra: false,
    })),
  ]
  const naLoja: Item[] = [
    ...Array.from({ length: shop.tens - tens }, (_, k) => ({
      key: `loja-barra-${k}`,
      x: 22,
      y: 56 + k * 50,
      barra: true,
    })),
    ...Array.from({ length: shop.ones - ones }, (_, k) => ({
      key: `loja-bola-${k}`,
      x: 22 + (k % 4) * 70,
      y: 250 + Math.floor(k / 4) * 60,
      barra: false,
    })),
  ]
  const peca = (item: Item, daLoja: boolean) => {
    const id = item.key
    const b = drag.bind(id, disabled)
    const arrastando = drag.dragging === id
    return (
      <button
        key={item.key}
        type="button"
        aria-label={`${item.barra ? 'Pacote de dez' : 'Figurinha solta'}${
          daLoja ? ' da loja, toque para dar à Debinha' : ' da Debinha, toque para devolver'
        }`}
        disabled={disabled}
        onPointerDown={b.onPointerDown}
        onPointerMove={b.onPointerMove}
        onPointerUp={b.onPointerUp}
        onPointerCancel={b.onPointerCancel}
        onClick={drag.tap(() => (daLoja ? dar(item.barra) : devolver(item.barra)))}
        style={{
          ...em(item.x, item.y, item.barra ? BARRA.w : BOLA, item.barra ? BARRA.h : BOLA),
          touchAction: 'none',
          cursor: 'grab',
          zIndex: arrastando ? 30 : 3,
          transform: arrastando ? b.style?.transform : undefined,
        }}
      >
        <Peca
          barra={item.barra}
          cor={daLoja ? COR.amarelo : COR.azul}
          riscos="rgba(15,26,51,.55)"
        />
      </button>
    )
  }
  const acesa = marks.has('debinha')

  return (
    <Cena>
      <Quadro largura={760} altura={516} fundo="transparent" borda={false}>
        <div
          aria-hidden="true"
          style={{
            ...em(0, 0, 760, 248),
            borderRadius: 26,
            background: '#fff',
            boxShadow: `inset 0 0 0 3px ${COR.azulClaro}`,
          }}
        />
        <div
          data-fg-drop="debinha"
          className={cn(acesa && 'fg-wrong')}
          style={{
            ...em(0, 266, 760, 250),
            borderRadius: 26,
            background: '#fff',
            border: `4px dashed ${COR.azul}`,
            boxSizing: 'border-box',
            boxShadow: acesa ? ANEL_ACESO : undefined,
          }}
        />
        <Pessoa nome="Dedé" indice={5} y={0} />
        <Pessoa nome="Debinha" indice={2} y={268} />
        <span style={{ ...em(664, 22), ...BALOO, fontSize: 54, color: COR.noite }}>{goal}</span>
        <span
          aria-live="polite"
          style={{ ...em(664, 290), ...BALOO, fontSize: 54, color: COR.azul }}
        >
          {total}
        </span>
        {fixos.map((item) => (
          <span
            key={item.key}
            aria-hidden="true"
            style={em(item.x, item.y, item.barra ? BARRA.w : BOLA, item.barra ? BARRA.h : BOLA)}
          >
            <Peca barra={item.barra} cor={item.cor} riscos="rgba(255,255,255,.6)" />
          </span>
        ))}
        {ganhos.map((item) => peca(item, false))}
      </Quadro>
      <Quadro largura={334} altura={516} fundo={COR.madeira} borda={false}>
        <div
          data-fg-drop="loja"
          className="absolute inset-0"
          style={{ borderRadius: 28, boxShadow: `inset 0 0 0 4px ${COR.madeiraBorda}` }}
        />
        <span style={{ ...em(22, 20), ...NUNITO, fontSize: 22, color: COR.madeiraTexto }}>
          Loja
        </span>
        {naLoja.map((item) => peca(item, true))}
      </Quadro>
    </Cena>
  )
}

/** A criança da linha (desenho do canvas) e o nome embaixo. */
function Pessoa({ nome, indice, y }: Readonly<{ nome: string; indice: number; y: number }>) {
  return (
    <div
      aria-hidden="true"
      style={{
        ...em(14, y + 14, 100),
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
      }}
    >
      <Crianca index={indice} width={74} height={96} />
      <span style={{ ...NUNITO, fontSize: 20, color: COR.tinta }}>{nome}</span>
    </div>
  )
}

// ── Cartão (rodada 3) ────────────────────────────────────────────────────────────────────

/** A figura do cartão: os envelopes cheios e as soltas, e a pergunta numa linha. */
export function FigurinhasCartao({
  envelopes,
  soltas,
}: Readonly<{ envelopes: number; soltas: number }>) {
  return (
    <svg
      role="img"
      aria-label={`${maiuscula(extenso(envelopes))} envelopes com dez figurinhas cada e ${soltas} figurinhas soltas.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill={COR.fundo} />
      <text
        x="552"
        y="44"
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="28"
        fill={COR.tinta}
      >
        {`Qual número tem ${envelopes} dezenas e ${soltas} unidades?`}
      </text>
      <g fontFamily="'Baloo 2', sans-serif" fontWeight="800" fontSize="34" fill={COR.noite}>
        {Array.from({ length: envelopes }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: envelopes iguais
          <g key={i} transform={`translate(${36 + i * 120} 80)`}>
            <rect
              width="104"
              height="70"
              rx="12"
              fill={COR.azulClaro}
              stroke={COR.tinta}
              strokeWidth="3"
            />
            <path d="M6 14 L52 40 L98 14" fill="none" stroke={COR.tinta} strokeWidth="3" />
            <text x="52" y="108" textAnchor="middle">
              10
            </text>
          </g>
        ))}
      </g>
      {Array.from({ length: soltas }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: figurinhas iguais
        <g key={i}>
          <rect
            x={560 + (i % 7) * 72}
            y={78 + Math.floor(i / 7) * 84}
            width="52"
            height="64"
            rx="8"
            fill="#fff"
            stroke={COR.tinta}
            strokeWidth="2.5"
          />
          <circle
            cx={586 + (i % 7) * 72}
            cy={110 + Math.floor(i / 7) * 84}
            r="12"
            fill={COR.amarelo}
            stroke={COR.tinta}
            strokeWidth="1.6"
          />
        </g>
      ))}
      <text
        x="800"
        y="252"
        textAnchor="middle"
        fontFamily="Nunito, sans-serif"
        fontWeight="900"
        fontSize="22"
        fill={COR.cinzaTexto}
      >
        {`${soltas} soltas`}
      </text>
    </svg>
  )
}
