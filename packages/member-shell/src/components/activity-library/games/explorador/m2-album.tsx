'use client'

import type { FaiscaGameConfigOf } from '@sistemazero/core/activity-games'
import type {
  EXPLORADOR_BICHOS,
  EXPLORADOR_CASQUINHAS,
  EXPLORADOR_CHAPEUS,
  EXPLORADOR_SABORES,
} from '@sistemazero/core/activity-games/explorador/m2'
import { type ReactNode, useState } from 'react'
import { cn } from '../../../../lib/cn'
import { useFaiscaDrag } from '../faisca-game-kit'
import {
  ANEL_BRANCO,
  Botao,
  Cartas,
  maiuscula,
  NUNITO,
  Pergunta,
  palavra,
  palavraF,
  TINTA,
  useTreme,
  VERDE,
} from './m2-comum'
import type { ExploradorGameProps } from './tipos'

/**
 * E07 · Sem esquecer, sem repetir (protótipo `E07-Fotos`).
 * - Objeto: o estúdio (o bicho e o chapéu, arrastado ou tocado) e o álbum de 6 fotos; “Tirar
 *   foto” guarda a foto (a repetida treme e não entra); “Organizar” arruma o álbum em tabela. O
 *   álbum cheio confere.
 * - Desenho: a tabela de sorvetes (sabores × casquinhas) e a placa da casa proibida; tocar marca
 *   pode/proibido; as cartas dizem quantos sorvetes.
 * - Brinquedo do cartão: a tabela 4 × 3 de bichos e chapéus; cada toque tira a foto; cheia, aparecem
 *   as cartas.
 */

type Bicho = (typeof EXPLORADOR_BICHOS)[number]
type Chapeu = (typeof EXPLORADOR_CHAPEUS)[number]
type Sabor = (typeof EXPLORADOR_SABORES)[number]
type Casca = (typeof EXPLORADOR_CASQUINHAS)[number]

const NOME_BICHO: Record<Bicho, string> = {
  gato: 'gato',
  cachorro: 'cachorro',
  coelho: 'coelho',
  urso: 'urso',
}
const COR_CHAPEU: Record<Chapeu, string> = {
  vermelho: '#e23b3b',
  azul: '#1b5cf3',
  amarelo: '#ffc02e',
}
const SABOR: Record<Sabor, readonly [string, string]> = {
  morango: ['morango', '#f78fb3'],
  chocolate: ['chocolate', '#7b4a2a'],
  limao: ['limão', '#b5e26b'],
}
const CASCA: Record<Casca, readonly [string, string, string]> = {
  simples: ['simples', '#e8b46a', '#9a6a2a'],
  chocolate: ['de chocolate', '#6b3e1f', '#3d220f'],
}

const S = { stroke: TINTA, strokeWidth: 3, strokeLinejoin: 'round' as const }

