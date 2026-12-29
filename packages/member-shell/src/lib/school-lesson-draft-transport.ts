import {
  CREATION_LIMITS,
  canonicalJson,
  PINTA_MAX_READ_FORMAT_VERSION,
  sha256Hex,
} from '@sistemazero/core/creations'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import { PensaBoardDocumentSchema } from '@sistemazero/core/pensa'
import { hasRegionalPintaReference } from '@sistemazero/core/studio/pinta-regional-reference'
import { studioProjectIndexName } from '@sistemazero/core/studio/project-index-name'
import type { CloudPart, FetchLike } from './creations-cloud'
import {
  createMemorySyncedMarks,
  createStoredSyncedMarks,
  type SyncedMarks,
} from './creations-sync'
import {
  createLessonDraftCoordinator,
  LESSON_DRAFT_OUTDATED,
  LESSON_MOLDA_FORMAT_VERSION,
  LESSON_MOLDA_MAX_READ_VERSION,
  type LessonDraftChannel,
  type LessonDraftConflictOutcome,
  LessonDraftOutdatedError,
  type LessonDraftRemote,
  type LessonDraftState,
  type LessonDraftUpload,
  lessonMoldaDeclaredFormatVersion,
} from './lesson-draft-cloud'
import type { KidsLessonDraftCloud } from './lesson-draft-transport'
import { sessionFetch } from './session-fetch'
import {
  buildStudioCloudSnapshot,
  resolveStudioCloudDocument,
  type StudioProjectLike,
} from './studio-cloud'

/**
 * C1 (Sistema Zero Escola): o rascunho do Estúdio, do Pinta e do Molda dentro da aula no TABLET da
 * escola. Implementa o mesmo contrato `LessonDraftCloud` dos blocos, mas fala com o BFF do crachá
 * (`/api/escola/aulas/:lessonId/rascunhos/:tool/:blockId`), que confere tudo e usa o escritor
 * canônico do perfil da escola. A família que assumir o perfil reabre os mesmos arquivos.
 *
 * - Toda chamada leva `x-sz-session` (a sessão do crachá desta página): a página do colega
 *   anterior recebe 409 e não lê nem grava nada do aluno de agora.
 * - Cada subida: gzip do documento (e das partes do Estúdio), SHA-256 dos bytes, reserva (o
 *   Members admite o perfil antes da primeira), PUT direto no armazenamento com tamanho e hash
 *   assinados, confirmação com o pedido inteiro de novo (o BFF lê os bytes antes).
 * - Conflito (`CREATION_STALE_BASE`): a regra de sempre do bloco (a versão da conta vira a
 *   "outra", ou é adotada); a daqui sobe por cima com a base certa.
 * - Falha de rede espera e tenta de novo; recusa do servidor vira o estado do bloco, sem laço.
 */

type Ferramenta = 'studio' | 'pinta' | 'molda' | 'pensa'
const TOOL = {
  studio: 'lesson-studio',
  pinta: 'lesson-pinta',
  molda: 'lesson-molda',
  pensa: 'lesson-pensa',
} as const
const IDLE_MS: Readonly<Record<Ferramenta, number>> = {
  studio: 2000,
  pinta: 1500,
  molda: 1500,
  pensa: 1500,
}
const RETRY_MS = [2000, 5000, 15000] as const
/** Base vencida: no máximo 2 novas subidas por salvamento, cada uma sobre a revisão da conta. */
const MAX_CONFLICT_RETRIES = 2
const MAX_NAME_CHARS = CREATION_LIMITS.maxNameChars
const MAX_KIND_CHARS = CREATION_LIMITS.maxKindChars
type DraftMessages = { offline: string; error: string; session: string }

/**
 * Onde a nuvem do rascunho da aula fala: o endereço do BFF de cada bloco, os cabeçalhos que provam
 * a sessão, os recados e as recusas que são da sessão (o resto vira o recado de erro, sem laço).
 */
interface DraftTransport {
  url(tool: string, blockId: string, suffix: string): string
  headers: Readonly<Record<string, string>>
  messages: DraftMessages
  /** Só estas recusas são da sessão; outro 401 (borda, token interno) é defeito do servidor. */
  sessionCodes: ReadonlySet<string>
  /**
   * Revisão do C3b: recusas conhecidas que não são troca de sessão, cada uma com o próprio recado.
   * Param sem laço, como as da sessão; o trabalho fica no aparelho.
   */
  refusals: ReadonlyMap<string, string>
  /**
   * Virada, lote V6: o rascunho da família e do adulto no canônico também lê os desenhos do Pinta
   * de antes do formato completo (os importados do V1, que a página abre como sempre). A escola só
   * conhece o formato completo.
   */
  pintaLegacyFormats?: boolean
  /**
   * Virada, lote V6: o rascunho do Estúdio importado do V1 abre pelas regras da nuvem V1
   * (`resolveStudioCloudDocument`): o projeto inteiro passa como está e o manifesto de partes v1
   * resolve as partes. O envelope v2 (o que este transporte grava) segue a conferência por hash.
   */
  v1StudioDocuments?: boolean
  /**
   * Virada, lote V6 (revisão): a recusa que diz onde as criações moram (`details.creationSource`),
   * nas leituras e nas escritas. Quem monta a nuvem troca de transporte (a volta ao V1).
   */
  onCreationSource?: (source: 'canonical_subject' | 'legacy') => void
}

/** Virada, lote V6: a pausa da virada sem `retry-after` espera o mesmo do Members (30 s). */
const MIGRATING_RETRY = { defaultMs: 30_000, minMs: 1000, maxMs: 5 * 60_000 }
const MIGRATING = 'CREATION_SOURCE_MIGRATING'
function retryAfterOf(response: Response): number | undefined {
  const header = response.headers.get('retry-after')
  if (!header) return undefined
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000)
  const at = Date.parse(header)
  return Number.isFinite(at) ? Math.max(0, at - Date.now()) : undefined
}

