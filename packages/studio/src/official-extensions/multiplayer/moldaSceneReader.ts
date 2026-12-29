/**
 * O LEITOR da colisão do cenário do Molda (MP-36): o único pedaço do cenário que carrega o motor
 * dos cenários (GLB, árvores e o descompressor). Fica à parte de `moldaScene.ts` para o editor não
 * o levar no pacote dele: no editor ele roda num Worker (`editorHost/moldaScene.worker.ts`); no
 * serviço de salas e nos testes, direto.
 */
import type { ProjectAsset } from '../../core/projectAssets'
import { pacoteDeCena3D } from '../../core/scene3d/referencias'
import type { MoldaSceneRead } from './moldaScene'

/**
 * Lê a colisão da cena `sceneId` entre os materiais do projeto: o mesmo pacote que o jogo
 * individual abre (`pacoteDeCena3D`) e o mesmo caminho dos triângulos (`lerColisaoDaCena`).
 */
export async function readMoldaSceneCollision(
  assets: unknown,
  sceneId: string,
  signal: AbortSignal,
): Promise<MoldaSceneRead> {
  const list = Array.isArray(assets) ? (assets as ProjectAsset[]) : []
  const asset = list.find((item) => item?.id === sceneId)
  if (asset?.kind !== 'scene3d')
    return {
      ok: false,
      issue: {
        code: 'SCENE_MISSING',
        message: `O cenário do Molda "${sceneId}" não está neste projeto. Traga o cenário do Molda de novo ou escolha outro no bloco. Seu projeto foi preservado.`,
      },
    }
  let pacote: ReturnType<typeof pacoteDeCena3D>
  try {
    pacote = pacoteDeCena3D(asset, list)
  } catch {
    return {
      ok: false,
      issue: {
        code: 'SCENE_INVALID',
        message: `O cenário do Molda "${asset.name}" não pôde ser lido. Traga o cenário do Molda de novo. Seu projeto foi preservado.`,
      },
    }
  }
  const { lerColisaoDaCena } = await import('@sistemazero/molda-cenarios-motor/colisao')
  signal.throwIfAborted()
  try {
    const read = await lerColisaoDaCena(pacote, signal)
    return {
      ok: true,
      collision: {
        triangulos: read.triangulos,
        campo: read.campo,
        // O Mundo 3D (MP-38) resgata quem afunda na água da cena ou cai abaixo do chão dela.
        limiteInferior: read.limiteInferior,
        aguas: read.aguas,
        laminas: read.laminas,
      },
      name: asset.name,
    }
  } catch (error) {
    signal.throwIfAborted()
    const tooMany = error instanceof Error && /triângulos demais/.test(error.message)
    return {
      ok: false,
      issue: tooMany
        ? {
            code: 'SCENE_BUDGET_EXCEEDED',
            message: `O cenário do Molda "${asset.name}" tem detalhe demais para jogar junto: mais de 100 mil triângulos de colisão. No Molda, troque a colisão dos objetos pequenos por caixa ou tire a colisão deles, ou use um cenário menor. Seu projeto foi preservado.`,
          }
        : {
            code: 'SCENE_INVALID',
            message: `O cenário do Molda "${asset.name}" não pôde ser lido. Traga o cenário do Molda de novo. Seu projeto foi preservado.`,
          },
    }
  }
}
