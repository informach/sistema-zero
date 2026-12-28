/**
 * Descritor Pro do Multiplayer (MP-44): qual motor um projeto Pro JavaScript leva para a partida,
 * provado pelos BYTES das cópias que a conversão escreveu, nunca pelo nome de um arquivo, por um
 * texto do código ou por uma dependência npm.
 *
 * A conversão para o Pro (`state/convertToPro.ts`) copia o motor e o Multiplayer para a árvore:
 * os motores 2D (scripts clássicos) em `public/sz-ext/<id>.js`, os 3D (módulos que importam o
 * `three`) em `src/converted/sz-ext/<id>.js`, e o Multiplayer ao lado deles. A partida não roda
 * essas cópias: o host troca a cópia do motor pela variante com a porta nativa do Multiplayer
 * (`multiplayerRuntimeFor` de cada linha de `official-extensions/multiplayer/preview`) e a cópia
 * do Multiplayer pelo SDK oficial. Essa troca só é exata quando a cópia é, byte a byte, uma
 * variante que essa porta aceita. A tabela `multiplayerCopies.generated.json` guarda o sha256 de
 * cada uma, por motor, gerada por `gen:pro-engine-copies` e conferida pelo teste.
 *
 * Uma cópia alterada continua guardada e editável: só não é declarada homologada para a partida
 * online. Nada aqui muda a árvore. As regras do servidor continuam vindo do IR validado pelo
 * compilador; o descritor só diz qual motor a sala apresenta.
 *
 * Módulo leve (o editor e o serviço de salas o importam): só a tabela, o inventário do Core e as
 * políticas de composição. Nunca importa o índice `@sistemazero/core/multiplayer`.
 */
import type {
  EngineDescriptor,
  MultiplayerDiagnostic,
  ParseResult,
} from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  STUDIO_PRO_ENGINE_COPIES,
  STUDIO_PRO_ENGINE_EXTENSION_IDS,
  STUDIO_PRO_ENGINE_VARIANTS,
  type StudioProEngineInventory,
} from '@sistemazero/core/studio/pro-engine-copies'
import { MULTIPLAYER_PREVIEW_LOADING } from '../../official-extensions/multiplayer/preview/enginePreludes'
import generated from './multiplayerCopies.generated.json' with { type: 'json' }

/** Os cinco motores JavaScript do Multiplayer, na ordem do catálogo. */
export const PRO_MULTIPLAYER_ENGINE_IDS = [
  'game-2d',
  'game-2d-advanced',
  'game-3d',
  'game-3d-advanced',
  'world-3d',
] as const
export type ProMultiplayerEngineId = (typeof PRO_MULTIPLAYER_ENGINE_IDS)[number]

export interface ProMultiplayerCopy {
  /** A variante do runtime individual (`completo`, `sem-cenario-pinta`, `sem-cenario-molda`...). */
  readonly variant: string
  readonly sha256: string
}

export interface ProMultiplayerEngineCopies {
  /** As variantes que a porta nativa da partida aceita: só estas dão o descritor. */
  readonly qualified: readonly ProMultiplayerCopy[]
  /** As variantes de agora com o cenário do Pinta ou do Molda, que a partida ainda não abre. */
  readonly scene: readonly ProMultiplayerCopy[]
}

export interface ProMultiplayerInventory {
  readonly engines: Readonly<Record<ProMultiplayerEngineId, ProMultiplayerEngineCopies>>
  /** O sha256 da cópia do Multiplayer que a conversão escreve (o runtime que fecha sem sala). */
  readonly sdk: readonly string[]
  /** MP-50: o sha256 do carregador do cenário do Molda que a conversão escreve antes do motor 3D. */
  readonly sceneLoader: readonly string[]
}

export const PRO_MULTIPLAYER_COPIES: ProMultiplayerInventory = generated

/** O que o descritor lê do projeto além da árvore: a declaração que a conversão preserva. */
export interface ProMultiplayerMetadata {
  readonly kind?: string
  readonly programmingLanguage?: string
  readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
}

const LABELS: Readonly<Record<ProMultiplayerEngineId, string>> = Object.freeze({
  'game-2d': 'Jogo 2D',
  'game-2d-advanced': 'Jogo 2D Avançado',
  'game-3d': 'Jogo 3D',
  'game-3d-advanced': 'Jogo 3D Avançado',
  'world-3d': 'Mundo 3D',
})

function isProMultiplayerEngine(id: unknown): id is ProMultiplayerEngineId {
  return typeof id === 'string' && (PRO_MULTIPLAYER_ENGINE_IDS as readonly string[]).includes(id)
}