/** C1: o tablet da escola (a sessão do crachá desta página). */
function tabletTransport(lessonId: string, sessionId: string): DraftTransport {
  return {
    url: (tool, blockId, suffix) =>
      `/api/escola/aulas/${encodeURIComponent(lessonId)}/rascunhos/${tool}/${encodeURIComponent(blockId)}${suffix}`,
    headers: { 'x-sz-session': sessionId },
    messages: {
      offline:
        'Sem internet agora. O trabalho continua neste tablet e sobe quando a internet voltar.',
      error: 'Não deu para guardar agora. O trabalho continua neste tablet.',
      session: 'A vez de outro aluno começou neste tablet. Abra a aula de novo.',
    },
    sessionCodes: new Set(['SESSION_CHANGED', 'SCHOOL_SESSION_REQUIRED']),
    refusals: new Map(),
  }
}

/**
 * C3b: em casa, o perfil que a família assumiu da escola (o BFF do Kids). A prova da sessão do
 * perfil (`x-sz-session`) vem do `sessionFetch`; `x-sz-viewer` diz qual perfil enfileirou.
 */
function homeTransport(lessonId: string, viewerId: string): DraftTransport {
  return {
    url: (tool, blockId, suffix) =>
      `/api/aulas/${encodeURIComponent(lessonId)}/rascunhos/${tool}/${encodeURIComponent(blockId)}${suffix}`,
    headers: { 'x-sz-viewer': viewerId },
    messages: {
      offline:
        'Sem internet agora. O trabalho continua neste aparelho e sobe quando a internet voltar.',
      error: 'Não deu para guardar na conta agora. O trabalho continua neste aparelho.',
      session: 'O perfil mudou neste aparelho. Abra a aula de novo para guardar.',
    },
    // Revisão do C3b: `VIEWER_CHANGED` é o código da sessão do perfil de casa (o BFF e as rotas
    // irmãs da entrega). A sessão vencida não é troca de perfil: tem o recado próprio abaixo.
    sessionCodes: new Set(['SESSION_CHANGED', 'VIEWER_CHANGED', 'KIDS_PROFILE_SESSION_REQUIRED']),
    refusals: new Map([
      ['UNAUTHORIZED', 'Entre de novo para continuar guardando.'],
      // O perfil ainda não foi admitido no Members: o escritor canônico nunca admite.
      [
        'CREATION_PROFILE_NOT_ADMITTED',
        'Este perfil ainda está sendo preparado. O trabalho continua guardado neste aparelho.',
      ],
    ]),
  }
}

/**
 * Virada, lote V6: o rascunho da aula da família e do adulto no canônico (o BFF da V5,
 * `/api/criacoes/aulas/:aula/rascunhos/:ferramenta/:bloco`). A prova da sessão vem do
 * `sessionFetch` (ou da porta da montagem do adulto); `x-sz-viewer` diz qual sujeito enfileirou.
 * Os recados são os de sempre do rascunho na conta.
 */
function canonicalSubjectTransport(lessonId: string, viewerId: string): DraftTransport {
  return {
    url: (tool, blockId, suffix) =>
      `/api/criacoes/aulas/${encodeURIComponent(lessonId)}/rascunhos/${tool}/${encodeURIComponent(blockId)}${suffix}`,
    headers: { 'x-sz-viewer': viewerId },
    messages: {
      offline: 'Sem internet. Está guardado neste aparelho',
      error: 'Não deu para guardar na conta agora. O trabalho continua neste aparelho.',
      session: 'O perfil mudou neste aparelho. Abra a aula de novo para guardar.',
    },
    sessionCodes: new Set([
      'SESSION_CHANGED',
      'VIEWER_CHANGED',
      'VIEWER_MISMATCH',
      'KIDS_PROFILE_SESSION_REQUIRED',
    ]),
    refusals: new Map([
      ['UNAUTHORIZED', 'Entre de novo para continuar guardando.'],
      [
        'CREATION_REOPEN_REQUIRED',
        'Abra a aula de novo para continuar guardando. O trabalho continua neste aparelho.',
      ],
    ]),
    pintaLegacyFormats: true,
    v1StudioDocuments: true,
  }
}

class SchoolDraftHttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly details: Record<string, unknown> = {},
    /** Virada, lote V6: a espera da pausa da virada (`retry-after`, ms). */
    readonly retryAfterMs?: number,
  ) {
    super(code)
  }
}

export interface SchoolLessonDraftOptions {
  lessonId: string
  /** A sessão do crachá desta página (`x-sz-session`). */
  sessionId: string
  fetch?: FetchLike
  marks?: Partial<Record<Ferramenta, SyncedMarks>>
  gzip?: (text: string) => Promise<Uint8Array>
  gunzip?: (bytes: Uint8Array) => Promise<string>
  /** Só testes: espera entre a edição e a subida, e entre tentativas. */
  idleMs?: number
  retryMs?: readonly number[]
}

async function defaultGzip(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}
async function defaultGunzip(bytes: Uint8Array): Promise<string> {
  const stream = new Blob([Uint8Array.from(bytes)])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}
async function bytesSha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', Uint8Array.from(bytes))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}
/** O texto canônico do pedido (`value === value.trim()`): o corte pode deixar um espaço no fim. */
/** O JSON do documento, ou `null` quando não abre (a versão cai no passo publicado). */
function jsonOrNull(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    return null
  }
}

const clip = (value: string, max: number) =>
  Array.from(value.trim()).slice(0, max).join('').trimEnd()

