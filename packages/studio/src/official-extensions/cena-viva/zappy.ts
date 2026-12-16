import { COURSE_MODEL_LIB_PREFIX, courseModelStub } from '../../core/courseModels'
import type { ProjectAsset } from '../../core/project'
import { CENA_ZAPPY_FRAME, CENA_ZAPPY_MODEL_SHA, CENA_ZAPPY_SHEET, svgDataUrl } from './art'
import type { CenaStageKind } from './stage'
import { CENA_STARTER_ACTOR } from './stageGrid'

/**
 * O Zappy, o personagem que já está em cena numa criação nova da Cena Viva (16/12/2026, pedido
 * dela: o gato saiu do começo e continua entre os personagens prontos).
 *
 * Ele entra como um material DO PROJETO com o nome `zappy`, não como arte pronta: a arte pronta
 * mora dentro do motor do palco 2D (a catraca de `runtime.test.ts`), e as duas poses do Zappy
 * pesam ~19 KB. Assim só o projeto que começa com ele as carrega, e a criança pode tirá-lo,
 * trocá-lo ou mudá-lo como qualquer desenho dela.
 *
 * - **Palco 2D:** o desenho oficial do ediSVG (`art/edisvg/exports/happy.d095c3b2f601.edi-animation.json`,
 *   o quadro de 0 s e o de 0,6 s), uma folha de dois quadros (`sprite`): o "Trocar pose" mostra o
 *   segundo quadro, como num desenho do Pinta.
 * - **Mesa 3D:** o MESMO modelo do Arquipélago (`packages/arquipelago/src/assets/zappy.glb`, um
 *   Zappy só), guardado uma vez na biblioteca de modelos dos cursos (`core/courseModels.ts`): o
 *   projeto leva só a referência e a prévia baixa o modelo quando precisa. A mesa toca os
 *   movimentos `parado` e `voar` dele (`runtimeView3D.ts`). `zappy.test.ts` confere que o sha é o
 *   do arquivo do Arquipélago.
 */
/** Os movimentos do modelo, na ordem do arquivo (o stub leva os nomes para o seletor de animação). */
const MODEL_CLIPS = ['voar', 'parado'] as const

/** O Zappy do projeto novo: a folha 2D no palco, o modelo do Arquipélago na mesa 3D. */
export function cenaZappyAsset(palco: CenaStageKind): ProjectAsset {
  const base = { id: `cena-${CENA_STARTER_ACTOR}`, name: CENA_STARTER_ACTOR }
  if (palco === '3d')
    return {
      ...base,
      kind: 'model3d',
      source: 'library',
      libId: `${COURSE_MODEL_LIB_PREFIX}${CENA_ZAPPY_MODEL_SHA}`,
      originalFileName: `${CENA_STARTER_ACTOR}.glb`,
      dataUrl: courseModelStub(CENA_ZAPPY_MODEL_SHA, MODEL_CLIPS),
    }
  return {
    ...base,
    kind: 'image',
    source: 'upload',
    dataUrl: svgDataUrl(CENA_ZAPPY_SHEET),
    width: CENA_ZAPPY_FRAME * 2,
    height: CENA_ZAPPY_FRAME,
    sprite: {
      frameW: CENA_ZAPPY_FRAME,
      frameH: CENA_ZAPPY_FRAME,
      animations: [{ name: 'voar', from: 0, to: 1, fps: 4, loop: true }],
    },
  }
}
