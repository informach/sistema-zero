import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import type { JSX, ReactNode } from 'react'
import { useRef, useState } from 'react'
import { Button, cn, Modal } from '#ui'
import { speak, speechAvailable } from '../../core/deviceSpeech'
import { cenaReadyArt, svgDataUrl } from '../../official-extensions/cena-viva/art'
import {
  CENA_COLUMNS,
  CENA_DEFAULT_SCENE,
  CENA_ROWS,
  CENA_STARTER_ACTOR,
  CENA_STARTER_CELL,
} from '../../official-extensions/cena-viva/stageGrid'
import {
  CENA_VIVA_START_CHOICES,
  CENA_VIVA_START_FAILURE,
  CENA_VIVA_START_OTHER,
  CENA_VIVA_START_QUESTION,
} from './cenaVivaStartSpeech'

/**
 * A nova criação da Cena Viva (C7b-a), para as faixas Faísca e Explorador: o jogo nasce em
 * Blocos, com a Cena Viva, no palco 2D ou na mesa 3D. Quem ainda não lê (Faísca) escolhe pela
 * figura, e cada cartão tem o "Ouvir" com a voz do aparelho; a pergunta é dita pela lista, no toque
 * que abre a janela (`cenaVivaStartSpeech.ts`, o aviso do iOS). "Outro jogo" abre a janela de
 * sempre: no Explorador sempre, na Faísca quando a criança tem blocos de outros jogos (nada liberado
 * é retirado). A falha é escrita e dita, separando "não está liberado" (a recusa do servidor) de
 * "não deu agora" (rede ou servidor).
 *
 * Módulo carregado sob demanda e leve: as figuras usam só as artes prontas e as medidas do palco
 * (`stageGrid.ts`), sem o catálogo, o codec ou a IR.
 */
export type CenaVivaCreationMode = 'faisca' | 'explorador'

export interface CenaVivaStartDialogProps {
  open: boolean
  mode: CenaVivaCreationMode
  onClose: () => void
  onCreate: (palco: '2d' | '3d') => Promise<void>
  /** "Outro jogo": a janela de sempre, para um jogo com os outros blocos. Ausente, sem o cartão. */
  onOther?: () => void
}

type Failure = keyof typeof CENA_VIVA_START_FAILURE

export function CenaVivaStartDialog({
  open,
  mode,
  onClose,
  onCreate,
  onOther,
}: CenaVivaStartDialogProps): JSX.Element | null {
  const [creating, setCreating] = useState<'2d' | '3d' | null>(null)
  const [failure, setFailure] = useState<Failure | null>(null)
  const busy = useRef(false)
  const faisca = mode === 'faisca'

  if (!open) return null

  const pick = async (palco: '2d' | '3d') => {
    if (busy.current) return
    busy.current = true
    setCreating(palco)
    setFailure(null)
    try {
      await onCreate(palco)
    } catch (error) {
      const kind: Failure = isStudioCreationRefusal(error) ? 'refused' : 'unavailable'
      setFailure(kind)
      // Dita também (quem ainda não lê); se o aparelho recusar a voz fora do toque, o "Ouvir" fala.
      speak(CENA_VIVA_START_FAILURE[kind])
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
      title={CENA_VIVA_START_QUESTION}
      footer={
        <Button variant="ghost" size="sm" onClick={onClose} disabled={creating !== null}>
          Voltar
        </Button>
      }
    >
      {failure ? (
        <div role="alert" className="mb-3 flex items-center gap-2 text-sm text-sz-error">
          <span className="min-w-0 flex-1">{CENA_VIVA_START_FAILURE[failure]}</span>
          <ListenButton label="Ouvir o aviso" speech={CENA_VIVA_START_FAILURE[failure]} inline />
        </div>
      ) : null}
      <div
        className={cn('grid gap-3', onOther ? 'sm:grid-cols-3' : 'grid-cols-2')}
        aria-busy={creating !== null || undefined}
      >
        {CENA_VIVA_START_CHOICES.map((choice) => (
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
        {onOther ? (
          <StartCard
            name="cena-viva-outro"
            title={CENA_VIVA_START_OTHER.title}
            hint={faisca ? undefined : CENA_VIVA_START_OTHER.hint}
            speech={CENA_VIVA_START_OTHER.speech}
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

/** "Ouvir": fala dentro do toque (sempre funciona, também no iOS). Sem voz no aparelho, some. */
function ListenButton({
  label,
  speech,
  inline = false,
}: {
  label: string
  speech: string
  inline?: boolean
}): JSX.Element | null {
  if (!speechAvailable()) return null
  return (
    <button
      type="button"
      aria-label={label}
      title="Ouvir"
      onClick={() => speak(speech)}
      className={cn(
        'grid size-11 shrink-0 place-items-center rounded-full border-2 border-sz-border bg-sz-bg text-xl hover:border-sz-accent focus-visible:outline-2 focus-visible:outline-sz-focus',
        !inline && 'absolute top-2 right-2',
      )}
    >
      <span aria-hidden="true">🔊</span>
    </button>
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
      <ListenButton label={`Ouvir: ${title}`} speech={speech} />
    </div>
  )
}

/** O palco 2D: a praia com o gato na casa onde ele começa (`CENA_STARTER_CELL`, das 6 × 4). */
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
            left: `${((CENA_STARTER_CELL.coluna + 0.5) / CENA_COLUMNS) * 100}%`,
            top: `${((CENA_STARTER_CELL.linha + 0.5) / CENA_ROWS) * 100}%`,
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
  const cat = at(CENA_STARTER_CELL.coluna + 0.5, CENA_STARTER_CELL.linha + 0.5)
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

/** "Outro jogo": as peças de outros blocos. */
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