/** O documento do Estúdio no envelope selado (versão 2), com as partes por conteúdo. */
async function studioDocument(project: StudioProjectLike) {
  const snapshot = await buildStudioCloudSnapshot(project)
  const raw = JSON.parse(snapshot.json) as Record<string, unknown>
  const wrapped = raw.format === 'sz-studio-parts' && raw.version === 1
  const program = (wrapped ? raw.program : raw) as Record<string, unknown>
  const hashes = wrapped && Array.isArray(raw.assets) ? (raw.assets as string[]) : []
  if (!wrapped && Array.isArray(program.assets) && program.assets.length > 0)
    throw new Error('Este navegador não consegue separar os materiais do projeto.')
  const parts = new Map<string, CloudPart>((snapshot.parts ?? []).map((part) => [part.hash, part]))
  const texts: string[] = []
  for (const hash of hashes) {
    const part = parts.get(hash)
    if (!part) throw new Error('Um material do projeto não foi encontrado.')
    texts.push(await part.text())
  }
  const regional = texts.some((text) => hasRegionalPintaReference(JSON.parse(text)))
  const requirements = {
    envelopeVersion: 2 as const,
    projectFormat: program.formatVersion as number,
    materials: regional ? ('pinta-region-5' as const) : ('legacy' as const),
    ...(program.programmingLanguage === 'python' ? { programmingLanguage: 'python' as const } : {}),
  }
  return {
    json: JSON.stringify({
      format: 'sz-studio-parts',
      version: 2,
      requirements,
      program: { ...program, assets: [] },
      assets: hashes,
    }),
    parts: hashes.map((hash, index) => ({ hash, text: texts[index] as string })),
    encoding: { kind: 'studio_parts' as const, requirements },
    formatVersion: requirements.projectFormat,
    // O índice da conta guarda o que o servidor confere no programa (nome, tipo e hora).
    name: studioProjectIndexName(typeof program.name === 'string' ? program.name : ''),
    kind: typeof program.kind === 'string' ? program.kind : 'classic',
    updatedAt: program.updatedAt,
  }
}

/** Um salvamento na fila do bloco. */
type PendingUpload = {
  produce: () => Promise<LessonDraftUpload | null>
  onConflict?: (
    remote: LessonDraftRemote,
    context: { firstContact: boolean },
  ) => Promise<LessonDraftConflictOutcome | undefined>
  attempt: number
  /** Novas subidas depois de uma base vencida, neste salvamento. */
  conflicts: number
  /** Não antes de (ms): a espera entre tentativas de rede. */
  dueAt: number
}

