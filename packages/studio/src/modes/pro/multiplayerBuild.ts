/**
 * O jogo da partida do Pro JavaScript (MP-44 e MP-50): o build da prévia com as duas cópias da
 * plataforma trocadas, sem mudar a árvore da criança.
 *
 * A conversão para o Pro copia o motor e o Multiplayer para a árvore (`multiplayerDescriptor.ts`).
 * O jogo individual roda essas cópias (o Multiplayer fecha com o aviso). A partida roda uma
 * PROJEÇÃO da árvore, montada aqui e nunca gravada:
 *
 * - a cópia do motor vira o carregador da partida: o bootstrap oficial do motor
 *   (`*Bootstrap.generated.json`) e a variante do motor com a porta nativa (`multiplayerRuntimeFor`).
 *   Num motor clássico (2D), o carregador roda o início, o motor e fecha a abertura no mesmo script,
 *   no lugar da cópia; num motor em módulo (3D), o início roda no topo do módulo do motor, antes do
 *   corpo dele, e o motor entrega a porta e fecha a abertura no fim, como no Clássico;
 * - a cópia do Multiplayer fica vazia (quem publica `mp` e `SZMultiplayer` é o bootstrap).
 *
 * O build é um só por revisão (o mesmo para as quatro telas e para quem entra na sala). Os dados de
 * cada participação (contexto, regras, confirmação inicial e apresentação) não entram no build:
 * quem monta a tela os entrega no NOME do quadro (`window.name`), que o carregador lê e apaga
 * antes de qualquer código da criança. Assim o mesmo build serve ao documento montado no navegador
 * (quadro com `srcdoc`) e ao artefato do compilador do servidor (quadro com o endereço do artefato).
 *
 * A projeção só existe quando o descritor confere as duas cópias pelos bytes, e quando nada escrito
 * pela criança roda antes de o motor entregar a porta (a mesma regra do Clássico,
 * `pageRunsCodeWhileParsing`): os arquivos de apoio da plataforma só contam como plataforma quando
 * são, byte a byte, os que a conversão escreve hoje.
 */

import { STUDIO_PRO_BUILD_LIMITS } from '@sistemazero/core/studio/pro-limits'
import { studioProDigest } from '@sistemazero/core/studio/pro-revision'
import type { DefaultTreeAdapterMap } from 'parse5'
import { parse as parseHtml } from 'parse5'
import type { Project, ProjectTree } from '#core'
import {
  engineMultiplayerPreludeData,
  type MultiplayerPreviewEngine,
} from '../../official-extensions/multiplayer/preview/enginePrelude'
import {
  loadMultiplayerPreviewEngine,
  MULTIPLAYER_PREVIEW_LOADING,
} from '../../official-extensions/multiplayer/preview/enginePreludes'
import type { Game2dMultiplayerPreludeData } from '../../official-extensions/multiplayer/preview/game2dBootstrap'
import type { StudioProRuntimeAdapter } from '../../studio/pro-runtime'
import { THREE_ADDONS_CDN, THREE_CDN, THREE_VERSION } from '../../three/threeRuntimeContract'
import { ProMultiplayerBuildCache } from './multiplayerBuildCache'
import {
  inspectProMultiplayerCopies,
  type ProMultiplayerEngineId,
  type ProMultiplayerInspectionOptions,
} from './multiplayerDescriptor'
import { isIntactProSceneLoader, PRO_SCENE_LOADER_PATH } from './proSceneLoader'
import { PRO_SUPPORT_SCRIPTS, proSupportTexts } from './proSupportScripts'

/** O prefixo do nome do quadro que leva os dados da participação (versão 1). */
export const PRO_MULTIPLAYER_FRAME_NAME_PREFIX = 'sz-multiplayer-pro:1:'

/** Por que o jogo da partida do Pro não abre: cada motivo tem a sua frase no painel. */
export type ProMultiplayerRefusalCode =
  /** As cópias não dão o descritor (alteradas, de outro motor, com cenário, ausentes). */
  | 'pro'
  /** Código da criança rodaria antes de o motor entregar a porta. */
  | 'pro-page'
  /** O projeto precisa do compilador do servidor e este editor não tem um. */
  | 'pro-host'
  /** O compilador do servidor recusou o projeto. */
  | 'pro-build'

