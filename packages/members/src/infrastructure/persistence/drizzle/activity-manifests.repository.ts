import {
  type ActivityDraftContent,
  ActivityDraftContentSchema,
} from '@sistemazero/core/activity-library'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_MAX_BYTES,
  type ActivityManifest,
  type ActivityManifestApplyView,
  ActivityManifestApplyViewSchema,
  type ActivityManifestEntry,
  type ActivityManifestIdResolver,
  type ActivityManifestKeyResolver,
  type ActivityManifestMetadata,
  ActivityManifestPortabilityError,
  type ActivityManifestPreviewView,
  ActivityManifestPreviewViewSchema,
  ActivityManifestSchema,
  type ApplyActivityManifestCommand,
  activityManifestNodePath,
  canonicalActivityManifestValue,
  exportActivityManifestContent,
  materializeActivityManifestContent,
  type PortableActivityContent,
  type PreviewActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import type { ActivityManifestRepository } from '../../../domain/activity-library/activity-manifest-repository'
import {
  ActivityLibraryNotFoundError,
  ActivityManifestError,
} from '../../../domain/activity-library/errors'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  activities,
  activityDraftAuthors,
  activityDrafts,
  activityLibraries,
  activityLibraryOperations,
  activityManifestActivities,
  activityManifestLibraries,
  activityRevisions,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Library = typeof activityLibraries.$inferSelect
type Activity = typeof activities.$inferSelect
type Draft = typeof activityDrafts.$inferSelect
type LibraryBinding = typeof activityManifestLibraries.$inferSelect
type ActivityBinding = typeof activityManifestActivities.$inferSelect
type ImportStatus = 'create' | 'update' | 'unchanged' | 'conflict'
type Choice = 'keep' | 'replace'
type EntryPlan = {
  entry: ActivityManifestEntry
  activityId: string
  activity: Activity | null
  draft: Draft | null
  binding: ActivityBinding | null
  content: ActivityDraftContent
  incomingHash: string
  idMap: Record<string, string>
  status: ImportStatus
  allowedActions: Choice[]
  reason: string | null
  currentContent: PortableActivityContent | null
}
type Plan = {
  command: PreviewActivityManifestCommand
  libraryId: string
  library: Library | null
  libraryBinding: LibraryBinding | null
  libraryStatus: ImportStatus
  libraryActions: Choice[]
  libraryReason: string | null
  libraryCurrent: ActivityManifestMetadata | null
  libraryIncoming: ActivityManifestMetadata | null
  entries: EntryPlan[]
  fingerprint: string
}

const MANUAL_NAMESPACE = 'sistema-zero.manual'
const PILOT_NAMESPACE = 'informach.missao-saber'
const PILOT_KEYS = [
  'missao-saber-explorador-explicar-caminho',
  'missao-saber-explorador-de-as-instrucoes',
  'missao-saber-explorador-bloco-repete',
  'missao-saber-construtor-conferir-regra',
  'missao-saber-construtor-tentar-voltar',
  'missao-saber-construtor-figuras-crescem',
  'missao-saber-inventor-passos-independentes',
  'missao-saber-inventor-desvie-bloqueio',
  'missao-saber-inventor-maquina-instrucoes',
] as const
const isPilotEntry = (entry: ActivityManifestEntry) =>
  entry.sourceNamespace === PILOT_NAMESPACE && PILOT_KEYS.some((key) => key === entry.key)
const isUnifiedMissaoSaber = (manifest: ActivityManifest) =>
  manifest.kind === 'library' &&
  manifest.sourceNamespace === 'informach.missao-saber.acervo' &&
  ['explorador', 'construtor', 'inventor'].some(
    (band) => manifest.key === `missao-saber-acervo-${band}`,
  )
const isLegacyMissaoSaber = (manifest: ActivityManifest) =>
  manifest.kind === 'library' &&
  manifest.sourceNamespace === PILOT_NAMESPACE &&
  ['explorador', 'construtor', 'inventor'].some((band) => manifest.key === `missao-saber-${band}`)
// O snapshot contém Dates do driver. Converte para JSON antes do selo portátil.
const hash = (value: unknown) =>
  sha256Hex(canonicalActivityManifestValue(JSON.parse(JSON.stringify(value))))
// A impressão do rascunho é a MESMA da autoria normal e da prévia editorial.
const draftHash = (value: unknown) => sha256Hex(canonicalJson(value))
const identity = (kind: 'library' | 'activity', namespace: string, key: string) =>
  `${kind}:${namespace}:${key}`
const metadata = (row: Library): ActivityManifestMetadata => ({
  slug: row.slug,
  title: row.title,
  description: row.description,
  // Sem apresentação, a chave some: a impressão das bibliotecas já importadas continua a mesma.
  ...(row.learner ? { learner: row.learner } : {}),
  curriculumFramework: row.curriculumFramework,
})
const conflict = (message: string) =>
  new ActivityManifestError('ACTIVITY_MANIFEST_CONFLICT', message)
