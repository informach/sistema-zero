/**
 * O documento da foto do Mundo 3D para a sala ONLINE (23/12/2026). O serviço de salas não roda o
 * código da criança: ele monta este documento (texto) e o studio-runtime o roda num Chromium sem
 * internet (`studio-runtime/runtime/world3d-map.mjs`), devolvendo o mapa assinado.
 *
 * É o MESMO documento da foto do laboratório: a prévia individual do projeto gravado, com o script
 * confiável da foto depois dos motores e o `mp` local sem partida no script.js da criança
 * (`../world3dCapture.ts`). Só muda quem recebe a porta: a página própria do runtime, não o editor.
 * Os módulos oficiais do `three` saem da imagem do runtime (como no `/v1/check`). Seguro no
 * servidor: sem DOM.
 */
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { Project } from '../../../core/project'
import { renderProjectToPreviewDocAsync } from '../../../preview/renderProject'
import { THREE_CDN } from '../../../three/threeRuntimeContract'
import { compilerProjectHash } from '../compiler/project-hash'
import { MULTIPLAYER_PREVIEW_LOADING, pageRunsCodeWhileParsing } from '../preview/enginePreludes'
import { worldCaptureScript, worldCaptureTransform } from '../world3dCapture'

/** A página do studio-runtime que recebe a porta (a origem das mensagens do documento). */
export const WORLD3D_CAPTURE_PARENT_ORIGIN = 'https://studio-world.invalid'
const NONCE = /^[0-9a-f]{32}$/

/** O projeto tem código na página (index.html): ele rodaria antes do motor e do script da foto. */
export class World3dCapturePageRefused extends Error {
  constructor() {
    super('O projeto tem código na página (index.html).')
    this.name = 'World3dCapturePageRefused'
  }
}

export interface World3dCaptureDocument {
  /** O hash do compilador do projeto fotografado (o mesmo que as regras usam). */
  readonly projectHash: string
  readonly document: string
}

/** O hash que o runtime assina para este projeto (o do compilador, sobre a cópia JSON). */
export function world3dCaptureProjectHash(project: unknown): string {
  return compilerProjectHash(copyStudioProjectJson(project))
}

export async function buildWorld3dCaptureDocument(
  project: unknown,
  nonce: string,
  signal?: AbortSignal,
): Promise<World3dCaptureDocument> {
  if (!NONCE.test(nonce)) throw new Error('Nonce da foto inválido.')
  const captured = copyStudioProjectJson(project) as Project & {
    readonly files?: Record<string, unknown>
    readonly extraFiles?: readonly { readonly language?: string; readonly content?: unknown }[]
  }
  // A mesma recusa das telas e do laboratório: o código da página rodaria antes do motor.
  if (
    MULTIPLAYER_PREVIEW_LOADING['world-3d'] === 'module' &&
    [
      captured.files?.['index.html'],
      ...(captured.extraFiles ?? [])
        .filter((file) => file.language === 'html')
        .map((file) => file.content),
    ].some((html) => typeof html === 'string' && pageRunsCodeWhileParsing(html))
  )
    throw new World3dCapturePageRefused()
  const projectHash = world3dCaptureProjectHash(captured)
  const document = await renderProjectToPreviewDocAsync(captured, {
    securityProfile: 'strict',
    parentOrigin: WORLD3D_CAPTURE_PARENT_ORIGIN,
    runtimeImports: { three: `${THREE_CDN}/build/three.module.js` },
    transformScript: worldCaptureTransform,
    trustedScripts: [worldCaptureScript(nonce)],
    ...(signal ? { signal } : {}),
  })
  return { projectHash, document }
}
