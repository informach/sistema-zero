import {
  CREATION_LIMITS,
  canonicalJson,
  PINTA_INVENTORY_READER_VERSION,
  PINTA_MIN_INVENTORY_FORMAT_VERSION,
  sha256Hex,
} from '@sistemazero/core/creations'
import {
  type CreationMeta,
  type CreationsWire,
  type CreationsWireIo,
  type CreationTool,
  createCreationsCloud,
  type FetchLike,
  gzipText,
  type PagedCreationsCloud,
  v1CreationsWire,
} from './creations-cloud'
import type { SyncedMarks } from './creations-sync'
import { createLessonDraftCoordinator, type LessonDraftChannel } from './lesson-draft-cloud'
import {
  createLessonDraftCloud,
  type KidsLessonDraftCloud,
  lessonDraftCloudFor,
} from './lesson-draft-transport'
import { createCanonicalSubjectLessonDraftCloud } from './school-lesson-draft-transport'

/**
 * Virada, lote V6: a porta dos clientes. As criações de um sujeito moram no V1 (`legacy`), estão em
 * pausa para a virada (`migrating`) ou moram no armazenamento canônico (`canonical`). Quem decide é
 * o servidor, nunca o navegador:
 *
 * - na aula, a leitura da aula (`lessonDraftSource`: `canonical_subject` ou `migrating`);
 * - nas ferramentas livres, a leitura de acesso da página e as leituras V1 (a lista e a baixa levam
 *   `creationSource` só fora do `legacy`);
 * - nas escritas, a recusa `CREATION_REOPEN_REQUIRED` com `details.creationSource`.
 *
 * A fila, o estado, a base vencida e a descida são as de `createCreationsCloud`; aqui mora só o fio
 * canônico (os endereços do BFF da V5 e o envio numerado) e a fábrica. As marcas
 * `sz:creations-synced:*` seguem as mesmas: a importação da V4 mantém o id, o item e a revisão.
 */
export type CreationSource = 'legacy' | 'migrating' | 'canonical'
/** O valor que o servidor manda fora do `legacy` (a leitura de acesso, a lista e a baixa V1). */
export type ServerCreationSource = 'migrating' | 'canonical_subject'

/** O valor que o servidor manda (`canonical_subject`, `migrating` ou nada) como fonte do cliente. */
export function creationSourceFromServer(value: unknown): CreationSource {
  if (value === 'canonical_subject') return 'canonical'
  if (value === 'migrating') return 'migrating'
  return 'legacy'
}

/** As ferramentas livres com o gêmeo canônico (as da aula têm o transporte próprio). */
type FreeTool = Extract<CreationTool, 'studio' | 'pinta' | 'molda'>
const isFreeTool = (tool: CreationTool): tool is FreeTool =>
  tool === 'studio' || tool === 'pinta' || tool === 'molda'

/** O mesmo texto que o Members guarda (`value === value.trim()`, no teto por caractere). */
function clip(value: string, max: number): string {
  let text = Array.from(value.trim()).slice(0, max).join('').trimEnd()
  // O esquema do pedido mede em unidades UTF-16: um emoji na borda sai inteiro.
  while (text.length > max) text = Array.from(text).slice(0, -1).join('').trimEnd()
  return text
}

/** A miniatura que o Members guardaria (a grande demais é descartada, nunca recusa). */
function normalizedThumb(thumb: string | null | undefined): string | null {
  return typeof thumb === 'string' &&
    thumb.length > 0 &&
    thumb.length <= CREATION_LIMITS.maxThumbChars &&
    thumb.startsWith('data:image/')
    ? thumb
    : null
}

async function bytesSha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', Uint8Array.from(bytes))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

class CanonicalWireError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super('A nuvem não confirmou o envio. O trabalho continua neste aparelho.')
  }
}

/**
 * O envio numerado da V5 (Pinta e Molda, documento único): o navegador declara os bytes exatos (o
 * SHA-256 do gzip e da miniatura), o BFF reserva e assina o PUT uma vez, e confirma depois de ler os
 * bytes guardados. Sem partes: o documento que tem partes não sobe por aqui.
 */
