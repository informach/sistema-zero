'use client'

import {
  type Acao,
  type ActivityPiecesConfig,
  type ActivityPiecesState,
  createActivityPiecesState,
  mesa,
  parseActivityPiecesState,
  teclaParaAcao,
} from '@sistemazero/core/activity-pieces'
import { Button } from '@sistemazero/ui/button'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  FlipHorizontal2,
  RotateCcw,
  RotateCw,
} from 'lucide-react'
import { type KeyboardEvent, useRef, useState } from 'react'
import { ActivityPiecesScene } from './activity-pieces-scene'
import type { PieceView } from './pieces-scene-geometry'

export type ActivityPiecesFieldsProps = {
  id: string
  config: ActivityPiecesConfig
  state: ActivityPiecesState
  disabled: boolean
  onChange: (state: ActivityPiecesState) => void
}

/** Montagem controlada pela tentativa; não avalia acerto e não conhece a referência editorial. */
export function ActivityPiecesFields({
  id,
  config,
  state,
  disabled,
  onChange,
}: ActivityPiecesFieldsProps) {
  const challenge = config.challenge
  const [selection, setSelection] = useState<string | null>(null)
  const selected = challenge.pecas.some((piece) => piece.id === selection) ? selection : null
  const spatial = challenge.tipo === 'malha-espaco' || challenge.tipo === 'livre-espaco'
  const canFlip =
    challenge.tipo === 'malha-plano' || (challenge.tipo === 'livre-plano' && challenge.espelho)
  const [requestedView, setView] = useState<PieceView>('isometric')
  const view = spatial ? requestedView : 'top'
  const [notice, setNotice] = useState('')
  const [naMao, setNaMao] = useState<string | null>(null)
  // Onde a peça vai cair se for solta agora: a mesa mostra o lugar antes de a criança soltar.
  const queda =
    naMao && challenge.tipo === 'livre-plano'
      ? mesa(
          challenge,
          { montagem: state.arrangement, selecionada: naMao, movimentos: 0 },
          { tipo: 'soltar', id: naMao },
        ).montagem
      : null
  const current = useRef(state)
  current.current = state
  const selectedPiece = challenge.pecas.find((piece) => piece.id === selected)
  const pose = selected ? state.arrangement.poses[selected] : null
  const step = challenge.tipo === 'livre-plano' ? 0.1 : 1
  const actionAllowed = (action: Acao) =>
    !(action.tipo === 'virar' && !canFlip) &&
    !((action.tipo === 'girarEixo' || (action.tipo === 'mover' && action.dz)) && !spatial)

  const act = (action: Acao, pieceId = selected) => {
    if (disabled || !actionAllowed(action)) return
    const before = current.current
    const result = mesa(
      challenge,
      { montagem: before.arrangement, selecionada: pieceId, movimentos: 0 },
      action,
    )
    if (result.montagem === before.arrangement) return
    try {
      const next = parseActivityPiecesState(config, {
        kind: 'pieces',
        arrangement: result.montagem,
      })
      current.current = next
      onChange(next)
      setNotice('')
    } catch {
      setNotice('A peça chegou ao limite desta mesa. Mova-a de volta para perto do alvo.')
    }
  }
  const keyboard = (pieceId: string, event: KeyboardEvent) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey) return
    const action = teclaParaAcao(event.key)
    if (!action || !actionAllowed(action)) return
    event.preventDefault()
    setSelection(pieceId)
    act(
      action.tipo === 'mover' ? { ...action, dx: action.dx * step, dy: action.dy * step } : action,
      pieceId,
    )
    if (action.tipo === 'mover' && challenge.tipo === 'livre-plano')
      act({ tipo: 'soltar', id: pieceId, teclado: true }, pieceId)
  }
  const button = 'min-h-11 rounded-xl px-3'
  const locked = disabled || !selectedPiece
  const position = pose
    ? `x ${format(pose.x)}, y ${format(pose.y)}${'z' in pose ? `, altura ${format(pose.z)}` : ''}${'angulo' in pose ? `, giro ${format(pose.angulo)} graus${pose.espelho ? ', virada' : ''}` : `, orientação ${pose.o + 1}`}`
    : ''

  return (
    <div className="flex min-w-0 flex-col gap-4" data-pieces-challenge={challenge.id}>
      {spatial ? (
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2 text-sm font-semibold">Como olhar a montagem</legend>
          {(
            [
              ['isometric', 'Em perspectiva'],
              ['top', 'De cima'],
              ['front', 'De frente'],
              ['side', 'De lado'],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              variant={view === value ? 'default' : 'outline'}
              className={button}
              aria-pressed={view === value}
              onClick={() => setView(value)}
            >
              {label}
            </Button>
          ))}
        </fieldset>
      ) : null}
      <ActivityPiecesScene
        id={id}
        config={config}
        state={state}
        view={view}
        selected={selected}
        disabled={disabled}
        onSelect={setSelection}
        onKeyAction={keyboard}
        inHand={naMao}
        landing={queda === state.arrangement ? null : queda}
        onDrag={(pieceId, x, y) => {
          setNaMao(pieceId)
          act({ tipo: 'arrastar', id: pieceId, x, y }, pieceId)
        }}
        onDrop={(pieceId) => {
          setNaMao(null)
          act({ tipo: 'soltar', id: pieceId }, pieceId)
        }}
      />
      <p className="text-sm text-muted-foreground">
        Escolha uma peça e use os controles.{' '}
        {view === 'top' || view === 'isometric'
          ? 'Você também pode arrastar as peças na mesa.'
          : 'Esta vista ajuda a conferir a altura e o encaixe.'}{' '}
        O alvo tem contorno tracejado.
      </p>
      <fieldset disabled={disabled} className="min-w-0">
        <legend className="mb-2 sz-display text-lg font-semibold">Escolha a peça</legend>
        <div className="flex flex-wrap gap-2">
          {challenge.pecas.map((piece) => (
            <Button
              key={piece.id}
              type="button"
              variant={selected === piece.id ? 'default' : 'outline'}
              className={button}
              aria-pressed={selected === piece.id}
              aria-describedby={`${id}-keys`}
              onClick={() => setSelection(piece.id)}
              onFocus={() => setSelection(piece.id)}
              onKeyDown={(event) => keyboard(piece.id, event)}
            >
              <span
                className="size-4 rounded border border-current"
                aria-hidden="true"
                style={{ backgroundColor: piece.cor }}
              />
              {piece.nome}
            </Button>
          ))}
        </div>
      </fieldset>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="mb-3 text-sm font-semibold" aria-live="polite">
          {selectedPiece
            ? `${selectedPiece.nome}: ${position}`
            : 'Selecione uma peça para mover e girar.'}
        </p>
        <fieldset
          disabled={locked}
          className="flex flex-wrap gap-2"
          aria-label="Mover a peça selecionada"
        >
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'mover', dx: -step, dy: 0 })}
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            Esquerda
          </Button>
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'mover', dx: step, dy: 0 })}
          >
            <ArrowRight aria-hidden="true" className="size-4" />
            Direita
          </Button>
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'mover', dx: 0, dy: step })}
          >
            <ArrowUp aria-hidden="true" className="size-4" />
            Para cima na mesa
          </Button>
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'mover', dx: 0, dy: -step })}
          >
            <ArrowDown aria-hidden="true" className="size-4" />
            Para baixo na mesa
          </Button>
          {spatial ? (
            <>
              <Button
                type="button"
                variant="outline"
                className={button}
                onClick={() => act({ tipo: 'mover', dx: 0, dy: 0, dz: 1 })}
              >
                <ChevronsUp aria-hidden="true" className="size-4" />
                Elevar
              </Button>
              <Button
                type="button"
                variant="outline"
                className={button}
                onClick={() => act({ tipo: 'mover', dx: 0, dy: 0, dz: -1 })}
              >
                <ChevronsDown aria-hidden="true" className="size-4" />
                Abaixar
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'girar', sentido: -1 })}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            Girar à esquerda
          </Button>
          <Button
            type="button"
            variant="outline"
            className={button}
            onClick={() => act({ tipo: 'girar', sentido: 1 })}
          >
            <RotateCw aria-hidden="true" className="size-4" />
            Girar à direita
          </Button>
          {canFlip ? (
            <Button
              type="button"
              variant="outline"
              className={button}
              onClick={() => act({ tipo: 'virar' })}
            >
              <FlipHorizontal2 aria-hidden="true" className="size-4" />
              Virar a peça
            </Button>
          ) : null}
          {spatial ? (
            <>
              <Button
                type="button"
                variant="outline"
                className={button}
                onClick={() => act({ tipo: 'girarEixo', eixo: 'x' })}
              >
                Tombar para frente
              </Button>
              <Button
                type="button"
                variant="outline"
                className={button}
                onClick={() => act({ tipo: 'girarEixo', eixo: 'y' })}
              >
                Tombar para o lado
              </Button>
            </>
          ) : null}
          {challenge.tipo === 'livre-plano' && selected ? (
            <Button
              type="button"
              variant="outline"
              className={button}
              onClick={() => act({ tipo: 'soltar', id: selected })}
            >
              Encostar nas bordas próximas
            </Button>
          ) : null}
        </fieldset>
        <p id={`${id}-keys`} className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Com o foco no botão de uma peça: setas para mover; R e E para girar.
          {canFlip ? ' F para virar.' : ''}
          {spatial ? ' Page Up e Page Down para mudar a altura; X e Y para tombar.' : ''} Todos os
          comandos também têm botão.
        </p>
      </div>
      {notice ? (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}
      <details className="rounded-xl border border-border p-3">
        <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold">
          Recomeçar esta montagem
        </summary>
        <p className="mb-3 text-sm text-muted-foreground">
          As peças voltarão à posição inicial. A montagem atual será substituída na próxima vez que
          você salvar.
        </p>
        <Button
          type="button"
          variant="outline"
          className={button}
          disabled={disabled}
          onClick={() => {
            const next = createActivityPiecesState(config)
            current.current = next
            onChange(next)
            setNotice('Peças na posição inicial.')
          }}
        >
          Voltar à posição inicial
        </Button>
      </details>
    </div>
  )
}

function format(value: number) {
  return Number(value.toFixed(2)).toLocaleString('pt-BR')
}
