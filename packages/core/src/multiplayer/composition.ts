import { z } from 'zod'
import { StudioExactVersionSchema } from '../studio/project-environment'
import {
  type CompositionDiagnostic,
  type CompositionInput,
  type CompositionResult,
  type EngineId,
  type EngineSelection,
  type ExtensionRoleInspection,
  MULTIPLAYER_ENGINE_LANGUAGES,
  PRIMARY_ONLY_EXTENSION_LANGUAGES,
  type PrimaryExtensionId,
  type PrimaryOnlyExtensionId,
} from './types'

const language = z.enum(['javascript', 'python'])
const declaration = z.strictObject({
  id: z.string().min(1).max(128),
  version: StudioExactVersionSchema,
})
const selection = z.strictObject({
  engineId: z.string().min(1).max(128),
  language,
  engineVersion: StudioExactVersionSchema,
})
const inputSchema = z.strictObject({
  language,
  extensions: z.array(declaration).max(256),
  catalog: z
    .array(
      z.strictObject({
        id: z.string().min(1).max(128),
        role: z.enum(['primary', 'companion']),
        language: z.enum(['javascript', 'python', 'both']),
        versions: z.array(StudioExactVersionSchema).min(1).max(64),
      }),
    )
    .max(64),
  adapters: z
    .array(
      z.strictObject({
        ...selection.shape,
        adapterVersion: StudioExactVersionSchema,
        protocolVersion: z.literal(1),
      }),
    )
    .max(512),
  proEngine: selection.optional(),
})

export function isMultiplayerEngineId(id: string): id is EngineId {
  return Object.hasOwn(MULTIPLAYER_ENGINE_LANGUAGES, id)
}

function isPrimaryOnlyExtensionId(id: string): id is PrimaryOnlyExtensionId {
  return Object.hasOwn(PRIMARY_ONLY_EXTENSION_LANGUAGES, id)
}

/** Política de papéis. Não depende de interface, consentimento ou nome de biblioteca npm. */
export function inspectExtensionRoles(ids: readonly string[]): ExtensionRoleInspection {
  const diagnostics: CompositionDiagnostic[] = []
  const seen = new Set<string>()
  const primaries: PrimaryExtensionId[] = []
  let multiplayer = false
  for (const [index, id] of ids.entries()) {
    if (seen.has(id))
      diagnostics.push({
        code: 'COMPOSITION_CONFLICT',
        path: `$.extensions[${index}]`,
        message:
          'Há uma extensão repetida no projeto. Resolva a declaração sem apagar seu conteúdo.',
      })
    seen.add(id)
    if (id === 'multiplayer') multiplayer = true
    else if (isMultiplayerEngineId(id) || isPrimaryOnlyExtensionId(id)) primaries.push(id)
    else
      diagnostics.push({
        code: 'ADAPTER_UNSUPPORTED',
        path: `$.extensions[${index}]`,
        message:
          'Esta extensão não pertence ao catálogo oficial reconhecido. Preserve o arquivo original.',
      })
  }
  if (primaries.length > 1)
    diagnostics.push({
      code: 'COMPOSITION_CONFLICT',
      path: '$.extensions',
      message:
        'O projeto pode ter apenas uma extensão principal. Multiplayer é o único complemento permitido.',
    })
  if (multiplayer && primaries.length === 0)
    diagnostics.push({
      code: 'COMPOSITION_CONFLICT',
      path: '$.extensions',
      message: 'Escolha uma extensão principal compatível antes de usar Multiplayer.',
    })
  if (multiplayer && primaries.some(isPrimaryOnlyExtensionId))
    diagnostics.push({
      code: 'ADAPTER_UNSUPPORTED',
      path: '$.extensions',
      message: 'Esta extensão principal ainda não aceita Multiplayer. Seu projeto foi preservado.',
    })
  if (diagnostics.length) return { ok: false, diagnostics }
  return { ok: true, primaryId: primaries[0] ?? null, multiplayer }
}