function canalEscola(
  ferramenta: Ferramenta,
  options: {
    transport: DraftTransport
    fetch: FetchLike
    marks: SyncedMarks
    gzip: (text: string) => Promise<Uint8Array>
    gunzip: (bytes: Uint8Array) => Promise<string>
    idleMs: number
    retryMs: readonly number[]
  },
): LessonDraftChannel & { dispose(): void; unsaved(): boolean } {
  const tool = TOOL[ferramenta],
    states = new Map<
      string,
      { status: LessonDraftState['status']; message: string | null; code: string | null }
    >(),
    listeners = new Set<() => void>(),
    pending = new Map<string, PendingUpload>(),
    waiters = new Map<string, Array<{ resolve(): void; reject(error: Error): void }>>(),
    // Partes já comprimidas nesta página (hash → bytes gzip): a mesma régua da reserva anterior.
    gzipped = new Map<string, { bytes: Uint8Array; sha256: string }>()
  let timer: ReturnType<typeof setTimeout> | null = null,
    running: Promise<void> | null = null,
    /** A volta do laço que `running` guarda (só ela solta `running` ao terminar). */
    runToken: object | null = null,
    /** O bloco que `runOne` está subindo agora (fora da fila, mas ainda sem desfecho). */
    active: string | null = null,
    disposed = false

  const MESSAGES = options.transport.messages,
    SESSION_CODES = options.transport.sessionCodes,
    REFUSALS = options.transport.refusals
  const url = (blockId: string, suffix = '') => options.transport.url(tool, blockId, suffix)
  async function api<T>(blockId: string, suffix: string, init: RequestInit = {}): Promise<T> {
    const response = await options.fetch(url(blockId, suffix), {
      ...init,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: {
        ...options.transport.headers,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
      },
    })
    const body = (await response.json().catch(() => null)) as {
      error?: { code?: string }
      details?: Record<string, unknown>
    } | null
    if (!response.ok) {
      hinted(body?.details?.creationSource)
      throw new SchoolDraftHttpError(
        response.status,
        body?.error?.code ?? 'UPSTREAM_ERROR',
        body?.details ?? {},
        retryAfterOf(response),
      )
    }
    return body as T
  }
  /** Lote V6 (revisão): avisa a fonte que a recusa indicou. */
  function hinted(source: unknown) {
    if (source === 'canonical_subject' || source === 'legacy')
      options.transport.onCreationSource?.(source)
  }
  function setState(
    blockId: string,
    status: LessonDraftState['status'],
    message: string | null,
    code: string | null = null,
  ) {
    states.set(blockId, { status, message, code })
    for (const listener of listeners) listener()
  }
  function settle(blockId: string, error?: Error) {
    const list = waiters.get(blockId) ?? []
    waiters.delete(blockId)
    for (const waiter of list) error ? waiter.reject(error) : waiter.resolve()
  }

  function remote(
    item: {
      revision: number
      formatVersion?: number
      syncedAt: string
      contentFingerprint?: string | null
      name?: unknown
    },
    blockId: string,
    serverNow: number,
    sealed: boolean,
  ): LessonDraftRemote {
    return {
      revision: item.revision,
      ...(item.formatVersion !== undefined ? { formatVersion: item.formatVersion } : {}),
      // D3: o nome do índice, para a galeria da aula mostrar os trabalhos desta aula.
      ...(typeof item.name === 'string' && item.name.trim()
        ? { name: item.name.trim().slice(0, 120) }
        : {}),
      // Revisão do C2b: selado só quando o servidor diz (o Members confere o objeto guardado). A
      // entrega do desenho confere esse estado antes de enviar.
      ...(ferramenta === 'pinta' && sealed
        ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
        : {}),
      syncedAt: Date.parse(item.syncedAt),
      fingerprint: item.contentFingerprint ?? null,
      serverNow,
      async load(localAssets = []) {
        const signed = await api<{ url: string; parts: Array<{ hash: string; url: string }> }>(
          blockId,
          '/baixar',
        )
        const fetched = await options.fetch(signed.url)
        if (!fetched.ok) throw new Error('Não foi possível baixar o trabalho guardado.')
        const text = await options.gunzip(new Uint8Array(await fetched.arrayBuffer()))
        // O formato completo vai como texto; os de antes (importados do V1), como objeto, igual à
        // nuvem de sempre.
        if (ferramenta === 'pinta')
          return item.formatVersion === 8 || !options.transport.pintaLegacyFormats
            ? text
            : (JSON.parse(text) as unknown)
        if (ferramenta === 'pensa') return PensaBoardDocumentSchema.parse(JSON.parse(text))
        if (ferramenta === 'molda') return JSON.parse(text) as unknown
        const raw = JSON.parse(text) as Record<string, unknown> | null
        // Lote V6: o que não é o envelope v2 deste transporte (o projeto inteiro ou o manifesto v1,
        // importados do V1) abre pela régua da nuvem V1, com as partes conferidas pelo hash.
        if (
          options.transport.v1StudioDocuments &&
          !(raw?.format === 'sz-studio-parts' && raw.version === 2)
        )
          return resolveStudioCloudDocument(
            {
              json: text,
              summary: {
                itemId: blockId,
                name: blockId,
                kind: 'project',
                itemUpdatedAt: 0,
                revision: item.revision,
                bytes: 0,
                thumb: null,
                syncedAt: Date.parse(item.syncedAt),
              },
              parts: signed.parts.map((part) => ({ hash: part.hash, bytes: 0 })),
              fetchPart: async (hash) => {
                const part = signed.parts.find((entry) => entry.hash === hash)
                if (!part) throw new Error('Um material do projeto não foi encontrado.')
                const response = await options.fetch(part.url)
                if (!response.ok) throw new Error('Não foi possível baixar um material do projeto.')
                const partText = await options.gunzip(new Uint8Array(await response.arrayBuffer()))
                if ((await sha256Hex(partText)) !== hash)
                  throw new Error('Um material do projeto chegou diferente do guardado.')
                return partText
              },
            },
            localAssets,
          )
        const manifest = raw as unknown as { program: Record<string, unknown>; assets: string[] }
        const local = new Map<string, unknown>()
        for (const asset of localAssets) local.set(await sha256Hex(canonicalJson(asset)), asset)
        const assets: unknown[] = []
        for (const hash of manifest.assets) {
          const known = local.get(hash)
          if (known !== undefined) {
            assets.push(known)
            continue
          }
          const part = signed.parts.find((item) => item.hash === hash)
          if (!part) throw new Error('Um material do projeto não foi encontrado.')
          const response = await options.fetch(part.url)
          if (!response.ok) throw new Error('Não foi possível baixar um material do projeto.')
          const gzip = new Uint8Array(await response.arrayBuffer())
          const partText = await options.gunzip(gzip)
          if ((await sha256Hex(partText)) !== hash)
            throw new Error('Um material do projeto chegou diferente do guardado.')
          gzipped.set(hash, { bytes: gzip, sha256: await bytesSha256(gzip) })
          assets.push(JSON.parse(partText))
        }
        return { ...manifest.program, assets }
      },
    }
  }

  async function peek(blockId: string, signal?: AbortSignal): Promise<LessonDraftRemote | null> {
    // A aula pode ter sido fechada enquanto o editor ainda lia o armazenamento local.
    signal?.throwIfAborted()
    const response = await options.fetch(url(blockId), {
      signal,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { ...options.transport.headers },
    })
    const body = (await response.json().catch(() => null)) as {
      item?: Parameters<typeof remote>[0] | null
      pintaLessonStorage?: unknown
      error?: { code?: string }
      details?: { creationSource?: unknown }
    } | null
    signal?.throwIfAborted()
    if (!response.ok) hinted(body?.details?.creationSource)
    if (!response.ok)
      throw new SchoolDraftHttpError(
        response.status,
        body?.error?.code ?? 'UPSTREAM_ERROR',
        {},
        retryAfterOf(response),
      )
    const item = body?.item ?? null
    if (!item) return null
    const pintaFormat = item.formatVersion ?? 1
    if (
      ferramenta === 'pinta' &&
      pintaFormat !== 8 &&
      (!options.transport.pintaLegacyFormats ||
        !Number.isSafeInteger(pintaFormat) ||
        pintaFormat < 1 ||
        pintaFormat > PINTA_MAX_READ_FORMAT_VERSION)
    )
      throw new LessonDraftOutdatedError()
    // O mesmo teto da conta (`maxFormatVersion: LESSON_MOLDA_MAX_READ_VERSION`): a cena de um
    // editor mais novo só abre na página nova.
    if (ferramenta === 'molda' && (item.formatVersion ?? 1) > LESSON_MOLDA_MAX_READ_VERSION)
      throw new LessonDraftOutdatedError()
    if (ferramenta === 'pensa' && item.formatVersion !== 1) throw new LessonDraftOutdatedError()
    const date = Date.parse(response.headers.get('date') ?? '')
    return remote(
      item,
      blockId,
      Number.isFinite(date) ? date : Date.now(),
      body?.pintaLessonStorage === PINTA_LESSON_STORAGE_PROTOCOL,
    )
  }

  async function upload(blockId: string, subida: LessonDraftUpload) {
    if (!subida.fingerprint) throw new SchoolDraftHttpError(400, 'FINGERPRINT_REQUIRED')
    let json: string,
      parts: Array<{ hash: string; text: string }> = [],
      encoding: Record<string, unknown>,
      formatVersion: number,
      name = clip(subida.name, MAX_NAME_CHARS),
      kind = clip(subida.kind, MAX_KIND_CHARS),
      itemUpdatedAt = new Date(subida.updatedAt).toISOString()
    if (ferramenta === 'studio') {
      const studio = await studioDocument(subida.document as StudioProjectLike)
      json = studio.json
      parts = studio.parts
      encoding = studio.encoding
      formatVersion = studio.formatVersion
      name = studio.name
      kind = studio.kind
      itemUpdatedAt = new Date(studio.updatedAt as string | number).toISOString()
    } else if (ferramenta === 'pinta') {
      json = subida.documentJson ?? JSON.stringify(subida.document)
      const rootId = (JSON.parse(json) as { rootId?: unknown }).rootId
      if (subida.formatVersion !== 8 || typeof rootId !== 'string')
        throw new SchoolDraftHttpError(409, LESSON_DRAFT_OUTDATED)
      encoding = { kind: 'pinta_lesson_document', envelopeVersion: 1, nativeVersion: 8, rootId }
      formatVersion = 8
    } else if (ferramenta === 'pensa') {
      const board = PensaBoardDocumentSchema.parse(
        subida.documentJson ? JSON.parse(subida.documentJson) : subida.document,
      )
      json = canonicalJson(board)
      name = board.title
      kind = 'board'
      encoding = { kind: 'pensa_board_document' }
      formatVersion = 1
    } else {
      json = subida.documentJson ?? JSON.stringify(subida.document)
      encoding = { kind: 'molda_document' }
      // A versão que o produtor declarou (a do JSON com o piso do passo publicado); sem ela, a do
      // próprio documento pela mesma régua.
      formatVersion =
        typeof subida.formatVersion === 'number' &&
        Number.isSafeInteger(subida.formatVersion) &&
        subida.formatVersion >= LESSON_MOLDA_FORMAT_VERSION &&
        subida.formatVersion <= LESSON_MOLDA_MAX_READ_VERSION
          ? subida.formatVersion
          : lessonMoldaDeclaredFormatVersion(subida.document ?? jsonOrNull(json))
    }
    const main = await options.gzip(json)
    const declared = []
    for (const part of parts) {
      let known = gzipped.get(part.hash)
      if (!known) {
        const bytes = await options.gzip(part.text)
        known = { bytes, sha256: await bytesSha256(bytes) }
        gzipped.set(part.hash, known)
      }
      declared.push({
        hash: part.hash,
        gzipSha256: known.sha256,
        bytes: known.bytes.byteLength,
        upload: true,
      })
    }
    const request = {
      operationId: crypto.randomUUID(),
      tool,
      blockId,
      baseRevision: options.marks.revision(blockId) ?? 0,
      name: name || 'Trabalho da aula',
      kind: kind || 'project',
      itemUpdatedAt,
      bytes: main.byteLength,
      formatVersion,
      maxReadFormatVersion: ferramenta === 'pinta' ? 8 : null,
      thumb: null,
      contentFingerprint: subida.fingerprint,
      gzipSha256: await bytesSha256(main),
      encoding,
      parts: declared,
      limits: {
        maxItemBytes: CREATION_LIMITS.maxItemBytes,
        maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
        maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
      },
    }
    const reserved = await api<{
      uploadUrl: string
      method: string
      headers: Record<string, string>
      parts: Array<{ hash: string; uploadUrl: string; headers: Record<string, string> }>
    }>(blockId, '/reservar', { method: 'POST', body: JSON.stringify(request) })
    const put = async (target: string, headers: Record<string, string>, bytes: Uint8Array) => {
      const response = await options.fetch(target, {
        method: reserved.method,
        headers,
        body: Uint8Array.from(bytes),
      })
      // 412: o mesmo arquivo já subiu nesta reserva (tentativa repetida); o BFF confere os bytes.
      if (!response.ok && response.status !== 412)
        throw new SchoolDraftHttpError(response.status >= 500 ? 503 : 409, 'UPLOAD_FAILED')
    }
    for (const part of reserved.parts) {
      const bytes = gzipped.get(part.hash)
      if (!bytes) throw new SchoolDraftHttpError(409, 'UPLOAD_FAILED')
      await put(part.uploadUrl, part.headers, bytes.bytes)
    }
    await put(reserved.uploadUrl, reserved.headers, main)
    const confirmed = await api<{ item: { revision: number } }>(blockId, '/confirmar', {
      method: 'POST',
      body: JSON.stringify({ request }),
    })
    return confirmed.item.revision
  }

  async function runOne(blockId: string) {
    const entry = pending.get(blockId)
    if (!entry) return
    pending.delete(blockId)
    active = blockId
    try {
      await uploadOne(blockId, entry)
    } finally {
      active = null
    }
  }

  /** Para no estado de conflito: o trabalho continua neste tablet, sem laço com o servidor. */
  function stopConflict(blockId: string, error: Error) {
    setState(blockId, 'error', MESSAGES.error, 'CREATION_STALE_BASE')
    settle(blockId, error)
  }

  async function uploadOne(blockId: string, entry: PendingUpload) {
    setState(blockId, 'saving', null)
    try {
      const subida = await entry.produce()
      if (!subida) {
        setState(blockId, 'saved', null)
        settle(blockId)
        return
      }
      const revision = await upload(blockId, subida)
      options.marks.set(blockId, subida.updatedAt, revision)
      options.marks.flush?.()
      if (!pending.has(blockId)) {
        setState(blockId, 'saved', null)
        settle(blockId)
      }
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause))
      if (error instanceof SchoolDraftHttpError && error.code === 'CREATION_STALE_BASE') {
        const firstContact = options.marks.revision(blockId) === undefined
        try {
          const current = await peek(blockId)
          const revision: unknown = current ? current.revision : error.details.currentRevision
          // Revisão que não é um inteiro válido não vira base: para sem marcar nada.
          if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 0) {
            stopConflict(blockId, error)
            return
          }
          const outcome =
            current && entry.onConflict
              ? await entry.onConflict(current, { firstContact })
              : undefined
          if (outcome?.adopted) {
            options.marks.set(blockId, outcome.adopted.updatedAt, revision)
            options.marks.flush?.()
            setState(blockId, 'saved', null)
            settle(blockId)
            return
          }
          options.marks.set(blockId, options.marks.get(blockId) ?? 0, revision)
          // Uma edição nova durante a subida já está na fila (com a contagem zerada).
          if (pending.has(blockId)) {
            schedule(0)
            return
          }
          if (entry.conflicts >= MAX_CONFLICT_RETRIES) {
            stopConflict(blockId, error)
            return
          }
          pending.set(blockId, { ...entry, attempt: 0, conflicts: entry.conflicts + 1, dueAt: 0 })
          schedule(0)
          return
        } catch (conflict) {
          const outdated = conflict instanceof LessonDraftOutdatedError
          setState(blockId, 'error', MESSAGES.error, outdated ? LESSON_DRAFT_OUTDATED : null)
          settle(blockId, conflict instanceof Error ? conflict : error)
          return
        }
      }
      // Virada, lote V6: a pausa da virada. O trabalho fica na fila deste aparelho e volta depois
      // do `retry-after`, sem contar tentativa; o selo diz "migrando", sem erro.
      if (
        error instanceof SchoolDraftHttpError &&
        error.status === 503 &&
        error.code === MIGRATING
      ) {
        const wait = Math.max(
          MIGRATING_RETRY.minMs,
          Math.min(error.retryAfterMs ?? MIGRATING_RETRY.defaultMs, MIGRATING_RETRY.maxMs),
        )
        setState(blockId, 'saving', null, MIGRATING)
        if (!pending.has(blockId)) pending.set(blockId, { ...entry, dueAt: Date.now() + wait })
        schedule(wait)
        return
      }
      if (error instanceof SchoolDraftHttpError && SESSION_CODES.has(error.code)) {
        setState(blockId, 'error', MESSAGES.session, error.code)
        settle(blockId, error)
        return
      }
      const refused = error instanceof SchoolDraftHttpError ? REFUSALS.get(error.code) : undefined
      if (refused !== undefined && error instanceof SchoolDraftHttpError) {
        setState(blockId, 'error', refused, error.code)
        settle(blockId, error)
        return
      }
      const network = !(error instanceof SchoolDraftHttpError) && error.name === 'TypeError'
      const retryable = network || (error instanceof SchoolDraftHttpError && error.status >= 500)
      if (retryable && entry.attempt < options.retryMs.length) {
        setState(blockId, network ? 'offline' : 'saving', network ? MESSAGES.offline : null)
        const wait = options.retryMs[entry.attempt] ?? 0
        if (!pending.has(blockId))
          pending.set(blockId, { ...entry, attempt: entry.attempt + 1, dueAt: Date.now() + wait })
        schedule(wait)
        return
      }
      const code = error instanceof SchoolDraftHttpError ? error.code : null
      setState(
        blockId,
        network ? 'offline' : 'error',
        network ? MESSAGES.offline : MESSAGES.error,
        code,
      )
      settle(blockId, error)
    }
  }

  function drain(): Promise<void> {
    if (running) return running
    // Virada, lote V6: o laço começa depois de `running` guardado. Sem isto, um `drain` sem nada
    // vencido (um `confirm` no meio da espera) terminava antes da atribuição, `running` ficava
    // preso numa promessa já resolvida e a nova tentativa agendada nunca rodava. A volta é
    // reconhecida por um marcador criado antes do laço (o laço não cita a própria promessa).
    const token = {}
    runToken = token
    const run: Promise<void> = (async () => {
      await null
      try {
        while (!disposed && pending.size > 0) {
          const now = Date.now()
          const due = [...pending].find(([, entry]) => entry.dueAt <= now)
          if (!due) {
            // Só tentativas que ainda esperam: o relógio volta quando a primeira vencer.
            const next = Math.min(...[...pending.values()].map((entry) => entry.dueAt))
            schedule(Math.max(0, next - now))
            break
          }
          const [blockId] = due
          await runOne(blockId)
        }
      } finally {
        if (runToken === token) {
          running = null
          runToken = null
        }
      }
    })()
    running = run
    return run
  }
  function schedule(delay: number) {
    if (disposed) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      void drain()
    }, delay)
  }

  return {
    supported:
      typeof CompressionStream !== 'undefined' &&
      typeof DecompressionStream !== 'undefined' &&
      typeof crypto !== 'undefined' &&
      typeof crypto.subtle?.digest === 'function',
    mark(blockId) {
      const revision = options.marks.revision(blockId),
        updatedAt = options.marks.get(blockId)
      return revision === undefined || updatedAt === undefined ? null : { revision, updatedAt }
    },
    setMark(blockId, mark) {
      options.marks.set(blockId, mark.updatedAt, mark.revision)
      options.marks.flush?.()
    },
    peek: (blockId, request) => peek(blockId, request?.signal),
    enqueue(blockId, produce, onConflict) {
      if (states.get(blockId)?.code === LESSON_DRAFT_OUTDATED) return
      pending.set(blockId, {
        produce,
        ...(onConflict ? { onConflict } : {}),
        attempt: 0,
        conflicts: 0,
        dueAt: 0,
      })
      setState(blockId, 'saving', null)
      schedule(options.idleMs)
    },
    async flush(timeoutMs) {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
      const work = drain()
      if (timeoutMs === undefined) return work
      await Promise.race([work, new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))])
    },
    confirm(blockId, timeoutMs = 15_000) {
      // Só espera o bloco que ainda vai subir (na fila) ou que está subindo agora; outro bloco
      // subindo não segura este: o desfecho dele já está no estado.
      if (!pending.has(blockId) && active !== blockId) {
        const state = states.get(blockId)
        if (!state || state.status === 'saved' || state.status === 'idle') return Promise.resolve()
        return Promise.reject(new Error(state.message ?? MESSAGES.error))
      }
      return new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error(MESSAGES.error)), timeoutMs)
        const list = waiters.get(blockId) ?? []
        list.push({
          resolve: () => {
            clearTimeout(timeout)
            resolve()
          },
          reject: (error) => {
            clearTimeout(timeout)
            reject(error)
          },
        })
        waiters.set(blockId, list)
        if (timer) {
          clearTimeout(timer)
          timer = null
        }
        void drain()
      })
    },
    getState(blockId) {
      const state = states.get(blockId)
      return {
        status: state?.status ?? 'idle',
        message: state?.message ?? null,
        ...(state?.code === LESSON_DRAFT_OUTDATED ? { outdated: true } : {}),
        ...(state?.code === MIGRATING && state.status === 'saving' ? { migrating: true } : {}),
      }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    unsaved() {
      // O bloco subindo agora está em `saving` até o desfecho (`active` some só depois do aviso).
      return (
        pending.size > 0 ||
        [...states.values()].some((state) => state.status !== 'saved' && state.status !== 'idle')
      )
    },
    dispose() {
      disposed = true
      if (timer) clearTimeout(timer)
      timer = null
      for (const blockId of waiters.keys()) settle(blockId, new Error(MESSAGES.session))
      listeners.clear()
    },
  }
}

