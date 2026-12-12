import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sessionFetch as fetch } from './session-fetch'
/**
 * "Guardado na sua conta" (18/08/2026) — o cliente comum das criações do Estúdio
 * Completo e do Pinta. Cada jogo/desenho sobe sozinho depois que o autosave
 * confirma, e desce sozinho onde falta. Aqui mora o transporte e a FILA; quem
 * decide O QUE subir (o `Project` do Estúdio, o `.pinta.json` do desenho) são os
 * adaptadores de cada ferramenta (`studio-cloud.ts`, `pinta-cloud-persistence.ts`).
 *
 * Transporte (o mesmo desenho dos anexos do hub): `POST /api/creations/:tool/:id/upload`
 * (o BFF reserva no members e assina o PUT) → PUT do gzip DIRETO no R2 (a URL
 * assina Content-Length/Content-Type: nem um byte a mais) → `POST …/commit`. Baixar:
 * `GET …/download` (URL assinada) → gunzip. Nada grande passa pelo Next/gateway.
 *
 * Fila: por item só o SNAPSHOT MAIS RECENTE vale (idioma do `latestTaskQueue` do
 * Pinta); um envio por vez; falha de REDE espera com backoff e tenta de novo (o
 * `online` acorda a fila na hora, mesmo no meio da espera); erro do servidor (5xx)
 * tenta algumas vezes e desiste do item (o próximo autosave tenta de novo); erro
 * 4xx (quota, sem posse) não fica em loop — vira estado `error` com a mensagem.
 * `pagehide` e `visibilitychange` disparam o que estiver pendente. Cada subida
 * confirmada avisa `onUploaded` (é assim que as marcas de sincronia avançam), cada
 * remoção confirmada avisa `onRemoved` (a lápide local vira "enviada").
 *
 * Revisão-base (revisão 18/08/2026): cada reserva leva `baseRevision` = a revisão da
 * nuvem que ESTE aparelho conhece para o item (das marcas; 0 = nunca viu). O members
 * recusa com 409 `CREATION_STALE_BASE` quando outro aparelho subiu depois — um
 * aparelho atrasado nunca sobrescreve às cegas (antes era perda silenciosa: B subia,
 * A por cima, B baixava a versão pior "porque a nuvem mudou"). Nesse caso a fila chama
 * `onStale` do adaptador, que guarda a versão da nuvem como CÓPIA e sobe de novo com a
 * base certa. Os dois lados sobrevivem, sempre.
 *
 * Toda chamada leva `x-sz-viewer` = perfil que enfileirou: o BFF recusa (409) se a
 * sessão já trocou de perfil (irmão que entrou no meio de um upload em voo).
 */