async function uploadNumberedDocument(
  io: CreationsWireIo,
  meta: CreationMeta,
  json: string,
  maxFormatVersion: number | undefined,
): Promise<{ revision: number }> {
  if (io.tool !== 'pinta' && io.tool !== 'molda')
    throw new CanonicalWireError(503, 'CLOUD_FORMAT_UNSUPPORTED')
  const bytes = await gzipText(json)
  const formatVersion = meta.formatVersion ?? 1
  const thumb = normalizedThumb(meta.thumb)
  const baseRevision = meta.baseRevision ?? 0
  // O mesmo leitor que a reserva V1 pede para o Pinta (o piso do inventário).
  const maxReadFormatVersion =
    io.tool === 'pinta' &&
    maxFormatVersion !== undefined &&
    maxFormatVersion >= PINTA_MIN_INVENTORY_FORMAT_VERSION &&
    formatVersion <= PINTA_INVENTORY_READER_VERSION
      ? Math.min(maxFormatVersion, PINTA_INVENTORY_READER_VERSION)
      : null
  const request = {
    acceptance: {
      operationId: crypto.randomUUID(),
      gzipSha256: await bytesSha256(bytes),
      parts: [],
    },
    limits: {
      maxItemBytes: CREATION_LIMITS.maxItemBytes,
      maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
      maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
    },
    tool: io.tool,
    itemId: meta.itemId,
    baseRevision,
    name: clip(meta.name, CREATION_LIMITS.maxNameChars) || meta.itemId,
    kind: clip(meta.kind, CREATION_LIMITS.maxKindChars) || 'unknown',
    itemUpdatedAt: new Date(meta.updatedAt).toISOString(),
    bytes: bytes.byteLength,
    formatVersion,
    maxReadFormatVersion,
    thumbSha256: await sha256Hex(canonicalJson(thumb)),
    // O envio numerado das ferramentas livres não guarda impressão (só os rascunhos da aula).
    contentFingerprint: null,
    parts: [],
  }
  const ticket = await io.api<{
    revision?: unknown
    formatVersion?: unknown
    bytes?: unknown
    operationId?: unknown
    uploadUrl?: unknown
    method?: unknown
    headers?: unknown
  }>(`/${encodeURIComponent(meta.itemId)}/reservar`, {
    method: 'POST',
    body: JSON.stringify({ request, thumb }),
  })
  if (
    typeof ticket?.revision !== 'number' ||
    !Number.isSafeInteger(ticket.revision) ||
    ticket.revision <= baseRevision ||
    ticket.formatVersion !== formatVersion ||
    ticket.bytes !== bytes.byteLength ||
    ticket.operationId !== request.acceptance.operationId ||
    typeof ticket.uploadUrl !== 'string' ||
    ticket.method !== 'PUT' ||
    !ticket.headers ||
    typeof ticket.headers !== 'object'
  )
    throw new CanonicalWireError(503, 'CLOUD_FORMAT_UNSUPPORTED')
  await io.putBlob(ticket.uploadUrl, 'PUT', ticket.headers as Record<string, string>, bytes)
  const confirmed = await io.api<{ item?: { itemId?: unknown; revision?: unknown } }>(
    `/${encodeURIComponent(meta.itemId)}/confirmar`,
    { method: 'POST', body: JSON.stringify({ operationId: request.acceptance.operationId }) },
  )
  if (confirmed?.item?.itemId !== meta.itemId || confirmed.item.revision !== ticket.revision)
    throw new CanonicalWireError(503, 'CREATION_RECEIPT_INVALID')
  return { revision: ticket.revision }
}

/**
 * O fio canônico de uma ferramenta livre: as rotas `/api/criacoes/livres/<ferramenta>` da V5 (a
 * lista, a baixa, o DELETE e o envio numerado), o Estúdio selado em `.../studio/:id/seal/:op`, a
 * paleta do Pinta nos mesmos endereços do item reservado e a fila causal em `.../pinta/causal`.
 */