/**
 * Onde a conversão escreve as duas cópias de cada motor: os scripts clássicos ficam em `public/`
 * (o Vite os serve como estão) e os módulos vão para `src/converted/` (o Vite resolve o `three`).
 */
export function proMultiplayerCopyPaths(engineId: ProMultiplayerEngineId): {
  readonly engine: string
  readonly sdk: string
} {
  const folder =
    MULTIPLAYER_PREVIEW_LOADING[engineId] === 'classic' ? 'public/sz-ext' : 'src/converted/sz-ext'
  return { engine: `${folder}/${engineId}.js`, sdk: `${folder}/multiplayer.js` }
}

export type ProMultiplayerInspection =
  | {
      readonly ok: true
      readonly descriptor: EngineDescriptor
      /** A variante do runtime individual que a cópia é. */
      readonly variant: string
      /** As duas cópias da plataforma conferidas pelos bytes (motor e Multiplayer). */
      readonly platformPaths: readonly [string, string]
    }
  | { readonly ok: false; readonly diagnostics: MultiplayerDiagnostic[] }

export interface ProMultiplayerInspectionOptions {
  /** A tabela de qualificação (testes); por padrão, a gerada. */
  readonly inventory?: ProMultiplayerInventory
  /** As cópias 2D que o Estúdio já publicou (inventário do Core); por padrão, o do Core. */
  readonly published?: StudioProEngineInventory
}

const utf8 = new TextEncoder()
/**
 * As últimas cópias conferidas: o painel do laboratório confere a cada mudança da store, e as
 * cópias dos motores passam de 400 mil caracteres. A chave é o próprio texto.
 */
const recentDigests = new Map<string, string>()
function digest(text: string): string {
  const known = recentDigests.get(text)
  if (known !== undefined) return known
  const value = sha256Hex(utf8.encode(text))
  recentDigests.set(text, value)
  if (recentDigests.size > 8) {
    const oldest = recentDigests.keys().next().value
    if (oldest !== undefined) recentDigests.delete(oldest)
  }
  return value
}

function treeFile(tree: unknown, path: string): string | null {
  if (!tree || typeof tree !== 'object' || !Object.hasOwn(tree, path)) return null
  const node: unknown = Reflect.get(tree, path)
  if (!node || typeof node !== 'object') return null
  const kind: unknown = Reflect.get(node, 'kind')
  const content: unknown = Reflect.get(node, 'content')
  return kind === 'file' && typeof content === 'string' ? content : null
}

const treePath = (path: string) => `$.tree[${JSON.stringify(path)}]`

function refused(code: MultiplayerDiagnostic['code'], path: string, message: string) {
  return { ok: false as const, diagnostics: [{ code, path, message }] }
}

/** Uma cópia 2D que o Estúdio publicou antes (o "Atualizar o motor" a troca pela de agora). */
function publishedBefore(
  engineId: ProMultiplayerEngineId,
  hash: string,
  published: StudioProEngineInventory,
): boolean {
  const id = STUDIO_PRO_ENGINE_EXTENSION_IDS.find((candidate) => candidate === engineId)
  return (
    id !== undefined &&
    STUDIO_PRO_ENGINE_VARIANTS.some((variant) => published[id][variant].includes(hash))
  )
}

function engineCopyProblem(
  engineId: ProMultiplayerEngineId,
  path: string,
  hash: string,
  inventory: ProMultiplayerInventory,
  published: StudioProEngineInventory,
): string {
  const label = LABELS[engineId]
  if (inventory.engines[engineId].scene.some((copy) => copy.sha256 === hash))
    return `Esta cópia do ${label} leva o cenário do ${
      engineId.startsWith('game-2d') ? 'Pinta' : 'Molda'
    }, que ainda não abre a partida online. Seu projeto foi preservado.`
  const other = PRO_MULTIPLAYER_ENGINE_IDS.find(
    (candidate) =>
      candidate !== engineId &&
      [...inventory.engines[candidate].qualified, ...inventory.engines[candidate].scene].some(
        (copy) => copy.sha256 === hash,
      ),
  )
  if (other)
    return `O arquivo ${path} tem a cópia de outro motor (${LABELS[other]}), não a do ${label}. Seu projeto foi preservado.`
  if (publishedBefore(engineId, hash, published))
    return `Esta cópia do ${label} é de uma versão anterior do motor. Use "Atualizar o motor" para receber a de agora. Seu projeto foi preservado.`
  return `A cópia do ${label} em ${path} foi alterada. A partida online só aceita a cópia intacta que o Estúdio escreveu. Seu projeto foi preservado.`
}

/**
 * A inspeção completa: o descritor, a variante e os dois caminhos conferidos (o compilador deixa
 * só esses dois de fora da leitura das regras). Não muda a árvore nem o projeto.
 */
