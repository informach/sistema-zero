/**
 * Faixa "Spritesheet" do rodapé (layout da imagem-modelo): UMA linha por
 * animação, com os quadros DELA na própria linha. Junta o que antes eram dois
 * painéis — a lista de animações e a tira de quadros — num só lugar, sem
 * perder nenhuma ação:
 *  - cabeçalho: contagem de animações + "Nova animação";
 *  - cada linha: selecionar/renomear/duplicar/apagar a animação;
 *  - quadros inline: clicar seleciona (animação + quadro); na animação
 *    selecionada aparecem as ações de quadro (novo/duplicar/mover/apagar) + o
 *    fantasma (onion). Toda mutação usa os MESMOS helpers puros de
 *    `animation/frames.ts`.
 *
 * Serve os dois estilos: thumbs pixel pintam num canvas (paleta resolvida),
 * vetoriais são SVG inline.
 *
 * O desenho (11/09/2026, a tela-modelo): mora na faixa azul-céu do rodapé; o nome em caixa alta
 * com a pílula branca da contagem, o zoom em pílula branca e "Nova animação" na pílula azul; cada
 * animação é um cartão branco (a escolhida com a borda azul), os quadros têm cantos redondos e o
 * anel azul no escolhido, e as ações são os quadrados claros.
 */

import type { CharacterFace } from '@sistemazero/core/character-face'
import { creatorBandIsInventor } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { JSX, ReactNode } from 'react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { mudancaDoQuadroPixel, mudancaDoQuadroVetorial } from '../../animation/frameChanges'
import {
  addAnimation,
  addFrame,
  duplicateAnimation,
  duplicateFrame,
  moveFrame,
  removeAnimation,
  removeFrame,
  renameAnimation,
} from '../../animation/frames'
import { activeAnimationOf } from '../../core/assetEdit'
import { COPY } from '../../core/copy'
import {
  type AnimatedSpriteAsset,
  isAnimatedSpriteKind,
  type PintaBitmap,
  type PintaPixelFrame,
  resolveAssetPalette,
  type VectorFrame,
} from '../../core/project'
import { shortcut } from '../../core/shortcuts'
import { flattenCels } from '../../pixel/layers'
import { paintCharacter } from '../../pixel/render'
import { VectorFrameSvg } from '../../vector/VectorFrameSvg'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsDown,
  ChevronsUp,
  Copy,
  Ghost,
  type LucideIcon,
  Pencil,
  Plus,
  Trash2,
} from '../ui/icons'
import { Panel } from '../ui/Panel'
import { useToast } from '../ui/Toast'
import { useEditor, useEditorStores, useSession } from './editorContext'
import { useActionShortcuts } from './useActionShortcuts'

function PixelFrameThumb({
  face,
  bitmap,
  colors,
}: {
  /** Já ACHATADO (camadas visíveis); null = quadro sem nada visível. */
  face?: CharacterFace | undefined
  bitmap: PintaBitmap | null
  colors: readonly string[]
}): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (canvas && bitmap) return paintCharacter(canvas, bitmap, colors, face)
  }, [bitmap, colors, face])
  return (
    <canvas
      ref={canvasRef}
      className="pin-pixelated h-full w-full object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

/** Botãozinho de ícone das ações: o quadrado claro (o alvo é o `--pin-hit` do editor). */
function RowAction({
  icon: Icon,
  label,
  onClick,
  disabled,
  active,
  expanded,
  controls,
  danger,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
  expanded?: boolean
  controls?: string
  danger?: boolean
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      aria-expanded={expanded}
      aria-controls={controls}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`pin-icon-btn flex min-h-11 min-w-11 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pin-accent disabled:cursor-not-allowed disabled:opacity-40 ${
        active
          ? 'pin-tool-active bg-pin-accent text-pin-accent-fg'
          : danger
            ? 'bg-pin-bg text-pin-text hover:bg-pin-danger/20'
            : 'pin-icon-btn--quiet bg-pin-bg text-pin-text'
      }`}
    >
      <Icon aria-hidden={true} className="size-4" />
    </button>
  )
}

