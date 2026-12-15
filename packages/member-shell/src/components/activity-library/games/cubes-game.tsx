'use client'

import { RotateCcw, RotateCw, Ungroup } from 'lucide-react'
import { useRef, useState } from 'react'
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

/** Cubos em CSS 3D: a câmera só gira quando a criança mexe (botões ou arraste). */
export function Cubos3dGame({ config, play, disabled, marks, onPlay }: FaiscaGameProps<'cubos3d'>) {
  const [angle, setAngle] = useState(-35)
  const [apart, setApart] = useState(false)
  const dragFrom = useRef<{ x: number; angle: number } | null>(null)
  const spread = apart ? 1.7 : 1
  const xs = config.cubes.map(([x]) => x)
  const zs = config.cubes.map(([, , z]) => z)
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const cz = (Math.max(...zs) + Math.min(...zs)) / 2
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="fg-scene flex h-72 w-full max-w-md touch-none items-center justify-center rounded-3xl bg-sky-100"
        role="img"
        aria-label={`Torre de cubinhos${apart ? ', separados e numerados' : ''}`}
        onPointerDown={(event) => {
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
          {config.cubes.map(([x, y, z], index) => (
            <div
              key={`${x},${y},${z}`}
              className="fg-cube"
              style={{
                transform: `translate3d(${(x - cx) * SIZE * spread}px, ${-y * SIZE * spread}px, ${(z - cz) * SIZE * spread}px)`,
              }}
            >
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
        </div>
      </div>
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
      <AnswerCards
        options={config.options}
        value={play.answer}
        disabled={disabled}
        marks={marks}
        label="Quantos cubinhos?"
        onPick={(answer) => onPlay({ ...play, answer })}
      />
    </div>
  )
}
