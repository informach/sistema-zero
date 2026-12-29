/**
 * Insumos do laboratório do Multiplayer no editor (Etapa 2, decisão de 06/12/2026): o kernel
 * versionado no repositório, o descritor do motor que a prévia de fato roda, a aparência das
 * réplicas tirada das regras compiladas e a chave das fontes que entram na compilação.
 *
 * Tudo aqui é transitório: nada vai para o documento do projeto nem para o armazenamento.
 * Este módulo só é baixado quando a equipe abre a aba "Quatro jogadores".
 */

import type { EngineDescriptor, RulesArtifact } from '@sistemazero/core/multiplayer'
import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import {
  COMMITTED_KERNEL_HASH,
  COMMITTED_KERNEL_PUBLIC_PATH,
} from '@sistemazero/multiplayer-sim/committed-kernel'
import { resolveProMultiplayerDescriptor } from '../../../modes/pro/multiplayerDescriptor'
import { projectSourceKey } from '../../../state/projectSourceKey'
import { findExtension } from '../../index'
import { type AdapterSupport, isEngineHomologated } from '../adapterSupport'
import { GAME_2D_PRESENTATION } from '../adapters/game2d'
import {
  CAMPAIGN_APPEARANCE,
  CAMPAIGN_FORM_COLORS,
  CAMPAIGN_FORM_FIELD,
  CAMPAIGN_HERO_DEFINITION,
  CAMPAIGN_TILE_BLOCKS,
  isCampaignScenery,
} from '../adapters/game2dAdvancedCampaignIds'
import { GAME_2D_ADVANCED_PRESENTATION } from '../adapters/game2dAdvancedPhysics'
import type { Game2dReplicaAppearance } from '../adapters/game2dRuntimeBridge'
import { GAME_3D_ADVANCED_PRESENTATION } from '../adapters/game3dAdvancedPresentation'
import { GAME_3D_PRESENTATION } from '../adapters/game3dPresentation'
import { WORLD_3D_PRESENTATION } from '../adapters/world3dPresentation'
import type { MultiplayerPreviewEngineId } from '../preview/enginePreludes'

/** Motivos pelos quais o laboratório não abre, cada um com a sua frase em `panelCopy`. */
export type LabProblemCode =
  | 'not-installed'
  | 'python'
  | 'engine'
  | 'kernel'
  | 'kernel-tampered'
  | 'rules'
  | 'unsaved'
  | 'loading'
  | 'changed'
  | 'screen'
  | 'world'
  | 'world-pending'
  | 'world-budget'
  | 'world-map'
  | 'scene'
  | 'campaign'
  | 'page'
  | 'python-screen'
  | 'python-runtime'
  | 'python-pro'
  | 'pro'
  | 'pro-page'
  | 'pro-world'
  | 'pro-host'
  | 'pro-build'
  | 'python-editor'
  | 'python-project'
  | 'python-syntax'
  | 'python-analyzer'
  | 'failed'

export class LabProblem extends Error {
  constructor(
    readonly code: LabProblemCode,
    /** Detalhe técnico: vai para o console e para "Detalhes", nunca no lugar da frase. */
    readonly detail?: string,
    /** Valores da frase (o arquivo e a linha de um erro de sintaxe, a causa do projeto). */
    readonly params?: Readonly<Record<string, string | number>>,
  ) {
    super(detail ? `${code}: ${detail}` : code)
  }
}

/**
 * Os motores JavaScript que já abrem as quatro telas no editor, com o vínculo nativo (Etapa 3): a
 * mesma tabela da prévia (`preview/enginePreludes.ts`).
 */
export type LabJavaScriptEngineId = MultiplayerPreviewEngineId
/**
 * Os motores Python do laboratório (Etapa 4): o Turtle, o Pygame Zero, o pygame-ce (MP-41), o
 * Raylib 2D (MP-42) e o Raylib 3D (MP-43), que abrem cada tela num quadro protegido da
 * distribuição Python. Abrir de fato depende da release do projeto trazer a execução protegida do
 * motor (`pythonReleaseOpensMultiplayer`).
 */
