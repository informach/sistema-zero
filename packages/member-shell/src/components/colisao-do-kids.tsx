import type { SceneAction, SceneState } from '@sistemazero/core/learning/scene'
import { Botao } from '@sistemazero/ui/kids'
import { Play, RotateCcw } from 'lucide-react'

type Colisao = SceneState['collisionPair']

// Arte do exercício de colisão da proposta de aula. O motor decide quais peças continuam no jogo.
const estrelas = Array.from({ length: 34 }, (_, i) => ({
  x: ((i * 197) % 790) + 5,
  y: ((i * 113) % 430) + 8,
  r: 1.5 + (i % 3),
  opacity: 0.35 + (i % 3) * 0.2,
}))
const pedras = [
  [170, 110],
  [400, 165],
  [640, 90],
] as const
const tiros = [
  [230, 260],
  [400, 239],
  [580, 240],
] as const

export function NaveDoKids({ par }: { par: Colisao }) {
  const quadro = par.frames
  return (
    <>
      <rect width="800" height="450" fill="#17204a" />
      {estrelas.map(({ x, y, r, opacity }) => (
        <circle key={x} cx={x} cy={y} r={r} opacity={opacity} fill="white" />
      ))}
      {!par.collided && (
        <circle cx="400" cy="191" r="82" fill="none" stroke="#ffc02e" strokeWidth="6" />
      )}
      {pedras.map(([x, y], i) =>
        par.rocks.includes(i) ? (
          <g
            key={x}
            transform={`translate(${x} ${y + quadro * (i === 1 ? 3 : 9)}) scale(${i === 2 ? 0.95 : 1.05})`}
          >
            <path
              d="M-40-8l14-28 30-8 30 16 8 28-16 28-30 12-28-12z"
              fill="#a48bd6"
              stroke="#6f55a8"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="-10" cy="-8" r="8" fill="#8468bd" />
            <circle cx="14" cy="10" r="6" fill="#8468bd" />
            <circle cx="12" cy="-20" r="4" fill="#8468bd" />
          </g>
        ) : !par.pairedAliases ? (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="46"
            fill="none"
            stroke="#8fa0cf"
            strokeWidth="4"
            strokeDasharray="9 10"
          />
        ) : null,
      )}
      {tiros.map(([x, y], i) =>
        par.shots.includes(i) ? (
          <rect
            key={x}
            x={x - 5}
            y={y - 20 - quadro * (i === 1 ? 4.4 : 7)}
            width="10"
            height="40"
            rx="5"
            fill="#65dfcf"
          />
        ) : !par.pairedAliases ? (
          <circle
            key={x}
            cx={x}
            cy={y}
            r="20"
            fill="none"
            stroke="#8fa0cf"
            strokeWidth="4"
            strokeDasharray="9 10"
          />
        ) : null,
      )}
      {par.pairedAliases && quadro <= 20 && (
        <g transform="translate(400 195)">
          <path
            d="M0-58l14 30 30-18-10 33 34 13-34 13 10 33-30-18L0 58l-14-30-30 18 10-33-34-13 34-13-10-33 30 18z"
            fill="#ffce69"
          />
          <circle r="20" fill="#fff" />
        </g>
      )}
      <g transform="translate(400 375)">
        <path d="M-18 40h36l-18 34z" fill="#ffb020" />
        <path d="M-58 44q4-46 30-58v58zM58 44q-4-46-30-58v58z" fill="#cf3f36" />
        <path
          d="M0-66q34 34 30 110h-60q-4-76 30-110z"
          fill="#f3f7ff"
          stroke="#9fb2d6"
          strokeWidth="4"
        />
        <circle cy="-4" r="13" fill="#4fb3e8" stroke="#1343b8" strokeWidth="4" />
      </g>
    </>
  )
}

export function EscolhasDaColisao({
  par,
  dispatch,
  comAcoes = true,
}: {
  comAcoes?: boolean
  par: Colisao
  dispatch: (acao: SceneAction) => void
}) {
  const linhas = [
    ['shot', 'Quais tiros saem?', 'O grupo dos tiros', 'O tiro que encostou', par.shotTarget],
    ['rock', 'Quais pedras saem?', 'O grupo das pedras', 'A pedra que encostou', par.rockTarget],
  ] as const
  return (
    <div className="kz-colisao">
      {linhas.map(([subject, pergunta, grupo, unico, valor]) => (
        <fieldset key={subject}>
          <legend>{pergunta}</legend>
          <div>
            {(['group', 'alias'] as const).map((target) => (
              <Botao
                key={target}
                papel="outro"
                aria-pressed={valor === target}
                onClick={() => dispatch({ type: 'command-target', subject, target })}
              >
                {target === 'group' ? grupo : unico}
              </Botao>
            ))}
          </div>
        </fieldset>
      ))}
      {comAcoes && (
        <div className="kz-colisao__acoes">
          <Botao papel="outro" icone={RotateCcw} onClick={() => dispatch({ type: 'reset' })}>
            Voltar ao começo
          </Botao>
          <Botao
            papel="outro"
            icone={Play}
            onClick={() => dispatch({ type: 'advance', seconds: 1 })}
          >
            Passar 1 segundo
          </Botao>
        </div>
      )}
    </div>
  )
}