export function SpriteSheetPanel({
  zoomSlot,
  className,
}: {
  zoomSlot?: ReactNode
  className?: string
}): JSX.Element | null {
  const { editor, session } = useEditorStores()
  const { showToast } = useToast()
  const asset = useEditor((state) => state.asset)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const onion = useSession((state) => state.onion)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  // O Inventor vê "o que muda" do quadro escolhido em relação ao anterior (prancha F6).
  const inventor = creatorBandIsInventor(useCreatorPresentation()?.band)
  const [timelineExpanded, setTimelineExpanded] = useState(false)
  const [timelineCanExpand, setTimelineCanExpand] = useState(false)
  const timelineId = useId()
  const timelineRef = useRef<HTMLDivElement>(null)
  const colors = useMemo(() => resolveAssetPalette(asset), [asset])
  const animated = isAnimatedSpriteKind(asset)
  // Só a estrutura VERTICAL da timeline pode mudar o overflow. Alterar pixels
  // ou shapes troca `asset`, mas não deve reinstalar listener/ResizeObserver.
  const timelineStructure = animated
    ? asset.animations.map((animation) => animation.frames.length).join(',')
    : null

  useLayoutEffect(() => {
    const timeline = timelineRef.current
    if (timelineStructure === null || !timeline || timelineExpanded) return

    const measureOverflow = (): void => {
      setTimelineCanExpand(timeline.scrollHeight > timeline.clientHeight + 1)
    }

    measureOverflow()
    window.addEventListener('resize', measureOverflow)
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measureOverflow)
    observer?.observe(timeline)

    return () => {
      window.removeEventListener('resize', measureOverflow)
      observer?.disconnect()
    }
  }, [timelineExpanded, timelineStructure])

  /**
   * A animação e o quadro ATIVOS segundo o estado VIVO (para os atalhos, que chegam
   * sem re-render). `null` = não é personagem animado ou não há animação.
   */
  function liveFrame(): { sprite: AnimatedSpriteAsset; animationId: string; index: number } | null {
    const sprite = editor.getState().asset
    if (!isAnimatedSpriteKind(sprite)) return null
    const s = session.getState()
    const animation = activeAnimationOf(sprite, {
      animationId: s.animationId,
      frameIndex: s.frameIndex,
    })
    if (!animation) return null
    return {
      sprite,
      animationId: animation.id,
      index: Math.min(s.frameIndex, animation.frames.length - 1),
    }
  }

  /** `.`/`,`: quadro seguinte/anterior, dando a volta (do último vai ao primeiro). */
  function stepFrame(delta: 1 | -1): void {
    const live = liveFrame()
    if (!live) return
    const animation = activeAnimationOf(live.sprite, {
      animationId: live.animationId,
      frameIndex: 0,
    })
    const count = animation?.frames.length ?? 0
    if (count === 0) return
    session.getState().selectFrame((live.index + delta + count) % count)
  }

  // Atalhos de QUADRO no padrão do Aseprite (08/2026): `.`/`,` andam, Alt+N cria,
  // Alt+C duplica. Ficam AQUI porque as ações de quadro moram aqui; leem o estado
  // vivo (o hook é chamado antes do portão de kind, como todo hook).
  useActionShortcuts([
    // Segurar `.`/`,` varre os quadros (como no Aseprite).
    {
      combo: shortcut('nextFrame'),
      run: () => stepFrame(1),
      when: () => liveFrame() !== null,
      repeat: true,
    },
    {
      combo: shortcut('prevFrame'),
      run: () => stepFrame(-1),
      when: () => liveFrame() !== null,
      repeat: true,
    },
    {
      combo: shortcut('addFrame'),
      when: () => liveFrame() !== null,
      run: () => {
        const live = liveFrame()
        if (!live) return
        mutateFrames((sprite) => ({
          next: addFrame(sprite, live.animationId, live.index),
          selectIndex: live.index + 1,
          limitToast: COPY.animation.frameLimit,
        }))
      },
    },
    {
      combo: shortcut('duplicateFrame'),
      when: () => liveFrame() !== null,
      run: () => {
        const live = liveFrame()
        if (!live) return
        mutateFrames((sprite) => ({
          next: duplicateFrame(sprite, live.animationId, live.index),
          selectIndex: live.index + 1,
          limitToast: COPY.animation.frameLimit,
        }))
      },
    },
  ])

  if (!isAnimatedSpriteKind(asset)) return null
  const active = activeAnimationOf(asset, { animationId, frameIndex })
  const activeId = active?.id ?? asset.animations[0]?.id ?? null
  const selectedFrame = active ? Math.min(frameIndex, active.frames.length - 1) : 0

  /** Muta os QUADROS da animação `animId`. */
  function mutateFrames(
    op: (sprite: AnimatedSpriteAsset) => {
      next: AnimatedSpriteAsset
      selectIndex?: number
      limitToast?: string
    },
  ): void {
    const current = editor.getState().asset
    if (!isAnimatedSpriteKind(current)) return
    const { next, selectIndex, limitToast } = op(current)
    if (next === current) {
      if (limitToast) showToast(limitToast)
      return
    }
    editor.getState().commit(next)
    if (selectIndex !== undefined) session.getState().selectFrame(selectIndex)
  }

  function withSprite(action: (sprite: AnimatedSpriteAsset) => void): void {
    const current = editor.getState().asset
    if (isAnimatedSpriteKind(current)) action(current)
  }

  function addNewAnimation(): void {
    withSprite((sprite) => {
      const result = addAnimation(sprite)
      if (!result.animationId) {
        showToast(COPY.animation.animationLimit)
        return
      }
      editor.getState().commit(result.asset)
      session.getState().selectAnimation(result.animationId)
    })
  }

  return (
    <Panel
      title={COPY.animation.spritesheet}
      className={className}
      titleSuffix={
        <span className="pin-chip ml-3">
          {COPY.animation.animationCount(asset.animations.length)}
        </span>
      }
      actions={
        <>
          {zoomSlot}
          {timelineCanExpand || timelineExpanded ? (
            <RowAction
              icon={timelineExpanded ? ChevronsDown : ChevronsUp}
              label={
                timelineExpanded ? COPY.animation.compactTimeline : COPY.animation.expandTimeline
              }
              active={timelineExpanded}
              expanded={timelineExpanded}
              controls={timelineId}
              onClick={() => setTimelineExpanded((expanded) => !expanded)}
            />
          ) : null}
          <Button variant="barPrimary" className="ml-1" onClick={addNewAnimation}>
            <Plus aria-hidden="true" />
            {COPY.animation.addAnimation}
          </Button>
        </>
      }
      bodyClassName="flex min-h-0 flex-col gap-2 pt-1"
    >
      <div
        ref={timelineRef}
        id={timelineId}
        data-timeline-scroll
        className={`flex min-h-0 flex-col gap-1 overflow-y-auto ${timelineExpanded ? 'max-h-96' : 'max-h-56'}`}
      >
        {asset.animations.map((animation) => {
          const selected = animation.id === activeId
          return (
            <div
              key={animation.id}
              className={`flex flex-wrap items-center gap-2 rounded-2xl border-2 bg-pin-surface p-2 transition ${
                selected ? 'border-pin-accent' : 'border-transparent'
              }`}
            >
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => session.getState().selectAnimation(animation.id)}
                title={animation.name}
                className="flex min-h-11 w-24 shrink-0 flex-col justify-center rounded-lg px-2 text-left transition hover:bg-pin-border/30"
              >
                <span className="truncate text-sm font-bold text-pin-text">{animation.name}</span>
                <span className="text-xs text-pin-muted">
                  {COPY.animation.frameCount(animation.frames.length)}
                </span>
              </button>

              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto p-1">
                {animation.frames.map((frame, index) => {
                  const frameSelected = selected && index === selectedFrame
                  return (
                    <button
                      // biome-ignore lint/suspicious/noArrayIndexKey: quadros não têm id; a ordem É a identidade
                      key={index}
                      type="button"
                      aria-label={COPY.a11y.sheetFrame(animation.name, index + 1)}
                      aria-pressed={frameSelected}
                      onClick={() => {
                        const s = session.getState()
                        s.selectAnimation(animation.id)
                        s.selectFrame(index)
                      }}
                      className="pin-thumb pin-checkerboard"
                    >
                      {asset.kind === 'pixel-sprite' ? (
                        <PixelFrameThumb
                          face={asset.carinha}
                          bitmap={flattenCels(frame as PintaPixelFrame, asset.layers)}
                          colors={colors}
                        />
                      ) : (
                        <VectorFrameSvg
                          face={asset.carinha}
                          width={asset.frameWidth}
                          height={asset.frameHeight}
                          shapes={frame as VectorFrame}
                          className="h-full w-full"
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              {selected && inventor ? (
                <p
                  data-pin-o-que-muda=""
                  className="order-last w-full rounded-lg bg-pin-border/30 px-2 py-1 text-xs text-pin-text"
                >
                  <span className="font-bold">Quadro {selectedFrame + 1} · o que muda: </span>
                  {
                    (asset.kind === 'pixel-sprite'
                      ? mudancaDoQuadroPixel(
                          animation.frames as PintaPixelFrame[],
                          asset.layers,
                          selectedFrame,
                        )
                      : mudancaDoQuadroVetorial(animation.frames as VectorFrame[], selectedFrame)
                    )?.frase
                  }
                </p>
              ) : null}
              {selected ? (
                <div className="flex shrink-0 items-center gap-1">
                  {/* Ações de QUADRO (sobre o quadro selecionado). */}
                  <RowAction
                    icon={Plus}
                    label={COPY.animation.addFrame}
                    onClick={() =>
                      mutateFrames((sprite) => ({
                        next: addFrame(sprite, animation.id, selectedFrame),
                        selectIndex: selectedFrame + 1,
                        limitToast: COPY.animation.frameLimit,
                      }))
                    }
                  />
                  <RowAction
                    icon={Copy}
                    label={COPY.animation.duplicateFrame}
                    onClick={() =>
                      mutateFrames((sprite) => ({
                        next: duplicateFrame(sprite, animation.id, selectedFrame),
                        selectIndex: selectedFrame + 1,
                        limitToast: COPY.animation.frameLimit,
                      }))
                    }
                  />
                  <RowAction
                    icon={ChevronLeft}
                    label={COPY.animation.moveFrameLeft}
                    disabled={selectedFrame === 0}
                    onClick={() =>
                      mutateFrames((sprite) => ({
                        next: moveFrame(sprite, animation.id, selectedFrame, -1),
                        selectIndex: selectedFrame - 1,
                      }))
                    }
                  />
                  <RowAction
                    icon={ChevronRight}
                    label={COPY.animation.moveFrameRight}
                    disabled={selectedFrame >= animation.frames.length - 1}
                    onClick={() =>
                      mutateFrames((sprite) => ({
                        next: moveFrame(sprite, animation.id, selectedFrame, 1),
                        selectIndex: selectedFrame + 1,
                      }))
                    }
                  />
                  <RowAction
                    icon={Trash2}
                    label={COPY.animation.removeFrame}
                    disabled={animation.frames.length <= 1}
                    danger
                    onClick={() =>
                      mutateFrames((sprite) => ({
                        next: removeFrame(sprite, animation.id, selectedFrame),
                        selectIndex: Math.max(selectedFrame - 1, 0),
                      }))
                    }
                  />
                  <RowAction
                    icon={Ghost}
                    label={COPY.animation.onion}
                    active={onion}
                    onClick={() => session.getState().toggleOnion()}
                  />
                  <span className="mx-0.5 h-6 w-px bg-pin-border" aria-hidden="true" />
                  {/* Ações da ANIMAÇÃO. */}
                  <RowAction
                    icon={Pencil}
                    label={`${COPY.animation.renameAnimation}: ${animation.name}`}
                    onClick={() => {
                      setRenaming(animation.id)
                      setRenameValue(animation.name)
                    }}
                  />
                  <RowAction
                    icon={Copy}
                    label={`${COPY.animation.duplicateAnimation}: ${animation.name}`}
                    onClick={() =>
                      withSprite((sprite) => {
                        const result = duplicateAnimation(sprite, animation.id)
                        if (!result.animationId) {
                          showToast(COPY.animation.animationLimit)
                          return
                        }
                        editor.getState().commit(result.asset)
                        session.getState().selectAnimation(result.animationId)
                      })
                    }
                  />
                  <RowAction
                    icon={Trash2}
                    label={`${COPY.animation.removeAnimation}: ${animation.name}`}
                    disabled={asset.animations.length <= 1}
                    danger
                    onClick={() =>
                      withSprite((sprite) => {
                        const next = removeAnimation(sprite, animation.id)
                        if (next === sprite) return
                        editor.getState().commit(next)
                        const first = next.animations[0]
                        if (first) session.getState().selectAnimation(first.id)
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      <Dialog
        open={renaming !== null}
        onClose={() => setRenaming(null)}
        title={COPY.animation.renameAnimation}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!renaming) return
            withSprite((sprite) => {
              const next = renameAnimation(sprite, renaming, renameValue)
              if (next !== sprite) editor.getState().commit(next)
            })
            setRenaming(null)
          }}
        >
          <input
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            aria-label={COPY.animation.renameAnimation}
            className="min-h-11 rounded-xl border-2 border-pin-border bg-pin-bg px-4 text-base outline-none focus:border-pin-accent"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenaming(null)}>
              {COPY.gallery.cancel}
            </Button>
            <Button type="submit" variant="primary">
              {COPY.gallery.rename}
            </Button>
          </div>
        </form>
      </Dialog>
    </Panel>
  )
}