function Rosto({ bicho }: Readonly<{ bicho: Bicho }>) {
  if (bicho === 'gato')
    return (
      <>
        <path d="M24 48 L27 14 L46 34 Z" fill="#f59f3a" {...S} />
        <path d="M76 48 L73 14 L54 34 Z" fill="#f59f3a" {...S} />
        <circle cx="50" cy="62" r="32" fill="#f59f3a" {...S} />
        <circle cx="39" cy="58" r="4.5" fill={TINTA} />
        <circle cx="61" cy="58" r="4.5" fill={TINTA} />
        <path d="M45 67 L55 67 L50 73 Z" fill="#f368a6" />
        <path
          d="M18 68 L38 70 M18 77 L38 74 M82 68 L62 70 M82 77 L62 74"
          stroke={TINTA}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    )
  if (bicho === 'cachorro')
    return (
      <>
        <circle cx="50" cy="62" r="32" fill="#c08a52" {...S} />
        <ellipse
          cx="20"
          cy="62"
          rx="11"
          ry="23"
          fill="#6b4423"
          {...S}
          transform="rotate(12 20 62)"
        />
        <ellipse
          cx="80"
          cy="62"
          rx="11"
          ry="23"
          fill="#6b4423"
          {...S}
          transform="rotate(-12 80 62)"
        />
        <ellipse cx="50" cy="76" rx="16" ry="12" fill="#f1d9b5" />
        <circle cx="39" cy="55" r="4.5" fill={TINTA} />
        <circle cx="61" cy="55" r="4.5" fill={TINTA} />
        <ellipse cx="50" cy="70" rx="6.5" ry="5" fill={TINTA} />
        <path d="M50 75 V 82" stroke={TINTA} strokeWidth="2.4" />
      </>
    )
  if (bicho === 'coelho')
    return (
      <>
        <ellipse cx="37" cy="22" rx="9" ry="24" fill="#ecebf4" {...S} />
        <ellipse cx="63" cy="22" rx="9" ry="24" fill="#ecebf4" {...S} />
        <ellipse cx="37" cy="24" rx="4" ry="15" fill="#f7b6cf" />
        <ellipse cx="63" cy="24" rx="4" ry="15" fill="#f7b6cf" />
        <circle cx="50" cy="64" r="30" fill="#ecebf4" {...S} />
        <circle cx="39" cy="60" r="4.5" fill={TINTA} />
        <circle cx="61" cy="60" r="4.5" fill={TINTA} />
        <ellipse cx="50" cy="70" rx="5" ry="3.6" fill="#f368a6" />
        <rect
          x="45"
          y="75"
          width="10"
          height="9"
          rx="2"
          fill="#fff"
          stroke={TINTA}
          strokeWidth="2"
        />
      </>
    )
  return (
    <>
      <circle cx="25" cy="36" r="12" fill="#8a5a2b" {...S} />
      <circle cx="75" cy="36" r="12" fill="#8a5a2b" {...S} />
      <circle cx="50" cy="62" r="32" fill="#8a5a2b" {...S} />
      <ellipse cx="50" cy="74" rx="15" ry="11" fill="#e0bf94" />
      <circle cx="39" cy="56" r="4.5" fill={TINTA} />
      <circle cx="61" cy="56" r="4.5" fill={TINTA} />
      <ellipse cx="50" cy="69" rx="6" ry="4.5" fill={TINTA} />
    </>
  )
}

function ChapeuForma({ cor }: Readonly<{ cor: string }>) {
  return (
    <>
      <path d="M34 28 L34 6 Q34 0 40 0 L60 0 Q66 0 66 6 L66 28 Z" fill={cor} {...S} />
      <rect x="34" y="18" width="32" height="7" fill={TINTA} opacity=".3" />
      <ellipse cx="50" cy="29" rx="31" ry="7" fill={cor} {...S} />
    </>
  )
}

/** O bicho (e o chapéu, se tiver) desenhado. */
export function BichoSvg({
  bicho,
  chapeu,
  className,
}: Readonly<{ bicho: Bicho; chapeu?: Chapeu | null; className?: string }>) {
  return (
    <svg viewBox="0 -6 100 106" aria-hidden="true" className={className}>
      <Rosto bicho={bicho} />
      {chapeu ? <ChapeuForma cor={COR_CHAPEU[chapeu]} /> : null}
    </svg>
  )
}

export function ChapeuSvg({ chapeu, className }: Readonly<{ chapeu: Chapeu; className?: string }>) {
  return (
    <svg viewBox="16 -4 68 40" aria-hidden="true" className={className}>
      <ChapeuForma cor={COR_CHAPEU[chapeu]} />
    </svg>
  )
}

function SorveteSvg({
  sabor,
  casca,
  className,
}: Readonly<{ sabor: Sabor; casca: Casca; className?: string }>) {
  const [, cor, linha] = CASCA[casca]
  return (
    <svg viewBox="0 10 100 90" aria-hidden="true" className={className}>
      <path
        d="M28 44 L50 96 L72 44 Z"
        fill={cor}
        stroke={linha}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M36 54 L60 82 M50 50 L66 66 M64 54 L42 80 M50 50 L36 66"
        stroke={linha}
        strokeWidth="2"
        opacity=".6"
      />
      <path
        d="M24 44 A26 26 0 0 1 76 44 Q70 52 64 46 Q57 54 50 46 Q43 54 36 46 Q30 52 24 44 Z"
        fill={SABOR[sabor][1]}
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Marca({ tipo }: Readonly<{ tipo: 'pode' | 'proibido' }>) {
  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="absolute top-1.5 right-1.5"
    >
      <circle cx="12" cy="12" r="11" fill={tipo === 'pode' ? '#0f9a55' : '#cf3f36'} />
      {tipo === 'pode' ? (
        <path
          d="M6.5 12.5l3.5 3.5 7.5-8"
          stroke="#fff"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      )}
    </svg>
  )
}

/** Uma casa de cabeçalho (o chapéu, a casquinha, o bicho, o sabor). */
function Cabeca({ children, className }: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <div
      className={cn(
        'sz-display flex items-center justify-center gap-1.5 rounded-[18px] px-1 text-[18px] font-extrabold @min-[44rem]:text-[22px]',
        className,
      )}
      style={{ background: VERDE.casa, color: VERDE.texto }}
    >
      {children}
    </div>
  )
}

