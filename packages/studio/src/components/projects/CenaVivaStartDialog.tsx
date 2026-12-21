import { isStudioCreationRefusal } from '@sistemazero/core/studio/creation-refusal'
import type { JSX, ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Button, cn, Modal } from '#ui'
import { primeSpeech, speak, speechAvailable } from '../../core/deviceSpeech'
import { CENA_ZAPPY_POSES, cenaReadyArt, svgDataUrl } from '../../official-extensions/cena-viva/art'
import {
  CENA_COLUMNS,
  CENA_DEFAULT_SCENE,
  CENA_ROWS,
  CENA_STARTER_CELL,
} from '../../official-extensions/cena-viva/stageGrid'
import { useStudioHostChrome } from '../../studio/host-chrome'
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
      speak(CENA_VIVA_START_FAILURE[kind], { fixa: true })
    } finally {
      busy.current = false
      setCreating(null)
    }
  }

  // A Faísca (galeria do Estúdio da Faísca, 18/12/2026, quadro 3 do canvas): a mesma escolha, no
  // desenho das páginas da Faísca (blocos de cor com degrau, "Ouvir" em cada escolha, "Voltar"
  // grande). Os nomes, as falas e os `data-sz-start` são os mesmos.
  if (faisca)
    return (
      <FaiscaStartWindow
        creating={creating}
        failure={failure}
        onClose={() => {
          if (!busy.current) onClose()
        }}
        onPick={(palco) => void pick(palco)}
        onOther={onOther}
      />
    )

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

/**
 * A escolha do palco na Faísca: a caixa da galeria da Faísca (`sz-fx-janela`), com os blocos `fx-bloco`
 * na cor do Estúdio e a figura de sempre. Sem dica escrita (a Faísca ouve).
 */
function FaiscaStartWindow({
  creating,
  failure,
  onClose,
  onPick,
  onOther,
}: {
  creating: '2d' | '3d' | null
  failure: Failure | null
  onClose: () => void
  onPick: (palco: '2d' | '3d') => void
  onOther: (() => void) | undefined
}): JSX.Element {
  const box = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>('[data-sz-start]')?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const choices = [
    ...CENA_VIVA_START_CHOICES.map((choice) => ({
      name: `cena-viva-${choice.palco}`,
      title: choice.title,
      speech: choice.speech,
      figure: choice.palco === '2d' ? <StageFigure /> : <TableFigure />,
      pending: creating === choice.palco,
      onPick: () => onPick(choice.palco),
      branco: false,
    })),
    ...(onOther
      ? [
          {
            name: 'cena-viva-outro',
            title: CENA_VIVA_START_OTHER.title,
            speech: CENA_VIVA_START_OTHER.speech,
            figure: <OtherFigure />,
            pending: false,
            onPick: onOther,
            branco: true,
          },
        ]
      : []),
  ]
  return (
    <div className="sz-fx-janela" data-sz-faisca-start="">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sz-fx-start-title"
        className="sz-fx-janela__caixa"
      >
        <header className="sz-fx-cabecalho">
          <h2 id="sz-fx-start-title" className="sz-fx-janela__titulo sz-fx-display">
            {CENA_VIVA_START_QUESTION}
          </h2>
          <ListenButton label="Ouvir" speech={CENA_VIVA_START_QUESTION} faisca wide />
        </header>
        {failure ? (
          <div role="alert" className="sz-fx-recado">
            <span className="min-w-0 flex-1">{CENA_VIVA_START_FAILURE[failure]}</span>
            <ListenButton label="Ouvir o aviso" speech={CENA_VIVA_START_FAILURE[failure]} faisca />
          </div>
        ) : null}
        <div
          className={cn('grid gap-5', choices.length > 2 ? 'sm:grid-cols-3' : 'sm:grid-cols-2')}
          aria-busy={creating !== null || undefined}
        >
          {choices.map((choice) => (
            <div key={choice.name} className="relative flex flex-col">
              <button
                type="button"
                data-sz-start={choice.name}
                disabled={creating !== null}
                onClick={choice.onPick}
                className={cn(
                  'fx-bloco sz-fx-comeco min-h-0 flex-1 disabled:cursor-not-allowed',
                  choice.branco && 'sz-fx-comeco--branco',
                )}
              >
                <span className="block p-3.5 pb-0">
                  <span className="block overflow-hidden rounded-[1.25rem] bg-white">
                    {choice.figure}
                  </span>
                </span>
                <span className="sz-fx-comeco__texto pr-20">
                  <span className="sz-fx-comeco__titulo sz-fx-display">
                    {choice.pending ? 'Criando…' : choice.title}
                  </span>
                </span>
              </button>
              <span className="absolute right-4 bottom-5">
                <ListenButton label={`Ouvir: ${choice.title}`} speech={choice.speech} faisca />
              </span>
            </div>
          ))}
        </div>
        <div>
          <button
            type="button"
            className="fx-botao fx-botao--branco"
            disabled={creating !== null}
            onClick={onClose}
          >
            Voltar
          </button>
        </div>
      </div>
    </div>
  )
}