export type LabPythonEngineId =
  | 'python-turtle'
  | 'python-pgzero'
  | 'python-pygame'
  | 'python-raylib-2d'
  | 'python-raylib-3d'
const LAB_PYTHON_ENGINES: readonly string[] = Object.freeze([
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
])
/** Os motores do laboratório: os JavaScript da tabela e os Python acima. */
export type LabEngineId = LabJavaScriptEngineId | LabPythonEngineId

/**
 * Unidades do motor por unidade do kernel, como a ponte de cada motor apresenta (px do palco nos
 * 2D; blocos ou metros nos motores 3D, onde a aparência só leva a cor e o tamanho fica com o objeto
 * da criança).
 */
const LAB_UNITS: Readonly<Record<LabJavaScriptEngineId, number>> = Object.freeze({
  'game-2d': GAME_2D_PRESENTATION.unitsPerKernelUnit,
  'game-2d-advanced': GAME_2D_ADVANCED_PRESENTATION.unitsPerKernelUnit,
  'game-3d': GAME_3D_PRESENTATION.unitsPerKernelUnit,
  'game-3d-advanced': GAME_3D_ADVANCED_PRESENTATION.unitsPerKernelUnit,
  'world-3d': WORLD_3D_PRESENTATION.unitsPerKernelUnit,
})

function isLabEngine(id: unknown): id is LabJavaScriptEngineId {
  return typeof id === 'string' && Object.hasOwn(LAB_UNITS, id)
}

export type LabSupport =
  | { readonly ok: true; readonly engineId: LabEngineId }
  | {
      readonly ok: false
      readonly code: 'not-installed' | 'python' | 'python-pro' | 'pro' | 'pro-world' | 'engine'
    }

/**
 * Decide pelo projeto aberto, sem compilar: clássico, com um motor JavaScript da tabela ou, no
 * Python, com o Turtle, o Pygame Zero, o pygame-ce ou o Raylib (2D e 3D). O motor também precisa
 * estar homologado nos três modos pelo harness comum (`adapter-support.json`, MP-33): o catálogo
 * só expõe o que foi provado, e um manifesto que não se reconhece não libera nenhum motor.
 */
export function labSupport(
  project: {
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
    /** A árvore do Pro: as cópias do motor e do Multiplayer são conferidas nela. */
    readonly tree?: unknown
  },
  support?: AdapterSupport | null,
): LabSupport {
  const homologated = (engineId: string) =>
    support === undefined ? isEngineHomologated(engineId) : isEngineHomologated(engineId, support)
  const ids = (project.installedExtensions ?? []).map((e) => e.id)
  if (!ids.includes('multiplayer')) return { ok: false, code: 'not-installed' }
  const roles = inspectExtensionRoles(ids)
  if (project.programmingLanguage === 'python') {
    // O Python Pro (Código) ainda não abre as quatro telas, com qualquer motor.
    if (project.kind === 'pro') return { ok: false, code: 'python-pro' }
    if (!roles.ok || !isLabPythonEngine(roles.primaryId) || !homologated(roles.primaryId))
      return { ok: false, code: 'python' }
    return { ok: true, engineId: roles.primaryId }
  }
  // MP-44 e MP-50: o Pro JavaScript abre as quatro telas e a sala com o motor das cópias que a
  // conversão escreveu, conferidas pelos bytes (`modes/pro/multiplayerDescriptor.ts`). O jogo da
  // partida é o build da prévia com as cópias trocadas (`modes/pro/multiplayerBuild.ts`).
  if (project.kind === 'pro') {
    const pro = resolveProMultiplayerDescriptor(project.tree, project)
    if (!pro.ok) return { ok: false, code: 'pro' }
    // O mapa do Mundo 3D sai da foto do mundo, montada com o documento do Clássico (no laboratório
    // e no studio-runtime da sala): o Pro ainda não tem essa foto.
    if (pro.value.engineId === 'world-3d') return { ok: false, code: 'pro-world' }
    if (!isLabEngine(pro.value.engineId) || !homologated(pro.value.engineId))
      return { ok: false, code: 'engine' }
    return { ok: true, engineId: pro.value.engineId }
  }
  if (!roles.ok || !isLabEngine(roles.primaryId) || !homologated(roles.primaryId))
    return { ok: false, code: 'engine' }
  return { ok: true, engineId: roles.primaryId }
}