export function canonicalCreationsWire(
  tool: CreationTool,
  options: { maxFormatVersion?: number } = {},
): CreationsWire {
  if (!isFreeTool(tool)) throw new Error('O rascunho da aula tem o transporte canônico próprio.')
  return {
    source: 'canonical',
    base: `/api/criacoes/livres/${tool}`,
    suffix: { upload: '/reservar', commit: '/confirmar', download: '/baixar' },
    removeBody: ({ baseRevision, maxFormatVersion, paletteWrite }) => ({
      baseRevision,
      // O canônico pede o teto do formato que este editor lê (o V1 supõe 1 quando falta).
      maxFormatVersion: maxFormatVersion ?? 1,
      ...(paletteWrite ? { paletteWrite } : {}),
    }),
    ...(tool === 'studio'
      ? {}
      : {
          uploadDocument: (io: CreationsWireIo, meta: CreationMeta, json: string) =>
            uploadNumberedDocument(io, meta, json, options.maxFormatVersion),
        }),
    pintaCausalEndpoint: '/api/criacoes/livres/pinta/causal',
  }
}

type CloudOptions = Omit<Parameters<typeof createCreationsCloud>[0], 'wires' | 'migrating'>

function wiresFor(options: CloudOptions, initial: 'legacy' | 'canonical') {
  return {
    legacy: v1CreationsWire(options.tool),
    canonical: canonicalCreationsWire(
      options.tool,
      options.maxFormatVersion !== undefined ? { maxFormatVersion: options.maxFormatVersion } : {},
    ),
    initial,
  } as const
}

/** A nuvem no fio canônico (a fonte é `canonical`); volta ao V1 só se o servidor mandar. */
export function createCanonicalCreationsCloud(options: CloudOptions): PagedCreationsCloud {
  return createCreationsCloud({ ...options, wires: wiresFor(options, 'canonical') })
}

/**
 * A nuvem na pausa da virada: o fio V1 (as leituras V1 seguem na pausa), o selo "migrando" e a fila
 * que guarda neste aparelho e tenta de novo depois do `retry-after`. Depois da pausa, a fila esvazia
 * no V1 (a virada voltou atrás) ou no canônico (o gravador V1 recusa dizendo `canonical_subject`).
 */
export function createMigratingCreationsCloud(options: CloudOptions): PagedCreationsCloud {
  return createCreationsCloud({ ...options, wires: wiresFor(options, 'legacy'), migrating: true })
}

/**
 * A fábrica da porta dos clientes. `canonical`: o fio canônico. `migrating`: a nuvem da pausa.
 * Ausente ou `legacy`: o fio V1 de sempre, que só troca de fio quando o servidor indica (o que não
 * acontece em `legacy`). As ferramentas da aula (`lesson-*`) não passam por aqui.
 */
export function creationsCloudFor(
  source: CreationSource | undefined,
  options: CloudOptions,
): PagedCreationsCloud {
  if (!isFreeTool(options.tool)) return createCreationsCloud(options)
  if (source === 'canonical') return createCanonicalCreationsCloud(options)
  if (source === 'migrating') return createMigratingCreationsCloud(options)
  return createCreationsCloud({ ...options, wires: wiresFor(options, 'legacy') })
}

// ── Os rascunhos da aula ─────────────────────────────────────────────────────────────────────

type LessonTool = 'studio' | 'pinta' | 'molda'
const LESSON_TOOLS: readonly LessonTool[] = ['studio', 'pinta', 'molda']

export interface SubjectLessonDraftInput {
  lessonId: string
  viewerId: string
  selectedProfileId?: string
  audience?: 'kids' | 'adult'
  fetch?: FetchLike
  /** Marcas em memória nos testes (as mesmas chaves nos dois transportes). */
  marks?: Partial<Record<LessonTool, SyncedMarks>>
}

/** A nuvem do rascunho da aula que segue a fonte: sabe dizer se ainda há trabalho por guardar. */
export interface SubjectLessonDraftCloud extends KidsLessonDraftCloud {
  /** Algum bloco ainda não chegou à conta (na fila, na pausa ou recusado). */
  unsaved(): boolean
  /** Alinha com a fonte que uma leitura nova da aula disse (o transporte da fonte). */
  follow(source: CreationSource): void
}

/**
 * Virada, lote V6: o rascunho da aula da família e do adulto que SEGUE a fonte que o servidor diz.
 *
 * - `canonical`: começa no transporte de todo sujeito (`createCanonicalSubjectLessonDraftCloud`).
 * - `migrating`: começa na nuvem V1 (as leituras V1 seguem na pausa), com a pílula "migrando" e a
 *   fila que espera neste aparelho.
 * - A recusa que diz a fonte (`details.creationSource`), numa leitura ou numa escrita, e a leitura V1
 *   que diz `canonical_subject` passam a nuvem ao outro transporte. Os blocos que ainda não chegaram
 *   à conta sobem de novo lá, com as mesmas marcas (a base certa). Vale nos dois sentidos: a ativação
 *   e a volta ao V1 depois de uma desativação.
 */