const notPortable = (message: string) =>
  new ActivityManifestError('ACTIVITY_MANIFEST_NOT_PORTABLE', message)
const stale = () =>
  new ActivityManifestError(
    'ACTIVITY_MANIFEST_PREVIEW_STALE',
    'A biblioteca mudou depois da conferência. Confira o arquivo novamente antes de importar.',
  )

/** IDs previstos sem escrita na prévia. A chave é isolada pela biblioteca de destino. */
function stableUuid(value: string) {
  const digest = sha256Hex(`activity-manifest-v1:${value}`)
  const variant = ((Number.parseInt(digest[16] ?? '0', 16) & 3) | 8).toString(16)
  return `${digest.slice(0, 8)}-${digest.slice(8, 12)}-5${digest.slice(13, 16)}-${variant}${digest.slice(17, 20)}-${digest.slice(20, 32)}`
}
function manualId(namespace: string, key: string, kind: 'library' | 'activity') {
  if (namespace !== MANUAL_NAMESPACE || !key.startsWith(`${kind}-`)) return null
  const parsed = IdentityUuidSchema.safeParse(key.slice(kind.length + 1))
  return parsed.success ? parsed.data : null
}
function keyResolver(map: Readonly<Record<string, string>>): ActivityManifestKeyResolver {
  const keyOf = (kind: string, id: string) =>
    Object.entries(map)
      .find(([path, target]) => target === id && path.startsWith(`${kind}:`))?.[0]
      .slice(kind.length + 1) ?? `${kind}-${id}`
  return (node) => {
    if (node.kind !== 'step') return keyOf(node.kind, node.id)
    const variantKey = keyOf('variant', node.variantId)
    const prefix = `step:${variantKey}:`
    return (
      Object.entries(map)
        .find(([path, id]) => id === node.id && path.startsWith(prefix))?.[0]
        .slice(prefix.length) ?? `step-${node.id}`
    )
  }
}
function addCurrentIds(map: Record<string, string>, content: ActivityDraftContent) {
  const resolveKey = keyResolver(map)
  for (const objective of content.objectives)
    map[
      activityManifestNodePath({
        kind: 'objective',
        key: resolveKey({ kind: 'objective', id: objective.id }),
      })
    ] = objective.id
  for (const criterion of content.criteria)
    map[
      activityManifestNodePath({
        kind: 'criterion',
        key: resolveKey({ kind: 'criterion', id: criterion.id }),
      })
    ] = criterion.id
  for (const variant of content.variants) {
    const variantKey = resolveKey({ kind: 'variant', id: variant.id })
    map[activityManifestNodePath({ kind: 'variant', key: variantKey })] = variant.id
    for (const step of variant.steps) {
      const key = resolveKey({ kind: 'step', id: step.id, variantId: variant.id })
      map[activityManifestNodePath({ kind: 'step', key, variantKey })] = step.id
    }
  }
}
// O JSONB adiciona um espaço depois de cada ':' e ','; as chaves/valores são ASCII.
function idMapBytes(map: Readonly<Record<string, string>>) {
  const count = Object.keys(map).length
  return Buffer.byteLength(JSON.stringify(map), 'utf8') + (count ? 2 * count - 1 : 0)
}
function threeWay(
  currentHash: string,
  incomingHash: string,
  lastHash: string | null | undefined,
): ImportStatus {
  if (currentHash === incomingHash) return 'unchanged'
  return lastHash && currentHash === lastHash ? 'update' : 'conflict'
}
function wrapPortability(error: unknown, title?: string): never {
  if (error instanceof ActivityManifestPortabilityError)
    throw new ActivityManifestError(
      'ACTIVITY_MANIFEST_NOT_PORTABLE',
      title ? `A atividade “${title}” não pode ser exportada: ${error.message}` : error.message,
      error.issues,
    )
  throw error
}

function parseExport(value: unknown): ActivityManifest {
  const parsed = ActivityManifestSchema.safeParse(value)
  if (!parsed.success)
    throw new ActivityManifestError(
      'ACTIVITY_MANIFEST_NOT_PORTABLE',
      'Esta exportação não cabe no formato V1. Confira as atividades e os limites antes de exportar.',
      parsed.error.issues.map((issue) => ({
        path: issue.path.map((part) => (typeof part === 'number' ? part : String(part))),
        message: issue.message,
      })),
    )
  return parsed.data
}

function librarySlugCollision(error: unknown) {
  let current = error
  for (let depth = 0; depth < 5 && current && typeof current === 'object'; depth++) {
    const value = current as {
      code?: unknown
      constraint_name?: unknown
      constraint?: unknown
      cause?: unknown
    }
    if (
      value.code === '23505' &&
      (value.constraint_name ?? value.constraint) === 'activity_libraries_slug_unique'
    )
      return true
    current = value.cause
  }
  return false
}

/**
 * Importação editorial V1. Prévia/exportação são READ ONLY; aplicar relê tudo sob as travas da
 * autoria, valida a impressão e usa o mesmo ledger. Nenhum caminho publica, apaga ou concede.
 */
