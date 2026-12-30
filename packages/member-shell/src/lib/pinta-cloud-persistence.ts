/**
 * "Guardado na sua conta" para o PINTA: embrulha o `PintaPersistence` local (o
 * IndexedDB do perfil) num espelho que SOBE cada desenho depois que o autosave
 * confirma e DESCE o que falta na primeira carga da galeria. O pacote não muda:
 * a galeria e o editor já usam o MESMO `PintaPersistence` do contexto, então
 * embrulhar aqui alcança tudo (autosave, criar, renomear, duplicar, apagar,
 * importar, trazer uma foto).
 *
 * O que sobe: o `.pinta.json` de UM desenho (`assetToJson`, que PRESERVA id e
 * nome — o contrato do bloco de aula) com `{name, kind, updatedAt}`. O que
 * desce entra por `assetFromJson` + `sanitizePintaAsset` e é gravado no local
 * DIRETO (não pelo `galleryStore.importAssets`, que cria ids novos): o id é o
 * vínculo com a nuvem, e o `tilesetId` do mapa continua válido porque as peças
 * descem antes (`order`). A galeria exige nome ÚNICO (não há teto de quantidade —
 * decisão dela, 18/08): um nome já usado por OUTRO desenho local ganha sufixo (`nave-2`).
 *
 * Marcas de sincronia: avançam SÓ quando o commit confirma (`onUploaded`) ou quando
 * uma descida grava — e guardam a REVISÃO da nuvem, a `baseRevision` da próxima reserva.
 * Base vencida (outro aparelho subiu antes) → `onStale`: a versão da nuvem entra como
 * cópia ("<nome>-copia", id novo, sobe como desenho novo), a marca avança para a
 * revisão dela e o desenho daqui sobe de novo — os dois sobrevivem. Apagar grava uma
 * LÁPIDE local (o item não volta da nuvem só por estar lá; se o DELETE não chegou, é
 * reenviado na próxima carga).
 *
 * A reconciliação é single-flight: `listAllAssets` chamado duas vezes em voo (StrictMode,
 * remontagem rápida) usa a MESMA reconciliação — senão um conflito virava duas cópias
 * com o mesmo nome (o `takenNames` era por chamada).
 *
 * ⚠️ Descidas gravadas por aqui NÃO passam pelo `persistAssets` embrulhado (senão
 * o que acabou de descer subiria de novo).
 *
 * ⚠️⚠️ Formato mais novo que este código (`pintaCanReadFormatVersion`): o item NÃO desce, não
 * vira cópia e não é restaurado. Ler um desenho é passar pelo `sanitizePintaAsset`, que
 * reconstrói o registro e descarta o que não conhece; gravar esse resultado no aparelho e depois
 * subi-lo cortaria o desenho de verdade. São TRÊS os caminhos que baixam e leem (a reconciliação,
 * a base vencida na subida e o DELETE recusado) e os três param antes de ler. O item entra em
 * `getReadIssues` para a galeria pedir que a página seja atualizada.
 *
 * ⚠️⚠️ Registro local CORTADO por código mais antigo (18/11/2026, `PintaFormatMemory`): outra aba
 * deste aparelho, ainda com o Pinta antigo carregado, pode abrir um mapa do IndexedDB, reconstruir
 * o registro sem o que não conhece e salvar por cima com `updatedAt` novo. A subida DELA a nuvem
 * recusa, mas este código veria "local mudou" e subiria o registro cortado declarando a versão
 * atual. Por isso, ao lado da marca de sincronia, fica lembrado o carimbo `schema` que o desenho
 * tinha na última sincronia e qual gravação saiu DESTE código. Carimbo menor que o lembrado numa
 * gravação que não é nossa = corte: não sobe. A versão da nuvem volta no mesmo id e a daqui
 * fica como `-copia` (`resolveLostFormat`). Baixar o carimbo por aqui (a criança apagou o último
 * objeto com forma) é gravação nossa e sobe normalmente.
 *
 * Construtor (17/12/2026): no passo B (`CONSTRUTOR_FORMATO.grava`) o personagem e o cenário
 * vetoriais passam a declarar `PINTA_VECTOR_WRITE_FORMAT_VERSION` (`pintaWriteFormatVersion`), e
 * esta memória passa a valer para eles sozinha (`hasFormat`): o carimbo `PINTA_VECTOR_SCHEMA` (1)
 * marca camadas com nome ou versões, e uma cópia local que os perdeu numa aba antiga não sobe.
 * No passo A eles continuam declarando 1 e ficam fora da memória, como sempre.
 */

import {
  PINTA_MAX_READ_FORMAT_VERSION,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
  PINTA_PALETTE_LIBRARY_KIND,
  PINTA_PALETTE_LIBRARY_TOOL,
  PintaClientOutdatedError,
  pintaCanReadFormatVersion,
  pintaCanWriteNativeSchema,
  pintaWriteFormatVersion,
} from '@sistemazero/core/creations'
import type { PintaPaletteUploadCapability } from '@sistemazero/core/creations/pinta-palette-writer'
import type {
  LocalRegionAuthorSession,
  LocalRegionCausalBinding,
  PintaCausalLocalPort as NativeCausalPort,
  PintaEditorWriteContext,
  RegionGalleryIndex,
} from '@sistemazero/pinta'
import type {
  PaletteAccount,
  PaletteAccountSnapshot,
  PaletteLibrary,
  PintaAsset,
  PintaWorkshopAsset,
} from '@sistemazero/pinta/assets'
import {
  assetFromJson,
  assetToJson,
  inheritPintaLocalOrigin,
  isLegacyWorkshopAsset,
  observePintaReferences,
  PINTA_LIMITS,
  PINTA_MAX_SCHEMA,
  PintaLocalConflictError,
  pintaAssetSchema,
  pintaLocalRevisionOf,
  readAccountPaletteLibrary,
  sanitizePintaAsset,
} from '@sistemazero/pinta/assets'
import { conflictCopyName, uniqueCreationName } from './creation-names'
import {
  CLOUD_MESSAGES,
  type CloudCreationSummary,
  type CloudDownload,
  type CreationsCloud,
} from './creations-cloud'
import { createStoredSyncedMarks, reconcileCreations, type SyncedMarks } from './creations-sync'
import { perfSpanAsync } from './perf'
import {
  type PintaCausalRemapBase,
  type PintaQueuedSlots,
  type PintaRegionCausalPins,
  pintaPinBoundary,
  pintaRegionCausalReads,
  pintaRegionCausalUnit,
  preparePintaCausalRemap,
  preparePintaOfflineRemap,
  stagePintaCausalWrite,
} from './pinta-causal-authoring'
import {
  PINTA_CAUSAL_SOURCE_MIGRATING,
  PintaCausalRequestError,
  pintaCausalGzipHash,
} from './pinta-causal-cloud'
import { encodePintaObservedResources } from './pinta-causal-pins'
import {
  discoverPintaCausalSnapshot,
  PintaCausalRecoveryNeedsFilesError,
  readPintaCausalJson,
} from './pinta-causal-pull'
import { flushPintaCausalOutbox, freezePintaCausalPending } from './pinta-causal-queue'
import { pintaCausalRetryDelay } from './pinta-causal-retry'
import { syncPintaCausalAccount } from './pinta-causal-sync'
import { watchPintaGallery } from './pinta-gallery-watch'

/** O que o wrapper avisa ao pacote (espelho estrutural de `PintaPersistenceEvent`). */
export type PintaCloudPersistenceEvent =
  | { type: 'sync-start' }
  | { type: 'changed' }
  | { type: 'palette-library-changed' }
  | { type: 'sync-end' }
  | { type: 'recovered'; names: string[] }
  | { type: 'account-removal-returned'; names: string[] }
  | { type: 'account-recovered'; names: string[] }

/**
 * Um desenho guardado na conta num formato mais novo que o deste navegador. Ele fica intocado na
 * nuvem; a galeria mostra o aviso e o botão de atualizar a página (espelho estrutural de
 * `PintaReadIssue` do pacote).
 */
export interface PintaCloudReadIssue {
  id: string
  name: string
  status: 'unsupported'
  version: number
}

/**
 * O que fica lembrado por desenho, ao lado da marca de sincronia, para perceber um registro local
 * que perdeu recursos (ver o cabeçalho). Só existe para desenho que já sincronizou COM carimbo.
 */
type PintaCausalLocalPort = NativeCausalPort<PintaWorkshopAsset>

export interface PintaFormatMemoryEntry {
  /** Native revision whose bytes were actually synchronized; independent of wall clocks. */
  localRevision?: string
  /** O carimbo `schema` do desenho na última sincronia confirmada (subida ou descida). */
  schema: number
  /** Revisão confirmada à qual o floor pertence; não acompanha marcas de outra instância. */
  revision?: number
  /** Assinatura deste gravador: `writtenAt` antigo, sozinho, não autentica um documento. */
  signature?: { at: number; schema: number; revision: number; maxSchema: number; writerId: string }
  /** Campo legado mantido para leitores anteriores; sozinho não autentica a gravação. */
  writtenAt?: number
  /** Já foi visto cortado e ainda não foi resolvido: continua valendo mesmo se editarem por cima. */
  cut?: true
}

export interface PintaFormatMemory {
  get(id: string): PintaFormatMemoryEntry | undefined
  set(id: string, entry: PintaFormatMemoryEntry): void
  delete(id: string): void
}

/** Memória de formato só em memória (testes, storage indisponível). */
export function createMemoryPintaFormatMemory(): PintaFormatMemory {
  const entries = new Map<string, PintaFormatMemoryEntry>()
  return {
    get: (id) => entries.get(id),
    set: (id, entry) => {
      entries.set(id, entry)
    },
    delete: (id) => {
      entries.delete(id)
    },
  }
}

function isFormatMemoryEntry(value: unknown): value is PintaFormatMemoryEntry {
  if (!value || typeof value !== 'object') return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.schema === 'number' &&
    Number.isFinite(entry.schema) &&
    (entry.localRevision === undefined ||
      (typeof entry.localRevision === 'string' && entry.localRevision.length > 0)) &&
    (entry.revision === undefined ||
      (Number.isInteger(entry.revision) && Number(entry.revision) >= 0)) &&
    (entry.signature === undefined || isFormatSignature(entry.signature)) &&
    (entry.writtenAt === undefined || typeof entry.writtenAt === 'number') &&
    (entry.cut === undefined || entry.cut === true)
  )
}

function isFormatSignature(
  value: unknown,
): value is NonNullable<PintaFormatMemoryEntry['signature']> {
  if (!value || typeof value !== 'object') return false
  const signature = value as Record<string, unknown>
  return (
    typeof signature.at === 'number' &&
    Number.isFinite(signature.at) &&
    typeof signature.writerId === 'string' &&
    signature.writerId.length > 0 &&
    [signature.schema, signature.revision, signature.maxSchema].every(
      (n) => Number.isInteger(n) && Number(n) >= 0,
    )
  )
}

/**
 * Memória de formato em `localStorage`, por perfil. Lê do storage a cada consulta (o registro é
 * pequeno: só desenhos com carimbo) para enxergar o que outra aba gravou. Storage indisponível
 * ou cheio = fica só em memória. Após reiniciar sem essa memória, o espelho confere o remoto
 * antes da primeira subida de um desenho cuja revisão já era conhecida.
 */
export function createStoredPintaFormatMemory(storageKey: string): PintaFormatMemory {
  let store: Storage | null = null
  try {
    store = typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    store = null
  }
  let fallback = new Map<string, PintaFormatMemoryEntry>()
  const read = (): Map<string, PintaFormatMemoryEntry> => {
    if (!store) return fallback
    try {
      const raw = store.getItem(storageKey)
      const parsed: unknown = raw ? JSON.parse(raw) : {}
      const next = new Map<string, PintaFormatMemoryEntry>()
      if (parsed && typeof parsed === 'object')
        for (const [id, value] of Object.entries(parsed as Record<string, unknown>))
          if (isFormatMemoryEntry(value)) next.set(id, value)
      fallback = next
      return next
    } catch {
      return fallback
    }
  }
  const write = (entries: Map<string, PintaFormatMemoryEntry>): void => {
    fallback = entries
    if (!store) return
    try {
      if (entries.size === 0) store.removeItem(storageKey)
      else store.setItem(storageKey, JSON.stringify(Object.fromEntries(entries)))
    } catch {
      // Não releia o valor antigo depois de uma escrita que falhou: ele apagaria a
      // proteção que acabamos de guardar. Esta instância segue só em memória.
      store = null
    }
  }
  return {
    get: (id) => read().get(id),
    set: (id, entry) => {
      const entries = read()
      entries.set(id, entry)
      write(entries)
    },
    delete: (id) => {
      const entries = read()
      if (entries.delete(id)) write(entries)
    },
  }
}

/**
 * O carimbo necessário ao conteúdo, sem confiar num campo `schema` antigo mantido pelo editor.
 * Zero = sem carimbo. A gravação nativa usa o mesmo contrato.
 */
function schemaStampOf(asset: PintaWorkshopAsset): number {
  return isLegacyWorkshopAsset(asset) ? pintaAssetSchema(asset) : (asset.schema ?? 0)
}