/**
 * Revisão do C2: as marcas de sincronia do crachá vivem só na memória da página, uma coleção por
 * sessão do crachá (as nuvens das aulas da mesma sessão partem da revisão confirmada). O tablet é
 * compartilhado: nada do aluno vai para o `localStorage`, e a sessão nova (outro aluno) descarta as
 * marcas da anterior. A volta do mesmo aluno numa sessão nova lê a revisão da nuvem.
 */
function sessionMarks(sessionId: string, ferramenta: Ferramenta): SyncedMarks {
  const KEY = Symbol.for('sz.escola.lesson-draft-marks')
  const store = globalThis as unknown as Record<
    symbol,
    { sessionId: string; marks: Map<Ferramenta, SyncedMarks> } | undefined
  >
  let current = store[KEY]
  if (current?.sessionId !== sessionId) {
    current = { sessionId, marks: new Map() }
    store[KEY] = current
  }
  let marks = current.marks.get(ferramenta)
  if (!marks) {
    marks = createMemorySyncedMarks()
    current.marks.set(ferramenta, marks)
  }
  return marks
}

/** A nuvem do rascunho da aula no tablet. */
export interface SchoolLessonDraftCloud extends KidsLessonDraftCloud {
  /**
   * Revisão do C2: algum rascunho ainda não está confirmado na nuvem (na fila, subindo, sem
   * internet ou recusado). O "Sair" do tablet só lista o editor quando isto é `true`.
   */
  unsaved(): boolean
}

