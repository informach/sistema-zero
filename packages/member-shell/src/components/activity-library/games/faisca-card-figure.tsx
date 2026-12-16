'use client'

import {
  createFaiscaGameState,
  type FaiscaGameConfig,
  type FaiscaGameConfigOf,
  type FaiscaGamePlayOf,
} from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import { avCardFigureA } from './av-jogos-a'
import { avCardFigureB } from './av-jogos-b'
import { avCardFigureC } from './av-jogos-c'
import { COMBO_STYLE, ComboFigure } from './combinations-game'
import { ChickIcon, WormIcon } from './counting-games'
import { Cubos3dGame } from './cubes-game'
import { exploradorCardFigure } from './explorador'
import { FAISCA_DAY_STYLE } from './faisca-game-kit'

/**
 * A figura do cartão de desafio, quando o brinquedo parado entregaria a resposta (as vagas das
 * minhocas, a roda inteira dos dias, o álbum com as casas contadas, os buracos tracejados do cubão).
 * Os desenhos seguem a proposta do Intermediário. Sem figura própria, o cartão mostra o brinquedo
 * parado, como antes: devolve `null`.
 */
export function faiscaCardFigure(config: FaiscaGameConfig): ReactNode | null {
  if (!config.card) return null
  const explorador = exploradorCardFigure(config)
  if (explorador !== undefined) return explorador
  // Avançado: cada grupo desenha a figura dos seus cartões (null = o brinquedo parado).
  const avancado = avCardFigureA(config) ?? avCardFigureB(config) ?? avCardFigureC(config)
  if (avancado) return avancado
  switch (config.mechanic) {
    case 'ninhos':
      return config.theme === 'filhotes' && config.perNest ? (
        <FilhotesFigure config={config} />
      ) : null
    case 'roda':
      return <DiasFigure config={config} />
    case 'combinacoes':
      return config.theme === 'sorvete' ? <SorveteFigure config={config} /> : null
    case 'cubos3d':
      return config.target ? <CubaoFigure config={config} /> : null
    default:
      return null
  }
}

const NUMBER_WORDS = [
  'zero',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
] as const
const word = (value: number) => NUMBER_WORDS[value] ?? String(value)
const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Os filhotes nos ninhos; só o primeiro “pensa” em quantas minhocas come (sem as vagas). */
function FilhotesFigure({ config }: Readonly<{ config: FaiscaGameConfigOf<'ninhos'> }>) {
  const per = config.perNest ?? 1
  return (
    <div
      role="img"
      aria-label={`${capitalized(word(config.nests))} filhotes em ninhos. O primeiro pensa em ${per === 2 ? 'duas' : word(per)} minhocas.`}
      className="flex flex-wrap items-end justify-center gap-4 rounded-3xl bg-sky-50 p-4"
    >
      {Array.from({ length: config.nests }, (_, nest) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: o número é a identidade do filhote
        <div key={nest} className="flex flex-col items-center gap-1">
          {nest === 0 ? (
            <span className="relative mb-2 flex items-center gap-1 rounded-3xl border-4 border-slate-800 bg-white px-3 py-2">
              {Array.from({ length: per }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: minhocas iguais
                <WormIcon key={index} className="h-6 w-10" />
              ))}
              <span className="absolute -bottom-3 left-5 size-4 rotate-45 border-r-4 border-b-4 border-slate-800 bg-white" />
            </span>
          ) : (
            <span className="h-14" />
          )}
          <span className="flex min-h-16 w-24 items-center justify-center rounded-3xl bg-amber-50">
            <ChickIcon full={false} />
          </span>
        </div>
      ))}
    </div>
  )
}

/** Ontem (ou hoje) à vista; os dias seguintes, escondidos com “?”. */
function DiasFigure({ config }: Readonly<{ config: FaiscaGameConfigOf<'roda'> }>) {
  const titles =
    config.label === 'ontem' ? ['Ontem', 'Hoje', 'Amanhã'] : ['Hoje', 'Amanhã', 'Depois de amanhã']
  const boxes = Array.from(
    { length: config.steps + 1 },
    (_, index) => titles[index] ?? `Daqui a ${word(index)} dias`,
  )
  const known = FAISCA_DAY_STYLE[config.start] ?? FAISCA_DAY_STYLE[0]
  const hidden = boxes.slice(1).map((title) => title.toLowerCase())
  const hiddenText =
    hidden.length > 1
      ? `${capitalized(hidden.slice(0, -1).join(', '))} e ${hidden.at(-1)} estão escondidos.`
      : `${capitalized(hidden[0] ?? '')} está escondido.`
  return (
    <div
      role="img"
      aria-label={`${boxes[0]} ${config.label === 'ontem' ? 'foi' : 'é'} ${known.name}. ${hiddenText}`}
      className="flex flex-wrap items-stretch justify-center gap-4 rounded-3xl bg-sky-50 p-4"
    >
      {boxes.map((title, index) => (
        <div key={title} className="flex w-32 flex-col items-center gap-2">
          <span className="font-black text-lg text-slate-700">{title}</span>
          {index === 0 ? (
            <span
              className="flex h-28 w-full flex-col items-center justify-center rounded-3xl font-black text-white shadow-[0_5px_0_rgb(0_0_0/0.18)]"
              style={{ background: known.color }}
            >
              <span className="text-3xl">{known.short}</span>
              <span className="text-base">{known.name}</span>
            </span>
          ) : (
            <span className="flex h-28 w-full items-center justify-center rounded-3xl border-4 border-dashed border-slate-400 bg-white font-black text-5xl text-slate-500">
              ?
            </span>
          )}
        </div>
      ))}
    </div>
  )
}