/** O laboratório deste motor abre quadros protegidos do Python, não documentos da prévia. */
export const isLabPythonEngine = (engineId: unknown): engineId is LabPythonEngineId =>
  typeof engineId === 'string' && LAB_PYTHON_ENGINES.includes(engineId)

/** A mesma chave das fontes que a prévia usa (`state/projectSourceKey.ts`). */
export const labSourceKey = projectSourceKey

/**
 * O kernel qualificado, servido pelo app em `/multiplayer/` (copiado no build) e conferido aqui
 * pelo hash antes de qualquer sala abrir. Um arquivo diferente do qualificado nunca roda: ele é
 * recusado com `kernel-tampered` (frase própria, que pede para recarregar a página). O hash é o
 * kernel atual do manifesto do lançamento (`multiplayer-sim/releases/`, MP-53); o app também
 * serve os kernels retidos, para que uma página aberta antes da atualização siga com o dela.
 */
export async function loadCommittedKernel(
  fetcher: (url: string, init: RequestInit) => Promise<Response> = (url, init) => fetch(url, init),
  signal?: AbortSignal,
): Promise<{ bytes: Uint8Array; hash: string }> {
  let response: Response
  try {
    response = await fetcher(COMMITTED_KERNEL_PUBLIC_PATH, { signal, credentials: 'same-origin' })
  } catch (error) {
    signal?.throwIfAborted()
    throw new LabProblem('kernel', String(error))
  }
  if (!response.ok) throw new LabProblem('kernel', `HTTP ${response.status}`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes.slice()))
  const hash = Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('')
  if (hash !== COMMITTED_KERNEL_HASH)
    throw new LabProblem(
      'kernel-tampered',
      `O arquivo recebido (${hash.slice(0, 12)}) não é o kernel ${COMMITTED_KERNEL_HASH.slice(0, 12)} deste lançamento.`,
    )
  return { bytes, hash }
}

/**
 * O descritor do motor que a prévia injeta: a versão que o projeto declara instalada (a prévia
 * roda o runtime atual para qualquer versão instalada) e o hash do runtime completo do motor (a
 * variante padrão de `loadBootstrapScript`). Ainda não é o inventário aprovado da publicação
 * (MP-26/27); serve à sala local e nunca sai do navegador.
 */
export async function labEngineDescriptor(
  engineId: LabJavaScriptEngineId,
  installedVersion: string,
): Promise<EngineDescriptor> {
  const extension = findExtension(engineId)
  if (!extension) throw new LabProblem('engine', `Motor ${engineId} fora do catálogo.`)
  const runtime = extension.runtime
  const script = runtime.loadBootstrapScript
    ? await runtime.loadBootstrapScript()
    : runtime.bootstrapScript
  if (!script) throw new LabProblem('engine', `Motor ${engineId} sem runtime.`)
  return {
    engineId,
    language: 'javascript',
    engineVersion: installedVersion,
    adapterVersion: MULTIPLAYER_AUTHORING_VERSION,
    engineHash: sha256Hex(new TextEncoder().encode(script)),
    protocolVersion: 1,
  }
}

/**
 * O descritor do motor da partida de um projeto JavaScript: no Pro, o das cópias da árvore,
 * conferidas pelos bytes (o compilador exige o mesmo); no Clássico, o do runtime da prévia.
 */