export class DrizzleActivityManifestRepository implements ActivityManifestRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async preview(command: PreviewActivityManifestCommand): Promise<ActivityManifestPreviewView> {
    return this.db.transaction(async (tx) => this.view(await this.plan(tx, command, false)), {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }

  private async plan(
    tx: Tx,
    command: PreviewActivityManifestCommand,
    lock: boolean,
  ): Promise<Plan> {
    const manifest = command.manifest
    const source = manifest.kind === 'library' ? manifest : null
    const originBindings = source
      ? await tx
          .select()
          .from(activityManifestLibraries)
          .where(
            and(
              eq(activityManifestLibraries.sourceNamespace, source.sourceNamespace),
              eq(activityManifestLibraries.sourceKey, source.key),
            ),
          )
          .orderBy(asc(activityManifestLibraries.libraryId))
      : []
    let targetId = command.targetLibraryId
    let libraryReason: string | null = null
    let blocked = false
    if (!targetId) {
      if (!source) throw conflict('Escolha a biblioteca de destino desta atividade.')
      if (originBindings.length === 1) targetId = originBindings[0]!.libraryId
      else if (originBindings.length > 1) {
        blocked = true
        libraryReason = 'Esta origem já está ligada a mais de uma biblioteca. Escolha o destino.'
      } else {
        const nativeId = manualId(source.sourceNamespace, source.key, 'library')
        if (nativeId) {
          const [native] = await tx
            .select({ id: activityLibraries.id })
            .from(activityLibraries)
            .where(eq(activityLibraries.id, nativeId))
          if (native) targetId = native.id
        }
      }
    }
    let library: Library | null = null
    if (targetId) {
      const query = tx.select().from(activityLibraries).where(eq(activityLibraries.id, targetId))
      const [row] = await (lock ? query.for('update') : query)
      if (!row) throw new ActivityLibraryNotFoundError('Não encontramos a biblioteca de destino.')
      library = row
    }
    const libraryId = library?.id ?? stableUuid(`library:${source?.sourceNamespace}:${source?.key}`)
    const incoming = source?.library ?? null
    let slugCollision: Library | null = null
    if (!library && incoming) {
      const [taken] = await tx
        .select()
        .from(activityLibraries)
        .where(eq(activityLibraries.slug, incoming.slug))
      if (taken) {
        slugCollision = taken
        blocked = true
        libraryReason =
          'O endereço do arquivo já pertence a outra biblioteca. Escolha explicitamente o destino; a origem não será vinculada pelo nome.'
      }
    }
    const libraryBindings = library
      ? await tx
          .select()
          .from(activityManifestLibraries)
          .where(eq(activityManifestLibraries.libraryId, library.id))
          .orderBy(
            asc(activityManifestLibraries.sourceNamespace),
            asc(activityManifestLibraries.sourceKey),
          )
      : []
    const libraryBinding = source
      ? (libraryBindings.find(
          (row) => row.sourceNamespace === source.sourceNamespace && row.sourceKey === source.key,
        ) ?? null)
      : null
    let libraryStatus: ImportStatus = !library
      ? 'create'
      : incoming
        ? threeWay(hash(metadata(library)), hash(incoming), libraryBinding?.lastImportedSha256)
        : 'unchanged'
    let libraryActions: Choice[] = libraryStatus === 'conflict' ? ['keep', 'replace'] : []
    if (library && incoming && incoming.slug !== library.slug) {
      libraryStatus = 'conflict'
      libraryActions = ['keep']
      libraryReason =
        'O endereço da biblioteca existente é imutável. Mantenha seus dados atuais ou escolha outro destino.'
    } else if (libraryStatus === 'conflict') {
      libraryReason =
        'Os dados da biblioteca foram editados aqui ou ainda não têm uma importação de referência. Escolha manter ou substituir.'
    }
    if (
      source &&
      libraryBinding &&
      source.contentVersion < libraryBinding.contentVersion &&
      libraryStatus === 'update'
    ) {
      libraryStatus = 'conflict'
      libraryActions = ['keep', 'replace']
      libraryReason =
        'O arquivo usa uma versão anterior à última importação desta biblioteca. Escolha manter ou substituir.'
    }
    if (library?.state === 'archived') {
      blocked = true
      libraryReason = 'Esta biblioteca está arquivada e não recebe importações.'
    }
    if (blocked) {
      libraryStatus = 'conflict'
      libraryActions = []
    } else if (
      library?.state === 'published' &&
      incoming &&
      hash(metadata(library)) !== hash(incoming)
    ) {
      libraryReason = `${libraryReason ? `${libraryReason} ` : ''}Esta biblioteca já está publicada: substituir seus dados muda imediatamente título, descrição e referência curricular no catálogo. As revisões das atividades permanecem iguais.`
    }

    // Retrato leve de TODA a biblioteca: inclusão, edição, publicação e mudança de vínculo
    // depois da prévia exigem nova conferência, mesmo em item ausente do arquivo.
    const inventory = library
      ? await tx
          .select({
            activity: activities,
            draftId: activityDrafts.id,
            draftVersion: activityDrafts.version,
            draftState: activityDrafts.state,
            draftSha256: activityDrafts.contentSha256,
            draftUpdatedAt: activityDrafts.updatedAt,
          })
          .from(activities)
          .leftJoin(activityDrafts, eq(activityDrafts.activityId, activities.id))
          .where(eq(activities.libraryId, library.id))
          .orderBy(asc(activities.id))
      : []
    const bindingInventory = library
      ? await tx
          .select({
            sourceNamespace: activityManifestActivities.sourceNamespace,
            sourceKey: activityManifestActivities.sourceKey,
            activityId: activityManifestActivities.activityId,
            contentVersion: activityManifestActivities.contentVersion,
            version: activityManifestActivities.version,
            lastImportedSha256: activityManifestActivities.lastImportedSha256,
          })
          .from(activityManifestActivities)
          .where(eq(activityManifestActivities.libraryId, library.id))
          .orderBy(
            asc(activityManifestActivities.sourceNamespace),
            asc(activityManifestActivities.sourceKey),
          )
      : []
    const entries = manifest.kind === 'library' ? manifest.activities : [manifest]
    // Os recortes já importados não podem reaparecer como novas atividades na união.
    // A consolidação preserva os UUIDs e vínculos; não se resolve esse conflito com "replace".
    const unifiedDestination =
      isUnifiedMissaoSaber(manifest) ||
      libraryBindings.some(
        (binding) =>
          binding.sourceNamespace === 'informach.missao-saber.acervo' &&
          ['explorador', 'construtor', 'inventor'].some(
            (band) => binding.sourceKey === `missao-saber-acervo-${band}`,
          ),
      )
    const externalPilotBindings = unifiedDestination
      ? await tx
          .select()
          .from(activityManifestActivities)
          .where(
            and(
              eq(activityManifestActivities.sourceNamespace, PILOT_NAMESPACE),
              inArray(activityManifestActivities.sourceKey, [...PILOT_KEYS]),
              ne(activityManifestActivities.libraryId, libraryId),
            ),
          )
          .orderBy(
            asc(activityManifestActivities.libraryId),
            asc(activityManifestActivities.sourceKey),
          )
      : []
    const plans: EntryPlan[] = []
    let comparisonBytes = 0
    for (const entry of entries) {
      const reference = bindingInventory.find(
        (row) => row.sourceNamespace === entry.sourceNamespace && row.sourceKey === entry.key,
      )
      const [bound] = reference
        ? await tx
            .select()
            .from(activityManifestActivities)
            .where(
              and(
                eq(activityManifestActivities.libraryId, libraryId),
                eq(activityManifestActivities.sourceNamespace, entry.sourceNamespace),
                eq(activityManifestActivities.sourceKey, entry.key),
              ),
            )
        : []
      const nativeId = manualId(entry.sourceNamespace, entry.key, 'activity')
      const current = reference
        ? inventory.find((row) => row.activity.id === reference.activityId)
        : nativeId
          ? inventory.find((row) => row.activity.id === nativeId)
          : undefined
      const activity = current?.activity ?? null
      const otherBinding =
        !reference && activity
          ? bindingInventory.find((row) => row.activityId === activity.id)
          : null
      if (reference && !activity)
        throw conflict(
          'Um vínculo da origem não corresponde à biblioteca. Reabra a conferência com o destino correto.',
        )
      const activityId =
        activity?.id ?? stableUuid(`activity:${libraryId}:${entry.sourceNamespace}:${entry.key}`)
      let draft: Draft | null = null
      if (activity) {
        if (lock)
          await tx
            .select({ id: activities.id })
            .from(activities)
            .where(eq(activities.id, activity.id))
            .for('update')
        const query = tx
          .select()
          .from(activityDrafts)
          .where(eq(activityDrafts.activityId, activity.id))
        const [row] = await (lock ? query.for('update') : query)
        draft = row ?? null
      }
      let currentDraft: ActivityDraftContent | null = null
      if (draft) {
        const parsed = ActivityDraftContentSchema.safeParse(draft.content)
        if (parsed.success) currentDraft = parsed.data
        // As cenas podem mudar antes de chegar o novo manifesto. Um gabarito antigo
        // só pode ser substituído sem interpretá-lo se for a cópia exata da origem.
        // Nunca o exporte como conteúdo válido nem use a revisão publicada no lugar dele.
        else if (
          draft.state !== 'active' ||
          bound?.activityId !== draft.activityId ||
          bound.lastImportedSha256 !== draft.contentSha256 ||
          draftHash(draft.content) !== draft.contentSha256
        ) {
          throw conflict(
            'O rascunho não é mais compatível e não corresponde à última importação. Confira a edição local antes de importar.',
          )
        }
      } else if (activity?.currentRevisionId) {
        const [revision] = await tx
          .select({ content: activityRevisions.content })
          .from(activityRevisions)
          .where(eq(activityRevisions.id, activity.currentRevisionId))
        if (revision) currentDraft = ActivityDraftContentSchema.parse(revision.content)
      }
      const idMap = { ...(bound?.idMap ?? {}) }
      // O editor normal pode acrescentar nós depois da importação. As chaves sintéticas da
      // exportação desses nós precisam voltar aos IDs atuais, sem substituir as chaves originais.
      if (currentDraft) addCurrentIds(idMap, currentDraft)
      const resolveId: ActivityManifestIdResolver = (node) => {
        const path = activityManifestNodePath(node)
        if (!idMap[path])
          idMap[path] = stableUuid(
            `node:${libraryId}:${entry.sourceNamespace}:${entry.key}:${path}`,
          )
        return idMap[path]!
      }
      const content = materializeActivityManifestContent(entry.content, resolveId)
      if (idMapBytes(idMap) > 1024 * 1024)
        throw notPortable(
          'O histórico de identificações desta atividade excedeu o limite do formato V1.',
        )
      const incomingHash = draftHash(content)
      let status: ImportStatus = !activity
        ? 'create'
        : currentDraft
          ? threeWay(draftHash(currentDraft), incomingHash, bound?.lastImportedSha256)
          : 'update'
      let allowedActions: Choice[] = status === 'conflict' ? ['keep', 'replace'] : []
      let reason: string | null =
        status === 'conflict'
          ? 'Este rascunho foi editado aqui ou ainda não tem uma importação de referência. Escolha manter ou substituir.'
          : null
      if (bound && entry.contentVersion < bound.contentVersion && status === 'update') {
        status = 'conflict'
        allowedActions = ['keep', 'replace']
        reason =
          'O arquivo tem uma versão anterior à última importação desta atividade. Escolha manter ou substituir.'
      }
      if (draft?.state === 'archived') {
        status = 'conflict'
        allowedActions = ['keep']
        reason = 'O rascunho desta atividade está arquivado. A importação pode apenas mantê-lo.'
      } else if (activity && !draft && status !== 'conflict') {
        status = 'update'
        reason =
          'Será criado um rascunho editável para esta atividade. Sua revisão publicada permanece igual.'
      } else if (activity && !draft && status === 'conflict') {
        allowedActions = ['replace']
        reason =
          'Esta atividade não tem rascunho atual. Substituir cria um novo rascunho com o arquivo e mantém a revisão publicada. Para preservar apenas a revisão, retire este item do arquivo.'
      }
      if (otherBinding) {
        status = 'conflict'
        allowedActions = []
        reason =
          'Esta atividade já está vinculada a outra origem. Exporte a atividade atual para preservar suas chaves antes de reimportar.'
      }
      if (
        isPilotEntry(entry) &&
        externalPilotBindings.some((binding) => binding.sourceKey === entry.key)
      ) {
        status = 'conflict'
        allowedActions = []
        reason =
          'Esta atividade do acervo já existe em outra biblioteca. Consolide a biblioteca de origem antes de importar esta parte; criar uma cópia perderia a continuidade da identidade existente.'
      }
      let currentContent: PortableActivityContent | null = null
      if (currentDraft && !lock) {
        try {
          const exported = exportActivityManifestContent(currentDraft, keyResolver(idMap))
          const bytes = Buffer.byteLength(JSON.stringify(exported), 'utf8')
          if (comparisonBytes + bytes <= ACTIVITY_MANIFEST_MAX_BYTES) {
            currentContent = exported
            comparisonBytes += bytes
          } else {
            reason = `${reason ? `${reason} ` : ''}O conteúdo atual foi omitido desta comparação porque o conjunto excede o limite de exibição. Exporte esta atividade individualmente para conferir todos os detalhes antes de decidir.`
          }
        } catch (error) {
          if (!(error instanceof ActivityManifestPortabilityError)) throw error
          reason = `${reason ? `${reason} ` : ''}O conteúdo atual contém recursos fora do formato V1; ele permanece preservado se você escolher manter.`
        }
      }
      plans.push({
        entry,
        activityId,
        activity,
        draft,
        binding: bound ?? null,
        content,
        incomingHash,
        idMap,
        status,
        allowedActions,
        reason,
        currentContent,
      })
    }
    return {
      command,
      libraryId,
      library,
      libraryBinding,
      libraryStatus,
      libraryActions,
      libraryReason,
      libraryCurrent: library ? metadata(library) : slugCollision ? metadata(slugCollision) : null,
      libraryIncoming: incoming,
      entries: plans,
      fingerprint: hash({
        command,
        originBindings,
        library,
        slugCollision,
        libraryBindings,
        inventory,
        bindingInventory,
        externalPilotBindings,
      }),
    }
  }

  private view(plan: Plan): ActivityManifestPreviewView {
    const source = plan.command.manifest.kind === 'library' ? plan.command.manifest : null
    return ActivityManifestPreviewViewSchema.parse({
      fingerprint: plan.fingerprint,
      manifestKind: plan.command.manifest.kind,
      library: {
        libraryId: plan.library?.id ?? null,
        status: plan.libraryStatus,
        sourceNamespace: source?.sourceNamespace ?? null,
        key: source?.key ?? null,
        current: plan.libraryCurrent,
        incoming: plan.libraryIncoming,
        allowedActions: plan.libraryActions,
        reason: plan.libraryReason,
      },
      items: plan.entries.map((item) => ({
        sourceNamespace: item.entry.sourceNamespace,
        key: item.entry.key,
        contentVersion: item.entry.contentVersion,
        title: item.entry.content.title,
        status: item.status,
        activityId: item.activity?.id ?? null,
        draftId: item.draft?.id ?? null,
        draftVersion: item.draft?.version ?? null,
        currentContent: item.currentContent,
        allowedActions: item.allowedActions,
        reason: item.reason,
      })),
    })
  }

  async apply(
    actorId: string,
    command: ApplyActivityManifestCommand,
  ): Promise<ActivityManifestApplyView> {
    const requestHash = hash({ kind: 'manifest.apply', command })
    return this.db
      .transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`activity-library-op:${command.operationId}`}, 0))`,
        )
        const [previous] = await tx
          .select()
          .from(activityLibraryOperations)
          .where(eq(activityLibraryOperations.requestId, command.operationId))
        if (previous) {
          if (
            previous.kind !== 'manifest.apply' ||
            previous.actorId !== actorId ||
            previous.fingerprint !== requestHash
          )
            throw new ActivityManifestError(
              'ACTIVITY_MANIFEST_OPERATION_CONFLICT',
              'Este pedido de importação já foi usado com outro arquivo, decisão ou pessoa. Confira novamente.',
            )
          return ActivityManifestApplyViewSchema.parse(previous.result)
        }
        const source = command.manifest
        const sourceEntries = source.kind === 'library' ? source.activities : [source]
        if (
          sourceEntries.some(isPilotEntry) ||
          isLegacyMissaoSaber(source) ||
          isUnifiedMissaoSaber(source)
        ) {
          // Mesma ordem de trava do comando operacional de consolidação.
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended('missao-saber-pilot-consolidation', 0))`,
          )
        }
        const scope =
          source.kind === 'library'
            ? `library:${source.sourceNamespace}:${source.key}`
            : `activity:${command.targetLibraryId}:${source.sourceNamespace}:${source.key}`
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`activity-manifest-origin:${scope}`}, 0))`,
        )
        const plan = await this.plan(
          tx,
          { manifest: command.manifest, targetLibraryId: command.targetLibraryId },
          true,
        )
        if (plan.fingerprint !== command.expectedFingerprint) throw stale()
        const choices = new Map(
          command.resolutions.map((resolution) => [
            identity(resolution.kind, resolution.sourceNamespace, resolution.key),
            resolution.action,
          ]),
        )
        const selected = (
          kind: 'library' | 'activity',
          namespace: string | null,
          key: string | null,
          status: ImportStatus,
          allowed: Choice[],
        ) => {
          const id = namespace && key ? identity(kind, namespace, key) : null
          const choice = id ? choices.get(id) : undefined
          if (status === 'conflict') {
            if (!choice || !allowed.includes(choice))
              throw conflict(
                'Resolva todos os conflitos da conferência antes de importar. Itens arquivados não são substituídos.',
              )
            choices.delete(id!)
            return choice
          }
          if (choice)
            throw conflict(
              'Uma decisão não corresponde aos conflitos desta conferência. Confira o arquivo novamente.',
            )
          return 'replace' as const
        }
        const libraryChoice = selected(
          'library',
          source.kind === 'library' ? source.sourceNamespace : null,
          source.kind === 'library' ? source.key : null,
          plan.libraryStatus,
          plan.libraryActions,
        )
        const itemChoices = plan.entries.map((item) =>
          selected(
            'activity',
            item.entry.sourceNamespace,
            item.entry.key,
            item.status,
            item.allowedActions,
          ),
        )
        if (choices.size)
          throw conflict('Há uma decisão para um item que não pertence a esta conferência.')
        const now = this.clock()
        const libraryStatus = await this.applyLibrary(tx, plan, libraryChoice, actorId, now)
        const items: ActivityManifestApplyView['items'][number][] = []
        for (const [index, item] of plan.entries.entries()) {
          const choice = itemChoices[index]!
          // Uma atividade legada pode não ter rascunho atual, embora o histórico retenha um
          // rascunho anterior. A operação identifica a NOVA criação; replay vem do ledger.
          const draftId =
            item.draft?.id ?? stableUuid(`draft:${item.activityId}:${command.operationId}`)
          const status =
            choice === 'keep'
              ? 'kept'
              : item.status === 'create'
                ? 'created'
                : item.status === 'unchanged'
                  ? 'unchanged'
                  : 'updated'
          if (choice !== 'keep' && status !== 'unchanged') {
            if (!item.activity)
              await tx.insert(activities).values({
                id: item.activityId,
                libraryId: plan.libraryId,
                currentRevisionId: null,
                createdBy: actorId,
                createdAt: now,
                updatedAt: now,
              })
            if (!item.draft)
              await tx.insert(activityDrafts).values({
                id: draftId,
                activityId: item.activityId,
                version: 1,
                state: 'active',
                content: item.content,
                contentSha256: item.incomingHash,
                updatedBy: actorId,
                createdAt: now,
                updatedAt: now,
              })
            else {
              const changed = await tx
                .update(activityDrafts)
                .set({
                  content: item.content,
                  contentSha256: item.incomingHash,
                  version: item.draft.version + 1,
                  updatedBy: actorId,
                  updatedAt: now,
                })
                .where(
                  and(
                    eq(activityDrafts.id, draftId),
                    eq(activityDrafts.version, item.draft.version),
                    eq(activityDrafts.state, 'active'),
                  ),
                )
                .returning({ id: activityDrafts.id })
              if (!changed.length) throw stale()
            }
            await tx
              .insert(activityDraftAuthors)
              .values({ draftId, actorId, firstAt: now })
              .onConflictDoNothing()
            await tx
              .update(activities)
              .set({ updatedAt: now })
              .where(eq(activities.id, item.activityId))
          }
          await this.bindActivity(tx, plan.libraryId, item, choice, now)
          items.push({
            sourceNamespace: item.entry.sourceNamespace,
            key: item.entry.key,
            activityId: item.activityId,
            draftId,
            status,
          })
        }
        const result = ActivityManifestApplyViewSchema.parse({
          operationId: command.operationId,
          libraryId: plan.libraryId,
          libraryStatus,
          items,
        })
        await tx.insert(activityLibraryOperations).values({
          requestId: command.operationId,
          kind: 'manifest.apply',
          actorId,
          fingerprint: requestHash,
          result,
          createdAt: now,
        })
        return result
      })
      .catch((error: unknown) => {
        // Duas origens podem criar o mesmo slug sem haver ainda uma linha para travar.
        // A UNIQUE protege o banco; depois do rollback, a pessoa recebe nova conferência.
        if (librarySlugCollision(error)) throw stale()
        throw error
      })
  }

  private async applyLibrary(
    tx: Tx,
    plan: Plan,
    choice: Choice,
    actorId: string,
    now: Date,
  ): Promise<ActivityManifestApplyView['libraryStatus']> {
    const source = plan.command.manifest.kind === 'library' ? plan.command.manifest : null
    if (!plan.library) {
      if (!source || choice === 'keep')
        throw conflict('Escolha uma biblioteca de destino antes de importar.')
      await tx.insert(activityLibraries).values({
        id: plan.libraryId,
        ...source.library,
        state: 'draft',
        version: 1,
        publishedAt: null,
        createdBy: actorId,
        updatedBy: actorId,
        createdAt: now,
        updatedAt: now,
      })
    } else if (choice === 'replace' && source && plan.libraryStatus !== 'unchanged') {
      const changed = await tx
        .update(activityLibraries)
        .set({
          title: source.library.title,
          description: source.library.description,
          learner: source.library.learner ?? null,
          curriculumFramework: source.library.curriculumFramework,
          version: plan.library.version + 1,
          updatedBy: actorId,
          updatedAt: now,
        })
        .where(
          and(
            eq(activityLibraries.id, plan.library.id),
            eq(activityLibraries.version, plan.library.version),
          ),
        )
        .returning({ id: activityLibraries.id })
      if (!changed.length) throw stale()
    }
    if (source) {
      const importedHash =
        choice === 'keep' ? (plan.libraryBinding?.lastImportedSha256 ?? null) : hash(source.library)
      if (!plan.libraryBinding)
        await tx.insert(activityManifestLibraries).values({
          libraryId: plan.libraryId,
          sourceNamespace: source.sourceNamespace,
          sourceKey: source.key,
          contentVersion: source.contentVersion,
          version: 1,
          lastImportedSha256: importedHash,
          createdAt: now,
          updatedAt: now,
        })
      else if (
        choice !== 'keep' &&
        (plan.libraryBinding.lastImportedSha256 !== importedHash ||
          plan.libraryBinding.contentVersion !== source.contentVersion)
      ) {
        await tx
          .update(activityManifestLibraries)
          .set({
            contentVersion: source.contentVersion,
            version: plan.libraryBinding.version + 1,
            lastImportedSha256: importedHash,
            updatedAt: now,
          })
          .where(
            and(
              eq(activityManifestLibraries.libraryId, plan.libraryId),
              eq(activityManifestLibraries.sourceNamespace, source.sourceNamespace),
              eq(activityManifestLibraries.sourceKey, source.key),
            ),
          )
      }
    }
    return choice === 'keep'
      ? 'kept'
      : !plan.library
        ? 'created'
        : source && plan.libraryStatus !== 'unchanged'
          ? 'updated'
          : 'unchanged'
  }

  private async bindActivity(
    tx: Tx,
    libraryId: string,
    item: EntryPlan,
    choice: Choice,
    now: Date,
  ) {
    const importedHash =
      choice === 'keep' ? (item.binding?.lastImportedSha256 ?? null) : item.incomingHash
    if (!item.binding) {
      await tx.insert(activityManifestActivities).values({
        libraryId,
        sourceNamespace: item.entry.sourceNamespace,
        sourceKey: item.entry.key,
        activityId: item.activityId,
        contentVersion: item.entry.contentVersion,
        version: 1,
        lastImportedSha256: importedHash,
        idMap: item.idMap,
        createdAt: now,
        updatedAt: now,
      })
    } else if (
      choice !== 'keep' &&
      (item.binding.lastImportedSha256 !== importedHash ||
        item.binding.contentVersion !== item.entry.contentVersion ||
        hash(item.binding.idMap) !== hash(item.idMap))
    ) {
      await tx
        .update(activityManifestActivities)
        .set({
          contentVersion: item.entry.contentVersion,
          version: item.binding.version + 1,
          lastImportedSha256: importedHash,
          idMap: item.idMap,
          updatedAt: now,
        })
        .where(
          and(
            eq(activityManifestActivities.libraryId, libraryId),
            eq(activityManifestActivities.sourceNamespace, item.entry.sourceNamespace),
            eq(activityManifestActivities.sourceKey, item.entry.key),
          ),
        )
    }
  }

  private async exportEntry(tx: Tx, activity: Activity): Promise<ActivityManifestEntry> {
    const [draft] = await tx
      .select()
      .from(activityDrafts)
      .where(eq(activityDrafts.activityId, activity.id))
    const [binding] = await tx
      .select()
      .from(activityManifestActivities)
      .where(eq(activityManifestActivities.activityId, activity.id))
    let raw = draft?.content
    if (!raw && activity.currentRevisionId) {
      const [revision] = await tx
        .select({ content: activityRevisions.content })
        .from(activityRevisions)
        .where(eq(activityRevisions.id, activity.currentRevisionId))
      raw = revision?.content
    }
    if (!raw) throw notPortable('Esta atividade não tem conteúdo editorial para exportar.')
    try {
      const content = exportActivityManifestContent(raw, keyResolver(binding?.idMap ?? {}))
      return {
        sourceNamespace: binding?.sourceNamespace ?? MANUAL_NAMESPACE,
        key: binding?.sourceKey ?? `activity-${activity.id}`,
        contentVersion: Math.max(binding?.contentVersion ?? 1, draft?.version ?? 1),
        content,
      }
    } catch (error) {
      const title =
        typeof raw === 'object' && raw !== null && 'title' in raw && typeof raw.title === 'string'
          ? raw.title
          : undefined
      return wrapPortability(error, title)
    }
  }

  async exportActivity(activityId: string): Promise<ActivityManifest> {
    return this.db.transaction(
      async (tx) => {
        const [activity] = await tx.select().from(activities).where(eq(activities.id, activityId))
        if (!activity) throw new ActivityLibraryNotFoundError('Não encontramos esta atividade.')
        return parseExport({
          schemaVersion: 1,
          kind: 'activity',
          ...(await this.exportEntry(tx, activity)),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }

  async exportLibrary(libraryId: string): Promise<ActivityManifest> {
    return this.db.transaction(
      async (tx) => {
        const [library] = await tx
          .select()
          .from(activityLibraries)
          .where(eq(activityLibraries.id, libraryId))
        if (!library) throw new ActivityLibraryNotFoundError('Não encontramos esta biblioteca.')
        const rows = await tx
          .select()
          .from(activities)
          .where(eq(activities.libraryId, libraryId))
          .orderBy(asc(activities.id))
          .limit(ACTIVITY_MANIFEST_ACTIVITIES_MAX + 1)
        if (!rows.length)
          throw notPortable(
            'Adicione ao menos uma atividade interativa antes de exportar esta biblioteca.',
          )
        if (rows.length > ACTIVITY_MANIFEST_ACTIVITIES_MAX)
          throw notPortable(
            `A exportação V1 aceita até ${ACTIVITY_MANIFEST_ACTIVITIES_MAX} atividades. Exporte atividades individuais para dividir esta biblioteca.`,
          )
        const [binding] = await tx
          .select()
          .from(activityManifestLibraries)
          .where(eq(activityManifestLibraries.libraryId, libraryId))
          .orderBy(
            asc(activityManifestLibraries.createdAt),
            asc(activityManifestLibraries.sourceNamespace),
            asc(activityManifestLibraries.sourceKey),
          )
          .limit(1)
        const exported: ActivityManifestEntry[] = []
        for (const activity of rows) exported.push(await this.exportEntry(tx, activity))
        return parseExport({
          schemaVersion: 1,
          kind: 'library',
          sourceNamespace: binding?.sourceNamespace ?? MANUAL_NAMESPACE,
          key: binding?.sourceKey ?? `library-${library.id}`,
          contentVersion: Math.max(binding?.contentVersion ?? 1, library.version),
          library: metadata(library),
          activities: exported,
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  }
}
