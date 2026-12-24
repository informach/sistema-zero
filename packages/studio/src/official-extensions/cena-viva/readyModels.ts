import {
  COURSE_MODEL_LIB_PREFIX,
  courseModelStub,
  preloadCourseModels,
} from '../../core/courseModels'
import type { ProjectAsset } from '../../core/project'
import { CENA_READY_MODELS } from './readyModels.generated'
import { CENA_VIVA_3D_VARIANT, cenaVivaRuntimeVariant } from './variant'

/**
 * Os personagens prontos em 3D (23/12/2026, pedido dela: "na mesa 3D, a gente trabalha com modelo
 * 3D e não com sprites"). O bloco e o projeto continuam com o mesmo `pronta:<id>`: no palco 2D ele é
 * o desenho do core e, na mesa 3D, o modelo feito no Blender (`packages/studio/arte/cena-viva-mesa`),
 * guardado na biblioteca de modelos dos cursos. O projeto não leva nada: quem monta o jogo (prévia,
 * player, capa, exportação) acrescenta os modelos que o código cita, só no palco 3D.
 */
export function cenaReadyModelAssets(code: string | undefined): ProjectAsset[] {
  if (!code || cenaVivaRuntimeVariant({ code }) !== CENA_VIVA_3D_VARIANT) return []
  return Object.entries(CENA_READY_MODELS).flatMap(([name, { sha, clips }]) =>
    code.includes(JSON.stringify(name)) || code.includes(`'${name}'`)
      ? [
          {
            id: name,
            name,
            kind: 'model3d' as const,
            source: 'library' as const,
            libId: `${COURSE_MODEL_LIB_PREFIX}${sha}`,
            originalFileName: `${name.slice(name.indexOf(':') + 1)}.glb`,
            dataUrl: courseModelStub(sha, clips),
          },
        ]
      : [],
  )
}

/**
 * Carrega os modelos do jogo e devolve a lista para o `asset3DManifest`: os do projeto (falha
 * interrompe, como sempre) mais os prontos da mesa. Um pronto que não carrega não derruba o jogo:
 * fica fora do manifesto e a mesa mostra o desenho dele em pé.
 */
export async function preloadPlayModels(
  assets: readonly ProjectAsset[] | null | undefined,
  code?: string,
): Promise<readonly ProjectAsset[]> {
  const ready = cenaReadyModelAssets(code)
  await Promise.all([
    preloadCourseModels(assets, code),
    ...ready.map((asset) => preloadCourseModels([asset]).catch(() => undefined)),
  ])
  return ready.length ? [...(assets ?? []), ...ready] : (assets ?? [])
}