/**
 * A nuvem do rascunho da aula no tablet: uma por sessão do crachá e aula. Trocar de aluno é outra
 * sessão, e a nuvem anterior é descartada (`dispose` sobe o pendente com teto e desliga).
 */
export function createSchoolLessonDraftCloud(
  options: SchoolLessonDraftOptions,
): SchoolLessonDraftCloud {
  return createLessonDraftCloudOver(
    tabletTransport(options.lessonId, options.sessionId),
    (ferramenta) => options.marks?.[ferramenta] ?? sessionMarks(options.sessionId, ferramenta),
    { ...options, fetch: options.fetch ?? ((input, init) => globalThis.fetch(input, init)) },
  )
}

/** As três filas da aula sobre um transporte, com o coordenador de sempre. */
function createLessonDraftCloudOver(
  transport: DraftTransport,
  marks: (ferramenta: Ferramenta) => SyncedMarks,
  options: Pick<SchoolLessonDraftOptions, 'gzip' | 'gunzip' | 'idleMs' | 'retryMs'> & {
    fetch: FetchLike
  },
): SchoolLessonDraftCloud {
  const shared = {
    transport,
    fetch: options.fetch,
    gzip: options.gzip ?? defaultGzip,
    gunzip: options.gunzip ?? defaultGunzip,
    retryMs: options.retryMs ?? RETRY_MS,
  }
  const channel = (ferramenta: Ferramenta) =>
    canalEscola(ferramenta, {
      ...shared,
      marks: marks(ferramenta),
      idleMs: options.idleMs ?? IDLE_MS[ferramenta],
    })
  const studio = channel('studio'),
    pinta = channel('pinta'),
    molda = channel('molda'),
    pensa = channel('pensa')
  return {
    studio,
    pinta,
    molda,
    pensa,
    ...createLessonDraftCoordinator({ studio, pinta, molda, pensa }),
    async flushAll(timeoutMs) {
      await Promise.all([
        studio.flush(timeoutMs),
        pinta.flush(timeoutMs),
        molda.flush(timeoutMs),
        pensa.flush(timeoutMs),
      ])
    },
    unsaved: () => studio.unsaved() || pinta.unsaved() || molda.unsaved() || pensa.unsaved(),
    async dispose() {
      await Promise.all([
        studio.flush(5000),
        pinta.flush(5000),
        molda.flush(5000),
        pensa.flush(5000),
      ]).catch(() => {})
      studio.dispose()
      pinta.dispose()
      molda.dispose()
      pensa.dispose()
    },
  }
}

