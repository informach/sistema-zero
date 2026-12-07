import type { JSX, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Button, cn, Modal } from '#ui'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { cenaReadyArt, svgDataUrl } from '../../official-extensions/cena-viva/art'
import {
  CENA_COLUMNS,
  CENA_DEFAULT_SCENE,
  CENA_ROWS,
} from '../../official-extensions/cena-viva/stage'
import { CENA_STARTER_ACTOR } from '../../official-extensions/cena-viva/starter'

/**
 * A nova criação da Cena Viva (C7b-a), para as faixas Faísca e Explorador: o jogo nasce em
 * Blocos, com a Cena Viva, no palco 2D ou na mesa 3D. Quem ainda não lê (Faísca) escolhe pela
 * figura, e cada cartão tem o "Ouvir" com a voz do aparelho; a pergunta é dita ao abrir. O
 * Explorador tem também "Outro jogo", que abre a janela de sempre (Em branco, Jogo 2D, Jogo 3D).
 *
 * As figuras são as artes prontas do próprio palco (o gato na praia, na casa onde ele começa).
 */
export type CenaVivaCreationMode = 'faisca' | 'explorador'

export interface CenaVivaStartDialogProps {
  open: boolean
  mode: CenaVivaCreationMode
  onClose: () => void
  onCreate: (palco: '2d' | '3d') => Promise<void>
  /** Explorador: a janela de sempre, para um jogo com outros blocos. */
  onOther?: () => void
}

const QUESTION = 'Onde vai ser o seu jogo?'

const CHOICES = [
  {
    palco: '2d',
    title: 'No palco',
    speech: 'No palco. O seu jogo acontece numa cena, como um desenho.',
    hint: 'O jogo acontece numa cena, como um desenho.',
  },
  {
    palco: '3d',
    title: 'Na mesa 3D',
    speech: 'Na mesa 3D. Os personagens ficam em pé numa mesa, como brinquedos.',
    hint: 'Os personagens ficam em pé numa mesa, como brinquedos.',
  },
] as const

const OTHER_SPEECH = 'Outro jogo. Um jogo com outros blocos.'

export function CenaVivaStartDialog({
  open,
  mode,
  onClose,
  onCreate,
  onOther,
}: CenaVivaStartDialogProps): JSX.Element | null {
  const [creating, setCreating] = useState<'2d' | '3d' | null>(null)
  const [failed, setFailed] = useState(false)
  const busy = useRef(false)
  const faisca = mode === 'faisca'

  // A pergunta dita ao abrir, para quem ainda não lê (o toque que abriu a janela libera a voz).
  useEffect(() => {
    if (open && faisca) speak(`${QUESTION} ${CHOICES.map((c) => c.title).join(', ou ')}?`)
  }, [open, faisca])

  if (!open) return null

  const pick = async (palco: '2d' | '3d') => {
    if (busy.current) return
    busy.current = true
    setCreating(palco)
    setFailed(false)
    try {
      await onCreate(palco)
    } catch {
      setFailed(true)
    } finally {
      busy.current = false
      setCreating(null)
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!busy.current) onClose()
      }}
      title={QUESTION}
      footer={
        <Button variant="ghost" size="sm" onClick={onClose} disabled={creating !== null}>
          Voltar
        </Button>
      }
    >
      {failed ? (
        <p role="alert" className="mb-3 text-sm text-sz-error">
          Não deu para criar o jogo agora. Confira a conexão e tente de novo.
        </p>
      ) : null}
      <div
        className={cn('grid gap-3', onOther && !faisca ? 'sm:grid-cols-3' : 'grid-cols-2')}
        aria-busy={creating !== null || undefined}
      >
        {CHOICES.map((choice) => (
          <StartCard
            key={choice.palco}
            name={`cena-viva-${choice.palco}`}
            title={choice.title}
            hint={faisca ? undefined : choice.hint}
            speech={choice.speech}
            disabled={creating !== null}
            pending={creating === choice.palco}
            onPick={() => void pick(choice.palco)}
            figure={choice.palco === '2d' ? <StageFigure /> : <TableFigure />}
          />
        ))}
        {onOther && !faisca ? (
          <StartCard
            name="cena-viva-outro"
            title="Outro jogo"
            hint="Em branco, Jogo 2D ou Jogo 3D, com outros blocos."
            speech={OTHER_SPEECH}
            disabled={creating !== null}
            pending={false}
            onPick={onOther}
            figure={<OtherFigure />}
          />
        ) : null}
      </div>
    </Modal>
  )
}