export function createSubjectLessonDraftCloud(
  input: SubjectLessonDraftInput & {
    source: Exclude<CreationSource, 'legacy'>
    /** Só testes: onde cada transporte nasce. */
    legacy?: () => KidsLessonDraftCloud
    canonical?: () => KidsLessonDraftCloud
  },
): SubjectLessonDraftCloud {
  const audience = input.audience ?? 'kids'
  const shared = {
    viewerId: input.viewerId,
    selectedProfileId: input.selectedProfileId,
    audience,
    ...(input.fetch ? { fetch: input.fetch } : {}),
    ...(input.marks ? { marks: input.marks } : {}),
  }
  const inners: Partial<Record<'legacy' | 'canonical', KidsLessonDraftCloud>> = {}
  let side: 'legacy' | 'canonical' = input.source === 'canonical' ? 'canonical' : 'legacy'
  /** Quantas trocas já houve: uma leitura que viu a troca no meio repete no lado novo. */
  let moves = 0
  const hint = (source: 'canonical_subject' | 'legacy') =>
    queueMicrotask(() => moveTo(source === 'canonical_subject' ? 'canonical' : 'legacy'))
  function make(which: 'legacy' | 'canonical'): KidsLessonDraftCloud {
    const existing = inners[which]
    if (existing) return existing
    const made =
      which === 'legacy'
        ? (input.legacy?.() ??
          createLessonDraftCloud({
            ...shared,
            ...(input.source === 'migrating' ? { migrating: true } : {}),
            onCreationSource: hint,
          }))
        : (input.canonical?.() ??
          createCanonicalSubjectLessonDraftCloud({
            ...shared,
            lessonId: input.lessonId,
            onCreationSource: hint,
          }))
    inners[which] = made
    return made
  }
  const producers: Record<LessonTool, Map<string, Parameters<LessonDraftChannel['enqueue']>>> = {
    studio: new Map(),
    pinta: new Map(),
    molda: new Map(),
  }
  const listeners = new Map<() => void, Array<() => void>>()
  function channelOf(cloud: KidsLessonDraftCloud, tool: LessonTool): LessonDraftChannel {
    const channel = tool === 'molda' ? cloud.molda : cloud[tool]
    if (!channel) throw new Error('A ferramenta não guarda rascunho da aula.')
    return channel
  }
  const current = () => make(side)
  function pending(cloud: KidsLessonDraftCloud, tool: LessonTool, blockId: string) {
    const status = channelOf(cloud, tool).getState(blockId).status
    return status !== 'saved' && status !== 'idle'
  }
  function moveTo(target: 'legacy' | 'canonical') {
    if (target === side) return
    const before = current()
    side = target
    moves += 1
    const next = current()
    // Só o que ainda não chegou à conta passa: o resto já está guardado.
    for (const tool of LESSON_TOOLS)
      for (const [blockId, args] of producers[tool])
        if (pending(before, tool, blockId)) channelOf(next, tool).enqueue(...args)
    for (const [listener, subscriptions] of listeners)
      for (const tool of LESSON_TOOLS) subscriptions.push(channelOf(next, tool).subscribe(listener))
    for (const listener of listeners.keys()) listener()
  }
  const proxy = (tool: LessonTool): LessonDraftChannel => ({
    get supported() {
      return channelOf(current(), tool).supported
    },
    mark: (blockId) => channelOf(current(), tool).mark(blockId),
    setMark: (blockId, mark) => channelOf(current(), tool).setMark(blockId, mark),
    async peek(blockId, options) {
      const seen = moves
      try {
        const remote = await channelOf(current(), tool).peek(blockId, options)
        // A leitura V1 disse que a fonte virou: lê de novo no transporte novo.
        if (moves === seen) return remote
      } catch (error) {
        // A leitura recusada que diz a fonte: espera a troca e lê de novo no lado novo.
        await Promise.resolve()
        if (moves === seen) throw error
      }
      return channelOf(current(), tool).peek(blockId, options)
    },
    enqueue(...args) {
      producers[tool].set(args[0], args)
      channelOf(current(), tool).enqueue(...args)
    },
    flush: (timeoutMs) => channelOf(current(), tool).flush(timeoutMs),
    confirm: (blockId, timeoutMs) => channelOf(current(), tool).confirm(blockId, timeoutMs),
    getState: (blockId) => channelOf(current(), tool).getState(blockId),
    subscribe(listener) {
      const subscriptions = listeners.get(listener) ?? []
      listeners.set(listener, subscriptions)
      subscriptions.push(channelOf(current(), tool).subscribe(listener))
      return () => {
        for (const unsubscribe of listeners.get(listener) ?? []) unsubscribe()
        listeners.delete(listener)
      }
    },
  })
  const studio = proxy('studio'),
    pinta = proxy('pinta'),
    molda = proxy('molda')
  return {
    studio,
    pinta,
    molda,
    ...createLessonDraftCoordinator({ studio, pinta, molda }),
    flushAll: (timeoutMs) => current().flushAll(timeoutMs),
    unsaved: () =>
      LESSON_TOOLS.some((tool) =>
        [...producers[tool].keys()].some((blockId) => pending(current(), tool, blockId)),
      ),
    follow(source) {
      if (source === 'canonical') moveTo('canonical')
      else moveTo('legacy')
    },
    async dispose() {
      await Promise.all(Object.values(inners).map((inner) => inner?.dispose()))
    },
  }
}

