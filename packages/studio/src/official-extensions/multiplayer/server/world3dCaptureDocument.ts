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
 *
 * MP-44 (31/12/2026): o Mundo 3D do Pro que a execução leve não monta (bibliotecas além do `three`)
 * vai como a ÁRVORE do Pro da foto (`proBuild`): a cópia do motor intacta, os scripts da foto num
 * módulo logo depois dela, o `mp` local e os materiais do projeto, no contrato do `/v1/build`. O
 * studio-runtime a compila com o Vite no contêiner da foto.
 */
import { isStudioProTemplateId } from '@sistemazero/core/studio/pro-templates'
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

/**
 * O Mundo 3D do Pro que a foto do servidor não monta (MP-44): a região do Pinta (os materiais
 * regionais só passam pela admissão do BFF) ou um modelo do Pro desconhecido. O motivo vai no
 * detalhe.
 */
export class World3dCaptureProHosted extends Error {
  constructor(readonly reason: string) {
    super(`O Mundo 3D do Pro precisa do compilador para a foto do mundo: ${reason}.`)
    this.name = 'World3dCaptureProHosted'
  }
}

export type World3dCaptureDocument =
  | {
      /** O hash do compilador do projeto fotografado (o mesmo que as regras usam). */
      readonly projectHash: string
      readonly document: string
      readonly proBuild?: never
    }
  | {
      readonly projectHash: string
      /**
       * MP-44: a árvore do Pro da foto para o Vite do studio-runtime, em TEXTO (o JSON com
       * `templateId`, `files` e `binaries`); o `documentSha256` assinado é o deste texto.
       */
      readonly proBuild: string
      readonly document?: never
    }

function base64(bytes: Uint8Array): string {
  let text = ''
  for (let at = 0; at < bytes.length; at += 0x8000)
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000))
  return btoa(text)
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(
    await crypto.subtle.digest('SHA-256', bytes as Uint8Array<ArrayBuffer>),
  )
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * A árvore do Pro da foto para o compilador do studio-runtime (MP-44, 31/12/2026): a mesma árvore
 * que o laboratório manda ao compilador do editor (`projectProWorldCaptureTree` com `hosted`) e os
 * materiais do projeto como o BFF os manda ao `/v1/build` (`buildProAssetBundle`, com o
 * `sz-assets.js` do projeto convertido).
 */
async function world3dCaptureProBuild(
  project: Project,
  nonce: string,
  signal?: AbortSignal,
): Promise<string> {
  const { projectProWorldCaptureTree } = await import('../../../modes/pro/multiplayerBuild')
  const hosted = (
    await projectProWorldCaptureTree(project, [worldCaptureScript(nonce)], { hosted: true })
  ).project
  signal?.throwIfAborted()
  const templateId = hosted.proMeta?.templateId
  if (!isStudioProTemplateId(templateId))
    throw new World3dCaptureProHosted('o modelo do projeto Pro é desconhecido')
  const files = Object.fromEntries(
    Object.entries(hosted.tree ?? {}).flatMap(([path, node]) =>
      node.kind === 'file' ? [[path, node.content] as const] : [],
    ),
  )
  const binaries: Record<string, { base64: string; sha256: string }> = {}
  if (hosted.assets?.length || hosted.proMeta?.origin) {
    const assets = hosted.assets ?? []
    const { hasRegionalPintaReference } = await import('../../../core/pintaRegionalReference')
    if (assets.some(hasRegionalPintaReference))
      throw new World3dCaptureProHosted('a região do Pinta só passa pela admissão do app')
    const { buildProAssetBundle } = await import('../../../core/proAssets')
    const bundle = await buildProAssetBundle(assets, hosted.tree, {
      legacyRuntime: Boolean(hosted.proMeta?.origin),
    })
    for (const [path, bytes] of bundle.files)
      binaries[path] = { base64: base64(bytes), sha256: await sha256(bytes) }
  }
  signal?.throwIfAborted()
  return JSON.stringify({
    templateId,
    files,
    ...(Object.keys(binaries).length ? { binaries } : {}),
  })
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
  // MP-44 (29/12/2026): no Pro a foto sai da ÁRVORE do Pro (a cópia do motor com o script da foto
  // e o `mp` local sem partida), montada pela execução leve sem DOM: o mesmo documento que o
  // laboratório monta no navegador.
  if (captured.kind === 'pro') {
    const { buildProWorldCapture, ProMultiplayerRefusal } = await import(
      '../../../modes/pro/multiplayerBuild'
    )
    let game: Awaited<ReturnType<typeof buildProWorldCapture>>
    try {
      game = await buildProWorldCapture(captured, [worldCaptureScript(nonce)], null, signal)
    } catch (error) {
      if (error instanceof ProMultiplayerRefusal) {
        if (error.code === 'pro-page') throw new World3dCapturePageRefused()
        // A execução leve não monta este projeto: a árvore vai ao Vite do studio-runtime.
        if (error.code === 'pro-host')
          return {
            projectHash: world3dCaptureProjectHash(captured),
            proBuild: await world3dCaptureProBuild(captured, nonce, signal),
          }
      }
      throw error
    }
    if (game.kind !== 'document') throw new World3dCaptureProHosted('artefato')
    return { projectHash: world3dCaptureProjectHash(captured), document: game.html }
  }
  // A mesma recusa das telas e do laboratório: o código da página rodaria antes do motor.
  if (
    MULTIPLAYER_PREVIEW_LOADING['world-3d'] === 'module' &&
    pageRunsCodeWhileParsing(captured.files?.['index.html'], captured.extraFiles)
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