export class ProMultiplayerRefusal extends Error {
  constructor(
    readonly code: ProMultiplayerRefusalCode,
    readonly detail?: string,
  ) {
    super(detail ? `${code}: ${detail}` : code)
  }
}

const SUPPORT_SCRIPTS = PRO_SUPPORT_SCRIPTS
/** Materializado dos materiais do projeto pela plataforma (nunca fica na árvore). */
const ASSETS_SCRIPT = 'sz-assets.js'

type HtmlNode = DefaultTreeAdapterMap['node']
type HtmlElement = DefaultTreeAdapterMap['element']

function fileText(tree: ProjectTree, path: string): string | null {
  const node = tree[path]
  return node?.kind === 'file' ? node.content : null
}

function attr(element: HtmlElement, name: string): string | null {
  return element.attrs.find((item) => item.name === name)?.value ?? null
}

function localPath(src: string): string | null {
  const trimmed = src.trim()
  if (!trimmed || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(trimmed)) return null
  const parts: string[] = []
  for (const part of trimmed.split(/[?#]/, 1)[0]!.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') return null
    parts.push(part)
  }
  return parts.join('/')
}

/**
 * O que roda antes de o motor entregar a porta, na ordem do documento. Devolve o primeiro problema
 * (o lugar e o motivo) ou `null`. A mesma regra do Clássico (`pageRunsCodeWhileParsing`), na
 * página do Pro:
 * - motor clássico: o motor roda na leitura, no lugar da cópia; só o que vem ANTES da tag dele roda
 *   antes (scripts e atributos de evento dos elementos anteriores);
 * - motor em módulo: o módulo roda depois de a página ser lida. Antes dele rodam todo script
 *   clássico sem `defer` (e todo `async`), os `defer` e os módulos anteriores a ele na ordem do
 *   documento e todo atributo de evento.
 * Os arquivos de apoio da plataforma só passam quando são os que a conversão escreve hoje; a cópia
 * do Multiplayer (vazia na projeção) e o `sz-assets.js` (materializado dos materiais) também.
 */
export async function proMultiplayerPageProblem(
  tree: ProjectTree,
  engineId: ProMultiplayerEngineId,
  enginePath: string,
  sdkPath: string,
): Promise<string | null> {
  const index = fileText(tree, 'index.html')
  if (index === null) return 'O projeto não tem index.html.'
  const document = parseHtml(index)
  const loading = MULTIPLAYER_PREVIEW_LOADING[engineId]
  const publicSrc = (path: string) => (loading === 'classic' ? path.replace(/^public\//, '') : path)
  const engineSrc = publicSrc(enginePath)
  const sdkSrc = publicSrc(sdkPath)
  const texts = proSupportTexts()
  const sceneCopy = fileText(tree, PRO_SCENE_LOADER_PATH)
  const sceneIntact = sceneCopy !== null && isIntactProSceneLoader(sceneCopy)
  let engineSeen = false
  let problem: string | null = null
  const check = (element: HtmlElement): string | null => {
    const event = element.attrs.find((item) => /^on[a-z]+$/i.test(item.name))
    if (event && (loading === 'module' || !engineSeen))
      return `O index.html tem um atributo de evento (${element.tagName} ${event.name}) que roda antes do motor.`
    if (element.tagName !== 'script') return null
    const type = (attr(element, 'type') ?? '').trim().toLowerCase()
    const src = attr(element, 'src')
    const path = src === null ? null : localPath(src)
    const isModule = type === 'module'
    if (type === 'importmap') return 'O index.html tem um mapa de importação.'
    if (
      !(type === '' || isModule || type === 'text/javascript' || type === 'application/javascript')
    )
      return null
    if (path === engineSrc && (loading === 'module') === isModule) {
      if (engineSeen) return 'A cópia do motor aparece duas vezes no index.html.'
      engineSeen = true
      return null
    }
    const has = (name: string) => element.attrs.some((item) => item.name === name)
    const runsBefore =
      loading === 'classic'
        ? !engineSeen
        : isModule
          ? !engineSeen
          : src === null || has('async') || !has('defer') || !engineSeen
    if (!runsBefore) return null
    if (src === null) return 'O index.html tem um script escrito dentro dele antes do motor.'
    if (path === sdkSrc && (loading === 'module') === isModule) return null
    if (path === ASSETS_SCRIPT && !isModule) return null
    if (path === PRO_SCENE_LOADER_PATH && isModule && loading === 'module') {
      if (sceneIntact) return null
      return 'O carregador do cenário do Molda foi alterado e roda antes do motor.'
    }
    const support = SUPPORT_SCRIPTS.find((name) => name === path)
    if (support && !isModule) {
      const content = fileText(tree, `public/${support}`)
      if (content !== null && texts[support].has(content)) return null
      return `O arquivo ${support} foi alterado e roda antes do motor.`
    }
    return `O script ${src} roda antes do motor.`
  }
  const visit = (node: HtmlNode) => {
    if (problem !== null) return
    if ('tagName' in node) problem = check(node)
    if ('childNodes' in node) for (const child of node.childNodes) visit(child)
    if (node.nodeName === 'template' && 'content' in node) visit(node.content as HtmlNode)
  }
  visit(document)
  if (problem !== null) return problem
  if (!engineSeen) return 'O index.html não carrega a cópia do motor.'
  return null
}

/**
 * O carregador da partida que fica no lugar da cópia do motor: lê e apaga os dados da
 * participação do nome do quadro e instala o bootstrap; num motor clássico roda o motor e fecha a
 * abertura no mesmo script.
 */
export function proMultiplayerLoaderSource(
  engine: MultiplayerPreviewEngine,
  multiplayerRuntime: string,
): string {
  const read =
    `var __szName=window.name,__szPrefix=${JSON.stringify(PRO_MULTIPLAYER_FRAME_NAME_PREFIX)};` +
    `window.name='';` +
    `if(typeof __szName!=='string'||__szName.slice(0,__szPrefix.length)!==__szPrefix)` +
    `throw new Error('A partida desta tela não foi preparada. Abra as quatro telas de novo.');` +
    `var __szData=JSON.parse(__szName.slice(__szPrefix.length));__szName='';`
  const install = `var __szInstallMultiplayer;${engine.bootstrapSource}\nvar prepared=__szInstallMultiplayer(__szData);`
  if (engine.loading === 'module')
    return `(function(){${read}${install}})();\n${multiplayerRuntime}`
  return (
    `(function(){${read}${install}` +
    `try{${multiplayerRuntime}\nprepared.finish();}catch(error){prepared.dispose();throw error;}})();\n`
  )
}

export interface ProMultiplayerProjection {
  readonly engineId: ProMultiplayerEngineId
  readonly engine: MultiplayerPreviewEngine
  /** O projeto com a árvore projetada (cópia; o original não muda). */
  readonly project: Project
  readonly enginePath: string
  readonly sdkPath: string
  /** O carregador que fica no caminho do motor. */
  readonly loader: string
  /** A impressão da árvore projetada: a chave do build por revisão. */
  readonly revision: string
}

/**
 * A impressão da árvore projetada (o projeto, os arquivos em ordem e os materiais): a mesma conta
 * no editor e no BFF da sala, que confere que montou a mesma revisão.
 */
export async function proMultiplayerRevision(project: Project): Promise<string> {
  const files = Object.entries(project.tree ?? {})
    .flatMap(([path, node]) => (node.kind === 'file' ? [[path, node.content] as const] : []))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return studioProDigest(JSON.stringify([project.id, files, project.assets ?? []]))
}

/** A árvore da partida, ou a recusa com o motivo. Nunca muda o projeto recebido. */
export async function projectProMultiplayerTree(
  project: Project,
  options: ProMultiplayerInspectionOptions = {},
): Promise<ProMultiplayerProjection> {
  if (project.kind !== 'pro' || !project.tree)
    throw new ProMultiplayerRefusal('pro', 'Este projeto não está no modo Profissional.')
  const inspection = inspectProMultiplayerCopies(project.tree, project, options)
  if (!inspection.ok)
    throw new ProMultiplayerRefusal(
      'pro',
      inspection.diagnostics.map((item) => item.message).join(' '),
    )
  const engineId = inspection.descriptor.engineId as ProMultiplayerEngineId
  const [enginePath, sdkPath] = inspection.platformPaths
  const copy = fileText(project.tree, enginePath)
  const engine = await loadMultiplayerPreviewEngine(engineId)
  const multiplayerRuntime = copy === null ? null : engine.multiplayerRuntimeFor(copy)
  if (multiplayerRuntime === null) throw new ProMultiplayerRefusal('pro', engine.sceneRefusal)
  const page = await proMultiplayerPageProblem(project.tree, engineId, enginePath, sdkPath)
  if (page !== null) throw new ProMultiplayerRefusal('pro-page', page)
  const loader = proMultiplayerLoaderSource(engine, multiplayerRuntime)
  const tree: ProjectTree = {
    ...project.tree,
    [enginePath]: { kind: 'file', content: loader },
    [sdkPath]: { kind: 'file', content: '' },
  }
  const projected: Project = { ...project, tree }
  return {
    engineId,
    engine,
    project: projected,
    enginePath,
    sdkPath,
    loader,
    revision: await proMultiplayerRevision(projected),
  }
}

/** O jogo da partida já montado: um documento (quadro com `srcdoc`) ou o endereço do artefato. */
export type ProMultiplayerGame =
  | { readonly kind: 'document'; readonly html: string; readonly revision: string }
  | {
      readonly kind: 'artifact'
      readonly url: string
      readonly expiresAt: number
      readonly revision: string
    }

export interface ProMultiplayerBuild {
  readonly engineId: ProMultiplayerEngineId
  readonly engine: MultiplayerPreviewEngine
  readonly game: ProMultiplayerGame
}

/** Os builds recentes, por revisão projetada e compilador (a sala e o laboratório reabrem). */
const BUILDS = new ProMultiplayerBuildCache()
const builders = new WeakMap<object, number>()
let nextBuilder = 1
function builderKey(runtime: StudioProRuntimeAdapter | null | undefined): number {
  if (!runtime) return 0
  let key = builders.get(runtime)
  if (key === undefined) {
    key = nextBuilder++
    builders.set(runtime, key)
  }
  return key
}

/**
 * Monta o jogo da partida: no navegador quando o projeto fica igual ao Vite (execução leve, como a
 * prévia), senão pelo compilador do servidor do editor. O mesmo build serve às quatro telas.
 */
export async function buildProMultiplayerGame(
  project: Project,
  runtime: StudioProRuntimeAdapter | null | undefined,
  signal?: AbortSignal,
): Promise<ProMultiplayerBuild> {
  signal?.throwIfAborted()
  runtime?.signal?.throwIfAborted()
  const projection = await projectProMultiplayerTree(project)
  signal?.throwIfAborted()
  runtime?.signal?.throwIfAborted()
  const key = `${builderKey(runtime)}:${projection.revision}`
  const build = await BUILDS.get(key, () => buildProjection(projection, runtime, signal))
  // A autorização é individual, mesmo quando outra tela iniciou o build.
  signal?.throwIfAborted()
  runtime?.signal?.throwIfAborted()
  return build
}

/**
 * MP-44 (29/12/2026): o `three` do Mundo 3D do Pro na execução leve é o módulo OFICIAL da mesma
 * versão do `package.json` da conversão (o que o Clássico usa em toda prévia 3D e o studio-runtime
 * serve da imagem na foto do mundo). Só no Mundo 3D: os outros 3D do Pro seguem no compilador.
 */
export const PRO_WORLD_OFFICIAL_MODULES: ReadonlyMap<
  string,
  { readonly version: string; readonly url: string }
> = new Map([['three', { version: THREE_VERSION, url: THREE_CDN }]])
/** Os addons da mesma versão (`three/addons/…`), como no mapa de importação do Clássico. */
export const PRO_WORLD_OFFICIAL_PREFIXES: ReadonlyMap<string, string> = new Map([
  ['three/addons/', THREE_ADDONS_CDN],
])

/** A execução leve da projeção: os scripts trocados do motor clássico e, no Mundo 3D, o `three`. */
async function planProjection(
  projection: Pick<ProMultiplayerProjection, 'engineId' | 'project' | 'enginePath' | 'sdkPath'> & {
    readonly loader?: string
    /** Os scripts da foto do mundo, logo depois do módulo do motor (só na execução leve). */
    readonly afterEngine?: readonly string[]
  },
  limits: StudioProRuntimeAdapter['limits'] | undefined,
) {
  const { planLightProBuild } = await import('./lightProBuild')
  const world = projection.engineId === 'world-3d'
  const scripts = new Map<string, string>(
    MULTIPLAYER_PREVIEW_LOADING[projection.engineId] === 'classic' &&
      projection.loader !== undefined
      ? [
          [projection.enginePath, projection.loader],
          [projection.sdkPath, ''],
        ]
      : [],
  )
  // MP-44: os materiais do Mundo 3D do Pro convertido (os modelos do Molda da pessoa e dos amigos)
  // entram como no compilador: o `sz-assets.js` que a plataforma materializa
  // (`materializeProAssets` com `legacyRuntime`, o mesmo `buildAssetsRuntime` da prévia). Com
  // região do Pinta ou cenário do Molda, o projeto vai ao compilador.
  const assets = projection.project.assets ?? []
  // MP-44 (31/12/2026): o cenário do Molda (o carregador, os arquivos do cenário e a colisão) só
  // sai do compilador; a execução leve não o monta.
  if (world && assets.some((asset) => asset.kind === 'scene3d'))
    return { kind: 'hosted' as const, reason: 'o cenário do Molda vai ao compilador' }
  if (world && assets.length && projection.project.proMeta?.origin) {
    const { hasRegionalPintaReference } = await import('../../core/pintaRegionalReference')
    if (!assets.some(hasRegionalPintaReference) && !assets.some((a) => a.kind === 'scene3d')) {
      const [{ buildAssetsRuntime }, manifests] = await Promise.all([
        import('../../preview/assetsBridge'),
        import('../../core/projectAssets'),
      ])
      scripts.set(
        'public/sz-assets.js',
        buildAssetsRuntime(
          manifests.assetManifest(assets),
          manifests.assetMetaManifest(assets),
          manifests.soundManifest(assets),
          manifests.asset3DManifest(assets),
        ),
      )
    }
  }
  return planLightProBuild(projection.project, limits, {
    verifiedEnginePath: projection.enginePath,
    scripts,
    media: new Map(),
    ...(world
      ? {
          official: PRO_WORLD_OFFICIAL_MODULES,
          officialPrefixes: PRO_WORLD_OFFICIAL_PREFIXES,
          deferredScripts: true,
        }
      : {}),
    ...(projection.afterEngine ? { afterEngine: projection.afterEngine } : {}),
  })
}

/**
 * Monta a árvore projetada: no navegador quando dá, senão pelo compilador do servidor do editor.
 * Na página que não roda a execução leve (`hostedOnly`, a da sala), sempre pelo compilador.
 */
async function buildTree(
  projection: Pick<ProMultiplayerProjection, 'engineId' | 'project' | 'enginePath' | 'sdkPath'> & {
    readonly loader?: string
    readonly revision: string
  },
  runtime: StudioProRuntimeAdapter | null | undefined,
  signal?: AbortSignal,
): Promise<ProMultiplayerGame> {
  if (!runtime?.hostedOnly) {
    const plan = await planProjection(projection, runtime?.limits)
    signal?.throwIfAborted()
    if (plan.kind === 'light') {
      if (plan.html.length > STUDIO_PRO_BUILD_LIMITS.maxOutputChars)
        throw new ProMultiplayerRefusal('pro-build', 'O documento da partida ficou grande demais.')
      return { kind: 'document', html: plan.html, revision: projection.revision }
    }
    if (!runtime) throw new ProMultiplayerRefusal('pro-host', plan.reason)
    return buildOnRuntime(projection, runtime, signal)
  }
  return buildOnRuntime(projection, runtime, signal)
}

/** A árvore projetada pelo compilador do servidor (artefato ou documento). */
async function buildOnRuntime(
  projection: Pick<ProMultiplayerProjection, 'project'> & { readonly revision: string },
  runtime: StudioProRuntimeAdapter,
  signal?: AbortSignal,
): Promise<ProMultiplayerGame> {
  let result: Awaited<ReturnType<StudioProRuntimeAdapter['build']>>
  try {
    result = await runtime.build({ project: projection.project, signal })
  } catch (error) {
    signal?.throwIfAborted()
    if (error instanceof ProMultiplayerRefusal) throw error
    throw new ProMultiplayerRefusal(
      'pro-build',
      error instanceof Error ? error.message : String(error),
    )
  }
  signal?.throwIfAborted()
  if (result.artifact)
    return {
      kind: 'artifact',
      url: result.artifact.url,
      expiresAt: result.artifact.expiresAt,
      revision: projection.revision,
    }
  return { kind: 'document', html: result.html, revision: projection.revision }
}

async function buildProjection(
  projection: ProMultiplayerProjection,
  runtime: StudioProRuntimeAdapter | null | undefined,
  signal?: AbortSignal,
): Promise<ProMultiplayerBuild> {
  signal?.throwIfAborted()
  const game = await buildTree(projection, runtime, signal)
  return { engineId: projection.engineId, engine: projection.engine, game }
}

/**
 * A cópia do Multiplayer na FOTO do mundo do Pro (MP-44): o `mp` local sem partida (toda chamada
 * é aceita e não faz nada; o jogador desta foto é o 1), o mesmo do script.js da foto do Clássico
 * (`world3dCapture.ts`), e o `SZMultiplayer` da declaração do gerador. Nada da criança roda antes
 * dele (a regra da página).
 */
export const PRO_WORLD_CAPTURE_SDK = `(function () {
  'use strict';
  var quiet = function () { return undefined; };
  var rules = new Proxy(Object.freeze({}), { get: function () { return quiet; } });
  var api = new Proxy(Object.freeze({}), {
    get: function (_target, key) {
      if (key === 'rules') return rules;
      if (key === 'myPlayer') return function () { return 1; };
      return quiet;
    }
  });
  var companion = Object.freeze({ attachRun: function (context) { return context; } });
  Object.defineProperty(window, 'SZMultiplayer', { value: companion, writable: false, configurable: false });
  Object.defineProperty(window, 'mp', { value: api, writable: false, configurable: false });
})();
`

/**
 * O módulo dos scripts da foto na árvore do compilador (MP-44, 31/12/2026). Fica fora de `sz-ext`
 * (as cópias da plataforma) e é do tamanho dos scripts da foto.
 */
export const PRO_WORLD_CAPTURE_PATH = 'src/converted/sz-world-photo.js'

/**
 * O index.html da foto para o compilador: o módulo dos scripts da foto logo DEPOIS do módulo da
 * cópia do motor (os módulos rodam na ordem do documento; o Vite os junta na mesma ordem).
 */
function withCaptureModuleAfterEngine(index: string, enginePath: string): string {
  const engineEnd = (node: HtmlNode): number | null => {
    if (
      'tagName' in node &&
      node.tagName === 'script' &&
      (attr(node, 'type') ?? '').trim().toLowerCase() === 'module'
    ) {
      const src = attr(node, 'src')
      if (src !== null && localPath(src) === enginePath)
        return node.sourceCodeLocation?.endOffset ?? null
    }
    if ('childNodes' in node)
      for (const child of node.childNodes) {
        const found = engineEnd(child)
        if (found !== null) return found
      }
    return null
  }
  const end = engineEnd(parseHtml(index, { sourceCodeLocationInfo: true }))
  if (end === null)
    throw new ProMultiplayerRefusal('pro-page', 'O index.html não carrega a cópia do motor.')
  return `${index.slice(0, end)}\n<script type="module" src="/${PRO_WORLD_CAPTURE_PATH}"></script>${index.slice(end)}`
}

/**
 * A árvore da FOTO do mundo do Mundo 3D do Pro (MP-44, 29/12/2026): a cópia do Multiplayer com o
 * `mp` local sem partida. Na execução leve a cópia do motor fica intacta e os scripts entram em
 * texto logo depois do módulo dela (`afterEngine`). Para o compilador do servidor (`hosted`), os
 * scripts confiáveis vão num módulo próprio (`PRO_WORLD_CAPTURE_PATH`) logo depois do módulo da
 * cópia do motor, que também fica intacta (31/12/2026: com os scripts no fim dela, a cópia deixava de
 * ser a da plataforma e passava do teto de 256 mil caracteres do autor no compilador). O
 * `SZWorld3D` já existe quando eles rodam e o código da criança ainda não rodou (o script.js é
 * adiado depois dos módulos). Nunca gravada; a árvore da criança não muda.
 */
export async function projectProWorldCaptureTree(
  project: Project,
  trustedScripts: readonly string[],
  options: ProMultiplayerInspectionOptions & { readonly hosted?: boolean } = {},
): Promise<{
  readonly project: Project
  readonly enginePath: string
  readonly sdkPath: string
  readonly revision: string
}> {
  if (project.kind !== 'pro' || !project.tree)
    throw new ProMultiplayerRefusal('pro', 'Este projeto não está no modo Profissional.')
  const inspection = inspectProMultiplayerCopies(project.tree, project, options)
  if (!inspection.ok)
    throw new ProMultiplayerRefusal(
      'pro',
      inspection.diagnostics.map((item) => item.message).join(' '),
    )
  if (inspection.descriptor.engineId !== 'world-3d')
    throw new ProMultiplayerRefusal('pro', 'A foto do mundo é só do Mundo 3D.')
  const [enginePath, sdkPath] = inspection.platformPaths
  const copy = fileText(project.tree, enginePath)
  if (copy === null) throw new ProMultiplayerRefusal('pro', 'O projeto não tem a cópia do motor.')
  const page = await proMultiplayerPageProblem(project.tree, 'world-3d', enginePath, sdkPath)
  if (page !== null) throw new ProMultiplayerRefusal('pro-page', page)
  const index = fileText(project.tree, 'index.html')
  if (options.hosted && (index === null || project.tree[PRO_WORLD_CAPTURE_PATH]))
    throw new ProMultiplayerRefusal(
      'pro-page',
      `O projeto já usa o caminho ${PRO_WORLD_CAPTURE_PATH}.`,
    )
  const tree: ProjectTree = {
    ...project.tree,
    ...(options.hosted && index !== null
      ? {
          'index.html': {
            kind: 'file',
            content: withCaptureModuleAfterEngine(index, enginePath),
          },
          [PRO_WORLD_CAPTURE_PATH]: {
            kind: 'file',
            content: `${trustedScripts.join('\n;')}\n`,
          },
        }
      : {}),
    [sdkPath]: { kind: 'file', content: PRO_WORLD_CAPTURE_SDK },
  }
  const projected: Project = { ...project, tree }
  return {
    project: projected,
    enginePath,
    sdkPath,
    revision: await proMultiplayerRevision(projected),
  }
}

/**
 * O documento (ou o artefato) da foto do mundo do Pro, pelo mesmo caminho do jogo da partida:
 * a execução leve no navegador ou no servidor (o `three` oficial, os scripts da foto em texto
 * depois do módulo do motor), senão o compilador do editor (os scripts num módulo logo depois do
 * módulo da cópia do motor). Um build por foto (os scripts confiáveis levam o token dela).
 */
export async function buildProWorldCapture(
  project: Project,
  trustedScripts: readonly string[],
  runtime: StudioProRuntimeAdapter | null | undefined,
  signal?: AbortSignal,
): Promise<ProMultiplayerGame> {
  signal?.throwIfAborted()
  const light = await projectProWorldCaptureTree(project, trustedScripts)
  signal?.throwIfAborted()
  const plan = await planProjection(
    { ...light, engineId: 'world-3d', afterEngine: trustedScripts },
    runtime?.limits,
  )
  signal?.throwIfAborted()
  if (plan.kind === 'light') {
    if (plan.html.length > STUDIO_PRO_BUILD_LIMITS.maxOutputChars)
      throw new ProMultiplayerRefusal('pro-build', 'O documento da foto ficou grande demais.')
    return { kind: 'document', html: plan.html, revision: light.revision }
  }
  if (!runtime) throw new ProMultiplayerRefusal('pro-host', plan.reason)
  const hosted = await projectProWorldCaptureTree(project, trustedScripts, { hosted: true })
  signal?.throwIfAborted()
  return buildOnRuntime(hosted, runtime, signal)
}

/** O nome do quadro de UMA participação: os dados validados do início da partida. */
export function proMultiplayerFrameName(
  engine: MultiplayerPreviewEngine,
  data: Game2dMultiplayerPreludeData,
): string {
  return `${PRO_MULTIPLAYER_FRAME_NAME_PREFIX}${engineMultiplayerPreludeData(engine, data)}`
}

/** Para os testes: esquece os builds guardados. */
export function forgetProMultiplayerBuilds(): void {
  BUILDS.clear()
}
