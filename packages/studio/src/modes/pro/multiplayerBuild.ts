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
  GAME_UI_FONT_IDS,
  GAME_UI_FONTS,
  gameUiFontBootstrapScript,
} from '../../official-extensions/gameUiFont'
import {
  engineMultiplayerPreludeData,
  type MultiplayerPreviewEngine,
} from '../../official-extensions/multiplayer/preview/enginePrelude'
import {
  loadMultiplayerPreviewEngine,
  MULTIPLAYER_PREVIEW_LOADING,
} from '../../official-extensions/multiplayer/preview/enginePreludes'
import type { Game2dMultiplayerPreludeData } from '../../official-extensions/multiplayer/preview/game2dBootstrap'
import { buildAudioRuntime } from '../../preview/audioBridge'
import { buildInputRuntime } from '../../preview/inputBridge'
import type { StudioProRuntimeAdapter } from '../../studio/pro-runtime'
import {
  inspectProMultiplayerCopies,
  type ProMultiplayerEngineId,
  type ProMultiplayerInspectionOptions,
} from './multiplayerDescriptor'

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

/** Os arquivos da plataforma que a conversão escreve antes do motor (`export/fileMap.ts`). */
const SUPPORT_SCRIPTS = ['sz-input.js', 'sz-audio.js', 'sz-font.js'] as const
/** Materializado dos materiais do projeto pela plataforma (nunca fica na árvore). */
const ASSETS_SCRIPT = 'sz-assets.js'
/**
 * O carregador do cenário do Molda que a conversão escreve antes do motor 3D (`export/fileMap.ts`,
 * movido para `src/converted` por ser módulo). É da plataforma só quando é o de hoje.
 */
const SCENE_MODULE = 'src/converted/sz-ext/molda-cenarios.js'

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

/** Os textos de hoje dos arquivos de apoio (a fonte pode ser qualquer uma das embutidas). */
function supportTexts(): Readonly<Record<(typeof SUPPORT_SCRIPTS)[number], ReadonlySet<string>>> {
  return {
    'sz-input.js': new Set([buildInputRuntime()]),
    'sz-audio.js': new Set([buildAudioRuntime()]),
    'sz-font.js': new Set(
      GAME_UI_FONT_IDS.map((id) => gameUiFontBootstrapScript(GAME_UI_FONTS[id].family, id)),
    ),
  }
}

/**
 * Um arquivo de apoio da plataforma (`public/sz-input.js`, `sz-audio.js`, `sz-font.js`) igual, byte
 * a byte, ao que a conversão escreve hoje: é da plataforma, não código da criança.
 */
export function isIntactProSupportScript(path: string, content: string): boolean {
  const name = SUPPORT_SCRIPTS.find((candidate) => `public/${candidate}` === path)
  return name !== undefined && supportTexts()[name].has(content)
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
  const texts = supportTexts()
  const sceneCopy = fileText(tree, SCENE_MODULE)
  const sceneIntact =
    sceneCopy !== null &&
    sceneCopy ===
      (await import('../../three/scene3dResources').then((m) => m.carregarModuloDeCenas3D())).script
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
    if (path === SCENE_MODULE && isModule && loading === 'module') {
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
const BUILDS = new Map<string, { at: number; build: Promise<ProMultiplayerBuild> }>()
const RECENT_BUILDS = 4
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
  const projection = await projectProMultiplayerTree(project)
  signal?.throwIfAborted()
  const key = `${builderKey(runtime)}:${projection.revision}`
  const cached = BUILDS.get(key)
  if (cached) {
    const build = await cached.build.catch(() => null)
    if (build && (build.game.kind === 'document' || build.game.expiresAt > Date.now() + 60_000)) {
      cached.at = Date.now()
      return build
    }
    BUILDS.delete(key)
  }
  const pending = buildProjection(projection, runtime, signal)
  BUILDS.set(key, { at: Date.now(), build: pending })
  pending.catch(() => {
    if (BUILDS.get(key)?.build === pending) BUILDS.delete(key)
  })
  while (BUILDS.size > RECENT_BUILDS) {
    const oldest = [...BUILDS.entries()].sort((a, b) => a[1].at - b[1].at)[0]
    if (!oldest) break
    BUILDS.delete(oldest[0])
  }
  return pending
}

async function buildProjection(
  projection: ProMultiplayerProjection,
  runtime: StudioProRuntimeAdapter | null | undefined,
  signal?: AbortSignal,
): Promise<ProMultiplayerBuild> {
  const { planLightProBuild } = await import('./lightProBuild')
  signal?.throwIfAborted()
  const plan = planLightProBuild(projection.project, runtime?.limits, {
    verifiedEnginePath: projection.enginePath,
    scripts: new Map(
      MULTIPLAYER_PREVIEW_LOADING[projection.engineId] === 'classic'
        ? [
            [projection.enginePath, projection.loader],
            [projection.sdkPath, ''],
          ]
        : [],
    ),
    media: new Map(),
  })
  const base = { engineId: projection.engineId, engine: projection.engine }
  if (plan.kind === 'light') {
    if (plan.html.length > STUDIO_PRO_BUILD_LIMITS.maxOutputChars)
      throw new ProMultiplayerRefusal('pro-build', 'O documento da partida ficou grande demais.')
    return {
      ...base,
      game: { kind: 'document', html: plan.html, revision: projection.revision },
    }
  }
  if (!runtime) throw new ProMultiplayerRefusal('pro-host', plan.reason)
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
      ...base,
      game: {
        kind: 'artifact',
        url: result.artifact.url,
        expiresAt: result.artifact.expiresAt,
        revision: projection.revision,
      },
    }
  return { ...base, game: { kind: 'document', html: result.html, revision: projection.revision } }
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