/** Validação estrutural: sucesso não concede rede, hospedagem, consentimento ou autoria. */
export function validateComposition(input: CompositionInput): CompositionResult {
  const parsed = inputSchema.safeParse(input)
  if (!parsed.success)
    return {
      ok: false,
      diagnostics: parsed.error.issues.map((issue) => ({
        code: 'COMPOSITION_CONFLICT',
        path: `$${issue.path.map((part) => (typeof part === 'number' ? `[${part}]` : `.${String(part)}`)).join('')}`,
        message:
          'A declaração de extensões está inválida. Preserve o projeto e confira os dados indicados.',
      })),
    }
  const data = parsed.data
  const diagnostics: CompositionDiagnostic[] = []
  const catalog = new Map<string, CompositionCatalogEntryValue>()
  for (const [index, entry] of data.catalog.entries()) {
    if (
      catalog.has(entry.id) ||
      (entry.id === 'multiplayer'
        ? entry.role !== 'companion' || entry.language !== 'both'
        : !isMultiplayerEngineId(entry.id) ||
          entry.role !== 'primary' ||
          MULTIPLAYER_ENGINE_LANGUAGES[entry.id] !== entry.language)
    ) {
      diagnostics.push({
        code: 'COMPOSITION_CONFLICT',
        path: `$.catalog[${index}]`,
        message: 'O catálogo contém um papel ou uma linguagem incompatível com esta extensão.',
      })
    }
    catalog.set(entry.id, entry)
  }
  const ids = data.extensions.map((extension) => extension.id)
  if (data.proEngine && !ids.includes(data.proEngine.engineId)) ids.push(data.proEngine.engineId)
  const roles = inspectExtensionRoles(ids)
  if (!roles.ok) diagnostics.push(...roles.diagnostics)
  for (const [index, extension] of data.extensions.entries()) {
    const entry = catalog.get(extension.id)
    if (!entry?.versions.includes(extension.version))
      diagnostics.push({
        code: 'ADAPTER_UNSUPPORTED',
        path: `$.extensions[${index}].version`,
        message: 'Esta extensão ou versão não está disponível no ambiente aprovado.',
      })
    if (entry && entry.language !== 'both' && entry.language !== data.language)
      diagnostics.push({
        code: 'COMPOSITION_CONFLICT',
        path: `$.extensions[${index}]`,
        message: 'A extensão pertence a outra linguagem de programação.',
      })
  }
  let primary: EngineSelection | null = null
  if (roles.ok && roles.primaryId && isMultiplayerEngineId(roles.primaryId)) {
    const engineId = roles.primaryId
    const declared = data.extensions.find((extension) => extension.id === engineId)
    const version = declared?.version ?? data.proEngine?.engineVersion
    const entry = catalog.get(engineId)
    if (version && entry?.versions.includes(version))
      primary = {
        engineId,
        language: MULTIPLAYER_ENGINE_LANGUAGES[engineId],
        engineVersion: version,
      }
    else
      diagnostics.push({
        code: 'ADAPTER_UNSUPPORTED',
        path: '$.proEngine',
        message: 'O motor copiado no Pro precisa de uma versão reconhecida pelo inventário.',
      })
    if (
      primary?.language !== data.language ||
      (data.proEngine &&
        (data.proEngine.engineId !== engineId ||
          data.proEngine.language !== data.language ||
          data.proEngine.engineVersion !== version))
    )
      diagnostics.push({
        code: 'COMPOSITION_CONFLICT',
        path: '$.proEngine',
        message: 'A seleção do motor e o descritor Pro não correspondem ao projeto.',
      })
  }
  if (
    roles.ok &&
    roles.multiplayer &&
    primary &&
    !data.adapters.some(
      (adapter) =>
        adapter.engineId === primary.engineId &&
        adapter.language === primary.language &&
        adapter.engineVersion === primary.engineVersion,
    )
  )
    diagnostics.push({
      code: 'ADAPTER_UNSUPPORTED',
      path: '$.extensions',
      message: 'Multiplayer ainda não foi homologado para esta combinação de motor e versão.',
    })
  if (diagnostics.length) return { ok: false, diagnostics }
  return { ok: true, primary, multiplayer: roles.ok && roles.multiplayer }
}

type CompositionCatalogEntryValue = z.infer<typeof inputSchema>['catalog'][number]