/** A superfície do `PintaPersistence` do pacote (espelhada aqui para não importar o barril React). */
export interface PintaPersistenceLike<Asset extends PintaWorkshopAsset = PintaAsset> {
  /** Confere a versão na conta, sem iniciar outro envio da fila. */
  renameSaved?(id: string, name: string): Promise<boolean>
  /** Busca o que outro aparelho gravou na conta. */
  refreshGallery?(): void
  watchGallery?(): () => void
  readonly nativeWriterVersion?: number
  readonly workshopReader?: true
  persistAsset(asset: Asset, context?: PintaEditorWriteContext): Promise<void>
  persistAssets(assets: readonly Asset[], context?: PintaEditorWriteContext): Promise<void>
  deleteAsset(id: string, base?: Asset): Promise<void>
  loadAssetById(id: string): Promise<Asset | null>
  listAllAssets(): Promise<Asset[]>
  observesReferences?: true
  needsRetainedRecovery?(): boolean
  loadRetainedRecoveryFiles?(): Promise<ReadonlyMap<string, Blob>>
  describeRetainedRecovery?(): Promise<readonly { opId: string; itemIds: readonly string[] }[]>
  holdOpen?(id: string): Promise<() => void>
  /**
   * A janela focal de um cenário grande. No espelho da conta ela só existe com a fila causal: cada
   * gesto grava os chunks e a unidade V4 juntos (`LocalRegionCausalBinding`).
   */
  openRegionSession?(
    id: string,
    signal?: AbortSignal,
    causal?: LocalRegionCausalBinding,
  ): Promise<LocalRegionAuthorSession | null>
  /**
   * Os cartões da galeria focal (23/11/2026). No espelho da conta só existe com a fila causal: o
   * índice do armazenamento é lido ao lado da fila V4 (`causal: true`), e cada cartão abre pela
   * janela ligada à fila.
   */
  listGalleryIndex?(options?: { causal?: true }): Promise<RegionGalleryIndex | null>
  prepareTileRemap?(source: Asset): Promise<readonly Asset[]>
  accountConfirmation?: Pick<CreationsCloud, 'confirm' | 'download'>
  /** O seletor de outra ferramenta precisa esperar pela primeira leitura da conta. */
  restoreEmptyGallery?(): Promise<void>
  subscribe?(listener: (event: PintaCloudPersistenceEvent) => void): () => void
  /** Biblioteca "Minhas paletas" (registro único; ver o pacote). O wrapper a espelha na nuvem. */
  loadPaletteLibrary?(): Promise<PaletteLibrary | null>
  paletteAccount?: PaletteAccount
  savePaletteLibrary?(
    library: PaletteLibrary,
    ready?: () => boolean,
    observed?: PaletteLibrary,
  ): Promise<PaletteLibrary>
  /** Reconcilia apenas o item de paletas, sem baixar a galeria inteira. */
  syncPaletteLibrary?(): Promise<void>
  /** Desenhos da conta que este código não sabe ler (ver `PintaCloudReadIssue`). */
  getReadIssues?(): PintaCloudReadIssue[]
  /** Desliga o que o wrapper escuta por fora (abrir/fechar do editor). O host chama ao trocar. */
  dispose?(): void
}

/**
 * A biblioteca viaja como UM item ESPECIAL no MESMO canal das creations (zero
 * migration/rota nova): itemId fixo, kind próprio. O members só o vê como mais
 * um item; quem o distingue é (a) a reconciliação daqui, que o tira da lista de
 * ASSETS antes do `reconcileCreations`, e (b) o `creationsUsageByUsers` do
 * admin, que filtra a identidade exata para não contar a biblioteca como "+1 desenho".
 */
export const PALETTE_LIBRARY_TOOL = PINTA_PALETTE_LIBRARY_TOOL
export const PALETTE_LIBRARY_ITEM_ID = PINTA_PALETTE_LIBRARY_ITEM_ID
export const PALETTE_LIBRARY_KIND = PINTA_PALETTE_LIBRARY_KIND

const TILESET_KINDS = new Set(['tileset', 'vector-tileset'])
/** Cada passe da descida trabalha até aqui; o resto volta em passes seguidos. */
const FIRST_LOAD_BUDGET_MS = 6000
/** Coalesce os avisos `changed` ao pacote (cada desenho que desce avisaria um). */
const CHANGED_DEBOUNCE_MS = 300
/** O que não coube (`deferred`) volta em passes seguidos, com esta folga, até este teto. */
const DEFERRED_PASS_DELAY_MS = 2000
const MAX_DEFERRED_PASSES = 5
/** Espera pelo índice da nuvem antes de mostrar só o local. */
const LIST_TIMEOUT_MS = 4000
/**
 * Intervalo mínimo entre reconciliações de uma mesma instância. A galeria RELÊ o local a cada
 * `changed`/`sync-end` (chamando `listAllAssets()` de novo): sem isto, o fim de uma
 * reconciliação disparava a seguinte — em laço, um `GET` da lista por volta. Uma por carga
 * cobre o que a reconciliação cobria antes; depois disso, só se a galeria pedir de novo bem
 * mais tarde (volta à aba depois de um tempo).
 */
const RECONCILE_MIN_INTERVAL_MS = 60_000
/** Teto da espera pela fila antes de uma reconciliação (um DELETE em voo sobe primeiro; igual ao Estúdio). */
const FLUSH_BEFORE_PULL_MS = 3_000
/** Virada, lote V1: a fonte pausada sem `retry-after` espera o mesmo do Members (30 s). */
const CAUSAL_SOURCE_RETRY_MS = 30_000
const MAX_NAME = PINTA_LIMITS.maxNameChars

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      () => {
        clearTimeout(timer)
        resolve(null)
      },
    )
  })
}

/**
 * Nome único por sufixo numérico, SEMPRE dentro do teto do pacote (48): um nome acima
 * do teto seria descartado pelo sanitize na próxima leitura — a cópia sumiria da galeria.
 * (A régua vive em `creation-names.ts`, compartilhada com o Molda.)
 */
export function uniqueAssetName(base: string, taken: Set<string>): string {
  return uniqueCreationName(base, taken, MAX_NAME)
}

/** Nome da CÓPIA de conflito: `nave` → `nave-copia`, `nave-copia-2`… (kebab, como o pacote exige). */
export function copyName(name: string, taken: Set<string>): string {
  return conflictCopyName(name, taken, MAX_NAME)
}

