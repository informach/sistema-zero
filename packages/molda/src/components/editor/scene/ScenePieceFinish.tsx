/**
 * A cor e o acabamento da peça no Modelar, à vista, como no editor antigo: tocar numa cor
 * pinta a peça inteira, e Fosco, Brilhante e Metal mudam como a luz aparece nela.
 *
 * Mora no painel direito: amostras de acabamento com nome e paleta da cor de fundo.
 *
 * ⚠️ Pela peça (`patchScenePieceAppearance`), nunca pelo material: o material pode ser dividido,
 * e mudar a porta de azul não pode mudar junto toda peça que usa o mesmo material.
 */
import { creatorBandLayout } from '@sistemazero/core/creator-tools'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { clsx } from 'clsx'
import type { CSSProperties } from 'react'
import { COPY } from '../../../core/copy'
import { resolvePaletteColors, scenePaletteSwatches } from '../../../core/sanitize'
import { SCENE_PAINT_COPY } from '../../../core/scenePaintCopy'
import { evaluateSceneNodeFlags } from '../../../scene/evaluate'
import {
  patchScenePieceAppearance,
  SCENE_FINISH_PRESETS,
  type SceneFinishPreset,
  sceneFinishOf,
} from '../../../scene/pieceAppearance'
import { RequiresTool } from '../../toolAccess'
import { swatchClass } from '../../ui/interaction'
import type { useSceneWorkshop } from './useSceneWorkshop'

/** A amostra de cada acabamento, na cor da peça: fosco é chapado, brilhante tem o reflexo, metal
 * tem as faixas de luz. É só desenho (o nome está no texto do botão). */
function finishPreview(kind: SceneFinishPreset, hex: string): CSSProperties {
  if (kind === 'shiny')
    return {
      background: `radial-gradient(circle at 32% 28%, oklch(1 0 0 / 0.95) 0 12%, transparent 30%), radial-gradient(circle at 50% 55%, ${hex}, color-mix(in oklab, ${hex} 70%, black))`,
    }
  if (kind === 'metal')
    return {
      background: `linear-gradient(135deg, color-mix(in oklab, ${hex} 55%, white) 0%, ${hex} 38%, color-mix(in oklab, ${hex} 60%, black) 62%, color-mix(in oklab, ${hex} 70%, white) 100%)`,
    }
  return { background: hex }
}

export function ScenePieceFinish({ workshop }: { workshop: ReturnType<typeof useSceneWorkshop> }) {
  const simple = creatorBandLayout(useCreatorPresentation()?.band) !== null
  const { primary, document, index, run } = workshop
  if (primary?.kind !== 'mesh') return null
  const material = document.materials.find((entry) => entry.id === primary.materialId)
  if (!material) return null
  const locked = evaluateSceneNodeFlags(index.scene).get(primary.id)?.locked ?? false
  const finish = sceneFinishOf(material)
  const copy = COPY.scene
  const baseHex =
    material.baseColor.kind === 'palette'
      ? (resolvePaletteColors(document)[material.baseColor.index] ?? '#8a94a6')
      : `#${material.baseColor.value
          .slice(0, 3)
          .map((value) =>
            Math.round(value * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join('')}`
  const finishOptions = (
    <fieldset disabled={locked} className="flex shrink-0 flex-col gap-2">
      <legend className="mld-kicker mb-2">{SCENE_PAINT_COPY.finish}</legend>
      {/* Três escolhas lado a lado, a bolinha com o brilho de cada acabamento e o nome. */}
      <div className="grid grid-cols-3 gap-1.5">
        {(Object.keys(SCENE_FINISH_PRESETS) as SceneFinishPreset[]).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={finish === kind}
            onClick={() =>
              run((source) =>
                patchScenePieceAppearance(source, primary.id, SCENE_FINISH_PRESETS[kind]),
              )
            }
            className={clsx(
              'flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-mld-border bg-mld-surface px-1.5 text-xs font-extrabold text-mld-text transition',
              'hover:border-mld-accent',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mld-accent',
              'disabled:cursor-not-allowed disabled:opacity-40',
              'aria-pressed:border-mld-accent aria-pressed:bg-mld-accent/10 aria-pressed:text-mld-accent',
            )}
          >
            <span
              aria-hidden="true"
              style={finishPreview(kind, baseHex)}
              className="block size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-mld-text)_12%,transparent)]"
            />
            {copy.materialPresets[kind]}
          </button>
        ))}
      </div>
    </fieldset>
  )
  return (
    <RequiresTool family="model.finish">
      <div className="flex min-w-0 flex-col gap-3">
        {!simple && finishOptions}
        <fieldset disabled={locked} className="flex min-w-0 flex-col gap-2">
          <legend className="mld-kicker mb-2">{SCENE_PAINT_COPY.pieceColor}</legend>
          <div className="mld-paint-swatches">
            {scenePaletteSwatches(document).map(({ index: colorIndex, hex }) => {
              const active =
                material.baseColor.kind === 'palette' && material.baseColor.index === colorIndex
              return (
                <button
                  key={colorIndex}
                  type="button"
                  aria-label={COPY.a11y.colorSwatch(colorIndex, hex)}
                  aria-pressed={active}
                  onClick={() =>
                    run((source) =>
                      patchScenePieceAppearance(source, primary.id, {
                        baseColor: { kind: 'palette', index: colorIndex },
                      }),
                    )
                  }
                  className={`${swatchClass(active, 'compact')} mld-paint-swatch`}
                  style={{ backgroundColor: hex }}
                />
              )
            })}
          </div>
        </fieldset>
        {simple && finishOptions}
      </div>
    </RequiresTool>
  )
}