/** "Ouvir": fala dentro do toque (sempre funciona, também no iOS). Sem voz no aparelho, some. */
function ListenButton({
  label,
  speech,
  inline = false,
  faisca = false,
  wide = false,
}: {
  label: string
  speech: string
  inline?: boolean
  /** O "Ouvir" da Faísca: o do host (a voz do Zappy) ou a pílula branca `fx-ouvir`. */
  faisca?: boolean
  /** Com a palavra "Ouvir" (o do título); sem ela, só o ícone redondo. */
  wide?: boolean
}): JSX.Element | null {
  const host = useStudioHostChrome()
  if (faisca) {
    const pele = `fx-ouvir sz-fx-ouvir${wide ? '' : ' sz-fx-ouvir--compacto'}`
    if (host?.listen)
      return (
        <>{host.listen({ textos: [speech], rotulo: label, compacto: !wide, className: pele })}</>
      )
    if (!speechAvailable()) return null
    return (
      <button
        type="button"
        aria-label={label}
        className={pele}
        onClick={() => {
          primeSpeech()
          speak(speech, { fixa: true })
        }}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M11 5 6 9H2v6h4l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        </svg>
        {wide ? <span>Ouvir</span> : null}
      </button>
    )
  }
  if (!speechAvailable()) return null
  return (
    <button
      type="button"
      aria-label={label}
      title="Ouvir"
      onClick={() => speak(speech, { fixa: true })}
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

/** O Zappy, que já está em cena numa criação nova (`cena-viva/zappy.ts`). */
const ZAPPY = svgDataUrl(CENA_ZAPPY_POSES[0])

/** O palco 2D: a praia com o Zappy na casa onde ele começa (`CENA_STARTER_CELL`, das 6 × 4). */
export function StageFigure(): JSX.Element {
  const scene = cenaReadyArt(CENA_DEFAULT_SCENE)
  return (
    <span
      aria-hidden="true"
      className="relative block aspect-[59/30] w-full overflow-hidden rounded-xl bg-sz-bg"
    >
      {scene ? (
        <img src={svgDataUrl(scene.svg)} alt="" className="absolute inset-0 size-full" />
      ) : null}
      <img
        src={ZAPPY}
        alt=""
        className="absolute w-[18%] -translate-x-1/2 -translate-y-1/2"
        style={{
          left: `${((CENA_STARTER_CELL.coluna + 0.5) / CENA_COLUMNS) * 100}%`,
          top: `${((CENA_STARTER_CELL.linha + 0.5) / CENA_ROWS) * 100}%`,
        }}
      />
    </span>
  )
}

/** A mesa 3D: as mesmas 6 × 4 casas vistas de cima e de lado, com o Zappy em pé. */
export function TableFigure(): JSX.Element {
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
  const zappy = at(CENA_STARTER_CELL.coluna + 0.5, CENA_STARTER_CELL.linha + 0.5)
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
      <image href={ZAPPY} x={zappy.x - 17} y={zappy.y - 32} width="34" height="34" />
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