export async function labJavaScriptDescriptor(
  project: {
    readonly kind?: string
    readonly programmingLanguage?: string
    readonly installedExtensions?: readonly { readonly id: string; readonly version?: string }[]
    readonly tree?: unknown
  },
  engineId: LabJavaScriptEngineId,
  installedVersion: string,
): Promise<EngineDescriptor> {
  if (project.kind !== 'pro') return labEngineDescriptor(engineId, installedVersion)
  const pro = resolveProMultiplayerDescriptor(project.tree, project)
  if (!pro.ok) throw new LabProblem('pro', pro.diagnostics.map((item) => item.message).join(' '))
  if (pro.value.engineId !== engineId) throw new LabProblem('pro', 'O motor das cópias mudou.')
  return pro.value
}

const DEFAULT_SIZE = 16
const LAB_COLORS = { world: '#fbbf24', player: '#38bdf8', own: '#facc15' } as const

/**
 * Aparência das réplicas pelo catálogo de entidades das regras compiladas (a mesma leitura das
 * formas da ponte do Pygame Zero): o tamanho vem do primeiro colisor, convertido para px do palco
 * na escala com que a ponte do motor posiciona (sem isso o personagem vinculado encolhia para o
 * tamanho em unidades do kernel); a cor separa mundo, outros jogadores e o próprio jogador.
 * Nunca vem da partida nem de outro jogador.
 */
export function labAppearance(
  rules: RulesArtifact,
  engineId: LabJavaScriptEngineId,
): Game2dReplicaAppearance[] {
  const scale = LAB_UNITS[engineId]
  const assets = new Map(rules.assets.map((asset) => [asset.id, asset]))
  return rules.entities.map((entity) => {
    const asset = entity.colliders[0] ? assets.get(entity.colliders[0].assetId) : undefined
    let w = DEFAULT_SIZE
    let h = DEFAULT_SIZE
    if (asset?.kind === 'box' && asset.halfExtents[0] > 0 && asset.halfExtents[1] > 0) {
      w = asset.halfExtents[0] * 2 * scale
      h = asset.halfExtents[1] * 2 * scale
    } else if (asset?.kind === 'sphere' && asset.radius > 0) {
      w = asset.radius * 2 * scale
      h = w
    } else if (asset?.kind === 'capsule' && asset.radius > 0) {
      w = asset.radius * 2 * scale
      h = (asset.halfHeight + asset.radius) * 2 * scale
    }
    if (engineId === 'game-2d-advanced') {
      // A aventura (MP-35): o chão, os espinhos, a água, a escada e a plataforma de passar por
      // baixo são o cenário que o motor desenha; os blocos também, enquanto existem; moedas,
      // plataformas, poderes e marcas têm as cores da campanha; o herói, a cor da forma.
      const tile = CAMPAIGN_TILE_BLOCKS[entity.id]
      if (tile) return { w, h, color: LAB_COLORS.world, hidden: true, tile }
      if (isCampaignScenery(entity.id)) return { w, h, color: LAB_COLORS.world, hidden: true }
      const campaign = CAMPAIGN_APPEARANCE[entity.id]
      if (campaign) return { w, h, ...campaign }
      if (
        entity.id === CAMPAIGN_HERO_DEFINITION &&
        entity.fields.some((field) => field.id === CAMPAIGN_FORM_FIELD)
      )
        return {
          w,
          h,
          color: LAB_COLORS.player,
          ownColor: LAB_COLORS.own,
          colorByField: { field: `field.${CAMPAIGN_FORM_FIELD}`, colors: CAMPAIGN_FORM_COLORS },
        }
    }
    return entity.owner === 'player'
      ? { w, h, color: LAB_COLORS.player, ownColor: LAB_COLORS.own }
      : { w, h, color: LAB_COLORS.world }
  })
}