export function AlbumJogo(props: ExploradorGameProps<'album'>) {
  if (props.config.stage === 'desenho') return <Sorvetes {...props} />
  if (props.config.stage === 'brinquedo') return <TabelaFotos {...props} />
  return <Estudio {...props} />
}

// ── Objeto: o estúdio e o álbum ──

function Estudio({ config, play, disabled, marks, onPlay, onSay }: ExploradorGameProps<'album'>) {
  const animals = config.animals ?? []
  const hats = config.hats ?? []
  const total = animals.length * hats.length
  const [bicho, setBicho] = useState(0)
  const [chapeu, setChapeu] = useState<number | null>(null)
  const [org, setOrg] = useState(false)
  const [repetida, tremer] = useTreme<number>()
  const [nova, setNova] = useState(-1)
  const drag = useFaiscaDrag((item, target) => {
    if (target === 'estudio') vestir(Number(item))
  })
  const bichoAtual = animals[bicho] ?? 'gato'
  const chapeuAtual = chapeu === null ? null : (hats[chapeu] ?? null)

  function vestir(index: number) {
    const hat = hats[index]
    if (!hat) return
    setChapeu(index)
    onSay(`O ${NOME_BICHO[bichoAtual]} de chapéu ${hat}.`)
  }
  function foto() {
    if (chapeu === null) {
      onSay('Ponha um chapéu no bicho primeiro.')
      return
    }
    const k = play.photos.findIndex(([b, c]) => b === bicho && c === chapeu)
    if (k >= 0) {
      tremer(k)
      onSay('Essa já tem! Veja no álbum.')
      return
    }
    const photos = [...play.photos, [bicho, chapeu] as const]
    setNova(photos.length - 1)
    onPlay({ ...play, photos })
    if (photos.length < total)
      onSay(
        `Foto ${photos.length}! ${photos.length === total - 1 ? 'Falta uma' : `Faltam ${total - photos.length}`}.`,
      )
  }
  function organizar() {
    const next = !org
    setOrg(next)
    onSay(
      next
        ? play.photos.length < total
          ? 'Na tabela, os lugares vazios mostram as fotos que faltam.'
          : 'Tudo organizado!'
        : 'Álbum na ordem das fotos.',
    )
  }

  const fotoCasa = (b: number, c: number, chave: string, k: number, falta: boolean) => {
    const animal = animals[b]
    const hat = hats[c]
    return (
      <div
        key={chave}
        role="img"
        aria-label={
          animal && hat && !falta
            ? `Foto: ${NOME_BICHO[animal]} de chapéu ${hat}`
            : animal && hat && org
              ? `Falta: ${NOME_BICHO[animal]} de chapéu ${hat}`
              : 'Lugar vazio'
        }
        className={cn(
          'grid aspect-[4/3] place-items-center rounded-[18px] @min-[44rem]:aspect-[17/15]',
          k === repetida && 'fg-wrong',
          k === nova && 'fg-pop',
        )}
        style={{
          background: falta ? 'transparent' : '#fff',
          boxShadow: falta
            ? `inset 0 0 0 3px ${marks.has(`falta-${b}-${c}`) ? '#cf3f36' : VERDE.linha}`
            : `0 0 0 3px ${TINTA}`,
        }}
      >
        {!falta && animal ? (
          <BichoSvg bicho={animal} chapeu={hat} className="h-[78%] w-[78%]" />
        ) : null}
      </div>
    )
  }

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-3 @min-[44rem]:flex-row @min-[44rem]:items-stretch @min-[44rem]:gap-4">
        {/* Em pé: o estúdio à esquerda; os bichos e os chapéus em duas linhas à direita. */}
        <div
          className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 rounded-[26px] p-3 @min-[44rem]:flex @min-[44rem]:w-[44%] @min-[44rem]:flex-col @min-[44rem]:items-stretch @min-[44rem]:gap-3"
          style={{ background: '#fff7e6', boxShadow: 'inset 0 0 0 3px #f0d9a8' }}
        >
          <div className="col-start-2 row-start-1 flex items-center gap-2 @min-[44rem]:gap-3">
            {animals.map((animal, index) => (
              <button
                key={animal}
                type="button"
                aria-label={NOME_BICHO[animal]}
                aria-pressed={bicho === index}
                disabled={disabled}
                onClick={() => setBicho(index)}
                className="grid size-[68px] shrink-0 place-items-center rounded-[20px] transition active:translate-y-1 @min-[44rem]:size-[104px] @min-[44rem]:rounded-[24px]"
                style={{
                  background: bicho === index ? '#fff3c4' : '#fff',
                  boxShadow:
                    bicho === index
                      ? `0 0 0 5px ${VERDE.main}, 0 6px 0 5px ${VERDE.deep}`
                      : ANEL_BRANCO,
                }}
              >
                <BichoSvg bicho={animal} className="size-[78%]" />
              </button>
            ))}
            <span
              className="sz-display hidden text-[22px] leading-[1.1] font-extrabold @min-[44rem]:inline"
              style={{ color: '#8a5a2b' }}
            >
              Escolha o bicho e o chapéu.
            </span>
          </div>
          <div
            data-fg-drop="estudio"
            role="img"
            aria-label={`${NOME_BICHO[bichoAtual]}${chapeuAtual ? ` de chapéu ${chapeuAtual}` : ' sem chapéu'}`}
            className="col-start-1 row-span-2 row-start-1 grid aspect-square w-[96px] place-items-center rounded-full @min-[44rem]:mx-auto @min-[44rem]:w-[52%] @min-[44rem]:max-w-[230px]"
            style={{ background: '#ffe9b8' }}
          >
            <BichoSvg bicho={bichoAtual} chapeu={chapeuAtual} className="h-[96%] w-[96%]" />
          </div>
          <div className="col-start-2 row-start-2 flex gap-2 @min-[44rem]:justify-center @min-[44rem]:gap-3">
            {hats.map((hat, index) => (
              <button
                key={hat}
                type="button"
                aria-label={`Chapéu ${hat}`}
                aria-pressed={chapeu === index}
                disabled={disabled}
                {...drag.bind(String(index), disabled)}
                onClick={drag.tap(() => vestir(index))}
                className="grid h-[60px] w-[62px] touch-none place-items-center rounded-[18px] transition @min-[44rem]:h-[96px] @min-[44rem]:w-[116px] @min-[44rem]:rounded-[22px]"
                style={{
                  background: chapeu === index ? '#fff3c4' : '#fff',
                  boxShadow:
                    chapeu === index
                      ? `0 0 0 5px ${VERDE.main}, 0 6px 0 5px ${VERDE.deep}`
                      : ANEL_BRANCO,
                  ...drag.bind(String(index), disabled).style,
                }}
              >
                <ChapeuSvg chapeu={hat} className="w-[80%]" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2 @min-[44rem]:gap-3">
          <span
            className="sz-display text-[22px] leading-none font-extrabold @min-[44rem]:text-[26px] @min-[44rem]:leading-normal"
            style={{ color: VERDE.texto }}
          >
            Álbum
          </span>
          {org ? (
            <div
              className="grid gap-2 @min-[44rem]:gap-2.5"
              style={{ gridTemplateColumns: `minmax(48px, 0.55fr) repeat(${hats.length}, 1fr)` }}
            >
              <span />
              {hats.map((hat) => (
                <Cabeca key={hat} className="h-[40px] @min-[44rem]:h-[52px]">
                  <ChapeuSvg chapeu={hat} className="h-[38px]" />
                </Cabeca>
              ))}
              {animals.map((animal, b) => (
                <div key={animal} className="contents">
                  <Cabeca>
                    <BichoSvg bicho={animal} className="size-[56px]" />
                  </Cabeca>
                  {hats.map((_, c) => {
                    const k = play.photos.findIndex(([pb, pc]) => pb === b && pc === c)
                    return fotoCasa(b, c, `${b}-${c}`, k, k < 0)
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div
              className="grid gap-2 @min-[44rem]:gap-3.5"
              style={{ gridTemplateColumns: `repeat(${Math.min(3, hats.length)}, 1fr)` }}
            >
              {Array.from({ length: total }, (_, k) => {
                const photo = play.photos[k]
                return photo
                  ? fotoCasa(photo[0], photo[1], `f${k}`, k, false)
                  : fotoCasa(0, 0, `f${k}`, k, true)
              })}
            </div>
          )}
          <div className="mt-auto flex gap-3 pt-1 @min-[44rem]:flex-wrap @min-[44rem]:gap-4">
            <Botao
              tom="amarelo"
              label="Tirar foto"
              disabled={disabled}
              onClick={foto}
              className="min-h-[68px] flex-1 gap-1.5 px-2 text-[22px] whitespace-nowrap @min-[44rem]:min-h-[80px] @min-[44rem]:px-5 @min-[44rem]:text-[28px]"
            >
              <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M4 8h3l2-3h6l2 3h3v11H4z"
                  fill="#fff"
                  stroke={TINTA}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="3.6" fill="#0b7a54" stroke={TINTA} strokeWidth="2" />
              </svg>
              Tirar foto
            </Botao>
            <Botao
              tom="contorno"
              label="Organizar"
              pressed={org}
              disabled={disabled}
              onClick={organizar}
              className="min-h-[68px] flex-1 gap-1.5 px-2 text-[22px] whitespace-nowrap @min-[44rem]:min-h-[80px] @min-[44rem]:px-5 @min-[44rem]:text-[26px]"
              style={
                org
                  ? {
                      background: VERDE.main,
                      color: '#fff',
                      boxShadow: `0 0 0 3px ${VERDE.main}, 0 8px 0 3px ${VERDE.deep}`,
                    }
                  : undefined
              }
            >
              <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                <rect
                  x="3"
                  y="4"
                  width="18"
                  height="16"
                  rx="2"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                />
                <path d="M3 10h18M3 15h18M9 4v16M15 4v16" stroke="currentColor" strokeWidth="2" />
              </svg>
              Organizar
            </Botao>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Desenho: a tabela de sorvetes e a placa ──

function Sorvetes({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
}: ExploradorGameProps<'album'>) {
  const flavors = config.flavors ?? []
  const cones = config.cones ?? []
  const forbidden = config.forbidden ?? []
  const [placaSabor, placaCasca] = forbidden[0] ?? [0, 0]
  const sabor = flavors[placaSabor] ?? 'morango'
  const casca = cones[placaCasca] ?? 'chocolate'
  const placa = `Não tem ${SABOR[sabor][0]} na casquinha ${CASCA[casca][0]}.`

  function marcar(index: number) {
    const ticks = play.ticks.map((value, other) => (other === index ? (value + 1) % 3 : value))
    onPlay({ ...play, ticks })
  }

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-5 @min-[48rem]:flex-row @min-[48rem]:items-start">
        <div
          className="grid min-w-0 flex-1 gap-2.5"
          style={{ gridTemplateColumns: `minmax(92px, 0.9fr) repeat(${cones.length}, 1fr)` }}
        >
          <span />
          {cones.map((cone) => (
            <Cabeca
              key={cone}
              className="h-[72px] flex-col gap-0 @min-[44rem]:flex-row @min-[44rem]:gap-2"
            >
              <svg viewBox="20 40 60 60" aria-hidden="true" className="h-[40px] w-[30px] shrink-0">
                <path
                  d="M28 44 L50 96 L72 44 Z"
                  fill={CASCA[cone][1]}
                  stroke={CASCA[cone][2]}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
              {CASCA[cone][0]}
            </Cabeca>
          ))}
          {flavors.map((flavor, row) => (
            <div key={flavor} className="contents">
              <Cabeca className="h-[100px]">
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 50 50"
                  aria-hidden="true"
                  className="shrink-0"
                >
                  <circle
                    cx="25"
                    cy="25"
                    r="20"
                    fill={SABOR[flavor][1]}
                    stroke={TINTA}
                    strokeWidth="3"
                  />
                </svg>
                {SABOR[flavor][0]}
              </Cabeca>
              {cones.map((cone, column) => {
                const index = row * cones.length + column
                const tick = play.ticks[index] ?? 0
                const fogo = marks.has(`proibida-${row}-${column}`)
                const marca = fogo ? 2 : tick
                return (
                  <button
                    key={cone}
                    type="button"
                    aria-label={`Sorvete de ${SABOR[flavor][0]} na casquinha ${CASCA[cone][0]}${marca === 1 ? ', pode' : marca === 2 ? ', proibido' : ''}`}
                    disabled={disabled}
                    onClick={() => marcar(index)}
                    className={cn(
                      'relative grid h-[100px] place-items-center rounded-[18px] transition active:translate-y-1',
                      fogo && 'fg-wrong',
                    )}
                    style={{
                      background: fogo ? '#fde8e6' : marca === 1 ? '#e6f6ec' : '#fff',
                      boxShadow: fogo ? '0 0 0 5px #cf3f36, 0 6px 0 5px #9e2a22' : ANEL_BRANCO,
                    }}
                  >
                    <SorveteSvg
                      sabor={flavor}
                      casca={cone}
                      className={cn('h-[80px] w-[80px]', marca === 2 && 'opacity-45')}
                    />
                    {marca === 1 ? (
                      <Marca tipo="pode" />
                    ) : marca === 2 ? (
                      <Marca tipo="proibido" />
                    ) : null}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        <div className="flex flex-col items-center gap-4 @min-[48rem]:w-[46%]">
          <div
            role="img"
            aria-label={`Placa: ${placa.charAt(0).toLowerCase()}${placa.slice(1)}`}
            className="flex w-full items-center gap-3.5 rounded-[24px] bg-white px-4 py-3"
            style={{ boxShadow: '0 0 0 4px #cf3f36, 0 7px 0 4px #9e2a22' }}
          >
            <svg viewBox="0 0 100 100" aria-hidden="true" className="size-[84px] shrink-0">
              <g transform="translate(0 -4)">
                <SorveteInterno sabor={sabor} casca={casca} />
              </g>
              <circle cx="50" cy="50" r="44" fill="none" stroke="#cf3f36" strokeWidth="8" />
              <path d="M19 81 L81 19" stroke="#cf3f36" strokeWidth="8" strokeLinecap="round" />
            </svg>
            <span
              className="sz-display text-[24px] leading-[1.1] font-extrabold"
              style={{ color: TINTA }}
            >
              {placa}
            </span>
          </div>
          <Pergunta className="text-center">Quantos sorvetes dá para fazer?</Pergunta>
          <Cartas
            options={config.options ?? []}
            value={play.answer}
            disabled={disabled}
            marks={marks}
            onPick={(answer) => onDecide?.({ ...play, answer })}
            className="@min-[48rem]:max-w-[300px]"
          />
        </div>
      </div>
    </div>
  )
}

/** O sorvete dentro de outro SVG (a placa). */
function SorveteInterno({ sabor, casca }: Readonly<{ sabor: Sabor; casca: Casca }>) {
  const [, cor, linha] = CASCA[casca]
  return (
    <>
      <path
        d="M28 44 L50 96 L72 44 Z"
        fill={cor}
        stroke={linha}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 44 A26 26 0 0 1 76 44 Q70 52 64 46 Q57 54 50 46 Q43 54 36 46 Q30 52 24 44 Z"
        fill={SABOR[sabor][1]}
        stroke={TINTA}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </>
  )
}

// ── Brinquedo do cartão: a tabela de fotos ──

function TabelaFotos({
  config,
  play,
  disabled,
  mode = 'play',
  marks,
  onPlay,
  onDecide,
  onSay,
}: ExploradorGameProps<'album'>) {
  const animals = config.animals ?? []
  const hats = config.hats ?? []
  const total = animals.length * hats.length
  const toy = mode === 'toy'
  const [errada, setErrada] = useState<number | null>(null)
  const cheia = play.photos.length === total

  function acender(b: number, c: number) {
    const tem = play.photos.some(([pb, pc]) => pb === b && pc === c)
    const photos = tem
      ? play.photos.filter(([pb, pc]) => pb !== b || pc !== c)
      : [...play.photos, [b, c] as const]
    setErrada(null)
    onPlay({ ...play, photos, answer: null })
    if (photos.length === total) onSay('A tabela está cheia! Quantas fotos?')
  }
  function escolher(n: number) {
    if (!toy) {
      onDecide?.({ ...play, answer: n })
      return
    }
    onPlay({ ...play, answer: n })
    if (n === total) {
      setErrada(null)
      onSay(`${maiuscula(palavraF(total))} fotos! Volte ao cartão e escolha.`)
      return
    }
    setErrada(n)
    onSay(
      n === animals.length + hats.length
        ? 'Somar não vale. Conte as fotos da tabela.'
        : `Conte de novo: são ${palavraF(animals.length)} linhas de ${palavra(hats.length)}.`,
    )
  }

  return (
    <div className="@container w-full py-1">
      <div className="flex flex-col gap-5 @min-[48rem]:flex-row @min-[48rem]:items-center">
        <div
          className="grid min-w-0 flex-1 gap-2"
          style={{ gridTemplateColumns: `minmax(64px, 0.7fr) repeat(${hats.length}, 1fr)` }}
        >
          <span />
          {hats.map((hat) => (
            <Cabeca key={hat} className="h-[60px]">
              <ChapeuSvg chapeu={hat} className="h-[42px]" />
            </Cabeca>
          ))}
          {animals.map((animal, b) => (
            <div key={animal} className="contents">
              <Cabeca className="h-[88px]">
                <BichoSvg bicho={animal} className="size-[70px]" />
              </Cabeca>
              {hats.map((hat, c) => {
                const on = play.photos.some(([pb, pc]) => pb === b && pc === c)
                return (
                  <button
                    key={hat}
                    type="button"
                    aria-label={`${on ? 'Foto' : 'Tirar foto'}: ${NOME_BICHO[animal]} de chapéu ${hat}`}
                    aria-pressed={on}
                    disabled={disabled}
                    onClick={() => acender(b, c)}
                    className="grid h-[88px] place-items-center rounded-[18px] transition active:translate-y-1"
                    style={{
                      background: on ? '#fff' : VERDE.fundo,
                      boxShadow: on
                        ? `0 0 0 3px ${TINTA}, 0 5px 0 3px ${TINTA}`
                        : `inset 0 0 0 3px ${VERDE.linha}`,
                    }}
                  >
                    <BichoSvg
                      bicho={animal}
                      chapeu={hat}
                      className={cn('size-[74px]', !on && 'opacity-0')}
                    />
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        {cheia ? (
          <div className="flex flex-col items-center gap-4 @min-[48rem]:w-[36%]">
            <Pergunta className="text-center">Quantas fotos ao todo?</Pergunta>
            <Cartas
              options={config.options ?? []}
              value={play.answer}
              disabled={disabled}
              marks={marks}
              passou={toy && play.answer === total}
              errada={errada}
              onPick={escolher}
              className="@min-[48rem]:max-w-[300px]"
            />
          </div>
        ) : null}
      </div>
    </div>
  )
}

/** A figura do cartão (R3): os bichos e os chapéus, com a pergunta. */
export function AlbumCartao({ config }: Readonly<{ config: FaiscaGameConfigOf<'album'> }>) {
  const animals = config.animals ?? []
  const hats = config.hats ?? []
  const nomes = animals.map((animal) => NOME_BICHO[animal]).join(', ')
  return (
    <svg
      role="img"
      aria-label={`${maiuscula(palavra(animals.length))} bichos: ${nomes}. ${maiuscula(palavra(hats.length))} chapéus: ${hats.join(', ')}.`}
      viewBox="0 0 1104 262"
      className="h-auto w-full"
    >
      <rect x="0" y="0" width="1104" height="262" rx="22" fill="#f3faf6" />
      <text
        x="552"
        y="42"
        textAnchor="middle"
        fontFamily={NUNITO}
        fontWeight="900"
        fontSize="27"
        fill={TINTA}
      >
        {`Há ${animals.length} bichos e ${hats.length} chapéus. Quantas fotos diferentes dá para tirar?`}
      </text>
      <rect
        x="30"
        y="70"
        width="590"
        height="170"
        rx="20"
        fill="#fff7e6"
        stroke="#f0d9a8"
        strokeWidth="3"
      />
      {animals.map((animal, i) => (
        <svg key={animal} x={48 + i * 142} y={92} width={120} height={120} viewBox="0 -6 100 106">
          <Rosto bicho={animal} />
        </svg>
      ))}
      <rect
        x="660"
        y="70"
        width="414"
        height="170"
        rx="20"
        fill="#fff"
        stroke="#9cd1b5"
        strokeWidth="3"
      />
      {hats.map((hat, i) => (
        <svg key={hat} x={676 + i * 132} y={118} width={120} height={76} viewBox="16 -4 68 40">
          <ChapeuForma cor={COR_CHAPEU[hat]} />
        </svg>
      ))}
    </svg>
  )
}
