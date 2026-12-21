'use client'

import { RotateCcw, RotateCw, Ungroup } from 'lucide-react'
import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { AnswerCards, type FaiscaGameProps, GameButton } from './faisca-game-kit'

const SIZE = 56
const FACES = [
  { name: 'front', transform: `translateZ(${SIZE / 2}px)`, shade: 1 },
  { name: 'back', transform: `rotateY(180deg) translateZ(${SIZE / 2}px)`, shade: 0.7 },
  { name: 'right', transform: `rotateY(90deg) translateZ(${SIZE / 2}px)`, shade: 0.82 },
  { name: 'left', transform: `rotateY(-90deg) translateZ(${SIZE / 2}px)`, shade: 0.75 },
  { name: 'top', transform: `rotateX(90deg) translateZ(${SIZE / 2}px)`, shade: 1.12 },
  { name: 'bottom', transform: `rotateX(-90deg) translateZ(${SIZE / 2}px)`, shade: 0.6 },
] as const

type Cell = readonly [number, number, number]
const key = ([x, y, z]: Cell) => `${x},${y},${z}`

/** Buraco tracejado (caixa a completar) e cubinho que a criança pôs. */
const HOLE_FACE: CSSProperties = {
  background: 'rgb(224 242 254 / 0.35)',
  border: '3px dashed #0369a1',
}
const ADDED_FACE: CSSProperties = { background: '#22c55e' }

/** Cubos em CSS 3D: a câmera só gira quando a criança mexe (botões ou arraste). */
export function Cubos3dGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'cubos3d'>) {
  const [angle, setAngle] = useState(-35)
  const [apart, setApart] = useState(false)
  const dragFrom = useRef<{ x: number; angle: number } | null>(null)
  // Errou para menos: o jogo ajuda sozinho, como no canvas (gira para ver atrás ou separa).
  const turnHelp = marks.has('ajuda-girar')
  const splitHelp = marks.has('ajuda-separar')
  useEffect(() => {
    if (turnHelp) setAngle((value) => value + 180)
  }, [turnHelp])
  useEffect(() => {
    if (!splitHelp) return
    setApart(true)
    const timer = setTimeout(() => onSay('Separei os cubinhos. Agora conte um por um.'), 2600)
    return () => clearTimeout(timer)
  }, [splitHelp, onSay])
  const spread = apart ? 1.7 : 1
  const target = config.target
  const taken = new Set(config.cubes.map(key))
  const added = play.added ?? []
  const addedKeys = new Set(added.map(key))
  /** Os buracos da caixa, de baixo para cima (só existe com `target`). */
  const holes: Cell[] = []
  if (target)
    for (let y = 0; y < target[1]; y++)
      for (let z = 0; z < target[2]; z++)
        for (let x = 0; x < target[0]; x++) if (!taken.has(`${x},${y},${z}`)) holes.push([x, y, z])
  const xs = target ? [0, target[0] - 1] : config.cubes.map(([x]) => x)
  const zs = target ? [0, target[2] - 1] : config.cubes.map(([, , z]) => z)
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const cz = (Math.max(...zs) + Math.min(...zs)) / 2
  const place = ([x, y, z]: Cell) =>
    `translate3d(${(x - cx) * SIZE * spread}px, ${-y * SIZE * spread}px, ${(cz - z) * SIZE * spread}px)`
  const interactive = Boolean(target) && mode !== 'still' && !disabled
  const toggle = (cell: Cell) => {
    const id = key(cell)
    if (addedKeys.has(id)) {
      onPlay({ ...play, added: added.filter((item) => key(item) !== id) })
      return
    }
    const next = [...added, cell]
    onPlay({ ...play, added: next })
    onSay(`${next.length}`)
  }
  // Com buracos para tocar, a cena é um grupo; sem eles, uma figura só.
  const sceneLabel = target
    ? { role: 'group', 'aria-label': 'Construção de cubinhos com buracos tracejados' }
    : { role: 'img', 'aria-label': `Torre de cubinhos${apart ? ', separados e numerados' : ''}` }
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="fg-scene flex h-72 w-full max-w-md touch-none items-center justify-center rounded-3xl bg-sky-100"
        {...sceneLabel}
        onPointerDown={(event) => {
          if (mode === 'still') return
          // Tocar num buraco põe o cubinho; só o fundo gira a construção.
          if ((event.target as Element).closest?.('button')) return
          dragFrom.current = { x: event.clientX, angle }
          event.currentTarget.setPointerCapture?.(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (dragFrom.current)
            setAngle(dragFrom.current.angle + (event.clientX - dragFrom.current.x) * 0.6)
        }}
        onPointerUp={() => {
          dragFrom.current = null
        }}
        onPointerCancel={() => {
          dragFrom.current = null
        }}
      >
        <div
          className="fg-world"
          style={{ transform: `translateY(${SIZE}px) rotateX(-24deg) rotateY(${angle}deg)` }}
        >
          {config.cubes.map((cell, index) => (
            <div key={key(cell)} className="fg-cube" style={{ transform: place(cell) }}>
              {FACES.map((face) => (
                <div
                  key={face.name}
                  className="fg-face"
                  style={{ transform: face.transform, filter: `brightness(${face.shade})` }}
                >
                  {apart && (face.name === 'front' || face.name === 'top') ? index + 1 : ''}
                </div>
              ))}
            </div>
          ))}
          {holes.map((cell, index) => {
            const filled = addedKeys.has(key(cell))
            const faces = FACES.map((face) => (
              <div
                key={face.name}
                className="fg-face"
                style={{
                  transform: face.transform,
                  filter: `brightness(${face.shade})`,
                  ...(filled ? ADDED_FACE : HOLE_FACE),
                }}
              />
            ))
            return interactive ? (
              <button
                key={key(cell)}
                type="button"
                aria-label={`Buraco ${index + 1}${filled ? ', com cubinho' : ''}`}
                aria-pressed={filled}
                onClick={() => toggle(cell)}
                className="fg-cube border-0 bg-transparent p-0"
                style={{ transform: place(cell) }}
              >
                {faces}
              </button>
            ) : (
              <div key={key(cell)} className="fg-cube" style={{ transform: place(cell) }}>
                {faces}
              </div>
            )
          })}
        </div>
      </div>
      {mode === 'still' ? null : (
        <div className="flex flex-wrap justify-center gap-2">
          <GameButton label="Girar para a esquerda" onClick={() => setAngle(angle - 45)}>
            <RotateCcw className="size-7" aria-hidden="true" />
          </GameButton>
          <GameButton label="Girar para a direita" onClick={() => setAngle(angle + 45)}>
            <RotateCw className="size-7" aria-hidden="true" />
          </GameButton>
          <GameButton
            label={apart ? 'Juntar os cubinhos' : 'Separar os cubinhos'}
            tone="violet"
            pressed={apart}
            onClick={() => setApart(!apart)}
          >
            <Ungroup className="size-7" aria-hidden="true" />
          </GameButton>
        </div>
      )}
      {mode === 'play' ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          label={target ? 'Quantos faltam?' : 'Quantos cubinhos?'}
          onPick={(answer) => onPlay({ ...play, answer })}
        />
      ) : null}
    </div>
  )
}