interface MirrorOptions<Asset extends PintaWorkshopAsset> {
  local: PintaPersistenceLike<Asset>
  cloud: CreationsCloud
  causal?: {
    reader?: number
    writer?: number
    local: PintaCausalLocalPort
    holdOpen(id: string): Promise<() => void>
    withClosed(ids: readonly string[], apply: () => Promise<boolean>): Promise<boolean>
  }
  /** Perfil (namespace) — as marcas de sincronia são por perfil. */
  viewerId: string
  localNamespace?: string
  marks?: SyncedMarks
  /** O carimbo lembrado por desenho (ver `PintaFormatMemory`). Padrão: `localStorage` do perfil. */
  formatMemory?: PintaFormatMemory
  now?: () => number
  /**
   * O desenho está ABERTO no editor agora? (`isPintaAssetOpen` do pacote.) A descida NÃO
   * grava por baixo de um desenho aberto: o editor segura a versão antiga em memória e o
   * próximo autosave sobrescreveria o que desceu (e subiria por cima da versão do outro
   * aparelho). Pulado fica para a próxima reconciliação; se a criança editar antes, a subida
   * cai em base vencida e vira `-copia` (os dois sobrevivem).
   */
  isAssetOpen?: (id: string) => boolean
  /**
   * Observa abrir/fechar do editor (`subscribePintaAssetOpenState` do pacote): ao FECHAR um
   * desenho que a última reconciliação PULOU por estar aberto, reconcilia de novo na hora
   * (a versão da nuvem entra sem esperar a próxima carga).
   */
  subscribeAssetOpenState?: (
    listener: (event: { type: 'opened' | 'closed'; id: string }) => void,
  ) => () => void
  /** Só para testes: orçamento de cada passe, folga entre passes e intervalo entre reconciliações. */
  budgetMs?: number
  passDelayMs?: number
  reconcileMinIntervalMs?: number
}
export function createCloudMirroredPintaPersistence(
  options: MirrorOptions<PintaAsset>,
): PintaPersistenceLike<PintaAsset>
export function createCloudMirroredPintaPersistence(
  options: MirrorOptions<PintaWorkshopAsset>,
): PintaPersistenceLike<PintaWorkshopAsset>
export function createCloudMirroredPintaPersistence(
  options: MirrorOptions<PintaWorkshopAsset>,
): PintaPersistenceLike<PintaWorkshopAsset> {
  const { local, cloud } = options
  const causalLocal = options.causal?.local
  const causalCloud = cloud.pintaCausal
  const causalSession = new AbortController()
  let lastRemap: PintaCausalRemapBase | undefined
  let lastRemapChain = ''
  let queuedSlots: PintaQueuedSlots | undefined
  let knownLegacy = false
  let galleryEpoch: string | null = null
  let openConflict: string | undefined
  let needsRetainedRecovery = false
  async function loadRetainedRecoveryFiles(): Promise<ReadonlyMap<string, Blob>> {
    const files = new Map<string, Blob>()
    if (!causalLocal) return files
    const signal = causalSession.signal
    for (const [opId, { puts, blobs, manifest }] of await causalLocal.retainedArchive()) {
      for (const { itemId, sha256 } of puts) {
        signal.throwIfAborted()
        const blob = blobs.get(itemId)
        if (!blob || (await pintaCausalGzipHash(await blob.arrayBuffer())) !== sha256)
          throw Error('Não consegui conferir os arquivos guardados neste aparelho.')
        files.set(`${opId}/${encodeURIComponent(itemId)}.pinta.json.gz`, blob)
      }
      files.set(
        `${opId}/revisoes-e-vinculos.json`,
        new Blob([manifest], { type: 'application/json' }),
      )
    }
    signal.throwIfAborted()
    return files
  }
  /** O pedido de ajuda da galeria: as edições guardadas e os desenhos de cada uma, sem bytes. */
  async function describeRetainedRecovery() {
    if (!causalLocal) return []
    return [...(await causalLocal.retainedArchive())].map(([opId, { puts }]) => ({
      opId,
      itemIds: puts.map(({ itemId }) => itemId),
    }))
  }
  let causalTimer: ReturnType<typeof setTimeout> | null = null
  let causalRetryTimer: ReturnType<typeof setTimeout> | null = null
  /** Até quando (relógio de parede) a fonte das criações pediu para esperar; 0 = sem pausa. */
  let causalPausedUntil = 0
  let causalRetryUnit: string | null = null
  let causalTransientFailures = 0
  function retryCausalTransient(error: unknown, unitId: string): boolean {
    if (causalRetryUnit !== unitId) {
      causalRetryUnit = unitId
      causalTransientFailures = 0
    }
    const delay = pintaCausalRetryDelay(error, causalTransientFailures + 1)
    if (delay === null) return false
    causalTransientFailures += 1
    causalPausedUntil = Date.now() + delay
    scheduleCausalRetry(delay)
    return true
  }
  /** Retomada da fila durável após pausa ou falha transitória, sem reconciliações concorrentes. */
  function scheduleCausalRetry(delayMs: number): void {
    if (!causalLocal || !causalCloud || causalSession.signal.aborted || causalRetryTimer) return
    causalRetryTimer = setTimeout(() => {
      causalRetryTimer = null
      if (causalSession.signal.aborted) return
      if (reconcileInFlight) scheduleCausalRetry(delayMs)
      else startReconcile(() => local.listAllAssets())
    }, delayMs)
  }
  async function reportCausalQueue(error?: unknown): Promise<void> {
    if (error instanceof PintaCausalRecoveryNeedsFilesError) needsRetainedRecovery = true
    if (!causalLocal || !cloud.reportPintaQueue || causalSession.signal.aborted) return
    const { sealed, pending, unbased, recovered, confirmed } = await causalLocal.inspect()
    if (causalSession.signal.aborted) return
    const ids = new Set(pending.flatMap((unit) => unit.members.map((member) => member.itemId)))
    for (const member of sealed?.local.members ?? []) ids.add(member.itemId)
    for (const member of unbased?.members ?? []) ids.add(member.itemId)
    const disputed =
      error instanceof PintaCausalRequestError &&
      (['epoch-changed', 'stale-base', 'layout-stale'].includes(error.reason) ||
        (error.reason === 'operation-conflict' && !!error.itemId && ids.has(error.itemId)))
    if (disputed) openConflict = [...ids].find((id) => options.isAssetOpen?.(id))
    if (openConflict && (!ids.has(openConflict) || !options.isAssetOpen?.(openConflict)))
      openConflict = undefined
    if (openConflict && (!error || disputed)) {
      cloud.reportPintaQueue([...ids], 'conflict')
      return
    }
    if (!ids.size && confirmed.size) {
      const assets = new Map((await local.listAllAssets()).map((asset) => [asset.id, asset]))
      const deviceChanges = [...confirmed]
        .filter(([id, mark]) => {
          const asset = assets.get(id)
          return !mark.deleted && (!asset || mark.localRevision !== pintaLocalRevisionOf(asset))
        })
        .map(([id]) => id)
      if (causalSession.signal.aborted) return
      if (deviceChanges.length) {
        cloud.reportPintaQueue(
          deviceChanges,
          'error',
          'Há versões diferentes neste aparelho e na conta. Feche o editor para conferir os desenhos.',
        )
        return
      }
    }
    // Na primeira leitura ainda não há edições locais. Uma falha no inventário ou
    // no backfill também precisa de nova tentativa, sem criar uma gravação fictícia.
    if (!ids.size && error instanceof PintaCausalRequestError) {
      if (error.reason === PINTA_CAUSAL_SOURCE_MIGRATING) {
        const wait = error.retryAfterMs ?? CAUSAL_SOURCE_RETRY_MS
        causalPausedUntil = Date.now() + wait
        scheduleCausalRetry(wait)
      } else {
        retryCausalTransient(error, 'gallery')
      }
      return
    }
    if (!ids.size) {
      causalRetryUnit = null
      causalTransientFailures = 0
      causalPausedUntil = 0
      if (causalRetryTimer) clearTimeout(causalRetryTimer)
      causalRetryTimer = null
      cloud.reportPintaQueue([], recovered?.size ? 'device-only' : 'saved')
    } else if (
      error instanceof PintaCausalRequestError &&
      error.reason === PINTA_CAUSAL_SOURCE_MIGRATING
    ) {
      // Virada, lote V1: a fonte das criações está pausada (o servidor respondeu, então há rede).
      // As unidades seguem na fila deste aparelho (nada foi descartado nem confirmado), o selo
      // segue "guardando" e a fila volta sozinha depois do `retry-after`.
      cloud.reportPintaQueue([...ids], 'saving')
      const wait = error.retryAfterMs ?? CAUSAL_SOURCE_RETRY_MS
      causalPausedUntil = Date.now() + wait
      scheduleCausalRetry(wait)
    } else if (
      error &&
      retryCausalTransient(
        error,
        sealed?.intent.opId ?? pending[0]?.opId ?? [...ids].sort().join(','),
      )
    )
      cloud.reportPintaQueue([...ids], 'saving')
    else if (typeof navigator !== 'undefined' && !navigator.onLine)
      cloud.reportPintaQueue([...ids], 'offline')
    else if (error)
      cloud.reportPintaQueue(
        [...ids],
        'error',
        error instanceof PintaCausalRecoveryNeedsFilesError
          ? 'Faltam peças da versão anterior. Baixe as edições guardadas na galeria.'
          : error instanceof PintaCausalRequestError && error.reason === 'school-profile'
            ? CLOUD_MESSAGES.schoolProfile
            : error instanceof PintaClientOutdatedError ||
                (error instanceof PintaCausalRequestError &&
                  [
                    'operation-expired',
                    'operation-aborted',
                    'not-found',
                    'unresolved-predecessor',
                  ].includes(error.reason))
              ? 'Seus desenhos estão neste aparelho. Uma nova versão da conta precisa ser conferida.'
              : 'Seus desenhos estão neste aparelho. Não consegui guardá-los na conta agora.',
      )
    else cloud.reportPintaQueue([...ids], 'saving')
  }
  async function probeCausal(signal = causalSession.signal) {
    if (!causalLocal || !causalCloud) return null
    const snapshot = await discoverPintaCausalSnapshot({
      local: causalLocal,
      cloud: causalCloud,
      signal,
    })
    knownLegacy = snapshot === null
    return snapshot
  }
  function queueChain(current: Awaited<ReturnType<PintaCausalLocalPort['inspect']>>): string {
    return [current.sealed?.local.opId, ...(current.prepared?.keys() ?? [])].join('/')
  }
  async function freezeBeforeBoundary(
    rootId: string | undefined,
    remapping: boolean,
    pinning: boolean,
  ) {
    if (!causalLocal) return
    let current = await causalLocal.inspect()
    for (const group of current.pending) {
      if (current.prepared?.has(group.opId)) continue
      const otherRemap = group.members.some(
        (member) => member.operation?.type === 'remap' && member.itemId !== rootId,
      )
      const sameRemap = group.members.some(
        (member) => member.operation?.type === 'remap' && member.itemId === rootId,
      )
      const changesOtherDocuments = group.members.some((member) => member.itemId !== rootId)
      const touchesPriorGroup = group.members.some((member) => member.itemId === rootId)
      if (
        !group.independent &&
        !pinning &&
        !(otherRemap && (remapping || touchesPriorGroup)) &&
        !(remapping && !sameRemap && changesOtherDocuments)
      )
        continue
      const frozen = await freezePintaCausalPending(causalLocal, group.opId, causalSession.signal)
      current = await causalLocal.inspect()
      if (
        !frozen &&
        !current.prepared?.has(group.opId) &&
        current.pending.some(({ opId }) => opId === group.opId)
      )
        throw Error('Uma das mudanças guardadas foi atualizada em outra janela.')
    }
  }
  async function prepareTileRemap(
    source: PintaWorkshopAsset,
  ): Promise<readonly PintaWorkshopAsset[]> {
    if (!causalLocal || !causalCloud) return local.listAllAssets()
    await freezeBeforeBoundary(source.id, true, false)
    const state = await causalLocal.inspect()
    if (!knownLegacy && state.epoch === null && state.writeEpoch === undefined)
      return local.listAllAssets()
    if (
      lastRemap?.source.id === source.id &&
      lastRemapChain === queueChain(state) &&
      (state.pending.some(
        (unit) => unit.opId === queuedSlots?.opId && !state.prepared?.has(unit.opId),
      ) ||
        (lastRemap.epoch === (state.writeEpoch ?? state.epoch) &&
          pintaLocalRevisionOf(lastRemap.source) === pintaLocalRevisionOf(source)))
    )
      return lastRemap.assets
    const catalog = await local.listAllAssets()
    let snapshot: Awaited<ReturnType<typeof probeCausal>>
    try {
      snapshot = await probeCausal()
    } catch (error) {
      if (causalSession.signal.aborted || !(error instanceof TypeError)) throw error
      lastRemap = preparePintaOfflineRemap(source, catalog, state)
      lastRemapChain = queueChain(state)
      return lastRemap.assets
    }
    if (!snapshot) {
      if (await cloud.peek(source.id))
        throw Error('Ainda não consegui conferir a conta para mudar a ordem das peças.')
      return catalog
    }
    lastRemap = await preparePintaCausalRemap({
      source,
      snapshot,
      local: catalog,
      localState: state,
      decodeCandidate: causalLocal.decodeCandidate,
      cloud: causalCloud,
      signal: causalSession.signal,
    })
    lastRemapChain = queueChain(state)
    return lastRemap.assets
  }
  /**
   * A janela focal pela conta (23/11/2026). Só abre com a fila causal já presa a uma época (o
   * primeiro gravar sem época vai pelo editor inteiro, que guarda a sombra). Antes de abrir, congela
   * as unidades mutáveis: a janela passa a ser a única dona da ponta. A sessão do pacote recebe a
   * ligação que monta a unidade DENTRO da transação de cada gesto; os bytes dos recursos lidos são
   * fixados uma vez aqui, e cada gesto só relê a cabeça confirmada deles.
   */
  async function openCausalRegionSession(
    id: string,
    signal?: AbortSignal,
  ): Promise<LocalRegionAuthorSession | null> {
    if (!causalLocal || !causalCloud || !local.openRegionSession || needsRetainedRecovery)
      return null
    const opening = signal ? AbortSignal.any([causalSession.signal, signal]) : causalSession.signal
    let state = await causalLocal.inspect()
    if ((state.writeEpoch ?? state.epoch) === null) return null
    const focalOwner = (unit: (typeof state.pending)[number]) =>
      unit.members.length === 1 && unit.members[0]?.itemId === id && !state.shadows?.has(unit.opId)
    for (let attempts = state.pending.length; ; attempts--) {
      const mutable = state.pending.filter((unit) => !state.prepared?.has(unit.opId))
      const head = mutable[0]
      if (!head || mutable.every(focalOwner)) break
      if (attempts <= 0 || !(await freezePintaCausalPending(causalLocal, head.opId, opening)))
        throw Error('Uma das mudanças guardadas foi atualizada em outra janela.')
      state = await causalLocal.inspect()
    }
    let reads: readonly { id: string; localRevision: string | null }[] = []
    let pins: PintaRegionCausalPins | null = null
    const session = await local.openRegionSession(id, opening, {
      unit(current, change) {
        if (!pins) throw Error('Ainda estou conferindo as peças deste cenário.')
        return pintaRegionCausalUnit(current, change, reads, pins)
      },
    })
    if (!session) return null
    try {
      reads = session.resources
      const catalog = await local.listAllAssets()
      const map = catalog.find((asset) => asset.id === id)
      if (!map || pintaLocalRevisionOf(map) !== session.store.getState().revision)
        throw Error('O cenário mudou enquanto abria. Abra de novo.')
      state = await causalLocal.inspect()
      const fixed = await encodePintaObservedResources({
        local: causalLocal,
        state,
        candidates: [map],
        catalog,
        readSet: pintaRegionCausalReads(state, id, reads),
        signal: opening,
      })
      pins = {
        candidate: fixed.candidate,
        revisions: new Map(fixed.bases.map((basis) => [basis.itemId, basis.localRevision])),
      }
    } catch (error) {
      session.close()
      throw error
    }
    // O selo "salvando" acompanha a fila; a subida inteira acorda quando a janela fecha.
    const reported = <T extends { changed: boolean }>(result: T): T => {
      if (result.changed) void reportCausalQueue().catch(() => {})
      return result
    }
    return {
      ...session,
      apply: (draft) => session.apply(draft).then(reported),
      undo: () => session.undo().then(reported),
      redo: () => session.redo().then(reported),
      retry: () => session.retry().then(reported),
    }
  }
  function wakeCausal(): void {
    if (!causalLocal || !causalCloud || causalSession.signal.aborted || causalTimer) return
    // Virada, lote V1 (revisão): durante a pausa da fonte (o `retry-after` do 503), a edição só fica
    // na fila deste aparelho; a nova tentativa agendada leva tudo junto quando a espera acabar.
    // A conferência vale também quando o acordar foi armado antes de a pausa chegar.
    const deferToPause = () => {
      const paused = causalPausedUntil - Date.now()
      if (paused <= 0) return false
      scheduleCausalRetry(paused)
      return true
    }
    if (deferToPause()) return
    causalTimer = setTimeout(() => {
      causalTimer = null
      if (deferToPause()) return
      if (reconcileInFlight) {
        wakeCausal()
        return
      }
      startReconcile(() => local.listAllAssets())
    }, 1_500)
  }
  const slotSnapshots = new WeakMap<readonly symbol[], readonly symbol[]>()
  function captureSlots(slots: readonly symbol[]): readonly symbol[] {
    const previous = slotSnapshots.get(slots)
    if (
      previous &&
      previous.length === slots.length &&
      previous.every((slot, i) => slot === slots[i])
    )
      return previous
    const copy = [...slots]
    slotSnapshots.set(slots, copy)
    return copy
  }
  async function stageCausal(
    authoring: readonly PintaWorkshopAsset[],
    requestedContext?: PintaEditorWriteContext,
    requestedDeletion?: { id: string; before?: PintaWorkshopAsset },
  ): Promise<boolean> {
    if (!causalLocal || !causalCloud) return false
    // Capture one detached version before the first await. The document and its retained gzip
    // must never encode different contents under the same IndexedDB revision.
    const assets = authoring.map((asset) => causalLocal.captureCandidate(asset))
    const authors = new Map(authoring.map((asset) => [asset.id, asset]))
    const deletion = requestedDeletion && {
      id: requestedDeletion.id,
      before: requestedDeletion.before && causalLocal.captureCandidate(requestedDeletion.before),
    }
    const context = requestedContext && {
      resources: requestedContext.resources.map((ref) => ({ ...ref })),
      layout: requestedContext.layout && {
        oldToNew: [...requestedContext.layout.oldToNew],
        count: requestedContext.layout.count,
      },
      slotLineage: requestedContext.slotLineage && {
        before: captureSlots(requestedContext.slotLineage.before),
        after: captureSlots(requestedContext.slotLineage.after),
      },
    }
    let state = await causalLocal.inspect()
    const renumbering = !!context?.layout?.oldToNew.some((next, old) => next !== old)
    const structure = !!deletion || renumbering
    if (
      !state.protocolKnown &&
      knownLegacy &&
      !state.unbased &&
      assets.every(isLegacyWorkshopAsset) &&
      (!deletion?.before || isLegacyWorkshopAsset(deletion.before))
    )
      return false
    if (deletion?.before && state.epoch !== null) {
      const [base] = await causalLocal.capture([deletion.id])
      if (
        base?.before &&
        base.beforeRevision === pintaLocalRevisionOf(deletion.before) &&
        (await causalLocal.discardUnpublished({ ...base, after: null }))
      ) {
        await reportCausalQueue().catch(() => {})
        return true
      }
    }
    const root = assets[0]
    const independent = root && pintaPinBoundary(await local.loadAssetById(root.id), root)
    if (state.writeEpoch !== undefined || state.epoch !== null) {
      await freezeBeforeBoundary(root?.id ?? deletion?.id, renumbering, !!independent)
      state = await causalLocal.inspect()
    }
    const remap =
      root &&
      lastRemap?.source.id === root.id &&
      context?.layout &&
      (lastRemap.epoch === (state.writeEpoch ?? state.epoch) ||
        state.pending.some(
          (unit) => unit.opId === queuedSlots?.opId && !state.prepared?.has(unit.opId),
        ))
        ? lastRemap
        : undefined
    const receipt = root && state.confirmed.get(root.id)
    const undo =
      queuedSlots &&
      (receipt?.opId === queuedSlots.opId || receipt?.originalOpId === queuedSlots.opId) &&
      context?.slotLineage?.before === queuedSlots.after &&
      context.slotLineage.after === queuedSlots.before
        ? receipt.opId
        : undefined
    if (!remap && (state.writeEpoch ?? state.epoch) === null) {
      const targets = new Map(assets.map((asset) => [asset.id, asset]))
      const ids = deletion ? [deletion.id] : [...targets.keys()]
      if (!ids.length) return true
      const entries = await causalLocal.capture(ids)
      const changes = entries.map((before) => {
        const after = targets.get(before.id) ?? null
        const author = after ?? deletion?.before
        if (before.beforeRevision !== (author ? (pintaLocalRevisionOf(author) ?? null) : null))
          throw Error('Um dos desenhos mudou em outra janela.')
        return { ...before, after }
      })
      const catalog = await local.listAllAssets()
      const gallery = [...catalog, ...assets]
      const observations = new Map(
        context?.resources.map(({ id, localRevision }) => [id, localRevision]),
      )
      const readSet = assets.flatMap((consumer) =>
        observePintaReferences(consumer, gallery).map((ref) => ({
          consumerId: consumer.id,
          targetId: ref.id,
          localRevision: observations.get(ref.id) ?? (structure ? ref.localRevision : null),
        })),
      )
      const migrating =
        state.unbased && !state.shadows?.has(state.unbased.opId)
          ? state.unbased.members.filter(({ itemId, deleted }) => !deleted && !ids.includes(itemId))
          : []
      const retained = await causalLocal.capture(migrating.map(({ itemId }) => itemId))
      const retainedAssets = retained.map(({ id, before, beforeRevision }) => {
        if (
          !before ||
          !migrating.some(
            ({ itemId, localRevision }) => itemId === id && localRevision === beforeRevision,
          )
        )
          throw Error('Uma mudança guardada foi atualizada em outra janela.')
        return before
      })
      const shadow = await causalLocal.encodeCandidates(
        [...retainedAssets, ...assets],
        causalSession.signal,
      )
      const writtenIds = new Set(ids)
      const known =
        state.unbased?.members.filter(
          ({ itemId, deleted }) => !deleted && !writtenIds.has(itemId),
        ) ?? []
      const prior = new Map(catalog.map((asset) => [asset.id, asset]))
      const carried = known.map(({ itemId, localRevision }) => {
        const asset = prior.get(itemId)
        if (!asset || pintaLocalRevisionOf(asset) !== localRevision)
          throw Error('Uma mudança guardada foi atualizada em outra janela.')
        return asset
      })
      const pins = await encodePintaObservedResources({
        local: causalLocal,
        state,
        candidates: [...carried, ...assets],
        catalog,
        readSet: [
          ...(state.unbased?.readSet.filter(({ consumerId }) => !writtenIds.has(consumerId)) ?? []),
          ...readSet,
        ].map((edge) => ({ ...edge, source: 'local' as const })),
        signal: causalSession.signal,
      })
      await causalLocal.stageUnbased({
        shadow,
        pins,
        authors,
        migrations: migrating,
        transitions: changes,
        readSet,
        requireKnownInventory: structure,
        ...(root && context?.slotLineage && context.slotLineage.before === context.slotLineage.after
          ? { stableTilesets: [root.id] }
          : {}),
      })
      await reportCausalQueue().catch(() => {})
      wakeCausal()
      return true
    }
    const staged = await stagePintaCausalWrite({
      local: causalLocal,
      signal: causalSession.signal,
      catalog: await local.listAllAssets(),
      assets,
      authors,
      context,
      deletion,
      remapBase: undo ? undefined : remap,
      inverseReadBase: undo && root?.id === lastRemap?.source.id ? lastRemap : undefined,
      queuedSlots,
      inverseOf: undo,
      ...(independent ? { independent: true as const } : {}),
    })
    if (staged.slots) queuedSlots = staged.slots
    await reportCausalQueue().catch(() => {})
    wakeCausal()
    return true
  }
  const now = options.now ?? (() => Date.now())
  const paletteAccount = local.paletteAccount
  const loadLibrary = local.loadPaletteLibrary?.bind(local)
  const saveLibrary = local.savePaletteLibrary?.bind(local)
  const reconcileMinIntervalMs = options.reconcileMinIntervalMs ?? RECONCILE_MIN_INTERVAL_MS
  const budgetMs = options.budgetMs ?? FIRST_LOAD_BUDGET_MS
  const passDelayMs = options.passDelayMs ?? DEFERRED_PASS_DELAY_MS
  const marks =
    options.marks ??
    createStoredSyncedMarks(
      `sz:creations-synced:pinta:${options.localNamespace ?? options.viewerId}`,
    )
  const formatMemory =
    options.formatMemory ??
    createStoredPintaFormatMemory(
      `sz:creations-synced:pinta:${options.localNamespace ?? options.viewerId}:formato`,
    )

  /** Só mapas, peças e conjuntos levam carimbo; os outros tipos nem entram na memória. */
  const hasFormat = (kind: string): boolean => pintaWriteFormatVersion(kind) > 1
  const writerId = crypto.randomUUID()

  // A assinatura de um autosave não prova que o cache que a criança abriu estava inteiro.
  // Guarda a base observada antes dela enquanto falta o floor confirmado pela conta.
  const unverifiedBases = new Map<string, number>()
  const observedRevisions = new Map<string, number>()
  const verifiedLegacy = new Map<string, number>()
  const formatChecks = new Map<string, Promise<CloudDownload | undefined>>()

  function knownFormatFloor(id: string): boolean {
    const revision = marks.revision(id)
    const entry = formatMemory.get(id)
    if (entry && revision !== undefined && entry.revision === revision) {
      verifiedLegacy.delete(id)
      return true
    }
    return revision !== undefined && verifiedLegacy.get(id) === revision
  }

  function needsFormatBaseline(asset: PintaWorkshopAsset): boolean {
    return (
      hasFormat(asset.kind) && (marks.revision(asset.id) ?? 0) > 0 && !knownFormatFloor(asset.id)
    )
  }

  function observeUnverifiedBase(asset: PintaWorkshopAsset): void {
    if (hasFormat(asset.kind) && !observedRevisions.has(asset.id))
      observedRevisions.set(
        asset.id,
        formatMemory.get(asset.id)?.revision ?? marks.revision(asset.id) ?? 0,
      )
    if (!unverifiedBases.has(asset.id) && needsFormatBaseline(asset))
      unverifiedBases.set(asset.id, schemaStampOf(asset))
  }

  async function observeBeforeWrite(asset: PintaWorkshopAsset): Promise<void> {
    if (!hasFormat(asset.kind)) return
    const entry = formatMemory.get(asset.id)
    const inspect = needsFormatBaseline(asset) || (entry && schemaStampOf(asset) < entry.schema)
    if (!inspect || unverifiedBases.has(asset.id)) return
    // Só lê o disco: a rede nunca entra no caminho do autosave. Se a base local não puder ser
    // lida, ela continua desconhecida; salvar a edição não pode autenticá-la como íntegra.
    const before = await local.loadAssetById(asset.id).catch(() => null)
    if (before) lostFormat(before) // Marca o cache cortado ANTES de autenticar a nova edição.
    if (!observedRevisions.has(asset.id))
      observedRevisions.set(asset.id, entry?.revision ?? marks.revision(asset.id) ?? 0)
    if (!needsFormatBaseline(asset) || unverifiedBases.has(asset.id)) return
    unverifiedBases.set(asset.id, before ? schemaStampOf(before) : 0)
  }

  async function verifyFormatBaseline(
    id: string,
    baseRevision: number,
  ): Promise<CloudDownload | undefined> {
    const existing = formatChecks.get(id)
    if (existing) return existing
    const check = (async () => {
      const downloaded = await cloud.download(id)
      if (downloaded && downloaded.summary.itemId !== id)
        throw new Error('Não foi possível conferir o desenho guardado na conta.')
      if (downloaded && noteUnreadable(downloaded.summary)) return undefined
      const remote =
        downloaded && !downloaded.summary.deletedAt
          ? sanitizePintaAsset(assetFromJson(downloaded.json).asset)
          : null
      if (downloaded && !downloaded.summary.deletedAt && (!remote || remote.id !== id))
        throw new Error('Não foi possível conferir o desenho guardado na conta.')
      const schema = remote ? schemaStampOf(remote) : 0
      const revision = downloaded?.summary.revision ?? baseRevision
      const entry = formatMemory.get(id)
      if (entry?.revision !== undefined && entry.revision > revision)
        throw new Error('O desenho mudou durante a conferência. Tente de novo.')
      const cut = remote && (entry?.cut || schema > (unverifiedBases.get(id) ?? 0))
      formatMemory.set(id, {
        schema,
        revision,
        ...(entry?.signature ? { signature: entry.signature } : {}),
        ...(entry?.localRevision ? { localRevision: entry.localRevision } : {}),
        writtenAt: entry?.writtenAt ?? remote?.updatedAt ?? marks.get(id),
        ...(cut ? { cut: true as const } : {}),
      })
      if (schema === 0) verifiedLegacy.set(id, revision)
      else verifiedLegacy.delete(id)
      unverifiedBases.delete(id)
      return remote && downloaded ? downloaded : undefined
    })()
    formatChecks.set(id, check)
    try {
      return await check
    } finally {
      if (formatChecks.get(id) === check) formatChecks.delete(id)
    }
  }

  /** A descida foi preservada: no próprio id ou na cópia de um conflito já resolvido. */
  function rememberDownloaded(
    asset: PintaWorkshopAsset,
    revision: number,
    localVersion = asset,
  ): void {
    const schema = schemaStampOf(asset)
    unverifiedBases.delete(asset.id)
    observedRevisions.set(asset.id, revision)
    if (schema === 0 && hasFormat(asset.kind)) verifiedLegacy.set(asset.id, revision)
    else verifiedLegacy.delete(asset.id)
    const localRevision =
      legacyDocument(asset) === legacyDocument(localVersion)
        ? pintaLocalRevisionOf(localVersion)
        : undefined
    if (schema > 0 || localRevision)
      formatMemory.set(asset.id, {
        schema,
        revision,
        ...(localRevision ? { localRevision } : {}),
        writtenAt: localVersion.updatedAt,
        signature: {
          at: localVersion.updatedAt,
          schema: schemaStampOf(localVersion),
          revision,
          maxSchema: PINTA_MAX_SCHEMA,
          writerId,
        },
      })
    else formatMemory.delete(asset.id)
  }

  /**
   * Uma SUBIDA confirmou este floor. Conserva o instante/conteúdo da última gravação e só
   * confirma sua revisão causal quando ela pertence a esta instância, derivada do envio.
   */
  function rememberUploaded(
    id: string,
    schema: number,
    updatedAt: number,
    revision: number,
    baseRevision: number,
    localRevision: string | undefined,
  ): void {
    if (observedRevisions.get(id) === baseRevision) observedRevisions.set(id, revision)
    if (schema === 0) verifiedLegacy.set(id, revision)
    else verifiedLegacy.delete(id)
    const entry = formatMemory.get(id)
    const signature = entry?.signature
    const acknowledged =
      signature && signature.writerId === writerId && signature.revision === baseRevision
        ? { ...signature, revision }
        : signature
    if (entry || schema > 0 || localRevision)
      formatMemory.set(id, {
        schema,
        revision,
        ...(localRevision ? { localRevision } : {}),
        writtenAt: entry?.writtenAt ?? updatedAt,
        ...(acknowledged ? { signature: acknowledged } : {}),
        ...(entry?.cut ? { cut: true } : {}),
      })
  }

  /**
   * Este código vai gravar o desenho no aparelho: assina conteúdo, capacidade e origem. Feito
   * ANTES de gravar, para nenhuma leitura ver o registro novo sem a assinatura; se a gravação
   * falhar, a assinatura de um `updatedAt` que não está no disco não combina com nada.
   */
  function noteWrittenHere(asset: PintaWorkshopAsset): void {
    if (!hasFormat(asset.kind)) return
    const entry = formatMemory.get(asset.id) ?? { schema: 0 }
    formatMemory.set(asset.id, {
      ...entry,
      writtenAt: asset.updatedAt,
      signature: {
        at: asset.updatedAt,
        schema: schemaStampOf(asset),
        revision:
          observedRevisions.get(asset.id) ?? entry.revision ?? marks.revision(asset.id) ?? 0,
        maxSchema: PINTA_MAX_SCHEMA,
        writerId,
      },
    })
  }

  /**
   * Carimbo menor que o floor só é legítimo com assinatura capaz de ler esse floor e vinculada
   * à mesma revisão. Uma vez visto, o corte fica marcado até ser resolvido: assinar uma nova
   * edição por cima do cache cortado não o conserta.
   */
  function signedFor(
    asset: PintaWorkshopAsset,
    schema: number,
    revision: number | undefined,
  ): boolean {
    const signature = formatMemory.get(asset.id)?.signature
    return (
      !!signature &&
      signature.at === asset.updatedAt &&
      signature.schema === schemaStampOf(asset) &&
      signature.revision === revision &&
      signature.maxSchema >= schema
    )
  }

  function lostFormat(asset: PintaWorkshopAsset): boolean {
    if (!hasFormat(asset.kind)) return false
    const entry = formatMemory.get(asset.id)
    if (!entry) return false
    if (entry.cut) return true
    const schema = schemaStampOf(asset)
    if (schema >= entry.schema || signedFor(asset, entry.schema, entry.revision)) return false
    formatMemory.set(asset.id, { ...entry, cut: true })
    return true
  }

  /** Carimbo do que cada envio em voo leu do disco, para lembrar na confirmação. */
  const sendingSchema = new Map<string, number>()
  const sendingBase = new Map<string, number>()

  /**
   * Quando o envio de cada desenho COMEÇOU (o produtor foi ler o disco), por id. A confirmação do
   * commit compara esse instante com o `at` da lápide: uma exclusão que nasceu DEPOIS de o envio
   * começar não pode ser desfeita pela confirmação de um upload que já estava em voo.
   */
  const sendingAt = new Map<string, number>()
  const sendingLocalRevision = new Map<string, string | undefined>()

  function legacyDocument(asset: PintaWorkshopAsset): string {
    if (!isLegacyWorkshopAsset(asset)) throw new PintaClientOutdatedError()
    return assetToJson(asset)
  }

  function hasLocalChanges(asset: PintaWorkshopAsset, syncedAt = marks.get(asset.id)): boolean {
    if (asset.updatedAt !== syncedAt) return true
    const revision = pintaLocalRevisionOf(asset)
    // A pre-authority sync mark has no causal native base. Preserve it conservatively
    // once; only a confirmed download/upload can establish that base.
    return revision !== undefined && revision !== formatMemory.get(asset.id)?.localRevision
  }

  function enqueue(asset: PintaWorkshopAsset): void {
    cloud.enqueueUpload(
      asset.id,
      async () => {
        // Fixa a base causal antes de qualquer await; marcas compartilhadas podem avançar.
        const entry = formatMemory.get(asset.id)
        const floorRevision = entry?.revision ?? marks.revision(asset.id) ?? 0
        const baseRevision = Math.min(floorRevision, entry?.signature?.revision ?? floorRevision)
        // O instante em que ESTE envio começa, ANTES de ler o disco: uma exclusão feita durante
        // a leitura (ou durante o upload) é posterior a ele e vence a confirmação.
        sendingAt.set(asset.id, now())
        // Sempre o estado MAIS RECENTE do disco (a fila pode rodar depois de mais edições).
        let current = await local.loadAssetById(asset.id)
        if (!current) {
          sendingAt.delete(asset.id)
          return null
        }
        // Nada mudou desde a última sincronia confirmada (a marca JÁ é este `updatedAt`): não
        // sobe — zero HTTP. É o que segura o editor, que persiste `[salvo, ...ligados]` e
        // reenfileirava peças/mapas intocados a cada autosave.
        if (!hasLocalChanges(current)) {
          sendingAt.delete(asset.id)
          return null
        }
        if (
          !pintaCanWriteNativeSchema(schemaStampOf(current), pintaWriteFormatVersion(current.kind))
        ) {
          sendingAt.delete(asset.id)
          throw new PintaClientOutdatedError()
        }
        // A conta guarda este desenho num formato que este código não lê: a cópia daqui é mais
        // velha por definição e não sobe por cima.
        if (readIssues.has(asset.id)) {
          sendingAt.delete(asset.id)
          return null
        }
        observeUnverifiedBase(current)
        let checkedDownload: CloudDownload | undefined
        if (unverifiedBases.has(asset.id)) {
          try {
            checkedDownload = await verifyFormatBaseline(asset.id, baseRevision)
          } catch (error) {
            sendingAt.delete(asset.id)
            throw error // A fila existente faz retry; nenhuma edição local depende da rede.
          }
          // A criança pode ter salvo/apagado enquanto a conta era consultada.
          current = await local.loadAssetById(asset.id)
          if (!current || readIssues.has(asset.id)) {
            sendingAt.delete(asset.id)
            return null
          }
        }
        // O registro perdeu recursos por uma gravação de código mais antigo (outra aba): não
        // sobe. A versão da conta volta e a daqui fica como cópia.
        if (lostFormat(current)) {
          sendingAt.delete(asset.id)
          void resolveLostFormat(asset.id, checkedDownload).catch(() => undefined)
          return null
        }
        const checkedFloor = formatMemory.get(asset.id)?.revision ?? verifiedLegacy.get(asset.id)
        if (
          hasFormat(current.kind) &&
          baseRevision > 0 &&
          (checkedFloor === undefined || checkedFloor < baseRevision)
        )
          throw new Error('O desenho mudou durante a conferência. Tente de novo.')
        sendingSchema.set(asset.id, schemaStampOf(current))
        sendingBase.set(asset.id, baseRevision)
        sendingLocalRevision.set(asset.id, pintaLocalRevisionOf(current))
        return {
          json: legacyDocument(current),
          meta: {
            name: current.name,
            kind: current.kind,
            updatedAt: current.updatedAt,
            // A revisão que ESTE aparelho conhece (0 = nunca viu): a nuvem recusa base vencida.
            baseRevision,
            // Por TIPO, nunca pelo conteúdo (ver `pinta-format.ts` no core). Versão 1 não vai no
            // corpo: é o padrão do servidor, e o pedido fica igual ao de antes.
            ...(pintaWriteFormatVersion(current.kind) > 1
              ? { formatVersion: pintaWriteFormatVersion(current.kind) }
              : {}),
          },
        }
      },
      // A marca avança SÓ com o commit confirmado, com o `updatedAt` do que subiu.
      ({ itemId, updatedAt, revision }) => {
        const startedAt = sendingAt.get(itemId) ?? Number.POSITIVE_INFINITY
        sendingAt.delete(itemId)
        marks.set(itemId, updatedAt, revision)
        const sentSchema = sendingSchema.get(itemId)
        sendingSchema.delete(itemId)
        const baseRevision = sendingBase.get(itemId) ?? 0
        sendingBase.delete(itemId)
        if (sentSchema !== undefined)
          rememberUploaded(
            itemId,
            sentSchema,
            updatedAt,
            revision,
            baseRevision,
            sendingLocalRevision.get(itemId),
          )
        sendingLocalRevision.delete(itemId)
        // A criança apagou o desenho com este upload EM VOO (a lápide nasceu depois de o envio
        // começar)? Então a exclusão manda: a lápide FICA e passa a conhecer a revisão que o
        // commit acabou de confirmar, a base que o DELETE precisa levar. Limpar a lápide aqui
        // deixava o DELETE pendente sem ela e a próxima reconciliação trazia o desenho de volta;
        // mantê-la com a revisão velha fazia a reconciliação ler a revisão nova como "editado em
        // outro aparelho" e restaurar o que a criança apagou. A fila costuma segurar esta
        // confirmação quando o DELETE chega em voo, mas o adaptador não depende disso.
        const tombstone = marks.tombstone(itemId)
        if (tombstone && !tombstone.sent && tombstone.at >= startedAt) {
          marks.setTombstone(itemId, { ...tombstone, revision })
          return
        }
        // Apagou e DEPOIS salvou de novo o mesmo id (o id voltou): a lápide não vale mais.
        marks.clearTombstone(itemId)
      },
      ({ itemId }) => resolveStale(itemId),
    )
  }

  /**
   * Base vencida: outro aparelho subiu este desenho depois da última vez que este viu a
   * nuvem. A versão da nuvem entra como CÓPIA (id novo, "<nome>-copia"), a marca passa a
   * conhecer a revisão dela e o desenho daqui sobe de novo — nada se perde. Nuvem sem o
   * item (apagado lá) → sobe direto (a reserva aceita qualquer base numa linha apagada).
   */
  async function resolveStale(id: string): Promise<void> {
    const downloaded = await cloud.download(id)
    // Outro aparelho subiu este desenho num formato que este código não lê. Não vira cópia (a
    // cópia seria o desenho cortado) e não sobe de novo: a nuvem recusaria, e é o certo.
    if (downloaded && noteUnreadable(downloaded.summary)) return
    if (downloaded) {
      const parsed = assetFromJson(downloaded.json)
      const remote = parsed.asset ? sanitizePintaAsset(parsed.asset) : null
      const mine = await local.loadAssetById(id)
      // A versão da nuvem É a deste aparelho (mesmo `updatedAt`: outra aba deste perfil subiu
      // antes de as marcas se encontrarem): só avança a marca — cópia aqui seria uma duplicata.
      if (
        remote &&
        mine &&
        remote.updatedAt === mine.updatedAt &&
        (!hasFormat(mine.kind) || legacyDocument(remote) === legacyDocument(mine))
      ) {
        marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
        rememberDownloaded(remote, downloaded.summary.revision)
        return
      }
      // O registro daqui foi cortado por código mais antigo: não é um conflito de duas edições
      // boas. A versão da conta volta no mesmo id (a daqui fica como cópia) e nada sobe por cima.
      if (
        remote &&
        mine &&
        (lostFormat(mine) ||
          (hasFormat(mine.kind) &&
            schemaStampOf(remote) > schemaStampOf(mine) &&
            !signedFor(mine, schemaStampOf(remote), downloaded.summary.revision)))
      ) {
        await resolveLostFormat(id, downloaded)
        return
      }
      if (remote) {
        const taken = new Set((await local.listAllAssets()).map((a) => a.name))
        const copy: PintaWorkshopAsset = {
          ...remote,
          id: crypto.randomUUID(),
          name: copyName(remote.name, taken),
          updatedAt: now(),
        }
        await local.persistAssets([copy])
        emitChangedSoon()
        enqueue(copy)
        // Só rebaseia depois de guardar a edição remota. O formato dela foi conservado e
        // a próxima CAS pode usar essa revisão sem repetir o mesmo conflito indefinidamente.
        const current = await local.loadAssetById(id)
        if (
          current &&
          (schemaStampOf(current) >= schemaStampOf(remote) ||
            signedFor(current, schemaStampOf(remote), downloaded.summary.revision))
        )
          rememberDownloaded(remote, downloaded.summary.revision, current)
      }
      marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
    }
    const current = await local.loadAssetById(id)
    if (current) enqueue(current)
  }

  /**
   * O registro local perdeu recursos (`lostFormat`). Tratado como conflito em que a conta vence:
   * a versão da nuvem volta NO MESMO id e o registro daqui fica como `-copia` (id novo, sobe como
   * desenho novo), porque a outra aba pode ter pintado algo nele além de cortar. Nada sobe por
   * cima do item original.
   *
   * Não resolve agora, e tenta de novo na próxima subida ou reconciliação, quando: o desenho
   * está aberto no editor (não grava por baixo), a nuvem não respondeu com algo legível, ou a
   * conta guarda um formato que este código não lê. Nuvem SEM o item: não há versão inteira para
   * proteger; o que há aqui sobe.
   */
  async function resolveLostFormat(id: string, checkedDownload?: CloudDownload): Promise<void> {
    // Aberto no editor: nem baixa (cada autosave passaria por aqui). Fica para quando fechar.
    if (options.isAssetOpen?.(id)) {
      skippedOpen.add(id)
      return
    }
    const downloaded = checkedDownload ?? (await cloud.download(id))
    if (!downloaded || downloaded.summary.deletedAt) {
      formatMemory.delete(id)
      const current = await local.loadAssetById(id)
      if (current) enqueue(current)
      return
    }
    if (noteUnreadable(downloaded.summary)) return
    const parsed = assetFromJson(downloaded.json)
    const remote = parsed.asset ? sanitizePintaAsset(parsed.asset) : null
    if (!remote || remote.id !== id) return
    // Abriu o editor enquanto a nuvem respondia: não grava por baixo.
    if (options.isAssetOpen?.(id)) {
      skippedOpen.add(id)
      return
    }
    const mine = await local.loadAssetById(id)
    const others = (await local.listAllAssets()).filter((asset) => asset.id !== id)
    const taken = new Set(others.map((asset) => asset.name))
    const restored = taken.has(remote.name)
      ? { ...remote, name: uniqueAssetName(remote.name, taken) }
      : remote
    taken.add(restored.name)
    const copy: PintaWorkshopAsset | null =
      mine &&
      (mine.updatedAt !== remote.updatedAt || legacyDocument(mine) !== legacyDocument(remote))
        ? { ...mine, id: crypto.randomUUID(), name: copyName(mine.name, taken), updatedAt: now() }
        : null
    // Uma gravação só: ou entram a versão da conta e a cópia, ou nada muda.
    const replacement = inheritPintaLocalOrigin(restored, mine)
    await local.persistAssets(copy ? [replacement, copy] : [replacement])
    marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
    rememberDownloaded(replacement, downloaded.summary.revision)
    emitChangedSoon()
    if (copy) enqueue(copy)
    console.warn(
      '[pinta-nuvem] registro local cortado por código antigo: a versão da conta voltou',
      {
        itemId: id,
        copia: copy?.id ?? null,
      },
    )
  }

  /**
   * A nuvem recusou o DELETE (409: a base enviada não é a revisão corrente). Decidido por
   * REVISÃO, nunca por relógio (a régua do reconcile em `creations-sync.ts`): alguém EDITOU
   * depois (revisão corrente MAIOR que a conhecida pela lápide) → uma exclusão velha não vence
   * uma edição remota, a revisão corrente volta no mesmo id e a lápide só sai DEPOIS de gravar;
   * senão a exclusão é NOSSA e só a base estava errada → reenvia UMA vez com a revisão
   * autoritativa. ⚠️ Antes de 06/09 todo DELETE saía com base 0, caía aqui e o desenho
   * "voltava". Sem `currentRevision` (serviço antigo) a revisão vem do próprio download; nuvem
   * sem o item = lápide enviada.
   */
  async function resolveStaleRemove(
    id: string,
    info: { currentRevision?: number | undefined; retried?: boolean },
  ): Promise<void> {
    const tombstone = marks.tombstone(id)
    if (!tombstone) return
    let current = info.currentRevision
    let downloaded: Awaited<ReturnType<typeof cloud.download>> = null
    if (current === undefined) {
      downloaded = await cloud.download(id)
      if (!downloaded) {
        marks.setTombstone(id, { ...tombstone, sent: true })
        return
      }
      current = downloaded.summary.revision
    }
    const editedElsewhere = typeof tombstone.revision === 'number' && current > tombstone.revision
    if (!editedElsewhere && !info.retried) {
      marks.setTombstone(id, { ...tombstone, revision: current })
      cloud.enqueueRemove(
        id,
        current,
        ({ revision }) => marks.setTombstone(id, { at: tombstone.at, sent: true, revision }),
        ({ itemId, currentRevision }) =>
          resolveStaleRemove(itemId, { currentRevision, retried: true }),
      )
      return
    }
    downloaded ??= await cloud.download(id)
    if (!downloaded) {
      marks.setTombstone(id, { ...tombstone, sent: true })
      return
    }
    // Editado em outro aparelho num formato mais novo: restaurar aqui gravaria o desenho cortado.
    // A lápide fica; a exclusão não vence a edição e o desenho segue inteiro na conta.
    if (noteUnreadable(downloaded.summary)) return
    // ABERTO no editor agora? Não grava por baixo: o editor segura a versão antiga em memória e
    // o próximo autosave sobrescreveria o restauro. A lápide fica como está e a próxima
    // reconciliação, já com o desenho fechado, decide de novo.
    if (options.isAssetOpen?.(id)) return
    const parsed = assetFromJson(downloaded.json)
    const remote = parsed.asset ? sanitizePintaAsset(parsed.asset) : null
    if (!remote || remote.id !== id) return
    const taken = new Set(
      (await local.listAllAssets()).filter((asset) => asset.id !== id).map((asset) => asset.name),
    )
    const restored = taken.has(remote.name)
      ? { ...remote, name: uniqueAssetName(remote.name, taken) }
      : remote
    await local.persistAssets([restored])
    marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
    rememberDownloaded(restored, downloaded.summary.revision)
    marks.clearTombstone(id)
    emitChangedSoon()
    console.warn('[pinta-nuvem] exclusão desfeita: o desenho mudou em outro aparelho', {
      itemId: id,
    })
  }

  let paletteReadSequence = 0
  let paletteMinimumRevision = 0
  let paletteSyncInFlight: Promise<number> | null = null

  async function settlePaletteSubmission(seen: PaletteAccountSnapshot) {
    const transfer = seen.submission,
      base = seen.head,
      account = paletteAccount
    if (!transfer || !base || !account) return
    if (!cloud.confirmPalette)
      throw Error('A nuvem precisa confirmar o envio anterior das suas paletas.')
    const ready = () => !causalSession.signal.aborted
    let nonce = transfer.ticket.nonce
    let result: Awaited<ReturnType<CreationsCloud['upload']>>
    try {
      try {
        result = await cloud.confirmPalette(
          base,
          transfer.revision,
          transfer.ticket,
          causalSession.signal,
        )
      } catch (error) {
        if ((error as { code?: string }).code !== 'PINTA_PALETTE_UPLOAD_MISSING') throw error
        // After a crash before the PUT, reserve fresh single-use storage for the retained document.
        result = await cloud.upload(
          {
            itemId: PALETTE_LIBRARY_ITEM_ID,
            kind: PALETTE_LIBRARY_KIND,
            name: 'Minhas paletas',
            updatedAt: transfer.sent.updatedAt,
            baseRevision: base.revision,
            paletteHead: base,
            async preparePalette(revision, ticket) {
              const saved = await account.prepare(
                seen,
                { ticket, revision, sent: transfer.sent },
                ready,
                transfer.ticket.nonce,
              )
              if (saved) nonce = ticket.nonce
              return saved
            },
          },
          JSON.stringify(transfer.sent),
        )
      }
    } catch (error) {
      causalSession.signal.throwIfAborted()
      const code = (error as { code?: string }).code
      if (code !== 'CREATION_REVISION_MISMATCH' && code !== 'PINTA_PALETTE_CONTENT_INVALID')
        throw error
      const current = await account.inspect()
      if (current.submission?.ticket.nonce === nonce)
        await account.release(
          current,
          nonce,
          current.submission.revision,
          ready,
          code === 'PINTA_PALETTE_CONTENT_INVALID',
        )
      return
    }
    causalSession.signal.throwIfAborted()
    if (!result.paletteHead) throw Error('A nuvem não confirmou as paletas enviadas.')
    const acknowledged = await account.acknowledge(
      seen,
      transfer.sent,
      result.revision,
      ready,
      result.paletteHead,
      nonce,
    )
    if (acknowledged && ready()) {
      marks.set(PALETTE_LIBRARY_ITEM_ID, transfer.sent.updatedAt, result.revision)
      if (acknowledged.dirty) enqueuePaletteUpload()
    }
  }

  /** Sobe a biblioteca "Minhas paletas" (item especial) quando o registro local mudou. */
  function enqueuePaletteUpload(): void {
    if (!paletteAccount || causalSession.signal.aborted) return
    const account = paletteAccount
    let produced: PaletteAccountSnapshot | null = null
    let preparedNonce: string | undefined
    cloud.enqueueUpload(
      PALETTE_LIBRARY_ITEM_ID,
      async () => {
        let read = await account.inspect()
        if (read.head && !cloud.readPalette)
          throw Error(
            'Este dispositivo precisa confirmar a identidade da biblioteca de paletas para sincronizar.',
          )
        if (cloud.readPalette && (!read.head || read.needsHead || read.submission)) {
          await syncPaletteLibraryDirect()
          read = await account.inspect()
          if (!read.head || read.needsHead || read.submission)
            throw Error('A nuvem ainda não confirmou a biblioteca de paletas.')
        }
        if (read.rejected)
          throw Error(
            'A conta não aceitou esta biblioteca. As paletas continuam neste aparelho. Edite a paleta antes de tentar novamente.',
          )
        read = await account.inspect(0, () => !causalSession.signal.aborted, true)
        if (
          read.submission ||
          read.needsHead ||
          read.rejected ||
          !!read.head !== !!cloud.readPalette
        )
          throw Error('A biblioteca de paletas mudou enquanto o envio era preparado.')
        produced = read
        if (!read.dirty || !read.candidate || read.minimum > (read.revision ?? 0)) return null
        return {
          json: JSON.stringify(read.candidate),
          meta: {
            kind: PALETTE_LIBRARY_KIND,
            name: 'Minhas paletas',
            updatedAt: read.candidate.updatedAt,
            baseRevision: read.revision ?? 0,
            ...(read.head
              ? {
                  paletteHead: read.head,
                  async preparePalette(revision: number, ticket: PintaPaletteUploadCapability) {
                    const saved = await account.prepare(
                      read,
                      { ticket, revision, sent: read.candidate! },
                      () => !causalSession.signal.aborted,
                    )
                    if (saved) preparedNonce = ticket.nonce
                    return saved
                  },
                }
              : {}),
          },
        }
      },
      async ({ itemId, updatedAt, revision, paletteHead }) => {
        if (
          !produced?.candidate ||
          itemId !== PALETTE_LIBRARY_ITEM_ID ||
          updatedAt !== produced.candidate.updatedAt ||
          causalSession.signal.aborted
        )
          return
        const ack = await account.acknowledge(
          produced,
          produced.candidate,
          revision,
          () => !causalSession.signal.aborted,
          paletteHead,
          preparedNonce,
        )
        if (ack && !causalSession.signal.aborted) {
          marks.set(itemId, updatedAt, revision)
          marks.clearTombstone(itemId)
          if (ack.dirty) enqueuePaletteUpload()
        }
      },
      async ({ currentRevision }) => {
        if (causalSession.signal.aborted || !produced) return
        // A GET which started before an unversioned conflict cannot certify the reply.
        if ((!currentRevision || cloud.readPalette) && paletteSyncInFlight) paletteReadSequence++
        if (produced.head && (await account.inspect()).submission) {
          if (paletteSyncInFlight) paletteReadSequence++
          await syncPaletteLibraryDirect()
          return
        }
        if (
          !(await account.observeConflict(
            produced,
            cloud.readPalette ? 0 : (currentRevision ?? 0),
            () => !causalSession.signal.aborted,
          ))
        )
          return
        await syncPaletteLibraryDirect(cloud.readPalette ? 0 : currentRevision, true)
      },
    )
  }

  /** Read and merge the reserved item. A stale result asks the callers to refresh once. */
  async function resolvePaletteConflict(): Promise<number> {
    if (!paletteAccount)
      throw Error('Este armazenamento mantém suas paletas somente neste aparelho.')
    const signal = causalSession.signal
    signal.throwIfAborted()
    const sequence = paletteReadSequence
    const active = () => !signal.aborted && sequence === paletteReadSequence
    let token = await paletteAccount.inspect(0, () => !signal.aborted)
    if (token.submission) {
      await settlePaletteSubmission(token)
      token = await paletteAccount.inspect(0, () => !signal.aborted)
      if (token.submission) throw Error('A nuvem ainda está confirmando as suas paletas.')
    }
    signal.throwIfAborted()
    if (token.head && !cloud.readPalette)
      throw Error('A versão da nuvem precisa confirmar a identidade da biblioteca de paletas.')
    const qualified = await cloud.readPalette?.({ signal })
    const downloaded = qualified
      ? qualified.download
      : await cloud.download(PALETTE_LIBRARY_ITEM_ID, { signal })
    signal.throwIfAborted()
    if (!active() || (!downloaded && paletteMinimumRevision > 0)) return -1
    const summary = downloaded?.summary
    if (
      summary &&
      (summary.itemId !== PALETTE_LIBRARY_ITEM_ID ||
        summary.kind !== PALETTE_LIBRARY_KIND ||
        summary.revision < paletteMinimumRevision)
    )
      return -1
    const doc = downloaded ? readAccountPaletteLibrary(JSON.parse(downloaded.json)) : null
    if (downloaded && !doc) throw Error('Não consegui conferir a biblioteca de paletas da conta.')
    const result = await paletteAccount.receive(
      token,
      doc && summary
        ? { library: doc, revision: summary.revision, updatedAt: summary.itemUpdatedAt }
        : null,
      active,
      now(),
      marks.get(PALETTE_LIBRARY_ITEM_ID),
      qualified?.head,
    )
    signal.throwIfAborted()
    if (!result) return -1
    if (summary) marks.set(PALETTE_LIBRARY_ITEM_ID, summary.itemUpdatedAt, summary.revision)
    else {
      const last = marks.get(PALETTE_LIBRARY_ITEM_ID)
      if (last !== undefined) marks.set(PALETTE_LIBRARY_ITEM_ID, last, 0)
    }
    if (result.dirty) enqueuePaletteUpload()
    if (doc) emit({ type: 'palette-library-changed' })
    return result.revision ?? 0
  }

  async function syncPaletteLibraryDirect(
    minimumRevision = 0,
    conflictObserved = false,
  ): Promise<void> {
    if (!cloud.supported || !loadLibrary || !saveLibrary || causalSession.signal.aborted) return
    if (!paletteAccount)
      throw Error('Este armazenamento mantém suas paletas somente neste aparelho.')
    if (cloud.readPalette) minimumRevision = 0
    paletteMinimumRevision = Math.max(paletteMinimumRevision, minimumRevision)
    if (minimumRevision && !conflictObserved)
      await paletteAccount.inspect(minimumRevision, () => !causalSession.signal.aborted)
    for (let attempt = 0; attempt < 2; attempt++) {
      paletteMinimumRevision = Math.max(paletteMinimumRevision, minimumRevision)
      paletteSyncInFlight ??= resolvePaletteConflict()
        .catch((error) => {
          if (
            error instanceof DOMException &&
            error.name === 'AbortError' &&
            !causalSession.signal.aborted
          )
            return -1
          throw error
        })
        .finally(() => {
          paletteSyncInFlight = null
          paletteMinimumRevision = 0
        })
      const revision = await paletteSyncInFlight
      causalSession.signal.throwIfAborted()
      if (revision >= minimumRevision) return
    }
    throw Error('A biblioteca de paletas mudou durante a leitura. Tente novamente.')
  }

  function enqueueRemove(id: string): void {
    const at = now()
    // A revisão que ESTE aparelho conhece é a base do DELETE (a nuvem recusa base vencida).
    // Lida ANTES de a marca ser apagada: era o defeito de 06/09 (base 0 → 409 → restauro).
    const revision = marks.revision(id) ?? null
    marks.setTombstone(id, { at, sent: false, revision })
    cloud.enqueueRemove(
      id,
      revision ?? 0,
      ({ revision: confirmedRevision }) =>
        marks.setTombstone(id, { at, sent: true, revision: confirmedRevision }),
      ({ itemId, currentRevision }) => resolveStaleRemove(itemId, { currentRevision }),
    )
  }

  /** Desenhos da conta em formato mais novo que este código, por id. */
  const readIssues = new Map<string, PintaCloudReadIssue>()
  /** Anota o item se ele não pode ser lido aqui. Verdadeiro = pare, não leia o conteúdo. */
  function noteUnreadable(summary: CloudCreationSummary): boolean {
    if (summary.deletedAt || pintaCanReadFormatVersion(summary.formatVersion)) return false
    const known = readIssues.get(summary.itemId)
    readIssues.set(summary.itemId, {
      id: summary.itemId,
      name: summary.name.slice(0, MAX_NAME),
      status: 'unsupported',
      version: summary.formatVersion ?? 1,
    })
    if (!known) emitChangedSoon()
    return true
  }

  let reconcileInFlight: Promise<PintaWorkshopAsset[]> | null = null
  /** Quando a última reconciliação terminou (`-Infinity` = nunca). */
  let lastReconcileEndedAt = Number.NEGATIVE_INFINITY
  /** Ids que a última reconciliação PULOU por estarem abertos no editor. */
  const skippedOpen = new Set<string>()
  const listeners = new Set<(event: PintaCloudPersistenceEvent) => void>()
  const emit = (event: PintaCloudPersistenceEvent) => {
    for (const listener of listeners) listener(event)
  }
  const unsubscribeLocal = local.subscribe?.((event) => {
    if (
      event.type === 'recovered' ||
      event.type === 'changed' ||
      event.type === 'account-removal-returned' ||
      event.type === 'account-recovered'
    )
      emit(event)
  })
  // `changed` coalescido: cada desenho que desce avisaria uma vez; a galeria relê em lote.
  let changedTimer: ReturnType<typeof setTimeout> | null = null
  const emitChangedSoon = () => {
    if (changedTimer) return
    changedTimer = setTimeout(() => {
      changedTimer = null
      emit({ type: 'changed' })
    }, CHANGED_DEBOUNCE_MS)
  }
  const flushChanged = () => {
    if (changedTimer) {
      clearTimeout(changedTimer)
      changedTimer = null
      emit({ type: 'changed' })
    }
  }

  async function reconcile(localAssets: PintaWorkshopAsset[]): Promise<PintaWorkshopAsset[]> {
    if (!cloud.supported) return localAssets
    if (causalLocal && causalCloud && options.causal) {
      // The reserved palette item is independent even when the map graph cannot be downloaded.
      void syncPaletteLibraryDirect().catch(() => {})
      const started = now()
      const result = await syncPintaCausalAccount({
        local: causalLocal,
        cloud: causalCloud,
        reader: options.causal.reader ?? PINTA_MAX_READ_FORMAT_VERSION,
        writer: options.causal.writer,
        signal: causalSession.signal,
        withClosed: options.causal.withClosed,
        isOpen: (id) => options.isAssetOpen?.(id) ?? false,
        canContinue: () => now() - started < budgetMs,
      })
      knownLegacy = result.mode === 'legacy'
      if (result.mode === 'causal') {
        if (result.applied) {
          galleryEpoch = result.snapshot.epoch
          needsRetainedRecovery = false
          if ((await causalLocal.inspect()).pending.length > 0) wakeCausal()
        }
        return local.listAllAssets()
      }
    }
    // O que está na fila (um DELETE, o último autosave) sobe ANTES de a lista da nuvem ser lida:
    // senão a descida via o item apagado ainda vivo lá e reenviava a remoção à toa (ou, com a
    // revisão nova já confirmada, trazia o item de volta). Com teto, para a galeria não ficar
    // presa numa fila offline; a fila falhando não bloqueia a descida.
    await cloud.flush({ timeoutMs: FLUSH_BEFORE_PULL_MS }).catch(() => undefined)
    // O que não coube no orçamento (`deferred`) volta em passes seguidos, com folga.
    let current = localAssets
    for (let pass = 0; pass < MAX_DEFERRED_PASSES; pass += 1) {
      const deferred = await reconcilePass(current)
      if (deferred === 0) break
      await new Promise((resolve) => setTimeout(resolve, passDelayMs))
      current = await local.listAllAssets()
    }
    return local.listAllAssets()
  }

  async function reconcilePaletteSummary(
    paletteSummary: CloudCreationSummary | null,
  ): Promise<void> {
    if (paletteSummary) {
      if (marks.revision(PALETTE_LIBRARY_ITEM_ID) !== paletteSummary.revision) {
        try {
          await syncPaletteLibraryDirect(paletteSummary.revision)
        } catch {
          // A falha da biblioteca não bloqueia a galeria.
        }
      }
    } else if (loadLibrary) {
      void loadLibrary()
        .then((library) => {
          if (library && (library.palettes.length > 0 || library.removed.length > 0))
            enqueuePaletteUpload()
        })
        .catch(() => {})
    }
  }

  /** Um passe da reconciliação; devolve quantos itens ficaram de fora por tempo. */
  async function reconcilePass(localAssets: PintaWorkshopAsset[]): Promise<number> {
    const remote = await withTimeout(cloud.list(), LIST_TIMEOUT_MS)
    if (!remote) return 0
    skippedOpen.clear()
    // O item ESPECIAL da biblioteca sai da lista de ASSETS antes do reconcile
    // (o sanitize o descartaria e ele viraria "desenho corrompido" no relatório).
    const paletteSummary = remote.find((s) => s.itemId === PALETTE_LIBRARY_ITEM_ID) ?? null
    const assetSummaries = paletteSummary
      ? remote.filter((s) => s.itemId !== PALETTE_LIBRARY_ITEM_ID)
      : remote
    await reconcilePaletteSummary(paletteSummary)
    // Refeito a cada passe: um item que saiu da nuvem (ou uma página já atualizada) limpa o aviso.
    const before = readIssues.size
    readIssues.clear()
    for (const summary of assetSummaries) noteUnreadable(summary)
    if (before !== readIssues.size) emitChangedSoon()
    const takenNames = new Set(localAssets.map((a) => a.name))
    const nameOwner = new Map(localAssets.map((a) => [a.name, a.id]))
    const privateIds = new Set(
      localAssets.filter((asset) => !isLegacyWorkshopAsset(asset)).map((asset) => asset.id),
    )
    const report = await reconcileCreations<PintaWorkshopAsset, PintaWorkshopAsset>({
      // Nenhum dos dois lados de um item ilegível entra na reconciliação por carimbo de tempo:
      // carimbos iguais não podem dar por sincronizado um desenho que este código não lê, e a
      // cópia local (se houver) não pode subir por cima dele.
      local: localAssets.filter((asset) => !readIssues.has(asset.id) && !privateIds.has(asset.id)),
      cloud: assetSummaries.filter(
        (summary) => !readIssues.has(summary.itemId) && !privateIds.has(summary.itemId),
      ),
      marks,
      hasLocalChanges: (asset, at) =>
        pintaLocalRevisionOf(asset) ? hasLocalChanges(asset, at) : undefined,
      now,
      budgetMs,
      // Peças ANTES dos mapas: o `tilesetId` do mapa aponta para elas.
      order: (a, b) => Number(TILESET_KINDS.has(b.kind)) - Number(TILESET_KINDS.has(a.kind)),
      // Aberto no editor: nem cópia nem gravação (ver `isAssetOpen`); anota para trazer ao fechar.
      isBusy: (itemId) => {
        const busy = options.isAssetOpen?.(itemId) ?? false
        if (busy) skippedOpen.add(itemId)
        return busy
      },
      // Mudou no disco depois do retrato desta reconciliação (autosave/renomear no meio)?
      // Não grava por cima: a subida dessa edição resolve (base vencida → cópia).
      localUpdatedAt: async (itemId) => (await local.loadAssetById(itemId))?.updatedAt ?? null,
      fetch: async (summary: CloudCreationSummary, signal: AbortSignal) => {
        const downloaded = await cloud.download(summary.itemId, { signal })
        // O arquivo pode ter mudado entre a listagem e o download.
        if (!downloaded || noteUnreadable(downloaded.summary)) return null
        if (downloaded.summary.revision !== summary.revision) return null
        const parsed = assetFromJson(downloaded.json)
        const asset = parsed.asset ? sanitizePintaAsset(parsed.asset) : null
        if (!asset || asset.id !== summary.itemId) return null
        return asset
      },
      apply: async (summary, asset) => {
        // Nome já usado por OUTRO desenho local: sufixo (a galeria exige nome único).
        const owner = nameOwner.get(asset.name)
        const named =
          owner && owner !== asset.id
            ? { ...asset, name: uniqueAssetName(asset.name, takenNames) }
            : asset
        // Reserva o nome ANTES do primeiro `await`: os workers da reconciliação rodam em
        // paralelo e dois assets homônimos não podem escolher o mesmo sufixo enquanto a
        // primeira persistência ainda está em voo.
        takenNames.add(named.name)
        nameOwner.set(named.name, named.id)
        // Grava DIRETO no local (id preservado), fora do embrulho: não é edição.
        const replacement = inheritPintaLocalOrigin(
          named,
          localAssets.find((a) => a.id === named.id),
        )
        await local.persistAssets([replacement])
        // O local ficou igual à conta: é este o carimbo a comparar daqui em diante.
        rememberDownloaded(replacement, summary.revision)
        emitChangedSoon()
        return true
      },
      keepLocalCopy: async (item) => {
        const copy: PintaWorkshopAsset = {
          ...item,
          id: crypto.randomUUID(),
          name: copyName(item.name, takenNames),
          updatedAt: now(),
        }
        takenNames.add(copy.name)
        nameOwner.set(copy.name, copy.id)
        await local.persistAssets([copy])
        emitChangedSoon()
        return {
          // A cópia só entra na fila quando a substituição do original foi confirmada.
          commit: () => enqueue(copy),
          rollback: async () => {
            await local.deleteAsset(copy.id)
            if (nameOwner.get(copy.name) === copy.id) {
              nameOwner.delete(copy.name)
              takenNames.delete(copy.name)
            }
            emitChangedSoon()
          },
        }
      },
      deleteLocal: async (itemId) => {
        const item = localAssets.find((asset) => asset.id === itemId)
        await local.deleteAsset(itemId, item)
        formatMemory.delete(itemId)
        if (item && nameOwner.get(item.name) === itemId) {
          nameOwner.delete(item.name)
          takenNames.delete(item.name)
        }
        emitChangedSoon()
        return true
      },
      push: (item) => enqueue(item),
      remove: (itemId, cloudRevision) => {
        // A base é a revisão que a nuvem acabou de listar: a única que o servidor aceita.
        cloud.enqueueRemove(
          itemId,
          cloudRevision,
          ({ revision }) => {
            const tombstone = marks.tombstone(itemId)
            if (tombstone) marks.setTombstone(itemId, { ...tombstone, sent: true, revision })
          },
          ({ itemId: staleId, currentRevision }) =>
            resolveStaleRemove(staleId, { currentRevision }),
        )
      },
    })
    return report.deferred
  }

  /** Dispara uma reconciliação (single-flight) e avisa o pacote do começo e do fim. */
  function startReconcile(
    localAssets: PintaWorkshopAsset[] | (() => Promise<PintaWorkshopAsset[]>),
  ): void {
    if (!cloud.supported || reconcileInFlight || causalSession.signal.aborted) return
    // Reabrir a galeria também respeita a espera da fonte.
    const remaining = causalPausedUntil - Date.now()
    if (remaining > 0) {
      scheduleCausalRetry(remaining)
      return
    }
    // The focal index can return before the full inventory is decoded. Announce
    // and own that pending read now, so deep links wait and repeat loads join it.
    emit({ type: 'sync-start' })
    reconcileInFlight = perfSpanAsync('kids:pinta:reconcile', async () =>
      reconcile(typeof localAssets === 'function' ? await localAssets() : localAssets),
    )
      .then(async (assets) => {
        await reportCausalQueue().catch(() => {})
        return assets
      })
      .catch(async (error) => {
        await reportCausalQueue(error).catch(() => {})
        return typeof localAssets === 'function' ? [] : localAssets
      })
      .finally(() => {
        lastReconcileEndedAt = now()
        reconcileInFlight = null
        flushChanged()
        emit({ type: 'sync-end' })
      })
  }

  // Fechou um desenho que a descida PULOU por estar aberto: traz a versão da nuvem agora
  // (fora do intervalo mínimo — é um pedido pontual, não uma releitura em laço).
  let unsubscribeOpenState: (() => void) | null =
    options.subscribeAssetOpenState?.((event) => {
      if (event.type !== 'closed') return
      if (openConflict === event.id) {
        openConflict = undefined
        void reportCausalQueue().catch(() => {})
      }
      if (lastRemap?.source.id === event.id) lastRemap = undefined
      if (causalLocal && causalCloud) wakeCausal()
      if (!skippedOpen.has(event.id)) return
      skippedOpen.delete(event.id)
      startReconcile(() => local.listAllAssets())
    }) ?? null

  if (causalLocal && causalCloud && typeof window !== 'undefined')
    window.addEventListener('online', wakeCausal)
  /**
   * Uma versão da fila (selada, pendente ou sem época) que não bate com o que este aparelho lê
   * pede os arquivos guardados antes de qualquer gravação. A galeria inteira e o índice da galeria
   * focal passam pela mesma conta, com as revisões que cada um leu.
   */
  async function refreshRetainedRecovery(
    observed: ReadonlyMap<string, string | undefined>,
  ): Promise<void> {
    if (!causalLocal || !causalCloud || needsRetainedRecovery) return
    const state = await causalLocal.inspect()
    const latest = new Map([
      ...(state.sealed?.local.members ?? []).map(
        (part) =>
          [
            part.itemId,
            { localRevision: part.localRevision, deleted: part.action === 'delete' },
          ] as const,
      ),
      ...state.pending.flatMap((group) =>
        group.members.map(
          (part) =>
            [
              part.itemId,
              { localRevision: part.localRevision, deleted: part.action === 'delete' },
            ] as const,
        ),
      ),
      ...(state.unbased?.members ?? []).map((part) => [part.itemId, part] as const),
    ])
    const differs = (id: string, revision: string) => observed.get(id) !== revision
    const inherited = [...(state.sealed ? [state.sealed.local] : []), ...state.pending].filter(
      ({ opId }) => !state.pins?.has(opId),
    )
    needsRetainedRecovery =
      [...latest].some(([id, version]) => !version.deleted && differs(id, version.localRevision)) ||
      inherited.some(({ readSet }) =>
        readSet.some((edge) => {
          if (edge.source === 'unit') return false
          if (edge.source === 'predecessor') return differs(edge.targetId, edge.base.localRevision)
          const mark = state.confirmed.get(edge.targetId)
          return (
            !mark ||
            mark.deleted ||
            mark.revision !== edge.revision ||
            mark.sha256 !== edge.sha256 ||
            (mark.layoutRevision ?? undefined) !== edge.layoutRevision ||
            differs(edge.targetId, mark.localRevision)
          )
        }),
      ) ||
      (!!state.unbased &&
        !state.pins?.has(state.unbased.opId) &&
        state.unbased.readSet.some(
          ({ targetId, localRevision }) => !!localRevision && differs(targetId, localRevision),
        ))
  }

  /**
   * A galeria focal pela conta (23/11/2026). O índice do armazenamento é lido ao lado da fila V4
   * e passa pela mesma conta de recuperação da galeria inteira; se ela pedir os arquivos
   * guardados, a galeria cai no inventário completo (`null`). A reconciliação com a nuvem não
   * espera o inventário: ele é decodificado em segundo plano, como na carga de sempre.
   */
  async function listCausalGalleryIndex(): Promise<RegionGalleryIndex | null> {
    if (!causalLocal || !causalCloud || !local.listGalleryIndex || needsRetainedRecovery)
      return null
    const index = await local.listGalleryIndex({ causal: true })
    if (!index) return null
    await refreshRetainedRecovery(
      new Map([
        ...index.assets.map((asset) => [asset.id, pintaLocalRevisionOf(asset)] as const),
        ...index.cards.map((card) => [card.id, card.revision] as const),
      ]),
    )
    if (needsRetainedRecovery) return null
    for (const asset of index.assets) {
      observeUnverifiedBase(asset)
      lostFormat(asset)
    }
    if (now() - lastReconcileEndedAt >= reconcileMinIntervalMs)
      startReconcile(() => local.listAllAssets())
    return index
  }

  const accountConfirmation: PintaPersistenceLike['accountConfirmation'] =
    causalLocal && causalCloud
      ? {
          async confirm(id, confirmation) {
            const signal = AbortSignal.any([
              causalSession.signal,
              AbortSignal.timeout(confirmation?.timeoutMs ?? 15_000),
            ])
            const snapshot = await probeCausal(signal)
            if (!snapshot) return cloud.confirm(id, confirmation)
            await flushPintaCausalOutbox({
              local: causalLocal,
              cloud: causalCloud,
              reader: options.causal?.reader ?? PINTA_MAX_READ_FORMAT_VERSION,
              writer: options.causal?.writer,
              inventoryFloor: snapshot.requiredFormat,
              signal,
            })
            const { pending, sealed, confirmed } = await causalLocal.inspect()
            if (
              !confirmed.get(id)?.sha256 ||
              pending.some((unit) => unit.members.some((member) => member.itemId === id)) ||
              sealed?.local.members.some((member) => member.itemId === id)
            )
              throw Error('A versão do desenho ainda não foi confirmada na conta')
          },
          async download(id) {
            if (!(await causalLocal.inspect()).protocolKnown) return cloud.download(id)
            const signal = causalSession.signal
            const snapshot = await probeCausal()
            const entry = snapshot?.entries.find((item) => item.itemId === id)
            if (!snapshot || !entry) return null
            const json = await readPintaCausalJson(
              await causalCloud.download(entry, snapshot.epoch, signal),
              signal,
            )
            await causalCloud.verifyEpoch(snapshot.epoch, signal)
            const updatedAt = Date.parse(entry.itemUpdatedAt)
            return {
              json,
              summary: { ...entry, itemUpdatedAt: updatedAt, syncedAt: updatedAt, thumb: null },
              parts: [],
              fetchPart: async () => {
                throw Error('O desenho não tem partes separadas.')
              },
            }
          },
        }
      : undefined
  return {
    ...(causalLocal && causalCloud && cloud.supported
      ? {
          watchGallery: () =>
            watchPintaGallery({
              session: causalSession.signal,
              ready: () =>
                !knownLegacy &&
                !needsRetainedRecovery &&
                !reconcileInFlight &&
                !causalTimer &&
                !causalRetryTimer &&
                causalPausedUntil <= Date.now(),
              epoch: () => galleryEpoch,
              verify: (epoch, signal) => causalCloud.verifyEpoch(epoch, signal),
              refresh: () => startReconcile(() => local.listAllAssets()),
            }),
        }
      : {}),
    refreshGallery() {
      startReconcile(() => local.listAllAssets())
    },
    async renameSaved(id, name) {
      if (!cloud.supported) return false
      if (causalLocal && causalCloud) {
        const { pending, sealed, confirmed } = await causalLocal.inspect()
        if (
          pending.some((unit) => unit.members.some((member) => member.itemId === id)) ||
          sealed?.local.members.some((member) => member.itemId === id)
        )
          return false
        const snapshot = await probeCausal()
        if (snapshot) {
          const entry = snapshot.entries.find((item) => item.itemId === id)
          return (
            entry?.name === name && !!entry.sha256 && entry.sha256 === confirmed.get(id)?.sha256
          )
        }
      }
      await cloud.confirm(id, { timeoutMs: 15_000 })
      return (await cloud.peek(id))?.summary.name === name
    },
    async restoreEmptyGallery() {
      if (!cloud.supported) return
      const items = await local.listAllAssets()
      if (items.length === 0) await reconcile(items)
    },
    ...(local.workshopReader ? { workshopReader: true } : {}),
    ...(local.nativeWriterVersion !== undefined
      ? { nativeWriterVersion: local.nativeWriterVersion }
      : {}),
    ...(causalLocal && causalCloud && options.causal
      ? {
          observesReferences: true as const,
          needsRetainedRecovery: () => needsRetainedRecovery,
          loadRetainedRecoveryFiles,
          describeRetainedRecovery,
          prepareTileRemap,
          holdOpen: options.causal.holdOpen,
          accountConfirmation,
          ...(local.openRegionSession
            ? {
                openRegionSession: (id: string, signal?: AbortSignal) =>
                  openCausalRegionSession(id, signal),
              }
            : {}),
          ...(local.openRegionSession && local.listGalleryIndex
            ? { listGalleryIndex: () => listCausalGalleryIndex() }
            : {}),
        }
      : {}),
    async persistAsset(asset, context) {
      if (await stageCausal([asset], context)) return
      await observeBeforeWrite(asset)
      noteWrittenHere(asset)
      try {
        await local.persistAsset(asset)
      } catch (error) {
        if (error instanceof PintaLocalConflictError)
          for (const copy of error.forks.values()) enqueue(copy)
        throw error
      }
      enqueue(asset)
    },
    async persistAssets(assets, context) {
      if (await stageCausal(assets, context)) return
      for (const asset of assets) await observeBeforeWrite(asset)
      for (const asset of assets) noteWrittenHere(asset)
      try {
        await local.persistAssets(assets)
      } catch (error) {
        if (error instanceof PintaLocalConflictError)
          for (const copy of error.forks.values()) enqueue(copy)
        throw error
      }
      for (const asset of assets) enqueue(asset)
    },
    async deleteAsset(id, base) {
      if (await stageCausal([], undefined, { id, before: base })) return
      await local.deleteAsset(id, base)
      // A lápide (com a revisão conhecida) ANTES de apagar a marca.
      enqueueRemove(id)
      marks.delete(id)
      formatMemory.delete(id)
      unverifiedBases.delete(id)
      observedRevisions.delete(id)
      verifiedLegacy.delete(id)
    },
    async loadAssetById(id) {
      const asset = await local.loadAssetById(id)
      // Marca o corte ANTES de o editor abrir e salvar por cima (a assinatura da gravação dele
      // esconderia o corte da subida).
      if (asset) {
        const entry = formatMemory.get(id),
          signature = entry?.signature
        if (
          signature &&
          signature.at === asset.updatedAt &&
          signature.schema === schemaStampOf(asset) &&
          signature.maxSchema >= (entry?.schema ?? 0)
        )
          observedRevisions.set(id, signature.revision)
        observeUnverifiedBase(asset)
        lostFormat(asset)
      }
      return asset
    },
    async listAllAssets() {
      const localAssets = await local.listAllAssets()
      await refreshRetainedRecovery(
        new Map(localAssets.map((asset) => [asset.id, pintaLocalRevisionOf(asset)])),
      )
      for (const asset of localAssets) {
        observeUnverifiedBase(asset)
        lostFormat(asset)
      }
      // A galeria abre AGORA com o que há neste aparelho; a reconciliação com a nuvem corre
      // em segundo plano (single-flight) e avisa o pacote: `sync-start` → a galeria mostra
      // "buscando…", `changed` a cada lote que desce (a galeria relê), `sync-end` no fim.
      // Antes a galeria esperava a lista da nuvem (até 4 s) + a descida (6 s) a CADA carga.
      // Uma reconciliação por carga (e nunca em laço): as releituras que a própria
      // reconciliação provoca (`changed`/`sync-end` → a galeria relê) passam aqui de novo e
      // NÃO podem abrir outra — ver `RECONCILE_MIN_INTERVAL_MS`.
      if (now() - lastReconcileEndedAt >= reconcileMinIntervalMs) startReconcile(localAssets)
      return localAssets
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getReadIssues: () => [
      ...new Map(
        [...(local.getReadIssues?.() ?? []), ...readIssues.values()].map((issue) => [
          issue.id,
          issue,
        ]),
      ).values(),
    ],
    async syncPaletteLibrary() {
      // Palettes keep their independent document; adopted galleries refuse the
      // old asset inventory even though this item's direct download stays valid.
      await syncPaletteLibraryDirect()
    },
    // A biblioteca "Minhas paletas": leitura direta; salvar TAMBÉM enfileira a
    // subida do item especial. Os métodos só existem quando o local os tem
    // (armazenamento sem eles = biblioteca desligada, e o wrapper não inventa).
    ...(loadLibrary ? { loadPaletteLibrary: () => loadLibrary() } : {}),
    ...(saveLibrary
      ? {
          savePaletteLibrary: async (
            library: PaletteLibrary,
            ready?: () => boolean,
            observed?: PaletteLibrary,
          ) => {
            const saved = await saveLibrary(library, ready, observed)
            enqueuePaletteUpload()
            return saved
          },
        }
      : {}),
    dispose() {
      causalSession.abort()
      if (causalTimer) clearTimeout(causalTimer)
      if (causalRetryTimer) clearTimeout(causalRetryTimer)
      if (typeof window !== 'undefined') window.removeEventListener('online', wakeCausal)
      unsubscribeLocal?.()
      unsubscribeOpenState?.()
      unsubscribeOpenState = null
      unverifiedBases.clear()
      observedRevisions.clear()
      verifiedLegacy.clear()
    },
  }
}