export function inspectProMultiplayerCopies(
  tree: unknown,
  metadata: ProMultiplayerMetadata,
  options: ProMultiplayerInspectionOptions = {},
): ProMultiplayerInspection {
  const inventory = options.inventory ?? PRO_MULTIPLAYER_COPIES
  const published = options.published ?? STUDIO_PRO_ENGINE_COPIES
  // No editor, o projeto JavaScript pode não ter a linguagem escrita (`isPythonProject`); o
  // documento v3 do servidor sempre a tem.
  if (
    metadata.kind !== 'pro' ||
    (metadata.programmingLanguage !== undefined && metadata.programmingLanguage !== 'javascript')
  )
    return refused(
      'ADAPTER_UNSUPPORTED',
      '$.kind',
      'O descritor Pro do Multiplayer vale só para projetos JavaScript no modo Profissional.',
    )
  const installed = metadata.installedExtensions ?? []
  const roles = inspectExtensionRoles(installed.map((extension) => extension.id))
  if (!roles.ok) return { ok: false, diagnostics: roles.diagnostics }
  if (!roles.multiplayer)
    return refused(
      'COMPOSITION_CONFLICT',
      '$.extensions',
      'O projeto não declara o Multiplayer com um motor. O nome de um arquivo ou o texto do código não contam como declaração.',
    )
  const engineId = roles.primaryId
  if (!isProMultiplayerEngine(engineId))
    return refused(
      'ADAPTER_UNSUPPORTED',
      '$.extensions',
      'No modo Profissional, o Multiplayer acompanha só os cinco motores JavaScript do Estúdio.',
    )
  const declared = installed.find((extension) => extension.id === engineId)
  const companion = installed.find((extension) => extension.id === 'multiplayer')
  if (
    !declared ||
    typeof declared.version !== 'string' ||
    companion?.version !== MULTIPLAYER_AUTHORING_VERSION
  )
    return refused(
      'ADAPTER_UNSUPPORTED',
      '$.extensions',
      'Esta versão do Multiplayer não é a que o Estúdio prepara para a partida.',
    )
  const paths = proMultiplayerCopyPaths(engineId)
  const diagnostics: MultiplayerDiagnostic[] = []
  const engineCopy = treeFile(tree, paths.engine)
  let qualified: ProMultiplayerCopy | undefined
  if (engineCopy === null)
    diagnostics.push({
      code: 'ADAPTER_UNSUPPORTED',
      path: treePath(paths.engine),
      message: `A cópia do ${LABELS[engineId]} não está no projeto (${paths.engine}). Seu projeto foi preservado.`,
    })
  else {
    const hash = digest(engineCopy)
    qualified = inventory.engines[engineId].qualified.find((copy) => copy.sha256 === hash)
    if (!qualified)
      diagnostics.push({
        code: 'ADAPTER_UNSUPPORTED',
        path: treePath(paths.engine),
        message: engineCopyProblem(engineId, paths.engine, hash, inventory, published),
      })
  }
  const sdkCopy = treeFile(tree, paths.sdk)
  if (sdkCopy === null)
    diagnostics.push({
      code: 'ADAPTER_UNSUPPORTED',
      path: treePath(paths.sdk),
      message: `A cópia do Multiplayer não está no projeto (${paths.sdk}). Seu projeto foi preservado.`,
    })
  else if (!inventory.sdk.includes(digest(sdkCopy)))
    diagnostics.push({
      code: 'ADAPTER_UNSUPPORTED',
      path: treePath(paths.sdk),
      message: `A cópia do Multiplayer em ${paths.sdk} foi alterada. A partida online só aceita a cópia do Estúdio. Seu projeto foi preservado.`,
    })
  if (diagnostics.length || !qualified) return { ok: false, diagnostics }
  return {
    ok: true,
    descriptor: {
      engineId,
      language: 'javascript',
      engineVersion: declared.version,
      adapterVersion: MULTIPLAYER_AUTHORING_VERSION,
      engineHash: qualified.sha256,
      protocolVersion: 1,
    },
    variant: qualified.variant,
    platformPaths: [paths.engine, paths.sdk],
  }
}

/** MP-44: só aceita cópias, hashes e SDK registrados. Árvore arbitrária fica guardada e editável. */
export function resolveProMultiplayerDescriptor(
  tree: unknown,
  metadata: ProMultiplayerMetadata,
): ParseResult<EngineDescriptor> {
  const inspection = inspectProMultiplayerCopies(tree, metadata)
  return inspection.ok
    ? { ok: true, value: inspection.descriptor }
    : { ok: false, diagnostics: inspection.diagnostics }
}