function StartCard({
  name,
  title,
  hint,
  speech,
  disabled,
  pending,
  onPick,
  figure,
}: {
  name: string
  title: string
  hint: string | undefined
  speech: string
  disabled: boolean
  pending: boolean
  onPick: () => void
  figure: ReactNode
}): JSX.Element {
  return (
    <div className="relative">
      <button
        type="button"
        data-sz-start={name}
        disabled={disabled}
        onClick={onPick}
        className="flex h-full w-full flex-col items-stretch gap-2 rounded-2xl border-2 border-sz-border bg-sz-panel p-3 text-left transition-colors hover:border-sz-accent focus-visible:outline-2 focus-visible:outline-sz-focus disabled:cursor-not-allowed disabled:opacity-60"
      >
        {figure}
        <span className="block font-extrabold text-lg text-sz-fg">
          {pending ? 'Criando…' : title}
        </span>
        {hint ? <span className="block text-sm text-sz-fg-soft">{hint}</span> : null}
      </button>
      {speechAvailable() ? (
        <button
          type="button"
          aria-label={`Ouvir: ${title}`}
          title="Ouvir"
          onClick={() => speak(speech)}
          className="absolute top-2 right-2 grid size-11 place-items-center rounded-full border-2 border-sz-border bg-sz-bg text-xl hover:border-sz-accent focus-visible:outline-2 focus-visible:outline-sz-focus"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      ) : null}
    </div>
  )
}

/** O palco 2D: a praia com o gato na casa onde ele começa (coluna 1, linha 2 das 6 × 4). */
function StageFigure(): JSX.Element {
  const scene = cenaReadyArt(CENA_DEFAULT_SCENE)
  const actor = cenaReadyArt(CENA_STARTER_ACTOR)
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[59/30] w-full overflow-hidden rounded-xl bg-sz-bg"
    >
      {scene ? (
        <img src={svgDataUrl(scene.svg)} alt="" className="absolute inset-0 size-full" />
      ) : null}
      {actor ? (
        <img
          src={svgDataUrl(actor.svg)}
          alt=""
          className="absolute w-[18%] -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${((1 + 0.5) / CENA_COLUMNS) * 100}%`,
            top: `${((2 + 0.5) / CENA_ROWS) * 100}%`,
          }}
        />
      ) : null}
    </span>
  )
}

/** A mesa 3D: as mesmas 6 × 4 casas vistas de cima e de lado, com o gato em pé. */
function TableFigure(): JSX.Element {
  const actor = cenaReadyArt(CENA_STARTER_ACTOR)
  // Casa (coluna, linha) → ponto no desenho isométrico da mesa.
  const at = (column: number, row: number) => ({
    x: 100 + (column - row) * 18,
    y: 22 + (column + row) * 8,
  })
  const back = at(0, 0)
  const right = at(CENA_COLUMNS, 0)
  const front = at(CENA_COLUMNS, CENA_ROWS)
  const left = at(0, CENA_ROWS)
  const top = [back, right, front, left].map((p) => `${p.x},${p.y}`).join(' ')
  const lines: { from: { x: number; y: number }; to: { x: number; y: number } }[] = []
  for (let column = 1; column < CENA_COLUMNS; column++)
    lines.push({ from: at(column, 0), to: at(column, CENA_ROWS) })
  for (let row = 1; row < CENA_ROWS; row++)
    lines.push({ from: at(0, row), to: at(CENA_COLUMNS, row) })
  const cat = at(1.5, 2.5)
  return (
    <svg
      viewBox="0 0 236 120"
      aria-hidden="true"
      className="block aspect-[59/30] w-full rounded-xl bg-[#dff1ff]"
    >
      <polygon
        points={`${left.x},${left.y} ${front.x},${front.y} ${front.x},${front.y + 12} ${left.x},${left.y + 12}`}
        fill="#c99a52"
      />
      <polygon
        points={`${front.x},${front.y} ${right.x},${right.y} ${right.x},${right.y + 12} ${front.x},${front.y + 12}`}
        fill="#b0823e"
      />
      <polygon points={top} fill="#f3d9a4" stroke="#b0823e" strokeWidth="2" />
      {lines.map((line) => (
        <line
          key={`${line.from.x},${line.from.y}`}
          x1={line.from.x}
          y1={line.from.y}
          x2={line.to.x}
          y2={line.to.y}
          stroke="#b0823e"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      ))}
      {actor ? (
        <image href={svgDataUrl(actor.svg)} x={cat.x - 15} y={cat.y - 28} width="30" height="30" />
      ) : null}
    </svg>
  )
}

/** "Outro jogo": a folha em branco com blocos. */
function OtherFigure(): JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="grid aspect-[59/30] w-full place-items-center rounded-xl bg-sz-bg text-5xl"
    >
      🧩
    </span>
  )
}