import {
  canonicalJson,
  PINTA_INVENTORY_READER_VERSION,
  PINTA_MAX_READ_FORMAT_VERSION,
  PINTA_MIN_INVENTORY_FORMAT_VERSION,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
  PINTA_PALETTE_LIBRARY_KIND,
  pintaInventoryFloorConfirmed,
  sha256Hex,
} from '@sistemazero/core/creations'
import {
  PINTA_PALETTE_WRITE_PROTOCOL,
  PintaPaletteCommitCapabilitySchema,
  type PintaPaletteHead,
  PintaPaletteHeadSchema,
  type PintaPaletteUploadCapability,
  PintaPaletteUploadCapabilitySchema,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  canReadStudioSealedStorage,
  STUDIO_SEALED_STORAGE_READER,
  type StudioSealedReceipt,
  StudioSealedReceiptSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { perfSpanAsync } from './perf'
import { createPintaCausalCloud, type PintaCausalCloud } from './pinta-causal-cloud'
import { createStudioSealedCloud } from './studio-sealed-cloud'

export { canonicalJson, sha256Hex }

/**
 * Espelho de `CREATION_TOOLS` do members (`molda` = a oficina 3D, 04/09/2026; `lesson-*` = o
 * rascunho do Estúdio/Pinta dentro da aula, um item por bloco, 10/10/2026; `lesson-molda` = o do
 * bloco de Molda, 29/11/2026).
 */
export type CreationTool =
  | 'studio'
  | 'pinta'
  | 'molda'
  | 'lesson-studio'
  | 'lesson-pinta'
  | 'lesson-molda'
  | 'lesson-pensa'

/** O `fetch` injetável (testes): só a assinatura de chamada, sem o `preconnect` do Bun. */
export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

export type CloudSyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error' | 'unsupported'

export interface CloudSyncState {
  status: CloudSyncStatus
  /** Itens ainda por subir/apagar. */
  pending: number
  lastSavedAt: number | null
  /** Recado na linguagem da criança (nunca a mensagem crua do servidor). */
  lastError: string | null
  deviceOnly?: true
  /**
   * Virada, lote V6: a fonte das criações está em pausa para a virada. O trabalho fica neste
   * aparelho e a fila tenta de novo sozinha; o selo diz isso com calma (`CLOUD_MESSAGES.migrating`).
   */
  migrating?: true
}

/**
 * O estado de UM item (o selo de um bloco da aula): o que a fila sabe dele, sem misturar com os
 * outros itens da mesma ferramenta. `code` = o código da última falha (`CREATION_CLIENT_OUTDATED`:
 * esta página é mais antiga que o conteúdo; só uma página nova resolve).
 */
export interface CloudItemState {
  status: CloudSyncStatus
  lastError: string | null
  code: string | null
}

export interface CreationMeta {
  /** Versão do formato nativo; ausente = 1 para clientes legados. */
  formatVersion?: number
  itemId: string
  name: string
  kind: string
  /** `updatedAt` do item no relógio do editor (ms). */
  updatedAt: number
  /** PNG data URL pequeno, opcional (a lista da nuvem mostra sem baixar o blob). */
  thumb?: string | null
  /**
   * A revisão da nuvem que este aparelho conhece para o item (0 = nunca viu / novo).
   * Vai na reserva; base vencida = 409 `CREATION_STALE_BASE` (ver `onStale`).
   */
  baseRevision?: number
  paletteHead?: PintaPaletteHead
  preparePalette?(revision: number, ticket: PintaPaletteUploadCapability): Promise<boolean>
  /** Impressão digital do conteúdo (rascunho da aula: o "envio em dia" a compara com o envio). */
  fingerprint?: string | null
}

export interface CloudCreationSummary {
  formatVersion?: number
  itemId: string
  name: string
  kind: string
  /** ms desde a época (o members devolve ISO). */
  itemUpdatedAt: number
  revision: number
  bytes: number
  thumb: string | null
  syncedAt: number
  /** ms desde a época; presente somente quando o item é uma lápide remota. */
  deletedAt?: number | null
  /** Impressão digital do conteúdo da revisão corrente (rascunhos da aula). */
  contentFingerprint?: string | null
}

/**
 * Uma PARTE do snapshot (um asset do Estúdio), endereçada por conteúdo: `hash` = SHA-256 hex do
 * JSON canônico (`canonicalJson`) da parte; `text()` devolve ESSE mesmo JSON e só é lido se a
 * nuvem ainda não tem a parte (a maioria das subidas não lê nenhuma).
 */
export interface CloudPart {
  hash: string
  text: () => string | Promise<string>
}

/**
 * O produtor do snapshot: roda na hora do envio (sempre o estado mais recente). `null` = nada a
 * subir. `json` é o blob principal (o item inteiro, ou o MANIFESTO quando há `parts`); `parts`
 * são as partes separadas (Estúdio): sobem só as que a nuvem não tem. Sem `parts` = fio simples
 * (o Pinta).
 */
export type SnapshotProducer = () => Promise<{
  json: string
  meta?: Partial<CreationMeta>
  parts?: CloudPart[]
} | null>

/** O que subiu, confirmado pelo commit: é com este `updatedAt` que a marca de sincronia avança. */
export type UploadedListener = (result: {
  itemId: string
  updatedAt: number
  revision: number
  paletteHead?: PintaPaletteHead
}) => void | Promise<void>

/**
 * A nuvem recusou a reserva (ou o DELETE) porque a base enviada não é a revisão corrente
 * (409 `CREATION_STALE_BASE`). O item SAI da fila; quem resolve é o adaptador (guarda a
 * versão da nuvem como cópia, avança a marca e enfileira de novo; num DELETE, reenvia com a
 * revisão autoritativa ou restaura). `currentRevision` é a revisão corrente que o members
 * pôs em `details` (ausente num serviço antigo: o adaptador baixa o item para descobrir).
 * Rejeitar = o selo mostra `staleFailed`.
 */
export type StaleListener = (info: {
  itemId: string
  currentRevision?: number | undefined
}) => void | Promise<void>
export type RemovedListener = (result: { revision: number }) => void

export interface CreationsCloud {
  readonly tool: CreationTool
  readonly pintaCausal?: PintaCausalCloud
  reportPintaQueue?(
    ids: readonly string[],
    status: 'saving' | 'offline' | 'error' | 'saved' | 'device-only',
    error?: string,
  ): void
  /** A nuvem funciona neste navegador? (`CompressionStream`; sem ele, tudo vira no-op). */
  readonly supported: boolean
  /**
   * A lista inteira (todas as páginas). `pageTimeoutMs` é o prazo de CADA página, não da lista:
   * uma galeria grande (a lista traz a miniatura de cada item) leva o tempo que precisar, e só
   * uma página que não chega dentro do prazo derruba a chamada (`CloudListTimeoutError`).
   */
  list(options?: { signal?: AbortSignal; pageTimeoutMs?: number }): Promise<CloudCreationSummary[]>
  /**
   * Sobe AGORA (fora da fila): comprime, reserva, envia, confirma. Lança em falha. Com `parts`,
   * declara as partes na reserva e sobe só as que a nuvem pede (ver `CloudPart`).
   */
  confirmPalette?(
    base: PintaPaletteHead,
    revision: number,
    ticket: PintaPaletteUploadCapability,
    signal?: AbortSignal,
  ): Promise<{ revision: number; paletteHead: PintaPaletteHead }>
  readPalette?(options?: {
    signal?: AbortSignal
  }): Promise<{ head: PintaPaletteHead; download: CloudDownload | null }>
  upload(
    meta: CreationMeta,
    json: string,
    parts?: CloudPart[],
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }>
  /**
   * A revisão corrente SEM baixar o conteúdo (só o tíquete): `null` = não existe (404). `load()`
   * baixa e descomprime com o MESMO tíquete. `serverNow` é o relógio do servidor (ms).
   */
  peek(itemId: string, options?: { signal?: AbortSignal }): Promise<CloudPeek | null>
  /**
   * Baixa e descomprime a revisão corrente. `null` = não existe (404). Lança em falha de rede.
   * `parts` lista as partes da revisão (vazio no fio simples); `fetchPart(hash)` baixa UMA,
   * descomprime e CONFERE o hash (lança `CREATION_PART_CORRUPT` se não bate).
   */
  download(itemId: string, options?: { signal?: AbortSignal }): Promise<CloudDownload | null>
  /** Lixeira lógica na nuvem, condicionada à revisão que este aparelho conhece. */
  remove(
    itemId: string,
    baseRevision: number,
    head?: PintaPaletteHead,
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }>
  /**
   * Enfileira o item (o produtor roda só na hora de subir; substitui o pendente do
   * mesmo item). `onUploaded` roda DEPOIS do commit confirmado — nunca antes (e não
   * roda se um `enqueueRemove` do mesmo item chegou enquanto o upload voava: a lápide
   * fica). `onStale` roda quando a nuvem recusa a base (outro aparelho subiu antes).
   */
  enqueueUpload(
    itemId: string,
    produce: SnapshotProducer,
    onUploaded?: UploadedListener,
    onStale?: StaleListener,
  ): void
  /** Enfileira a remoção SEM debounce (cancela um upload pendente do mesmo item). */
  enqueueRemove(
    itemId: string,
    baseRevision: number,
    onRemoved?: RemovedListener,
    onStale?: StaleListener,
  ): void
  /**
   * Dispara o que está pendente agora (sem esperar o debounce) e aguarda a fila esvaziar.
   * `timeoutMs` = teto da espera (sair do editor não pode ficar preso num upload de vários
   * MB, nem numa espera de backoff sem internet): a fila CONTINUA depois; só a promessa volta.
   */
  flush(options?: { timeoutMs?: number }): Promise<void>
  /**
   * Espera ESTE item chegar à conta, inclusive o conflito resolvido e a nova subida. Falha ou
   * prazo vencido rejeitam (com o `code` do servidor quando houver), sem cancelar a fila.
   */
  confirm(itemId: string, options?: { timeoutMs?: number }): Promise<void>
  getState(): CloudSyncState
  subscribe(listener: (state: CloudSyncState) => void): () => void
  /** O estado de UM item: `idle` antes de ele entrar na fila nesta página. */
  getItemState(itemId: string): CloudItemState
  /** Avisa quando o estado de algum item PODE ter mudado (releia com `getItemState`). */
  subscribeItems(listener: () => void): () => void
  /**
   * Desliga listeners de janela e impede passos NOVOS. O passo em voo termina (a rede
   * já foi gasta); `{ abort: true }` corta até ele (testes / troca brusca de perfil).
   */
  dispose(options?: { abort?: boolean }): void
}

export interface PagedCreationsCloud extends CreationsCloud {
  /** One bounded metadata page. A source transition invalidates all previous cursors/items. */
  readPage(options?: {
    cursor?: string | null
    limit?: number
    signal?: AbortSignal
    pageTimeoutMs?: number
  }): Promise<{
    items: CloudCreationSummary[]
    nextCursor: string | null
    restarted: boolean
  }>
}

/** O que `peek` devolve. */
export interface CloudPeek {
  pintaLessonStorage?: unknown
  summary: CloudCreationSummary
  serverNow: number
  load(): Promise<CloudDownload>
}

/** O que `download` devolve. */
export interface CloudDownload {
  json: string
  summary: CloudCreationSummary
  parts: Array<{ hash: string; bytes: number }>
  fetchPart(hash: string): Promise<string>
  studioSealReceipt?: StudioSealedReceipt
}

interface CloudError extends Error {
  status?: number
  code?: string
  /** `retry-after` do 429 da borda (ms), quando veio. */
  retryAfterMs?: number
  /**
   * `details` estruturado do members/BFF: partes (quais hashes faltam) e, no 409 de base
   * vencida, a revisão corrente do item.
   */
  details?: {
    hashes?: string[]
    currentRevision?: number
    /** Virada, lote V6: de onde veio a recusa de reabrir (`CREATION_REOPEN_REQUIRED`). */
    creationSource?: 'canonical_subject' | 'legacy'
  }
}

/** PUTs de partes em paralelo (briga com banda e com o teto de conexões do navegador). */
const PART_PUT_CONCURRENCY = 4
/** Voltas da reserva quando o servidor pede bytes de partes (409 `CREATION_PARTS_NEED_BYTES`). */
const MAX_NEED_BYTES_ROUNDS = 3

const IDLE_MS = 2000
/** Espera entre tentativas depois de falha de rede: 2 s → 5 s → 15 s → 60 s → 5 min. */
const RETRY_STEPS_MS = [2000, 5000, 15_000, 60_000, 300_000]
/** Erro do servidor (5xx) ou inesperado: até aqui, depois o item sai da fila. */
const MAX_SERVER_RETRIES = 3
/**
 * Compasso da fila quando há MUITO pendente (primeira sincronia de uma galeria grande):
 * um passo a cada 250 ms ≈ 240 itens/min, abaixo dos 300/min por rota da borda
 * (`members-creations-upload`/`commit`) — sem ele a fila cruzava o teto e cada item
 * passado era derrubado com 429. Com pouco pendente, sem compasso.
 */
const PACE_MS = 250
const PACE_THRESHOLD = 10
/** 429 sem `retry-after`: espera isto antes de tentar de novo. */
const DEFAULT_RETRY_AFTER_MS = 15_000
/** Teto para o `retry-after` da borda (um header de 3600 s não pode prender a fila por 1 h). */
const MAX_RETRY_AFTER_MS = 5 * 60_000
/**
 * Virada, lote V1: a fonte das criações pausada sem `retry-after` espera o mesmo do Members (30 s);
 * um `retry-after` de zero não vira uma batida a cada passo.
 */
const DEFAULT_MIGRATING_RETRY_MS = 30_000
const MIN_MIGRATING_RETRY_MS = 1000

/** Virada, lote V1: o 503 da fonte das criações pausada (o trabalho fica na fila e espera). */
export function isCreationSourceMigratingError(error: unknown): boolean {
  const err = error as CloudError | null
  return err?.status === 503 && err.code === 'CREATION_SOURCE_MIGRATING'
}

/**
 * `AbortSignal.any` com fallback: Safari < 17.4 (iPads no iPadOS 16), Chrome < 116 e Firefox
 * < 124 não têm — e um `TypeError` aqui deixava a descida muda (nenhum item descia) nesses
 * aparelhos.
 */
export function anySignal(a: AbortSignal, b: AbortSignal): AbortSignal {
  const native = (AbortSignal as { any?: (signals: AbortSignal[]) => AbortSignal }).any
  if (typeof native === 'function') return native.call(AbortSignal, [a, b])
  const controller = new AbortController()
  const forward = (source: AbortSignal) => () => controller.abort(source.reason)
  if (a.aborted) controller.abort(a.reason)
  else if (b.aborted) controller.abort(b.reason)
  else {
    a.addEventListener('abort', forward(a), { once: true })
    b.addEventListener('abort', forward(b), { once: true })
  }
  return controller.signal
}

/** Uma página da lista da nuvem não chegou dentro do prazo por página (`list({pageTimeoutMs})`). */
export class CloudListTimeoutError extends Error {
  readonly code = 'CLOUD_LIST_PAGE_TIMEOUT'
  constructor(
    readonly page: number,
    readonly timeoutMs: number,
  ) {
    super(`A página ${page + 1} da lista de criações não chegou em ${timeoutMs} ms`)
    this.name = 'CloudListTimeoutError'
  }
}

/** Recados do selo, na linguagem da criança. */
export const CLOUD_MESSAGES = {
  clientOutdated:
    'Esta criação usa uma versão mais nova. Atualize a página; sua criação continua guardada neste aparelho.',
  quota: 'Sua conta está sem espaço para guardar mais. Apague o que não usa mais.',
  tooBig: 'Esse jogo ou desenho é grande demais para guardar na conta.',
  forbidden: 'Sua conta não tem essa ferramenta liberada para guardar na nuvem.',
  viewer: 'Trocou de perfil no meio do caminho. Abra de novo para guardar.',
  server: 'A nuvem não respondeu agora. Vou tentar de novo daqui a pouco.',
  generic: 'Não consegui guardar na sua conta agora. Vou tentar de novo.',
  staleFailed:
    'Esse jogo ou desenho também mudou em outro aparelho e não consegui juntar os dois agora. Vou tentar de novo.',
  // Só aparece quando o jogo do plano voltou para uma versão guardada (restauração do Pensa
  // v2) e este aparelho ainda tinha a versão de antes aberta. Conflito comum entre dois
  // aparelhos NÃO cai aqui (ver `resolveStale` em `studio-cloud.ts`).
  reopenRequired:
    'Seu jogo mudou em outro aparelho. Volte à lista do Estúdio para conferir e abrir de novo. O que você fez continua guardado neste aparelho.',
  invalidStudio:
    'Não consegui conferir todos os arquivos do jogo. Ele continua guardado neste aparelho. Abra o Estúdio de novo para conferir.',
  unsupported: 'Este navegador não consegue guardar na conta.',
  // Virada, lote V6: a pausa da virada (503 `CREATION_SOURCE_MIGRATING`). Curto e calmo: o trabalho
  // está guardado neste aparelho e vai para a conta sozinho.
  migrating:
    'Estamos organizando as criações. Seu trabalho está guardado neste aparelho e vai para a conta daqui a pouco.',
  // Revisão do C3: o perfil que a família assumiu da escola ainda não guarda as ferramentas livres
  // na conta (o armazenamento dele é o novo, e o gravador das ferramentas livres não está ligado).
  schoolProfile:
    'Com o perfil que veio da escola, este trabalho ainda não fica guardado na conta. Ele continua guardado neste aparelho.',
} as const

export function gzipSupported(): boolean {
  return typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined'
}

/** JSON → bytes gzip (o que sobe para o R2). */
export async function gzipText(text: string): Promise<Uint8Array> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** bytes gzip → texto (o que desce do R2). */
export async function gunzipToText(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const source = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const stream = new Blob([source as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
}

/** As partes exigem SHA-256 (`crypto.subtle`); sem ele, o adaptador sobe o item inteiro. */
export function hashSupported(): boolean {
  return (
    typeof crypto !== 'undefined' &&
    typeof crypto.subtle?.digest === 'function' &&
    typeof TextEncoder !== 'undefined'
  )
}

/**
 * As mensagens de rede dos navegadores (Chrome "Failed to fetch", Firefox "NetworkError
 * when attempting to fetch resource.", Safari "Load failed" / "The network connection was
 * lost." / "The Internet connection appears to be offline."). Sem um `/network/` solto:
 * um bug com "network" no texto viraria "sem internet" e retentaria sem teto.
 */
const NETWORK_MESSAGE =
  /failed to fetch|networkerror|network request failed|load failed|network connection was lost|internet connection appears to be offline/i

/**
 * "Sem internet" de verdade: o navegador diz que está offline, ou o `fetch` nem chegou
 * ao servidor (a mensagem do TypeError é a de rede). Um TypeError qualquer (bug no
 * produtor, `undefined.x`) NÃO é rede — senão o selo diria "sem internet" com internet.
 */
export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  return error instanceof TypeError && NETWORK_MESSAGE.test(error.message)
}

/** Traduz o erro em recado de criança (o selo nunca mostra a mensagem crua do servidor). */
export function messageForError(error: unknown): string {
  const err = error as CloudError
  if (err?.code === 'CREATION_QUOTA_EXCEEDED') {
    return /grande demais/i.test(err.message) ? CLOUD_MESSAGES.tooBig : CLOUD_MESSAGES.quota
  }
  if (err?.code === 'VIEWER_MISMATCH') return CLOUD_MESSAGES.viewer
  if (err?.code === 'CREATION_STALE_BASE') return CLOUD_MESSAGES.staleFailed
  if (err?.code === 'CREATION_CLIENT_OUTDATED') return CLOUD_MESSAGES.clientOutdated
  if (err?.code === 'CREATION_REOPEN_REQUIRED') return CLOUD_MESSAGES.reopenRequired
  if (err?.code === 'STUDIO_SEALED_CONTENT_INVALID') return CLOUD_MESSAGES.invalidStudio
  if (err?.code === 'CREATION_PROFILE_SCHOOL_ORIGIN') return CLOUD_MESSAGES.schoolProfile
  // O PUT no R2 falhou (URL vencida numa conexão lenta, relógio…): não é "sem posse".
  if (err?.code === 'STORAGE_PUT_FAILED') return CLOUD_MESSAGES.generic
  if (err?.status === 403) return CLOUD_MESSAGES.forbidden
  if (err?.status !== undefined && err.status >= 500) return CLOUD_MESSAGES.server
  return CLOUD_MESSAGES.generic
}

/** `Retry-After` em segundos ou data HTTP → ms (undefined quando ausente/inválido). */
export function parseRetryAfterMs(header: string | null, now = Date.now()): number | undefined {
  if (!header) return undefined
  const seconds = Number(header)
  if (Number.isFinite(seconds) && seconds >= 0) return Math.round(seconds * 1000)
  const at = Date.parse(header)
  return Number.isFinite(at) ? Math.max(0, at - now) : undefined
}

async function readError(response: Response): Promise<CloudError> {
  const body = (await response.json().catch(() => null)) as {
    error?: { code?: string; message?: string }
    details?: { hashes?: unknown; currentRevision?: unknown; creationSource?: unknown }
  } | null
  const err = new Error(body?.error?.message ?? `HTTP ${response.status}`) as CloudError
  err.status = response.status
  err.code = body?.error?.code
  const retryAfter = parseRetryAfterMs(response.headers.get('retry-after'))
  if (retryAfter !== undefined) err.retryAfterMs = retryAfter
  const hashes = body?.details?.hashes
  if (Array.isArray(hashes)) {
    err.details = { hashes: hashes.filter((h): h is string => typeof h === 'string') }
  }
  const currentRevision = body?.details?.currentRevision
  if (typeof currentRevision === 'number' && Number.isFinite(currentRevision)) {
    err.details = { ...err.details, currentRevision }
  }
  const creationSource = body?.details?.creationSource
  if (creationSource === 'canonical_subject' || creationSource === 'legacy') {
    err.details = { ...err.details, creationSource }
  }
  return err
}

interface RawCloudSummary {
  formatVersion?: number
  itemId: string
  name?: string
  kind?: string
  itemUpdatedAt?: string
  revision: number
  bytes?: number
  thumb?: string | null
  syncedAt?: string
  deletedAt?: string | null
  contentFingerprint?: string | null
}

interface CloudListPage {
  items: RawCloudSummary[]
  nextCursor?: string | null
  /** Virada, lote V6: a fonte do sujeito, só fora do `legacy` (a lista V1). */
  creationSource?: unknown
}

function toSummary(raw: RawCloudSummary): CloudCreationSummary {
  const deletedAt = raw.deletedAt ? Date.parse(raw.deletedAt) : undefined
  const summary: CloudCreationSummary = {
    itemId: raw.itemId,
    name: raw.name ?? raw.itemId,
    kind: raw.kind ?? 'deleted',
    itemUpdatedAt: raw.itemUpdatedAt ? Date.parse(raw.itemUpdatedAt) : (deletedAt ?? 0),
    revision: raw.revision,
    bytes: raw.bytes ?? 0,
    thumb: raw.thumb ?? null,
    syncedAt: raw.syncedAt ? Date.parse(raw.syncedAt) : (deletedAt ?? 0),
  }
  if (deletedAt !== undefined) summary.deletedAt = deletedAt
  if (raw.formatVersion !== undefined) summary.formatVersion = raw.formatVersion
  if (raw.contentFingerprint) summary.contentFingerprint = raw.contentFingerprint
  return summary
}

/**
 * Virada, lote V6: o FIO de uma nuvem, os endereços e os corpos de cada operação. A fila, o estado,
 * a base vencida, a lista por páginas e a descida são os mesmos nos dois fios. O fio V1 é o de
 * sempre, byte a byte; o canônico mora em `canonical-creations-cloud.ts`.
 */
export interface CreationsWire {
  readonly source: 'legacy' | 'canonical'
  /** A base das rotas da ferramenta (`/api/creations/<ferramenta>` no V1). */
  readonly base: string
  /** O fim do endereço da reserva, da confirmação e da baixa de um item. */
  readonly suffix: Readonly<{ upload: string; commit: string; download: string }>
  /** O corpo do DELETE de um item. */
  removeBody(input: {
    baseRevision: number
    maxFormatVersion?: number
    paletteWrite?: { protocol: string; baseGeneration: string | null }
  }): Record<string, unknown>
  /**
   * O envio de um documento único fora do Estúdio e da paleta (o envio numerado no canônico).
   * Ausente = a reserva e a confirmação de sempre.
   */
  uploadDocument?(
    io: CreationsWireIo,
    meta: CreationMeta,
    json: string,
  ): Promise<{ revision: number }>
  /** Onde a fila causal do Pinta fala. */
  readonly pintaCausalEndpoint: string
}

/** O que o fio usa da fila para enviar um documento (o mesmo `fetch`, a mesma prova da página). */
export interface CreationsWireIo {
  readonly tool: CreationTool
  api<T>(path: string, init?: RequestInit): Promise<T>
  putBlob(
    url: string,
    method: string,
    headers: Record<string, string>,
    bytes: Uint8Array,
  ): Promise<void>
  now(): number
}

/** O fio V1 de sempre (o padrão de `createCreationsCloud`). */
export function v1CreationsWire(tool: CreationTool): CreationsWire {
  return {
    source: 'legacy',
    base: `/api/creations/${tool}`,
    suffix: { upload: '/upload', commit: '/commit', download: '/download' },
    removeBody: ({ baseRevision, maxFormatVersion, paletteWrite }) => ({
      baseRevision,
      ...(paletteWrite ? { paletteWrite } : {}),
      ...(maxFormatVersion !== undefined ? { maxFormatVersion } : {}),
    }),
    pintaCausalEndpoint: '/api/pinta/causal',
  }
}

/** Virada, lote V6: os dois fios de uma nuvem que segue a fonte que o servidor indica. */
export interface CreationsWires {
  readonly legacy: CreationsWire
  readonly canonical: CreationsWire
  readonly initial: 'legacy' | 'canonical'
}

export function createCreationsCloud(options: {
  tool: CreationTool
  /** Highest native format the editor can read when deleting. Absent = legacy 1. */
  maxFormatVersion?: number
  /** Perfil dono da fila: vai em `x-sz-viewer` (o BFF confere com a sessão). */
  viewerId?: string
  /** Documentary subject selection; server ownership remains mandatory on every operation. */
  selectedProfileId?: string
  audience?: 'adult' | 'kids'
  pintaCausalEnabled?: boolean
  pintaPaletteWriteEnabled?: boolean
  studioSealedReader?: boolean
  studioSealedWriter?: boolean
  /** Negotiated only on the authenticated causal endpoints. */
  pintaCausalReader?: number
  /** Injetável (testes). Default: o `fetch` global. */
  fetch?: FetchLike
  /**
   * Debounce entre a mudança e a subida (default 2 s — em cima do autosave já debounced).
   * O Estúdio usa mais (o projeto inteiro sobe a cada folga; vários MB).
   */
  idleMs?: number
  /** Relógio injetável (testes). */
  now?: () => number
  /** Agendador injetável (testes: sem esperar de verdade). Recebe um sinal para acordar antes. */
  wait?: (ms: number, wake: Promise<void>) => Promise<void>
  /**
   * Virada, lote V6 (só pela fábrica `creationsCloudFor`): os dois fios e o de partida. Com eles a
   * nuvem segue a fonte que o servidor indica (`creationSource` na lista e na baixa V1, e a recusa
   * `CREATION_REOPEN_REQUIRED` com `details.creationSource`). Sem eles, o fio V1 de sempre, que
   * ignora essas indicações.
   */
  wires?: CreationsWires
  /** Virada, lote V6: o servidor disse que a fonte está em pausa (o selo começa em "migrando"). */
  migrating?: boolean
  /**
   * Virada, lote V6: avisa quem montou a nuvem quando uma recusa diz onde as criações moram (o
   * rascunho da aula na pausa passa ao transporte canônico da aula, que é outro).
   */
  onCreationSource?: (source: 'canonical_subject' | 'legacy') => void
}): PagedCreationsCloud {
  const tool = options.tool
  const optionsViewerId = options.viewerId
  const optionsAudience = options.audience ?? 'kids'
  const selectedFreeSubject = options.selectedProfileId !== undefined && !tool.startsWith('lesson-')
  if (
    options.selectedProfileId !== undefined &&
    (optionsAudience !== 'adult' ||
      !optionsViewerId ||
      (selectedFreeSubject && options.wires?.initial !== 'canonical'))
  )
    throw new TypeError(
      'O histórico do titular exige sessão adulta e transporte próprio do sujeito.',
    )
  const physicalViewerId =
      options.selectedProfileId === undefined
        ? optionsViewerId
        : IdentityUuidSchema.parse(options.selectedProfileId),
    physicalAudience = options.selectedProfileId === undefined ? optionsAudience : 'kids'
  const maxFormatVersion = options.maxFormatVersion
  const doFetch: FetchLike = options.fetch ?? ((input, init) => fetch(input, init))
  const idleMs = options.idleMs ?? IDLE_MS
  const now = options.now ?? (() => Date.now())
  const wait =
    options.wait ??
    ((ms: number, wake: Promise<void>) =>
      new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, ms)
        void wake.then(() => {
          clearTimeout(timer)
          resolve()
        })
      }))
  const supported = gzipSupported()
  const paletteWriter =
    tool === 'pinta' && !!options.viewerId && options.pintaPaletteWriteEnabled === true
  const studioReader =
    tool === 'studio' && options.studioSealedReader && hashSupported()
      ? STUDIO_SEALED_STORAGE_READER
      : undefined
  const wires = options.wires
  // O fio de agora: o V1 de sempre, ou o que a fábrica escolheu (e a fonte indicada troca).
  let wire: CreationsWire = wires
    ? wires.initial === 'canonical'
      ? wires.canonical
      : wires.legacy
    : v1CreationsWire(tool)
  /** Passa ao fio indicado. `false` = nada muda (sem os dois fios, ou já nele). */
  function switchWire(source: 'legacy' | 'canonical'): boolean {
    // Owned free creations have no legacy account facade. Retain the server refusal instead of
    // retrying under the authenticated account's independent V1 storage.
    if (selectedFreeSubject && source === 'legacy') return false
    if (!wires || wire.source === source) return false
    wire = wires[source]
    return true
  }
  const viewerHeaders: Record<string, string> = options.viewerId
    ? { 'x-sz-viewer': options.viewerId }
    : {}

  type Job =
    | {
        kind: 'upload'
        produce: SnapshotProducer
        onUploaded?: UploadedListener
        onStale?: StaleListener
        failures: number
      }
    | {
        kind: 'remove'
        baseRevision: number
        onRemoved?: RemovedListener
        onStale?: StaleListener
        failures: number
      }
  const pending = new Map<string, Job>()
  let pintaPending = new Set<string>()
  let pintaQueueStatus: Pick<CloudSyncState, 'status' | 'lastError'> = {
    status: 'idle',
    lastError: null,
  }
  const conflicts = new Set<{ itemId: string; done: Promise<void> }>()
  /** A última falha de cada item, até ele voltar à fila: o `confirm` rejeita com ela. */
  const failedItems = new Map<string, { message: string; code?: string }>()
  /** Os itens que entraram na fila nesta página (antes disso o selo do item não diz nada). */
  const seen = new Set<string>()
  const itemListeners = new Set<() => void>()
  const notifyItems = (): void => {
    for (const listener of itemListeners) listener()
  }
  /** Acorda quem espera um item (`confirm`) a cada passo da fila, sem esperar a fila inteira. */
  let progress = deferred()
  const signalProgress = (): void => {
    const current = progress
    progress = deferred()
    current.resolve()
    notifyItems()
  }
  const listeners = new Set<(state: CloudSyncState) => void>()
  let state: CloudSyncState = {
    status: supported ? 'idle' : 'unsupported',
    pending: 0,
    lastSavedAt: null,
    lastError: supported ? null : CLOUD_MESSAGES.unsupported,
    ...(supported && options.migrating ? { migrating: true as const } : {}),
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  /** Quando o timer vai disparar (relógio do `now`): um prazo mais cedo troca o timer, um mais tarde não. */
  let dueAt = Number.POSITIVE_INFINITY
  let running: Promise<void> | null = null
  let retryIndex = 0
  /** Espera pedida por um 429 (`retry-after`); `null` = nenhuma pendente. */
  let retryAfterMs: number | null = null
  let disposed = false
  const abort = new AbortController()
  const causalSession =
    options.pintaCausalEnabled &&
    tool === 'pinta' &&
    supported &&
    hashSupported() &&
    options.viewerId &&
    options.audience
      ? new AbortController()
      : null
  const pintaCausal =
    causalSession && options.viewerId && options.audience
      ? createPintaCausalCloud({
          viewerId: options.viewerId,
          audience: options.audience,
          reader: options.pintaCausalReader ?? maxFormatVersion ?? 1,
          signal: causalSession.signal,
          fetch: doFetch,
          // Virada, lote V6: a fila causal fala no fio de agora, e a fonte indicada troca o fio.
          endpoint: () => wire.pintaCausalEndpoint,
          ...(wires ? { onSource: (source: 'legacy' | 'canonical') => switchWire(source) } : {}),
        })
      : undefined
  const studioWriter =
    tool === 'studio' &&
    options.studioSealedWriter &&
    physicalViewerId &&
    supported &&
    hashSupported()
      ? createStudioSealedCloud({
          viewerId: physicalViewerId,
          api: api<unknown>,
          put: putBlob,
          gzip: gzipText,
        })
      : undefined
  // "Acorda" a espera do backoff (rede voltou / flush): promessa trocada a cada espera.
  // `wakeRequested` guarda um acordar que chegou ANTES de a fila começar a esperar (no
  // meio de um passo) — senão ele se perdia e a fila dormia o backoff inteiro.
  let wake: { promise: Promise<void>; resolve: () => void } = deferred()
  let wakeRequested = false

  function deferred(): { promise: Promise<void>; resolve: () => void } {
    let resolve: () => void = () => {}
    const promise = new Promise<void>((r) => {
      resolve = r
    })
    return { promise, resolve }
  }

  function wakeUp(): void {
    wakeRequested = true
    wake.resolve()
  }

  function setState(patch: Partial<CloudSyncState>): void {
    const next: CloudSyncState = {
      ...state,
      ...patch,
      ...(pintaPending.size ? pintaQueueStatus : {}),
      pending: pending.size + pintaPending.size,
    }
    // Só notifica quando algo VISÍVEL mudou: cada autosave chamava `schedule()` → `saving`
    // de novo → re-render do selo e, pior, o `aria-live` repetia o recado a cada ciclo.
    if (
      next.status === state.status &&
      next.pending === state.pending &&
      next.deviceOnly === state.deviceOnly &&
      next.lastError === state.lastError &&
      next.lastSavedAt === state.lastSavedAt &&
      next.migrating === state.migrating
    ) {
      return
    }
    state = next
    for (const listener of listeners) listener(state)
  }

  async function request(path: string, init?: RequestInit): Promise<Response> {
    const signal = init?.signal ? anySignal(abort.signal, init.signal) : abort.signal
    const response = await doFetch(`${wire.base}${path}`, {
      ...init,
      headers: { 'content-type': 'application/json', ...viewerHeaders, ...(init?.headers ?? {}) },
      credentials: 'same-origin',
      signal,
      // Reserva, commit e DELETE são pequenos (< 64 KB): `keepalive` deixa "apagar e fechar a
      // aba" e o `pagehide` chegarem ao servidor mesmo com a página indo embora (o PUT do blob
      // no R2 é grande demais para isso e fica fora).
      ...(init?.method === 'DELETE' ||
      path.endsWith(wire.suffix.commit) ||
      path.endsWith(wire.suffix.upload)
        ? { keepalive: true }
        : {}),
    })
    return response
  }

  async function api<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await request(path, init)
    if (!response.ok) throw await readError(response)
    return (await response.json()) as T
  }

  /**
   * Virada, lote V6: a fonte que uma leitura V1 indicou. `canonical_subject` passa ao fio canônico
   * (`true`: leia de novo por ele); `migrating` acende o selo da pausa; sem indicação, a pausa
   * acabou. Só a nuvem da fábrica (com os dois fios) segue a indicação.
   */
  function observeSource(indicated: unknown): boolean {
    if (indicated === 'canonical_subject') options.onCreationSource?.('canonical_subject')
    if (!wires) return false
    if (indicated === 'canonical_subject') return switchWire('canonical')
    markMigrating(indicated === 'migrating')
    return false
  }
  /**
   * Virada, lote V6 (revisão): uma leitura recusada com `CREATION_REOPEN_REQUIRED` que diz a fonte
   * também troca o fio (a volta ao V1 depois de uma desativação, e o V1 que já virou). `true`: leia
   * de novo pelo fio novo. Sem os dois fios, nada muda. Avisa quem montou a nuvem (o rascunho da
   * aula).
   */
  function followRefusal(error: unknown): boolean {
    const err = error as CloudError | null
    const hint = err?.details?.creationSource
    if (err?.status !== 409 || err.code !== 'CREATION_REOPEN_REQUIRED' || !hint) return false
    options.onCreationSource?.(hint)
    return switchWire(hint === 'canonical_subject' ? 'canonical' : 'legacy')
  }
  function markMigrating(on: boolean): void {
    if (on) {
      if (supported && !state.migrating) setState({ migrating: true })
    } else if (state.migrating) setState({ migrating: undefined })
  }

  async function list(options?: {
    signal?: AbortSignal
    pageTimeoutMs?: number
  }): Promise<CloudCreationSummary[]> {
    const items: CloudCreationSummary[] = []
    const seen = new Set<string>()
    let cursor: string | null = null
    for (let page = 0; page < 100; page += 1) {
      const body = await readPage({ ...options, cursor }, page)
      if (body.restarted) {
        items.length = 0
        seen.clear()
      }
      items.push(...body.items)
      const next = body.nextCursor
      if (!next) return items
      if (seen.has(next)) throw new Error('Cursor repetido na lista de criações')
      seen.add(next)
      cursor = next
    }
    throw new Error('A lista de criações excedeu o limite de páginas')
  }

  async function readPage(
    options?: {
      cursor?: string | null
      limit?: number
      signal?: AbortSignal
      pageTimeoutMs?: number
    },
    page = 0,
  ) {
    let cursor = options?.cursor ?? null
    const limit = options?.limit
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 500))
      throw new TypeError('Tamanho de página inválido.')
    if (cursor !== null && (!cursor.length || cursor.length > 512))
      throw new TypeError('Cursor inválido.')
    let restarted = false
    const visited = new Set<CreationsWire['source']>()
    while (!visited.has(wire.source)) {
      visited.add(wire.source)
      const query = [
        ...(cursor ? [`cursor=${encodeURIComponent(cursor)}`] : []),
        ...(limit === undefined ? [] : [`limit=${limit}`]),
      ].join('&')
      const path = query ? `?${query}` : ''
      let body: CloudListPage
      try {
        body = await listPage(path, page, options)
      } catch (error) {
        if (!followRefusal(error)) throw error
        cursor = null
        restarted = true
        continue
      }
      if (observeSource(body.creationSource)) {
        cursor = null
        restarted = true
        continue
      }
      return {
        items: body.items.map(toSummary),
        nextCursor: body.nextCursor ?? null,
        restarted,
      }
    }
    throw new Error('A fonte das criações mudou durante a leitura. Abra o acervo novamente.')
  }

  /**
   * UMA página da lista, com o prazo POR PÁGINA (`pageTimeoutMs`): o relógio nasce a cada página,
   * então uma lista de 300 jogos com miniatura numa rede lenta desce inteira; só a página que não
   * chega no prazo aborta, e aí a chamada lança `CloudListTimeoutError` (o sinal de fora, quando
   * é ele que aborta, segue lançando o `AbortError` de sempre).
   */
  async function listPage(
    path: string,
    page: number,
    options?: { signal?: AbortSignal; pageTimeoutMs?: number },
  ): Promise<CloudListPage> {
    if (options?.pageTimeoutMs === undefined)
      return api<CloudListPage>(path, { signal: options?.signal })
    const pageAbort = new AbortController()
    const timer = setTimeout(() => pageAbort.abort(), options.pageTimeoutMs)
    try {
      return await api<CloudListPage>(path, {
        signal: options.signal ? anySignal(options.signal, pageAbort.signal) : pageAbort.signal,
      })
    } catch (error) {
      if (pageAbort.signal.aborted && !options.signal?.aborted) {
        throw new CloudListTimeoutError(page, options.pageTimeoutMs)
      }
      throw error
    } finally {
      clearTimeout(timer)
    }
  }

  interface UploadTicket {
    pintaLessonStorage?: unknown
    paletteWrite?: unknown
    inventoryFloor?: number
    maxReadFormatVersion?: number
    revision: number
    /** Old servers omit this and only confirm native format 1. */
    formatVersion?: number
    bytes: number
    uploadUrl: string
    method: 'PUT'
    headers: Record<string, string>
    /** As partes FALTANTES na nuvem (um PUT assinado para cada). */
    parts?: Array<{ hash: string; bytes: number; uploadUrl: string }>
  }

  /** PUT direto no R2: sem cookies (é outra origem) e com o Content-Type assinado. */
  async function putBlob(
    url: string,
    method: string,
    headers: Record<string, string>,
    bytes: Uint8Array,
  ): Promise<void> {
    const put = await doFetch(url, {
      method,
      headers,
      body: bytes as BodyInit,
      signal: abort.signal,
    })
    if (put.ok) return
    // Código PRÓPRIO: um 403 do R2 (URL vencida numa conexão lenta) não é "sem posse", e uma
    // reserva nova traz URL nova — a fila tenta de novo algumas vezes.
    const err = new Error(`Falha ao enviar para o armazenamento (${put.status})`) as CloudError
    err.status = put.status
    err.code = 'STORAGE_PUT_FAILED'
    throw err
  }

  async function confirmPalette(
    base: PintaPaletteHead,
    revision: number,
    capability: PintaPaletteUploadCapability,
    signal?: AbortSignal,
  ) {
    const expected = PintaPaletteHeadSchema.parse(base)
    const ticket = PintaPaletteUploadCapabilitySchema.parse(capability)
    if (
      ticket.baseGeneration !== expected.generation ||
      !Number.isSafeInteger(revision) ||
      revision <= expected.revision
    )
      throw Error('A base do recibo de paletas mudou.')
    const receipt = await api<{
      item?: RawCloudSummary
      paletteHead?: unknown
      paletteWrite?: unknown
    }>(`/${PINTA_PALETTE_LIBRARY_ITEM_ID}${wire.suffix.commit}`, {
      method: 'POST',
      signal,
      body: JSON.stringify({
        revision,
        paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, nonce: ticket.nonce },
      }),
    })
    const paletteHead = PintaPaletteHeadSchema.parse(receipt.paletteHead)
    const confirmation = PintaPaletteCommitCapabilitySchema.parse(receipt.paletteWrite)
    if (
      confirmation.nonce !== ticket.nonce ||
      (expected.adopted
        ? paletteHead.generation !== expected.generation
        : paletteHead.generation === expected.generation) ||
      !paletteHead.exists ||
      !paletteHead.adopted ||
      paletteHead.revision !== revision ||
      receipt.item?.itemId !== PINTA_PALETTE_LIBRARY_ITEM_ID ||
      receipt.item.kind !== PINTA_PALETTE_LIBRARY_KIND ||
      receipt.item.revision !== revision
    )
      throw Error('A nuvem não confirmou a biblioteca de paletas enviada.')
    return { revision, paletteHead }
  }

  /**
   * Virada, lote V6: a recusa de reabrir que diz de onde veio passa ao fio indicado e repete a
   * operação uma vez, sem perder o trabalho. A mesma recusa sem a indicação segue como sempre.
   */
  async function following<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation()
    } catch (error) {
      const err = error as CloudError | null
      const hint = err?.details?.creationSource
      if (
        err?.status === 409 &&
        err.code === 'CREATION_REOPEN_REQUIRED' &&
        hint &&
        switchWire(hint === 'canonical_subject' ? 'canonical' : 'legacy')
      )
        return operation()
      throw error
    }
  }

  function upload(
    meta: CreationMeta,
    json: string,
    parts: CloudPart[] = [],
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }> {
    return wires
      ? following(() => uploadOnWire(meta, json, parts))
      : uploadOnWire(meta, json, parts)
  }

  async function uploadOnWire(
    meta: CreationMeta,
    json: string,
    parts: CloudPart[] = [],
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }> {
    if (!supported) throw new Error(CLOUD_MESSAGES.unsupported)
    if (studioWriter) return studioWriter.upload(meta, json, parts)
    if (meta.paletteHead)
      meta = { ...meta, paletteHead: PintaPaletteHeadSchema.parse(meta.paletteHead) }
    const reservedPalette = tool === 'pinta' && meta.itemId === PINTA_PALETTE_LIBRARY_ITEM_ID
    if (
      (meta.paletteHead &&
        (!paletteWriter ||
          !reservedPalette ||
          meta.kind !== PINTA_PALETTE_LIBRARY_KIND ||
          meta.baseRevision !== meta.paletteHead.revision ||
          parts.length)) ||
      (paletteWriter && reservedPalette && !meta.paletteHead)
    )
      throw Error('Não consegui confirmar a revisão da biblioteca de paletas.')
    // Virada, lote V6: no fio canônico, o documento único (o Pinta sem a fila causal e o Molda) vai
    // pelo envio numerado; a paleta segue a reserva de sempre, no endereço canônico.
    if (wire.uploadDocument && !reservedPalette && !meta.paletteHead) {
      if (parts.length) {
        const err = new Error('O serviço ainda não aceita partes') as CloudError
        err.status = 503
        err.code = 'CLOUD_PARTS_UNSUPPORTED'
        throw err
      }
      return wire.uploadDocument({ tool, api, putBlob, now }, meta, json)
    }
    const bytes = await perfSpanAsync('kids:cloud:gzip', () => gzipText(json), {
      chars: json.length,
    })
    // Partes únicas por hash (o servidor recusa repetidas; o manifesto pode repetir à vontade).
    const byHash = new Map<string, CloudPart>()
    for (const part of parts) if (!byHash.has(part.hash)) byHash.set(part.hash, part)
    // Bytes gzip das partes que o servidor PEDIU (só essas são comprimidas): hash → bytes.
    const gzipped = new Map<string, Uint8Array>()
    const nativeLesson = tool === 'lesson-pinta' && meta.formatVersion === 8
    const requestedReader = nativeLesson
      ? 8
      : !meta.paletteHead &&
          tool === 'pinta' &&
          maxFormatVersion !== undefined &&
          maxFormatVersion >= PINTA_MIN_INVENTORY_FORMAT_VERSION &&
          (meta.formatVersion ?? 1) <= PINTA_INVENTORY_READER_VERSION
        ? Math.min(maxFormatVersion, PINTA_INVENTORY_READER_VERSION)
        : undefined
    const reserveBody = () =>
      JSON.stringify({
        name: meta.name,
        kind: meta.kind,
        itemUpdatedAt: new Date(meta.updatedAt).toISOString(),
        bytes: bytes.byteLength,
        thumb: meta.thumb ?? null,
        ...(meta.formatVersion !== undefined ? { formatVersion: meta.formatVersion } : {}),
        ...(requestedReader === undefined ? {} : { maxReadFormatVersion: requestedReader }),
        ...(meta.baseRevision !== undefined ? { baseRevision: meta.baseRevision } : {}),
        ...(meta.paletteHead
          ? {
              paletteWrite: {
                protocol: PINTA_PALETTE_WRITE_PROTOCOL,
                baseGeneration: meta.paletteHead.generation,
              },
            }
          : {}),
        ...(meta.fingerprint ? { fingerprint: meta.fingerprint } : {}),
        ...(byHash.size > 0
          ? {
              parts: [...byHash.keys()].map((hash) => {
                const sized = gzipped.get(hash)
                return sized ? { hash, bytes: sized.byteLength } : { hash }
              }),
            }
          : {}),
      })
    // A reserva: 1ª volta SEM bytes de parte nenhuma (o caso comum — "só o programa mudou" —
    // termina aqui: zero gzip de assets). Se a nuvem não tem alguma, responde 409
    // `CREATION_PARTS_NEED_BYTES` com os hashes: comprime SÓ essas e reserva de novo.
    let ticket: UploadTicket | null = null
    for (let round = 0; round < MAX_NEED_BYTES_ROUNDS && !ticket; round += 1) {
      try {
        ticket = await perfSpanAsync('kids:cloud:reserve', () =>
          api<UploadTicket>(`/${encodeURIComponent(meta.itemId)}${wire.suffix.upload}`, {
            method: 'POST',
            body: reserveBody(),
          }),
        )
      } catch (error) {
        const err = error as CloudError
        const needed = err.details?.hashes ?? []
        if (
          err.status !== 409 ||
          err.code !== 'CREATION_PARTS_NEED_BYTES' ||
          needed.length === 0 ||
          round === MAX_NEED_BYTES_ROUNDS - 1
        ) {
          throw error
        }
        await perfSpanAsync(
          'kids:cloud:gzip-parts',
          async () => {
            for (const hash of needed) {
              const part = byHash.get(hash)
              if (!part) throw error
              if (!gzipped.has(hash)) gzipped.set(hash, await gzipText(await part.text()))
            }
          },
          { parts: needed.length },
        )
      }
    }
    if (!ticket) throw new Error('Reserva sem resposta')
    const confirmedFormat = ticket.formatVersion === undefined ? 1 : ticket.formatVersion
    if (
      !pintaInventoryFloorConfirmed(
        tool,
        meta.kind,
        meta.formatVersion ?? 1,
        ticket.inventoryFloor,
        requestedReader,
      ) ||
      confirmedFormat !== (meta.formatVersion ?? 1) ||
      (nativeLesson && ticket.pintaLessonStorage !== PINTA_LESSON_STORAGE_PROTOCOL) ||
      (requestedReader !== undefined && ticket.maxReadFormatVersion !== requestedReader)
    ) {
      // A legacy BFF can drop the field even with an updated Members service.
      // Never upload parts/manifest or advance marks on an unconfirmed format.
      const err = new Error('A nuvem não confirmou o formato solicitado') as CloudError
      err.status = 503
      err.code = 'CLOUD_FORMAT_UNSUPPORTED'
      throw err
    }
    if (byHash.size > 0 && !Array.isArray(ticket.parts)) {
      // O serviço do outro lado ainda não fala "partes" (janela de deploy/rollback): sem a
      // lista do que falta, subir só o manifesto gravaria na conta um jogo sem os desenhos.
      // Erro RETENTÁVEL (o item volta no próximo autosave), nunca um commit cego.
      const err = new Error('O serviço ainda não aceita partes') as CloudError
      err.status = 503
      err.code = 'CLOUD_PARTS_UNSUPPORTED'
      throw err
    }
    const paletteCapability = meta.paletteHead
      ? PintaPaletteUploadCapabilitySchema.parse(ticket.paletteWrite)
      : null
    if (
      paletteCapability &&
      (paletteCapability.baseGeneration !== meta.paletteHead!.generation ||
        Date.parse(paletteCapability.expiresAt) <= now() ||
        new Headers(ticket.headers).get('if-none-match') !== '*' ||
        ticket.method !== 'PUT' ||
        !Number.isSafeInteger(ticket.revision) ||
        ticket.revision <= (meta.baseRevision ?? 0) ||
        ticket.bytes !== bytes.byteLength ||
        ticket.parts?.length)
    )
      throw Error('A nuvem não confirmou a reserva da biblioteca de paletas.')
    if (
      paletteCapability &&
      meta.preparePalette &&
      !(await meta.preparePalette(ticket.revision, paletteCapability))
    )
      throw Error('A preparação de paletas mudou em outra aba.')
    if (paletteCapability && Date.parse(paletteCapability.expiresAt) <= now())
      throw Error('A reserva da biblioteca de paletas expirou antes do envio.')
    const reserved = ticket
    // As partes faltantes (em paralelo limitado) e depois o manifesto. A reserva só assina
    // partes cujos bytes foram declarados, e esses estão em `gzipped`.
    const missing = reserved.parts ?? []
    await perfSpanAsync(
      'kids:cloud:put',
      async () => {
        let cursor = 0
        const worker = async () => {
          while (cursor < missing.length) {
            const part = missing[cursor] as NonNullable<UploadTicket['parts']>[number]
            cursor += 1
            const body = gzipped.get(part.hash)
            if (!body) {
              const err = new Error('Parte pedida sem bytes locais') as CloudError
              err.code = 'CREATION_PART_MISSING'
              err.status = 409
              throw err
            }
            await putBlob(part.uploadUrl, reserved.method, reserved.headers, body)
          }
        }
        await Promise.all(
          Array.from({ length: Math.min(PART_PUT_CONCURRENCY, missing.length) }, worker),
        )
        await putBlob(reserved.uploadUrl, reserved.method, reserved.headers, bytes)
      },
      {
        bytes: bytes.byteLength + missing.reduce((sum, part) => sum + part.bytes, 0),
        parts: missing.length,
      },
    )
    // Só a revisão (+ as partes que subiram): bytes e metadados são os da reserva.
    if (paletteCapability && meta.paletteHead)
      return perfSpanAsync('kids:cloud:commit', () =>
        confirmPalette(meta.paletteHead!, reserved.revision, paletteCapability),
      )
    const committed = await perfSpanAsync('kids:cloud:commit', () =>
      api<{
        item?: {
          tool?: unknown
          itemId?: unknown
          revision?: unknown
          formatVersion?: unknown
          contentFingerprint?: unknown
          bytes?: unknown
        }
      }>(`/${encodeURIComponent(meta.itemId)}${wire.suffix.commit}`, {
        method: 'POST',
        body: JSON.stringify({
          revision: reserved.revision,
          ...(nativeLesson ? { pintaLessonWrite: PINTA_LESSON_STORAGE_PROTOCOL } : {}),
          ...(missing.length ? { uploadedParts: missing.map((part) => part.hash) } : {}),
        }),
      }),
    )
    if (
      nativeLesson &&
      (committed?.item?.tool !== 'lesson-pinta' ||
        committed.item.itemId !== meta.itemId ||
        committed.item.revision !== reserved.revision ||
        committed.item.formatVersion !== 8 ||
        committed.item.contentFingerprint !== meta.fingerprint ||
        committed.item.bytes !== bytes.byteLength)
    ) {
      const error = new Error(
        'Não consegui conferir a revisão do desenho guardada na conta.',
      ) as CloudError
      error.status = 503
      error.code = 'PINTA_LESSON_RECEIPT_INVALID'
      throw error
    }
    return { revision: reserved.revision }
  }

  async function getBlobText(url: string, signal: AbortSignal): Promise<string> {
    const response = await doFetch(url, { method: 'GET', signal })
    if (!response.ok) {
      const err = new Error(`Falha ao baixar do armazenamento (${response.status})`) as CloudError
      err.status = response.status
      throw err
    }
    return gunzipToText(await response.arrayBuffer())
  }

  interface DownloadTicket {
    pintaLessonStorage?: unknown
    downloadUrl: string
    revision: number
    bytes: number
    item: Parameters<typeof toSummary>[0]
    parts?: Array<{ hash: string; bytes: number; url: string }>
    /** ISO do relógio do servidor (BFF de 10/10/2026 em diante). */
    serverNow?: string
    studioSealReceipt?: unknown
    /** Virada, lote V6: a fonte do sujeito, só fora do `legacy` (a baixa V1). */
    creationSource?: unknown
  }

  async function fetchTicket(
    itemId: string,
    options?: { signal?: AbortSignal },
  ): Promise<DownloadTicket | null> {
    try {
      const query = studioReader ? `?studioReader=${studioReader}` : ''
      const ticket = await api<DownloadTicket>(
        `/${encodeURIComponent(itemId)}${wire.suffix.download}${query}`,
        { signal: options?.signal },
      )
      // A baixa V1 disse que as criações moram no canônico: baixa de novo pelo fio canônico.
      if (observeSource(ticket?.creationSource)) return fetchTicket(itemId, options)
      return ticket
    } catch (error) {
      if ((error as CloudError).status === 404) return null
      if (followRefusal(error)) return fetchTicket(itemId, options)
      throw error
    }
  }

  async function peek(
    itemId: string,
    options?: { signal?: AbortSignal },
  ): Promise<CloudPeek | null> {
    if (!supported) return null
    const ticket = await fetchTicket(itemId, options)
    if (!ticket) return null
    const serverNow = ticket.serverNow ? Date.parse(ticket.serverNow) : Number.NaN
    return {
      summary: toSummary(ticket.item),
      ...(ticket.pintaLessonStorage === undefined
        ? {}
        : { pintaLessonStorage: ticket.pintaLessonStorage }),
      serverNow: Number.isFinite(serverNow) ? serverNow : now(),
      load: () => materialize(ticket, options, itemId),
    }
  }

  async function readPalette(options?: {
    signal?: AbortSignal
  }): Promise<{ head: PintaPaletteHead; download: CloudDownload | null }> {
    const response = await request(
      `/${PINTA_PALETTE_LIBRARY_ITEM_ID}${wire.suffix.download}?paletteWrite=${PINTA_PALETTE_WRITE_PROTOCOL}`,
      { signal: options?.signal, cache: 'no-store' },
    )
    if (!response.ok && response.status !== 404) {
      const error = await readError(response)
      if (followRefusal(error)) return readPalette(options)
      throw error
    }
    const ticket = (await response.json()) as DownloadTicket & { paletteHead?: unknown }
    const head = PintaPaletteHeadSchema.parse(ticket.paletteHead)
    if (response.status === 404 && !head.exists) return { head, download: null }
    if (
      response.status !== 200 ||
      !head.exists ||
      ticket.item?.itemId !== PINTA_PALETTE_LIBRARY_ITEM_ID ||
      ticket.item.kind !== PINTA_PALETTE_LIBRARY_KIND ||
      ticket.item.revision !== head.revision ||
      ticket.revision !== head.revision ||
      ticket.parts?.length
    )
      throw Error('Não consegui conferir a biblioteca de paletas da conta.')
    return { head, download: await materialize(ticket, options) }
  }

  async function download(
    itemId: string,
    options?: { signal?: AbortSignal },
  ): Promise<CloudDownload | null> {
    if (!supported) return null
    const ticket = await fetchTicket(itemId, options)
    return ticket ? materialize(ticket, options, itemId) : null
  }

  async function materialize(
    ticket: DownloadTicket,
    options?: { signal?: AbortSignal },
    expectedItemId?: string,
  ): Promise<CloudDownload> {
    const studioSealReceipt =
      ticket.studioSealReceipt === undefined
        ? undefined
        : StudioSealedReceiptSchema.safeParse(ticket.studioSealReceipt)
    if (
      studioSealReceipt &&
      (!studioSealReceipt.success ||
        !canReadStudioSealedStorage(studioReader, studioSealReceipt.data.requirements))
    ) {
      const error = new Error('Atualize o Estúdio para abrir esta revisão.') as CloudError
      error.code = 'STUDIO_STORAGE_PROTOCOL_REQUIRED'
      throw error
    }
    const signal = options?.signal ? anySignal(abort.signal, options.signal) : abort.signal
    const lessonFormat = ticket.item.formatVersion ?? 1
    if (
      tool === 'lesson-pinta' &&
      (!Number.isSafeInteger(lessonFormat) ||
        lessonFormat < 1 ||
        (lessonFormat > PINTA_MAX_READ_FORMAT_VERSION && lessonFormat !== 8))
    ) {
      const error = new Error('Atualize a página para abrir este desenho completo.') as CloudError
      error.code = 'CREATION_CLIENT_OUTDATED'
      throw error
    }
    let json: string
    if (tool === 'lesson-pinta' && lessonFormat === 8) {
      if (!physicalViewerId || !expectedItemId)
        throw Error('O perfil e o bloco do desenho não foram confirmados.')
      const { loadPintaLessonDraft } = await import('./pinta-lesson-document')
      const document = await loadPintaLessonDraft(
        ticket,
        { userId: physicalViewerId, blockId: expectedItemId, audience: physicalAudience },
        { signal, request: doFetch },
      )
      json = document.json
    } else json = await getBlobText(ticket.downloadUrl, signal)
    const partUrls = new Map((ticket.parts ?? []).map((part) => [part.hash, part]))
    return {
      json,
      summary: toSummary(ticket.item),
      parts: (ticket.parts ?? []).map(({ hash, bytes }) => ({ hash, bytes })),
      ...(studioSealReceipt?.success ? { studioSealReceipt: studioSealReceipt.data } : {}),
      fetchPart: async (hash: string) => {
        const part = partUrls.get(hash)
        if (!part) {
          // O manifesto aponta para uma parte que a revisão não tem: a descida recusa.
          const err = new Error('Parte não está na revisão') as CloudError
          err.code = 'CREATION_PART_MISSING'
          err.status = 404
          throw err
        }
        const text = await getBlobText(part.url, signal)
        if (hashSupported()) {
          const actual = await sha256Hex(text)
          if (actual !== hash) {
            const err = new Error('Parte não bate com o hash') as CloudError
            err.code = 'CREATION_PART_CORRUPT'
            throw err
          }
        }
        return text
      },
    }
  }

  function remove(
    itemId: string,
    baseRevision: number,
    requested?: PintaPaletteHead,
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }> {
    return wires
      ? following(() => removeOnWire(itemId, baseRevision, requested))
      : removeOnWire(itemId, baseRevision, requested)
  }

  async function removeOnWire(
    itemId: string,
    baseRevision: number,
    requested?: PintaPaletteHead,
  ): Promise<{ revision: number; paletteHead?: PintaPaletteHead }> {
    if (studioWriter) return studioWriter.remove(itemId, baseRevision)
    const isPalette = tool === 'pinta' && itemId === PINTA_PALETTE_LIBRARY_ITEM_ID
    const head = requested ? PintaPaletteHeadSchema.parse(requested) : null
    if (
      (head && (!paletteWriter || !isPalette || head.revision !== baseRevision)) ||
      (paletteWriter && isPalette && !head)
    )
      throw Error('A nuvem precisa confirmar a identidade da biblioteca antes da exclusão.')
    const result = await api<{ revision: number; paletteHead?: unknown }>(
      `/${encodeURIComponent(itemId)}`,
      {
        method: 'DELETE',
        body: JSON.stringify(
          wire.removeBody({
            baseRevision,
            ...(head
              ? {
                  paletteWrite: {
                    protocol: PINTA_PALETTE_WRITE_PROTOCOL,
                    baseGeneration: head.generation,
                  },
                }
              : {}),
            ...(maxFormatVersion !== undefined ? { maxFormatVersion } : {}),
          }),
        ),
      },
    )
    if (head) {
      const next = PintaPaletteHeadSchema.parse(result.paletteHead)
      if (
        result.revision !== 0 ||
        next.exists ||
        (head.adopted && !next.adopted) ||
        (head.exists && (!next.adopted || next.generation === head.generation)) ||
        (next.generation !== head.generation && !next.adopted)
      )
        throw Error('A nuvem não confirmou a exclusão da biblioteca.')
      return { revision: result.revision, paletteHead: next }
    }
    return { revision: result.revision }
  }

  /** Um passo da fila: pega o PRIMEIRO pendente, executa, remove se deu certo. */
  async function step(): Promise<'done' | 'retry' | 'empty'> {
    const next = pending.entries().next()
    if (next.done) return 'empty'
    const [itemId, job] = next.value
    // Quem vai tentar de novo passa para o fim: um item preso (429, rede, 5xx) não segura os
    // outros, e o `confirm` de outro bloco não vence o prazo esperando por ele.
    const retry = (): 'retry' => {
      if (pending.get(itemId) === job && pending.size > 1) {
        pending.delete(itemId)
        pending.set(itemId, job)
      }
      return 'retry'
    }
    // Só um acordar que chegue DURANTE este passo conta (um `flush` antigo não vale).
    wakeRequested = false
    try {
      if (job.kind === 'remove') {
        const result = await remove(itemId, job.baseRevision)
        job.onRemoved?.(result)
      } else {
        const snapshot = await perfSpanAsync('kids:cloud:produce', () => job.produce(), {
          itemId,
        })
        if (snapshot) {
          const meta: CreationMeta = {
            itemId,
            name: snapshot.meta?.name ?? itemId,
            kind: snapshot.meta?.kind ?? 'unknown',
            updatedAt: snapshot.meta?.updatedAt ?? now(),
            thumb: snapshot.meta?.thumb ?? null,
            ...(snapshot.meta?.formatVersion !== undefined
              ? { formatVersion: snapshot.meta.formatVersion }
              : {}),
            ...(snapshot.meta?.baseRevision !== undefined
              ? { baseRevision: snapshot.meta.baseRevision }
              : {}),
            ...(snapshot.meta?.paletteHead
              ? {
                  paletteHead: snapshot.meta.paletteHead,
                  preparePalette: snapshot.meta.preparePalette,
                }
              : {}),
            ...(snapshot.meta?.fingerprint ? { fingerprint: snapshot.meta.fingerprint } : {}),
          }
          const { revision, paletteHead } = await upload(meta, snapshot.json, snapshot.parts)
          // Um `enqueueRemove` do mesmo item chegou enquanto o upload voava? A lápide manda:
          // avançar a marca e limpá-la aqui faria o item apagado voltar da nuvem.
          const replacement = pending.get(itemId)
          if (replacement?.kind !== 'remove') {
            await job.onUploaded?.({
              itemId,
              updatedAt: meta.updatedAt,
              revision,
              ...(paletteHead ? { paletteHead } : {}),
            })
          } else {
            // A remoção chegou durante ESTE upload. A revisão recém-confirmada também é nossa:
            // avance a base da lápide para ela não parecer uma exclusão velha no servidor.
            replacement.baseRevision = revision
          }
        }
      }
      // Só sai da fila se NÃO foi substituído enquanto rodava (o produtor novo é o mais recente).
      if (pending.get(itemId) === job) pending.delete(itemId)
      retryIndex = 0
      setState({
        status: pending.size > 0 ? 'saving' : 'saved',
        lastSavedAt: now(),
        lastError: null,
        // Virada, lote V6: a conta aceitou de novo; a pausa acabou.
        ...(state.migrating ? { migrating: undefined } : {}),
      })
      return 'done'
    } catch (error) {
      const err = error as CloudError
      if (err?.name === 'AbortError' || disposed) return 'done'
      if (err?.status === 409 && err.details?.creationSource)
        options.onCreationSource?.(err.details.creationSource)
      // Base vencida (409): outro aparelho subiu este item depois. O item SAI da fila e o
      // adaptador resolve (guarda a versão da nuvem como cópia e sobe de novo com a base
      // certa) — repetir o mesmo envio só daria 409 de novo.
      if (
        err.status === 409 &&
        (err.code === 'CREATION_STALE_BASE' ||
          (paletteWriter &&
            itemId === PINTA_PALETTE_LIBRARY_ITEM_ID &&
            job.kind === 'upload' &&
            err.code === 'CREATION_REVISION_MISMATCH'))
      ) {
        // Um trabalho substituído não decide mais nada sobre o item. Em especial, o
        // `onStale` de um upload antigo não pode disputar com a lápide que chegou em voo.
        if (pending.get(itemId) !== job) return 'done'
        pending.delete(itemId)
        if (job.onStale) {
          setState({ status: 'saving', lastError: null })
          const onStale = job.onStale
          const currentRevision = err.details?.currentRevision
          const conflict = { itemId, done: Promise.resolve() }
          conflicts.add(conflict)
          conflict.done = Promise.resolve()
            .then(() => onStale({ itemId, currentRevision }))
            .then(() => {
              if (!disposed && pending.size === 0 && !running) setState({ status: 'saved' })
            })
            .catch((cause: unknown) => {
              // A versão da outra máquina é de um editor mais novo que o desta página: tentar de
              // novo aqui daria sempre o mesmo erro. O recado pede a página nova.
              const outdated =
                (cause as { code?: string } | null)?.code === 'CREATION_CLIENT_OUTDATED'
              const reopen =
                (cause as { code?: string } | null)?.code === 'CREATION_REOPEN_REQUIRED'
              const message = outdated
                ? CLOUD_MESSAGES.clientOutdated
                : reopen
                  ? CLOUD_MESSAGES.reopenRequired
                  : CLOUD_MESSAGES.staleFailed
              failedItems.set(itemId, {
                message,
                code: outdated
                  ? 'CREATION_CLIENT_OUTDATED'
                  : reopen
                    ? 'CREATION_REOPEN_REQUIRED'
                    : 'CREATION_STALE_BASE',
              })
              if (!disposed) setState({ status: 'error', lastError: message })
            })
            .finally(() => {
              conflicts.delete(conflict)
              signalProgress()
            })
        } else {
          failedItems.set(itemId, {
            message: CLOUD_MESSAGES.staleFailed,
            code: 'CREATION_STALE_BASE',
          })
          setState({ status: 'error', lastError: CLOUD_MESSAGES.staleFailed })
        }
        return 'done'
      }
      if (isNetworkError(error)) {
        setState({ status: 'offline', lastError: null })
        return retry()
      }
      // Virada, lote V1: a fonte das criações está pausada para a virada (503
      // `CREATION_SOURCE_MIGRATING`). Nada entrou na conta e o trabalho segue na fila deste
      // aparelho: sem contar tentativa e sem sair da fila, ele volta depois do `retry-after` (entre
      // 1 s e 5 min), quantas vezes a pausa pedir. O selo segue "guardando" (não é erro da criança).
      if (isCreationSourceMigratingError(err)) {
        retryAfterMs = Math.max(
          MIN_MIGRATING_RETRY_MS,
          Math.min(err.retryAfterMs ?? DEFAULT_MIGRATING_RETRY_MS, MAX_RETRY_AFTER_MS),
        )
        // Lote V6: o selo diz a pausa com calma (o trabalho está guardado neste aparelho).
        setState({ status: 'saving', lastError: null, migrating: true })
        return retry()
      }
      // 429 da borda (rate limit): TEMPORÁRIO — espera o `retry-after` (ou um padrão) e tenta
      // de novo; derrubar o item aqui era perder desenhos na primeira sincronia de uma galeria
      // grande. O selo continua "guardando" (não é erro da criança).
      if (err.status === 429) {
        job.failures += 1
        if (job.failures <= MAX_SERVER_RETRIES) {
          retryAfterMs = Math.min(err.retryAfterMs ?? DEFAULT_RETRY_AFTER_MS, MAX_RETRY_AFTER_MS)
          setState({ status: 'saving', lastError: null })
          return retry()
        }
      }
      // Revisão vencida no commit (409): outro navegador reservou depois — reservar de novo
      // resolve; mas com contador (dois aparelhos em pingue-pongue não prendem a fila).
      // Mesmo trato para o PUT que falhou (URL nova na próxima reserva) e para o 5xx.
      // Partes: o BFF/members não acharam no R2 uma parte que subiu (corrida com o GC, R2 com
      // soluço) ou a dança do "preciso dos bytes" não fechou — reservar de novo resolve.
      const retriable =
        (err.status === 409 && err.code === 'CREATION_REVISION_MISMATCH') ||
        (err.status === 409 && err.code === 'CREATION_PART_MISSING') ||
        (err.status === 409 && err.code === 'CREATION_PARTS_NEED_BYTES') ||
        err.code === 'STORAGE_PUT_FAILED' ||
        (err.status !== undefined && err.status >= 500)
      if (retriable) {
        // Servidor com soluço: tenta de novo algumas vezes, sem prender a fila para sempre. O
        // selo segue "guardando" enquanto há tentativa (um soluço que passa na segunda vez não
        // vira susto nem anúncio de erro); só ao desistir vira erro.
        job.failures += 1
        if (job.failures < MAX_SERVER_RETRIES) {
          setState({ status: 'saving', lastError: null })
          return retry()
        }
      }
      // 4xx de verdade (quota, sem posse, sessão de outro perfil), erro inesperado, ou 5xx
      // repetido: não fica em loop; o item sai da fila e o próximo autosave tenta de novo.
      if (pending.get(itemId) === job) {
        pending.delete(itemId)
        failedItems.set(itemId, {
          message: messageForError(error),
          ...(err?.code ? { code: err.code } : {}),
        })
      }
      setState({ status: 'error', lastError: messageForError(error) })
      return 'done'
    }
  }

  async function run(): Promise<void> {
    while (!disposed && pending.size > 0) {
      const outcome = await step()
      signalProgress()
      if (outcome === 'empty') break
      if (outcome === 'retry') {
        // 429: a espera é a que a borda pediu (não entra no backoff de rede, que um acordar
        // interrompe — a borda não muda de ideia porque a rede voltou).
        if (retryAfterMs !== null) {
          // Espera que NÃO acorda: um `flush`/`online`/`pagehide` no meio voltava a bater na
          // borda antes da hora e cada batida gastava uma das 3 tentativas.
          const delay = retryAfterMs
          retryAfterMs = null
          wake = deferred()
          await wait(delay, new Promise<void>(() => {}))
          wakeRequested = false
          continue
        }
        // Acordaram durante o passo (rede voltou / flush)? Tenta de novo já.
        if (wakeRequested) {
          wakeRequested = false
          continue
        }
        const delay = RETRY_STEPS_MS[Math.min(retryIndex, RETRY_STEPS_MS.length - 1)] ?? 0
        retryIndex += 1
        wake = deferred()
        await wait(delay, wake.promise)
        wakeRequested = false
        continue
      }
      // Compasso com muito pendente (primeira sincronia): não cruzar o rate limit da borda.
      if (outcome === 'done' && pending.size > PACE_THRESHOLD) {
        wake = deferred()
        await wait(PACE_MS, wake.promise)
        wakeRequested = false
      }
    }
  }

  function kick(): void {
    if (disposed || !supported) return
    if (running) return
    running = run().finally(() => {
      running = null
      // Chegou coisa nova enquanto a fila esvaziava? Volta.
      if (!disposed && pending.size > 0) kick()
    })
  }

  function schedule(delayMs: number): void {
    if (!supported) return
    if (state.status !== 'saving') setState({ status: 'saving' })
    // Só um prazo MAIS CEDO troca o timer: um upload enfileirado logo depois de um apagar
    // não pode empurrar o DELETE (prazo 0) para daqui a `idleMs`.
    const due = now() + delayMs
    if (timer && due >= dueAt) return
    if (timer) clearTimeout(timer)
    dueAt = due
    timer = setTimeout(() => {
      timer = null
      dueAt = Number.POSITIVE_INFINITY
      kick()
    }, delayMs)
  }

  function enqueueUpload(
    itemId: string,
    produce: SnapshotProducer,
    onUploaded?: UploadedListener,
    onStale?: StaleListener,
  ): void {
    failedItems.delete(itemId)
    seen.add(itemId)
    pending.set(itemId, { kind: 'upload', produce, onUploaded, onStale, failures: 0 })
    schedule(idleMs)
    notifyItems()
  }

  function enqueueRemove(
    itemId: string,
    baseRevision: number,
    onRemoved?: RemovedListener,
    onStale?: StaleListener,
  ): void {
    failedItems.delete(itemId)
    seen.add(itemId)
    pending.set(itemId, { kind: 'remove', baseRevision, onRemoved, onStale, failures: 0 })
    // Apagar não espera o debounce: a criança pode fechar a aba logo depois.
    schedule(0)
    notifyItems()
  }

  function getItemState(itemId: string): CloudItemState {
    if (!supported)
      return { status: 'unsupported', lastError: CLOUD_MESSAGES.unsupported, code: null }
    if (pintaPending.has(itemId)) return { ...pintaQueueStatus, code: null }
    const failure = failedItems.get(itemId)
    if (failure) return { status: 'error', lastError: failure.message, code: failure.code ?? null }
    const busy = pending.has(itemId) || [...conflicts].some((entry) => entry.itemId === itemId)
    if (busy)
      return {
        status: state.status === 'offline' ? 'offline' : 'saving',
        lastError: null,
        code: null,
      }
    return { status: seen.has(itemId) ? 'saved' : 'idle', lastError: null, code: null }
  }

  /** Roda já o que só esperava o debounce (sem acordar a espera de uma nova tentativa). */
  function skipDebounce(): void {
    if (!timer) return
    clearTimeout(timer)
    timer = null
    dueAt = Number.POSITIVE_INFINITY
    kick()
  }

  async function flush(options?: { timeoutMs?: number }): Promise<void> {
    if (timer) {
      clearTimeout(timer)
      timer = null
      dueAt = Number.POSITIVE_INFINITY
    }
    retryIndex = 0
    wakeUp()
    kick()
    if (!running) return
    const timeoutMs = options?.timeoutMs
    if (timeoutMs === undefined) {
      await running
      return
    }
    // Teto: sair do editor não fica preso na fila (que segue sozinha).
    await Promise.race([running, new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))])
  }

  async function confirm(itemId: string, options?: { timeoutMs?: number }): Promise<void> {
    if (!supported || disposed) throw new Error('Sincronização indisponível')
    let deadlineReached = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        deadlineReached = true
        reject(new Error('A versão ainda não foi guardada na conta'))
      }, options?.timeoutMs ?? 15_000)
    })
    // Pula o debounce UMA vez; as novas tentativas seguem o compasso da fila (acordar a cada
    // volta do laço viraria uma rajada de pedidos sem internet).
    void flush()
    try {
      while (!deadlineReached) {
        if (disposed) throw new Error('Sincronização encerrada')
        const failure = failedItems.get(itemId)
        if (failure)
          throw Object.assign(
            new Error(failure.message),
            failure.code ? { code: failure.code } : {},
          )
        const resolving = [...conflicts].filter((entry) => entry.itemId === itemId)
        if (!pending.has(itemId) && resolving.length === 0) return
        // O conflito resolvido enfileira a versão daqui de novo, com debounce: ela sobe já.
        skipDebounce()
        // Reavalia a cada passo da fila (o item pode ter saído enquanto outro item ainda espera)
        // e quando o conflito termina (ele pode enfileirar outra revisão).
        await Promise.race([progress.promise, ...resolving.map((entry) => entry.done), timeout])
      }
    } finally {
      clearTimeout(timer)
    }
  }

  // Sem esperar o debounce ao sair da página / trocar de aba; e a volta da rede acorda a fila.
  const onLeave = (): void => {
    if (pending.size > 0) void flush()
  }
  const onVisibility = (): void => {
    if (typeof document !== 'undefined' && document.hidden) onLeave()
  }
  const onOnline = (): void => {
    retryIndex = 0
    wakeUp()
    if (pending.size > 0) void flush()
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onLeave)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
  }

  return {
    tool,
    readPage,
    ...(paletteWriter ? { readPalette, confirmPalette } : {}),
    ...(pintaCausal
      ? {
          pintaCausal,
          reportPintaQueue(
            ids: readonly string[],
            status: 'saving' | 'offline' | 'error' | 'saved' | 'device-only',
            error?: string,
          ) {
            if (
              disposed ||
              (!ids.length && !pintaPending.size && !state.deviceOnly && status !== 'device-only')
            )
              return
            pintaPending = new Set(ids)
            pintaQueueStatus = {
              status: status === 'device-only' ? 'idle' : status,
              lastError: error ?? null,
            }
            for (const id of ids) seen.add(id)
            setState({
              ...pintaQueueStatus,
              deviceOnly: status === 'device-only' ? true : undefined,
              ...(status === 'saved' ? { lastSavedAt: now() } : {}),
            })
            signalProgress()
          },
        }
      : {}),
    supported,
    list,
    upload,
    peek,
    download,
    remove,
    enqueueUpload,
    enqueueRemove,
    flush,
    confirm,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getItemState,
    subscribeItems(listener) {
      itemListeners.add(listener)
      return () => {
        itemListeners.delete(listener)
      }
    },
    dispose(opts) {
      disposed = true
      causalSession?.abort()
      if (timer) clearTimeout(timer)
      dueAt = Number.POSITIVE_INFINITY
      wakeUp()
      if (opts?.abort) abort.abort()
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', onLeave)
        window.removeEventListener('online', onOnline)
        document.removeEventListener('visibilitychange', onVisibility)
      }
    },
  }
}
