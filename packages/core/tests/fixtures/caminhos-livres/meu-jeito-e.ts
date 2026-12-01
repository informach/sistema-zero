import type { SceneAction, SceneId } from '../../../src/learning/scene'

/** O tempo da criança vai em fatias de no máximo 1 s (`SESSION_LIMITS.advanceSeconds`). */
export const tempo = (segundos: number): SceneAction[] => {
  const fatias: SceneAction[] = []
  for (let resto = segundos; resto > 1e-9; resto -= 1)
    fatias.push({ type: 'advance', seconds: Math.min(1, Number(resto.toFixed(3))) })
  return fatias
}

/**
 * Um caminho de exploração livre que completa as metas de cada cena (os gestos da tela livre). Para o
 * conjunto das cenas do Construtor.
 */
export const CAMINHOS_LIVRES_MEU_JEITO_E: Partial<Record<SceneId, SceneAction[]>> = {
  'copy-vs-original': [
    { type: 'export-file' },
    { type: 'import-file' },
    { type: 'recolor', side: 'studio', color: 'rosa' },
  ],
}