/** Uma nuvem por sessão do crachá e aula, fora do React (StrictMode e troca de página). */
export function schoolLessonDraftCloudFor(input: {
  lessonId: string
  sessionId: string
}): SchoolLessonDraftCloud {
  const KEY = Symbol.for('sz.escola.lesson-drafts')
  const store = globalThis as unknown as Record<symbol, Map<string, SchoolLessonDraftCloud>>
  store[KEY] ??= new Map()
  const clouds = store[KEY],
    id = `${input.sessionId}:${input.lessonId}`
  for (const [other, old] of clouds) {
    if (other === id) continue
    clouds.delete(other)
    void old.dispose()
  }
  let cloud = clouds.get(id)
  if (!cloud) {
    cloud = createSchoolLessonDraftCloud(input)
    clouds.set(id, cloud)
  }
  return cloud
}

export interface SchoolOriginLessonDraftOptions
  extends Omit<SchoolLessonDraftOptions, 'sessionId'> {
  /** O perfil desta aba (`x-sz-viewer`): o BFF recusa se a sessão já é de outro perfil. */
  viewerId: string
}

/**
 * C3b (Sistema Zero Escola): o rascunho do Estúdio, do Pinta e do Molda dentro da aula EM CASA,
 * para o perfil que a família assumiu da escola. O mesmo protocolo e o mesmo escritor canônico do
 * tablet (C1): são os mesmos objetos, e o que a criança guardou no tablet abre aqui.
 *
 * - O BFF do Kids (`/api/aulas/:lessonId/rascunhos/:tool/:blockId`) confere a sessão do perfil e a
 *   prova da página em toda chamada. O servidor decide quando esta nuvem vale
 *   (`lessonDraftSource: 'canonical'` na leitura da aula); o navegador nunca escolhe.
 * - As marcas de sincronia ficam no `localStorage` deste aparelho (como a nuvem de sempre), numa
 *   chave própria: as revisões do escritor canônico não se misturam com as do V1.
 */