/** Os sabores, as coberturas e um sorvete de exemplo (sem a tabela, que daria a conta). */
function SorveteFigure({ config }: Readonly<{ config: FaiscaGameConfigOf<'combinacoes'> }>) {
  const names = (items: readonly (keyof typeof COMBO_STYLE)[]) =>
    items.map((item) => COMBO_STYLE[item].name.replace('Sorvete de ', '').toLowerCase())
  const list = (items: string[]) =>
    items.length > 1 ? `${items.slice(0, -1).join(', ')} e ${items.at(-1)}` : (items[0] ?? '')
  const flavors = names(config.rows)
  const toppings = names(config.columns)
  const first = config.rows[0]
  const firstTopping = config.columns[0]
  return (
    <div
      role="img"
      aria-label={`${capitalized(word(config.rows.length))} sabores de sorvete: ${list(flavors)}. ${capitalized(word(config.columns.length).replace('dois', 'duas'))} coberturas: ${list(toppings)}. Um sorvete tem um sabor e uma cobertura.`}
      className="flex flex-wrap items-end justify-center gap-6 rounded-3xl bg-sky-50 p-4"
    >
      <div className="flex flex-col items-center gap-2">
        <span className="font-black text-lg text-slate-700">Sabores</span>
        <div className="flex gap-2">
          {config.rows.map((row) => (
            <div key={row} className="flex flex-col items-center">
              <ComboFigure theme="sorvete" row={row} column={null} className="h-24 w-16" />
              <span className="font-bold text-sm">
                {COMBO_STYLE[row].name.replace('Sorvete de ', '')}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="font-black text-lg text-slate-700">Coberturas</span>
        <div className="flex gap-3">
          {config.columns.map((column) => (
            <span
              key={column}
              className="rounded-2xl px-4 py-3 font-black text-white"
              style={{ background: COMBO_STYLE[column].color }}
            >
              {COMBO_STYLE[column].name}
            </span>
          ))}
        </div>
      </div>
      {first && firstTopping ? (
        <div className="flex flex-col items-center gap-1 rounded-3xl border-4 border-dashed border-slate-300 bg-white px-4 py-2">
          <span className="font-black text-base text-slate-700">Um sorvete</span>
          <ComboFigure theme="sorvete" row={first} column={firstTopping} className="h-24 w-16" />
        </div>
      ) : null}
    </div>
  )
}

/** A construção sem os buracos tracejados e, ao lado, o cubão inteiro. */
function CubaoFigure({ config }: Readonly<{ config: FaiscaGameConfigOf<'cubos3d'> }>) {
  const [w, h, d] = config.target ?? [2, 2, 2]
  const full: [number, number, number][] = []
  for (let y = 0; y < h; y++)
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) full.push([x, y, z])
  const scene = (cubes: readonly (readonly [number, number, number])[]) => {
    const still = { ...config, cubes, target: undefined, card: undefined }
    return (
      <Cubos3dGame
        id="cartao"
        config={still}
        play={createFaiscaGameState(still).play as FaiscaGamePlayOf<'cubos3d'>}
        disabled
        marks={new Set()}
        mode="still"
        onPlay={() => {}}
        onSay={() => {}}
      />
    )
  }
  const top = config.cubes.filter(([, y]) => y > 0).length
  return (
    <div
      role="img"
      aria-label={`Uma construção de ${config.cubes.length} cubinhos: ${config.cubes.length - top} embaixo e ${top} em cima, no fundo. Ao lado, o cubão de ${full.length} cubinhos.`}
      className="grid grid-cols-2 gap-2 sm:gap-4"
    >
      <div aria-hidden="true" className="w-full">
        {scene(config.cubes)}
      </div>
      <div aria-hidden="true" className="w-full text-center">
        {scene(full)}
        <span className="mt-1 block font-black text-lg text-slate-600">o cubão</span>
      </div>
    </div>
  )
}