/** A nuvem da pausa (`migrating`): a nuvem que segue a fonte, começando no V1. */
export function createMigratingLessonDraftCloud(
  input: SubjectLessonDraftInput & {
    legacy?: () => KidsLessonDraftCloud
    canonical?: () => KidsLessonDraftCloud
  },
): SubjectLessonDraftCloud {
  return createSubjectLessonDraftCloud({ ...input, source: 'migrating' })
}

/**
 * Uma coleção por SUJEITO, como a nuvem V1 (`lessonDraftCloudFor`), com uma nuvem por aula (o
 * endereço canônico leva a aula). Trocar de sujeito descarta as do anterior. Trocar de aula nunca
 * descarta uma nuvem com trabalho por guardar (a pausa continua esperando e sobe depois); só as já
 * guardadas saem.
 */
export function subjectLessonDraftCloudFor(input: {
  lessonId: string
  viewerId: string
  audience?: 'kids' | 'adult'
  source: Exclude<CreationSource, 'legacy'>
}): SubjectLessonDraftCloud {
  const KEY = Symbol.for('sz.subject-lesson-drafts')
  const store = globalThis as unknown as Record<
    symbol,
    { subject: string; clouds: Map<string, SubjectLessonDraftCloud> } | undefined
  >
  const subject = `${input.audience ?? 'kids'}:${input.viewerId}`
  let current = store[KEY]
  if (current?.subject !== subject) {
    for (const old of current?.clouds.values() ?? []) void old.dispose()
    current = { subject, clouds: new Map() }
    store[KEY] = current
  }
  for (const [lessonId, cloud] of current.clouds) {
    if (lessonId === input.lessonId || cloud.unsaved()) continue
    current.clouds.delete(lessonId)
    void cloud.dispose()
  }
  let cloud = current.clouds.get(input.lessonId)
  if (cloud) cloud.follow(input.source)
  else {
    cloud = createSubjectLessonDraftCloud(input)
    current.clouds.set(input.lessonId, cloud)
  }
  return cloud
}

/**
 * A fábrica dos rascunhos da aula da família e do adulto, pela fonte que a leitura da aula disse:
 * `canonical` e `migrating` (a nuvem que segue a fonte) ou `legacy` (a nuvem V1 de sempre,
 * `lessonDraftCloudFor`). O perfil da escola segue nos transportes dele (C3b).
 */
export function lessonDraftCloudForSource(
  source: CreationSource,
  input: { lessonId: string; viewerId: string; audience?: 'kids' | 'adult' },
): KidsLessonDraftCloud {
  if (source === 'legacy') return lessonDraftCloudFor(input.viewerId, input.audience ?? 'kids')
  return subjectLessonDraftCloudFor({ ...input, source })
}