export function createSchoolOriginLessonDraftCloud(
  options: SchoolOriginLessonDraftOptions,
): SchoolLessonDraftCloud {
  return createLessonDraftCloudOver(
    homeTransport(options.lessonId, options.viewerId),
    (ferramenta) =>
      options.marks?.[ferramenta] ??
      createStoredSyncedMarks(
        `sz:creations-synced:canonical-lesson-${ferramenta}:${options.viewerId}`,
      ),
    { ...options, fetch: options.fetch ?? sessionFetch },
  )
}

/**
 * Uma nuvem por perfil e aula, fora do React (StrictMode e troca de página). Trocar de perfil ou de
 * aula descarta a anterior (`dispose` sobe o pendente com teto e desliga).
 */
export function schoolOriginLessonDraftCloudFor(input: {
  lessonId: string
  viewerId: string
}): SchoolLessonDraftCloud {
  const KEY = Symbol.for('sz.kids.school-origin-lesson-drafts')
  const store = globalThis as unknown as Record<symbol, Map<string, SchoolLessonDraftCloud>>
  store[KEY] ??= new Map()
  const clouds = store[KEY],
    id = `${input.viewerId}:${input.lessonId}`
  for (const [other, old] of clouds) {
    if (other === id) continue
    clouds.delete(other)
    void old.dispose()
  }
  let cloud = clouds.get(id)
  if (!cloud) {
    cloud = createSchoolOriginLessonDraftCloud(input)
    clouds.set(id, cloud)
  }
  return cloud
}

export interface CanonicalSubjectLessonDraftOptions
  extends Omit<SchoolLessonDraftOptions, 'sessionId'> {
  /** O sujeito desta aba (`x-sz-viewer`): o perfil do Kids ou a conta adulta. */
  viewerId: string
  audience?: 'kids' | 'adult'
  /** Lote V6 (revisão): a recusa que diz a fonte (quem monta troca de transporte). */
  onCreationSource?: (source: 'canonical_subject' | 'legacy') => void
}

/**
 * Virada, lote V6: o rascunho da aula da família e do adulto no canônico (o transporte de todo
 * sujeito da V5). O servidor decide quando esta nuvem vale (`lessonDraftSource:
 * 'canonical_subject'` na leitura da aula); o navegador nunca escolhe.
 *
 * As marcas são as MESMAS da nuvem V1 (`sz:creations-synced:lesson-<ferramenta>:[adult:]<sujeito>`):
 * a importação da V4 manteve o bloco, o id e a revisão, então a revisão que este aparelho conhece
 * segue sendo a base certa. Nada é zerado na virada.
 */
export function createCanonicalSubjectLessonDraftCloud(
  options: CanonicalSubjectLessonDraftOptions,
): SchoolLessonDraftCloud {
  return createLessonDraftCloudOver(
    {
      ...canonicalSubjectTransport(options.lessonId, options.viewerId),
      ...(options.onCreationSource ? { onCreationSource: options.onCreationSource } : {}),
    },
    (ferramenta) =>
      options.marks?.[ferramenta] ??
      createStoredSyncedMarks(
        `sz:creations-synced:lesson-${ferramenta}:${options.audience === 'adult' ? 'adult:' : ''}${options.viewerId}`,
      ),
    { ...options, fetch: options.fetch ?? sessionFetch },
  )
}

/**
 * Só para testes: a nuvem de casa vive fora do React, então desmontar o player não a desliga. Sem
 * isto, a nova tentativa de uma subida recusada (2, 5 e 15 s) saía no arquivo de teste seguinte,
 * com o `fetch` dele (run 47756432413). Sobe o pendente com teto e desliga, como trocar de aula.
 */
export async function disposeSchoolOriginLessonDraftCloudsForTests(): Promise<void> {
  const store = globalThis as unknown as Record<
    symbol,
    Map<string, SchoolLessonDraftCloud> | undefined
  >
  const all: SchoolLessonDraftCloud[] = []
  for (const key of ['sz.kids.school-origin-lesson-drafts']) {
    const clouds = store[Symbol.for(key)]
    if (!clouds) continue
    all.push(...clouds.values())
    clouds.clear()
  }
  // Lote V6: as nuvens da família e do adulto pela fonte (uma coleção por sujeito, uma por aula).
  const subjects = (globalThis as unknown as Record<symbol, unknown>)[
    Symbol.for('sz.subject-lesson-drafts')
  ] as { clouds: Map<string, { dispose(): Promise<void> }> } | undefined
  const subjectClouds = subjects ? [...subjects.clouds.values()] : []
  subjects?.clouds.clear()
  await Promise.all([...all, ...subjectClouds].map((cloud) => cloud.dispose()))
}
