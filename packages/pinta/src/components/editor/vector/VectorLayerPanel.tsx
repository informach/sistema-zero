/**
 * Painel de CAMADAS do vetor (molde visual do LayerPanel do pixel): uma linha
 * por FORMA, a de cima primeiro (como a criança vê o desenho). Cada linha tem
 * o olho (mostrar/esconder — escondida some do palco E de todo export), a
 * miniatura, o nome do tipo e a alça de arrastar (reordenar = mudar a ordem
 * de empilhamento; a alça focada aceita ↑/↓ pelo teclado).
 *
 * Sem "+" nem lixeira no cabeçalho: criar É desenhar, e apagar mora nas ações
 * da seleção. Clicar numa linha seleciona a forma (grupo inteiro, como no
 * palco). Arrastar fecha com UMA entrada de undo (replace por cruzamento +
 * commitGesture no solto).
 *
 * ⚠️ Forma AGRUPADA anda junto aqui também: arrastar (ou ↑/↓) uma linha do
 * grupo leva o grupo inteiro, coerente com o clique que seleciona o grupo todo.
 * A faixa colorida à esquerda da linha é o aviso de que ela não anda sozinha.
 */
import { clsx } from 'clsx'
import type {
  JSX,
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { maskMembers, maskSourceIds } from '../../../vector/mask'
import type { VectorShape } from '../../../vector/model'
import { dropShapesOrder } from '../../../vector/order'
import { GradientDefs, ShapeElement } from '../../../vector/VectorFrameSvg'
import { ToolButton } from '../../ui/Button'
import { Eye, EyeOff, GripVertical, Lock, LockOpen } from '../../ui/icons'
import { Panel, type PanelDisclosure } from '../../ui/Panel'
import { useEditorStores } from '../editorContext'
import { addPointerDragListeners } from '../pointerDrag'
import { useVectorEditor } from './VectorEditorScope'
import { expandToSelectionUnits } from './vectorTools'

/**
 * Miniatura da forma no enquadramento do documento (mostra até as escondidas).
 * Memoizada: as formas NÃO tocadas mantêm a referência (structural sharing), então
 * arrastar uma forma no palco não redesenha as miniaturas das outras.
 */
const ShapeThumb = memo(function ShapeThumb({
  shape,
  width,
  height,
}: {
  shape: VectorShape
  width: number
  height: number
}): JSX.Element {
  return (
    <span
      aria-hidden="true"
      // A bolinha da tela-modelo (11/09/2026), a mesma da camada do pixel.
      className="size-7 shrink-0 overflow-hidden rounded-full bg-white ring-1 ring-pin-border"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <GradientDefs shapes={[shape]} />
        <ShapeElement shape={shape} />
      </svg>
    </span>
  )
})

/**
 * Nome amigável da forma. Texto mostra "Texto: <conteúdo>" (o conteúdo cru
 * colidiria com o próprio <text> do palco nos leitores/nos testes).
 */
function shapeLabel(shape: VectorShape, maskSource = false): string {
  const base =
    shape.type === 'text'
      ? `${COPY.vector.shapeNames.text}: ${shape.text}`
      : (COPY.vector.shapeNames[shape.type] ?? shape.type)
  return maskSource ? `${base} — ${COPY.vector.maskLayer}` : base
}

/** As ações de uma linha, na versão mais recente do painel (lidas por ref, ver abaixo). */
interface RowActions {
  select(shape: VectorShape): void
  toggleHidden(shape: VectorShape): void
  toggleLocked(shape: VectorShape): void
  moveFromHandle(shape: VectorShape, delta: 1 | -1): void
  dragStart(shape: VectorShape, event: ReactPointerEvent<HTMLElement>): void
}

/**
 * UMA linha do painel, memoizada: só re-renderiza quando a PRÓPRIA forma, o seu
 * estado (selecionada/em arrasto) ou o tamanho do documento mudam. As callbacks
 * chegam ESTÁVEIS (o painel as cria uma vez e despacha para a versão mais recente
 * das ações por ref), senão a memoização morreria a cada render do painel. Um
 * `pointermove` do palco troca uma forma só, e as outras linhas ficam quietas.
 */
const LayerRow = memo(function LayerRow({
  shape,
  active,
  moving,
  maskSource,
  docWidth,
  docHeight,
  onSelect,
  onToggleHidden,
  onToggleLocked,
  onMoveFromHandle,
  onDragStart,
}: {
  shape: VectorShape
  active: boolean
  moving: boolean
  maskSource: boolean
  docWidth: number
  docHeight: number
  onSelect: RowActions['select']
  onToggleHidden: RowActions['toggleHidden']
  onToggleLocked: RowActions['toggleLocked']
  onMoveFromHandle: RowActions['moveFromHandle']
  onDragStart: RowActions['dragStart']
}): JSX.Element {
  const visible = shape.hidden !== true
  const label = shapeLabel(shape, maskSource)
  const grouped = shape.groupId !== undefined
  return (
    <li
      data-shape={shape.id}
      className={clsx(
        'flex items-center gap-1 rounded-xl border-2 pr-1 transition',
        active ? 'border-pin-accent' : 'border-transparent',
        moving && 'opacity-60',
      )}
    >
      {grouped ? (
        <span
          aria-hidden="true"
          className="my-1.5 ml-0.5 w-1 shrink-0 self-stretch rounded-full bg-pin-accent/50"
        />
      ) : null}
      {maskSource ? (
        <span
          aria-hidden="true"
          className="my-1.5 ml-0.5 w-1 shrink-0 self-stretch rounded-full bg-cyan-500"
        />
      ) : null}
      <ToolButton
        icon={visible ? Eye : EyeOff}
        label={`${visible ? COPY.layers.hide : COPY.layers.show}: ${label}`}
        onClick={() => onToggleHidden(shape)}
      />
      <ToolButton
        icon={shape.locked === true ? Lock : LockOpen}
        label={`${shape.locked === true ? COPY.layers.unlock : COPY.layers.lock}: ${label}`}
        onClick={() => onToggleLocked(shape)}
      />
      <button
        type="button"
        aria-pressed={active}
        // "Selecionar: Retângulo", distinto do botão de FERRAMENTA
        // "Retângulo" da caixa (leitor de tela e testes agradecem).
        aria-label={`${COPY.vector.select}: ${label}`}
        onClick={() => onSelect(shape)}
        title={label}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg px-1 text-left transition hover:bg-pin-border/40"
      >
        <ShapeThumb shape={shape} width={docWidth} height={docHeight} />
        <span
          className={clsx(
            'min-w-0 flex-1 truncate text-sm font-bold',
            visible ? 'text-pin-text' : 'text-pin-muted',
          )}
        >
          {label}
        </span>
      </button>
      <button
        type="button"
        aria-label={`${grouped ? COPY.layers.reorderGroup : COPY.layers.reorderShape}: ${label}`}
        title={grouped ? COPY.layers.reorderGroup : COPY.layers.reorderShape}
        onPointerDown={(event) => onDragStart(shape, event)}
        onKeyDown={(event: ReactKeyboardEvent<HTMLButtonElement>) => {
          // Teclado é a via acessível do arrastar.
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            onMoveFromHandle(shape, 1)
          } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            onMoveFromHandle(shape, -1)
          }
        }}
        className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-pin-muted transition hover:bg-pin-border/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent"
      >
        <GripVertical aria-hidden="true" className="size-5" />
      </button>
    </li>
  )
})

export function VectorLayerPanel({
  disclosure,
  title = COPY.layers.title,
}: {
  disclosure?: PanelDisclosure
  /** O nome do painel (o Explorador chama as camadas de "Partes"). */
  title?: string
} = {}): JSX.Element | null {
  const { editor } = useEditorStores()
  const { doc, selectedIds, setSelectedIds, currentShapes, commitShapes } = useVectorEditor()
  /** Forma sendo arrastada (id) — só para o feedback visual. */
  const [dragging, setDragging] = useState<string | null>(null)
  const rowsRef = useRef<HTMLUListElement | null>(null)
  const dragCleanupRef = useRef<(() => void) | null>(null)
  // As ações mudam a cada render (leem `selectedIds`/`doc` do render); as linhas
  // recebem despachantes ESTÁVEIS que caem sempre na versão mais recente daqui.
  // As funções abaixo são declarações içadas, por isso o ref já as enxerga.
  const actionsRef = useRef<RowActions>({
    select: selectShape,
    toggleHidden,
    toggleLocked,
    moveFromHandle,
    dragStart: handleDragStart,
  })
  actionsRef.current = {
    select: selectShape,
    toggleHidden,
    toggleLocked,
    moveFromHandle,
    dragStart: handleDragStart,
  }
  const onSelect = useCallback<RowActions['select']>(
    (shape) => actionsRef.current.select(shape),
    [],
  )
  const onToggleHidden = useCallback<RowActions['toggleHidden']>(
    (shape) => actionsRef.current.toggleHidden(shape),
    [],
  )
  const onToggleLocked = useCallback<RowActions['toggleLocked']>(
    (shape) => actionsRef.current.toggleLocked(shape),
    [],
  )
  const onMoveFromHandle = useCallback<RowActions['moveFromHandle']>(
    (shape, delta) => actionsRef.current.moveFromHandle(shape, delta),
    [],
  )
  const onDragStart = useCallback<RowActions['dragStart']>(
    (shape, event) => actionsRef.current.dragStart(shape, event),
    [],
  )

  useEffect(() => () => dragCleanupRef.current?.(), [])

  // Documento vazio: painel some (nada para listar; desenhar já o traz).
  if (doc.shapes.length === 0) return null

  // De cima para baixo, como a criança vê o desenho (fim do array = topo).
  const rows = [...doc.shapes].reverse()
  const sourceIds = maskSourceIds(doc.shapes)
  /** Grupo da linha em arrasto: o bloco inteiro se acende, mesmo no movimento fino. */
  const draggingGroup = dragging ? doc.shapes.find((s) => s.id === dragging)?.groupId : undefined
  const draggingUnit = new Set(dragging ? expandToSelectionUnits(doc.shapes, [dragging]) : [])

  function selectShape(shape: VectorShape): void {
    setSelectedIds(expandToSelectionUnits(currentShapes(), [shape.id]))
  }

  function toggleHidden(shape: VectorShape): void {
    const nowHidden = shape.hidden !== true
    const unit = new Set(expandToSelectionUnits(currentShapes(), [shape.id]))
    commitShapes(
      currentShapes().map((s) => {
        if (!unit.has(s.id)) return s
        if (nowHidden) return { ...s, hidden: true }
        const { hidden: _drop, ...rest } = s
        return rest as VectorShape
      }),
    )
    // Esconder tira da seleção (mexer no invisível assustaria).
    if (nowHidden) setSelectedIds((current) => current.filter((id) => !unit.has(id)))
  }

  /**
   * Cadeado da forma (espelho exato do olho): trancada não muda nem sai do
   * desenho — mas CONTINUA no export/prévia (lock ≠ hidden). O guard do
   * `commitShapes` deixa passar porque só a chave `locked` muda.
   */
  function toggleLocked(shape: VectorShape): void {
    const nowLocked = shape.locked !== true
    const unit = new Set(expandToSelectionUnits(currentShapes(), [shape.id]))
    commitShapes(
      currentShapes().map((s) => {
        if (!unit.has(s.id)) return s
        if (nowLocked) return { ...s, locked: true }
        const { locked: _drop, ...rest } = s
        return rest as VectorShape
      }),
    )
    // Trancar tira da seleção de AÇÃO (mover/apagar não a alcançam mais); a
    // linha do painel segue selecionável para destrancar.
    if (nowLocked) setSelectedIds((current) => current.filter((id) => !unit.has(id)))
  }

  /**
   * Um passo pela ALÇA (+1 = linha acima no painel). Usa a mesma régua do
   * arrasto: sobre irmã move só a forma; sobre externa move o grupo inteiro.
   * Os quatro botões da faixa continuam grossos via `moveShapesOrder`.
   */
  function moveFromHandle(shape: VectorShape, delta: 1 | -1): void {
    const shapes = currentShapes()
    const index = shapes.findIndex((candidate) => candidate.id === shape.id)
    if (index === -1) return
    const over = shapes[index + delta]
    if (!over) return
    // A alça é fina dentro de um grupo, mas uma composição mascarada não pode
    // ser separada. `dropShapesOrder` expande os grupos por conta própria.
    const ids = maskMembers(shapes, shape.id).map((member) => member.id)
    const next = dropShapesOrder(shapes, ids, over.id)
    if (next) commitShapes(next)
  }

  /**
   * Arrastar pela alça: ao passar do meio da linha vizinha, troca de posição
   * na hora (sem fantasma flutuante). Cada cruzamento pinta via `replace`;
   * soltar fecha com `commitGesture` = UMA entrada de undo por arrasto.
   */
  function handleDragStart(shape: VectorShape, event: ReactPointerEvent<HTMLElement>): void {
    event.preventDefault()
    dragCleanupRef.current?.()
    setDragging(shape.id)
    const handle = event.currentTarget
    handle.setPointerCapture?.(event.pointerId)
    const base = editor.getState().asset

    const onMove = (moveEvent: PointerEvent): void => {
      const list = rowsRef.current
      if (!list) return
      const items = Array.from(list.querySelectorAll<HTMLLIElement>('li[data-shape]'))
      const overIndex = items.findIndex((item) => {
        const rect = item.getBoundingClientRect()
        return moveEvent.clientY >= rect.top && moveEvent.clientY <= rect.bottom
      })
      const overId = items[overIndex]?.dataset.shape
      if (!overId) return
      // Irmão = movimento fino; linha externa = grupo inteiro. A mesma operação
      // pura atende o ponteiro e as setas da alça.
      const shapes = currentShapes()
      const ids = maskMembers(shapes, shape.id).map((member) => member.id)
      const next = dropShapesOrder(shapes, ids, overId)
      if (next) commitShapes(next, false)
    }
    const onUp = (): void => {
      setDragging(null)
      dragCleanupRef.current = null
      // No-op quando nada cruzou (commitGesture ignora base === atual).
      editor.getState().commitGesture(base)
    }
    dragCleanupRef.current = addPointerDragListeners(document, {
      pointerId: event.pointerId,
      onMove,
      onEnd: onUp,
    })
  }

  return (
    <Panel title={title} className="w-68 shrink-0" disclosure={disclosure}>
      <ul ref={rowsRef} className="flex max-h-48 flex-col gap-1 overflow-y-auto p-0.5">
        {rows.map((shape) => (
          <LayerRow
            key={shape.id}
            shape={shape}
            maskSource={sourceIds.has(shape.id)}
            active={selectedIds.includes(shape.id)}
            // O grupo inteiro se acende para antecipar o movimento ao cruzar para fora.
            moving={
              dragging !== null &&
              (draggingUnit.has(shape.id) ||
                (shape.groupId !== undefined && shape.groupId === draggingGroup))
            }
            docWidth={doc.width}
            docHeight={doc.height}
            onSelect={onSelect}
            onToggleHidden={onToggleHidden}
            onToggleLocked={onToggleLocked}
            onMoveFromHandle={onMoveFromHandle}
            onDragStart={onDragStart}
          />
        ))}
      </ul>
    </Panel>
  )
}
