/**
 * "Guardado na sua conta" para o ESTÚDIO COMPLETO: liga o espelho do pacote
 * (`setStudioCloudMirror`) à fila da nuvem e faz a DESCIDA em segundo plano.
 *
 * O que sobe: o `Project` relido do disco na hora de subir (`loadProjectSnapshotForCloud`
 * — com blocos e assets); assim renomear, duplicar e a troca de desenho pelo Pinta também
 * sobem, e a fila sempre manda o estado mais recente. Projeto COM assets sobe em PARTES
 * (19/08/2026): o blob principal é um MANIFESTO (`sz-studio-parts` v1: o programa — o
 * `Project` sem os assets — e a lista de hashes dos assets, na ordem) e cada asset é uma
 * parte endereçada por conteúdo (SHA-256 do JSON canônico do `ProjectAsset`); a fila
 * declara os hashes e só comprime/envia as partes que a nuvem NÃO tem — editar blocos por
 * um minuto sobe só manifestos de KB, trocar um desenho sobe uma parte. Sem assets, ou sem
 * `crypto.subtle`, sobe o `Project` inteiro como antes (o servidor solta as partes). O nome
 * é cortado no teto do índice (120): o Estúdio aceita até 200 e um 400 deixaria o jogo sem
 * subir para sempre.
 *
 * O que desce é resolvido primeiro (`resolveCloudProject`: manifesto → as partes que este
 * aparelho já tem do MESMO projeto, por hash, não são baixadas; as outras descem, com o
 * hash conferido; blob antigo passa direto) e CONFERIDO sem gravar
 * (`validateCloudProjectSnapshot`: id, tetos e o saneamento ESTRITO — blocos/programa que
 * esta versão não reconhece RECUSAM a descida em vez de gravar um jogo esvaziado) e só então
 * entra por `restoreProjectFromCloud` (id conferido e datas preservados, SUBSTITUINDO
 * blocos/capa antigos, SEM acordar o espelho). Conflito real → o local vira
 * "<nome> (deste computador)" por `importProjectSnapshot` (id novo), DEPOIS de a
 * descida ter sido baixada e validada, antes de a nuvem substituir.
 *
 * Marcas de sincronia avançam SÓ com o commit confirmado (`onUploaded`) ou com uma
 * descida gravada — e guardam a REVISÃO da nuvem, que vai como `baseRevision` na
 * próxima reserva. Base vencida (outro aparelho subiu antes) → `onStale`: a versão da
 * nuvem entra como "<nome> (de outro aparelho)" (id novo, sobe pelo espelho), a marca
 * avança para a revisão dela e o jogo daqui sobe de novo — os dois sobrevivem, e o
 * jogo ABERTO no editor continua sendo o jogo (o id fica com ele). Apagar grava LÁPIDE
 * local (ver `creations-sync.ts`).
 *
 * A descida (`pullMissing`) é single-flight: duas chamadas em voo (StrictMode, remontagem
 * rápida) usam a mesma reconciliação — senão um conflito virava duas cópias.
 *
 * O módulo do Estúdio é carregado dinamicamente pelo host (Monaco/Blockly não
 * rodam no SSR): as funções chegam por parâmetro, nunca por import estático.
 */
import {
  canReadStudioSealedStorage,
  STUDIO_SEALED_PARTS_VERSION,
  STUDIO_SEALED_STORAGE_READER,
  StudioSealedManifestSchema,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  STUDIO_PARTS_FORMAT,
  STUDIO_PARTS_VERSION,
  STUDIO_PROJECT_FORMAT_VERSION,
  STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
} from '@sistemazero/core/studio'
import {
  assertLegacyStudioProjectMaterials,
  hasRegionalPintaReference,
} from '@sistemazero/core/studio/pinta-regional-reference'
import { studioProjectIndexName } from '@sistemazero/core/studio/project-index-name'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'

export { STUDIO_PARTS_FORMAT, STUDIO_PARTS_VERSION } from '@sistemazero/core/studio'

import {
  type CloudCreationSummary,
  type CloudDownload,
  CloudListTimeoutError,
  type CloudPart,
  type CreationsCloud,
  canonicalJson,
  hashSupported,
  sha256Hex,
} from './creations-cloud'
import { createStoredSyncedMarks, reconcileCreations, type SyncedMarks } from './creations-sync'
import {
  clearPensaRestore,
  isPensaRestorePending,
  pensaRestoreRevision,
} from './pensa-restore-pending'
import { perfSpanAsync } from './perf'

/** O pedaço do módulo `@sistemazero/studio` que este adaptador usa. */
export interface StudioCloudModule {
  setStudioCloudMirror(
    mirror: {
      onChanged(id: string): void
      onDeleted(id: string): void
      /** A MINIATURA do projeto foi gravada (capa do card): aviso à parte do `onChanged`. */
      onThumbChanged?(id: string): void
    } | null,
  ): void
  loadProjectSnapshotForCloud(
    id: string,
    opts?: { namespace?: string },
  ): Promise<StudioProjectLike | null>
  restoreProjectFromCloud(
    raw: unknown,
    opts?: {
      expectedId?: string
      namespace?: string
      /** A miniatura que a nuvem listou para o item (gravada junto com o snapshot). */
      thumb?: string | null
    },
  ): Promise<{ project: StudioProjectLike; warnings: string[] }>
  /** O mesmo saneamento do restauro, SEM gravar (a descida confere antes de tocar no disco). */
  validateCloudProjectSnapshot(
    raw: unknown,
    opts?: { expectedId?: string },
  ): Promise<{ project: StudioProjectLike; warnings: string[] }>
  importProjectSnapshot(
    raw: unknown,
    opts?: {
      name?: string
      namespace?: string
      silent?: boolean
      /** A miniatura a gravar junto (a cópia de conflito nasce com a capa que a nuvem listou). */
      thumb?: string | null
    },
  ): Promise<{ project: StudioProjectLike; warnings: string[] }>
  discardImportedProjectSnapshot(id: string, opts?: { namespace?: string }): Promise<void>
  createLocalPersistenceAdapter(opts?: { namespace?: string }): {
    list?: () => Promise<Array<{ id: string; name: string; updatedAt: number }>>
  }
  /**
   * Opcional: SÓ a partição de assets de um projeto do perfil (sem meta/blocos). A descida
   * de um projeto em partes reaproveita o que já está neste aparelho (mesmo hash).
   */
  loadProjectAssetsSnapshotForCloud?(id: string, opts?: { namespace?: string }): Promise<unknown[]>
  /** Opcional: a lista LEVE (sem capas) do perfil — a descida só compara ids e datas. */
  listProjectSummariesLightForCloud?(opts?: {
    namespace?: string
  }): Promise<Array<{ id: string; name: string; updatedAt: number }>>
  /** Opcional: o resumo (meta) de UM projeto do perfil; `null` = não existe. */
  loadProjectSummaryForCloud?(
    id: string,
    opts?: { namespace?: string },
  ): Promise<{ id: string; name: string; updatedAt: number } | null>
  /**
   * Opcional: o projeto está ABERTO em algum editor da página? A descida nem copia nem
   * restaura um projeto aberto (o restauro seria recusado pela guarda — e a cópia de conflito
   * ficaria órfã a cada passe); fica para a próxima carga, ou a subida cai em base vencida.
   */
  isProjectOpenAnywhere?(id: string): boolean
  /**
   * Opcional: a miniatura do card de um projeto, reduzida até caber em `maxChars` (o teto do
   * índice da nuvem); `null` = sem capa aqui ou sem canvas. Vai em `meta.thumb` na subida.
   */
  loadProjectThumbForCloud?(
    id: string,
    opts?: { namespace?: string; maxChars?: number },
  ): Promise<string | null>
  /**
   * Opcional: grava as miniaturas que a nuvem listou nos projetos que já existem aqui SEM capa
   * (sincronizados antes de a capa viajar, ou nunca abertos neste aparelho), sem baixar blob.
   */
  adoptCloudProjectThumbs?(
    items: ReadonlyArray<{ id: string; thumb: string }>,
    opts?: { namespace?: string },
  ): Promise<number>
}

/** O mínimo do `Project` que a nuvem precisa ler. */
export interface StudioProjectLike {
  id: string
  name: string
  kind?: string
  formatVersion?: number
  updatedAt: number
  /** Os assets embutidos (desenhos/sons): viram PARTES na subida. */
  assets?: unknown[]
}

/** O blob principal de um projeto guardado em partes. */

export interface StudioPartsManifest {
  format: typeof STUDIO_PARTS_FORMAT
  version: typeof STUDIO_PARTS_VERSION
  /** O `Project` SEM os assets (`assets: []`). */
  program: Record<string, unknown>
  /** Hashes das partes NA ORDEM dos assets (o saneamento dedupa/orça "primeiro que chega"). */
  assets: string[]
}

export function isStudioPartsManifest(raw: unknown): raw is StudioPartsManifest {
  if (!raw || typeof raw !== 'object') return false
  const value = raw as Record<string, unknown>
  return (
    value.format === STUDIO_PARTS_FORMAT &&
    value.version === STUDIO_PARTS_VERSION &&
    !!value.program &&
    typeof value.program === 'object' &&
    Array.isArray(value.assets) &&
    value.assets.every((hash) => typeof hash === 'string')
  )
}

/** Descidas de partes em paralelo (briga com banda e com o compasso da fila). */
const PART_FETCH_CONCURRENCY = 3

/**
 * Monta o que sobe: com assets (e SHA-256 disponível), o manifesto + uma parte por asset;
 * senão, o `Project` inteiro (fio simples). `text()` recalcula o JSON canônico só quando a
 * parte precisa subir — o produtor não segura uma cópia de cada asset em memória.
 */
export async function buildStudioCloudSnapshot(
  project: StudioProjectLike,
): Promise<{ json: string; parts?: CloudPart[] }> {
  // A producer can outlive an editor change while the digest yields. Capture the
  // complete authored input once so hashes and lazy part text describe one revision.
  const captured = copyStudioProjectJson(project)
  if (!captured || typeof captured !== 'object' || Array.isArray(captured))
    throw new Error('O projeto não é um documento válido.')
  const assets: unknown[] =
    'assets' in captured && Array.isArray(captured.assets) ? captured.assets : []
  const regional = assets.some(hasRegionalPintaReference)
  const projectFormat = 'formatVersion' in captured ? captured.formatVersion : undefined
  if (regional) {
    if (
      !hashSupported() ||
      (projectFormat !== STUDIO_PROJECT_FORMAT_VERSION &&
        projectFormat !== STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION)
    )
      throw new Error(
        'Esta versão não consegue guardar o cenário na conta. O original foi preservado.',
      )
    const { admitRegionalProjectAssets } = await import(
      '@sistemazero/studio/pinta-regional-admission'
    )
    await admitRegionalProjectAssets(assets)
  } else assertLegacyStudioProjectMaterials(captured)
  if (assets.length === 0 || !hashSupported()) return { json: JSON.stringify(captured) }
  // Um asset por vez: o pico de memória é UM JSON canônico (um cenário pode ter MB), não
  // todos de uma vez — e o digest já roda fora da main thread.
  const hashes = await perfSpanAsync(
    'kids:studio:hash',
    async () => {
      const out: string[] = []
      for (const asset of assets) out.push(await sha256Hex(canonicalJson(asset)))
      return out
    },
    { assets: assets.length },
  )
  const manifest = regional
    ? StudioSealedManifestSchema.parse({
        format: STUDIO_PARTS_FORMAT,
        version: STUDIO_SEALED_PARTS_VERSION,
        requirements: {
          envelopeVersion: STUDIO_SEALED_PARTS_VERSION,
          projectFormat,
          materials: 'pinta-region-5',
          ...('programmingLanguage' in captured && captured.programmingLanguage === 'python'
            ? { programmingLanguage: 'python' }
            : {}),
        },
        program: { ...captured, assets: [] },
        assets: hashes,
      })
    : {
        format: STUDIO_PARTS_FORMAT,
        version: STUDIO_PARTS_VERSION,
        program: { ...captured, assets: [] },
        assets: hashes,
      }
  return {
    json: JSON.stringify(manifest),
    parts: hashes.map((hash, index) => ({
      hash,
      text: () => canonicalJson(assets[index]),
    })),
  }
}

/**
 * Resolve o que desceu num `Project` completo: manifesto → monta `program + assets` (as partes
 * que este aparelho já tem, `localAssets`, não são baixadas; as outras descem com o hash
 * conferido); blob antigo (o `Project` inteiro) passa direto. Exportada para o rascunho da aula
 * (`lesson-draft-cloud.ts`), que monta o projeto do mesmo jeito.
 */
export async function resolveStudioCloudDocument(
  downloaded: CloudDownload,
  localAssets: readonly unknown[] | (() => Promise<readonly unknown[]>),
): Promise<unknown> {
  const raw = JSON.parse(downloaded.json) as unknown
  const receipt = downloaded.studioSealReceipt
  const sealedOrFuture =
    receipt !== undefined ||
    (raw !== null &&
      typeof raw === 'object' &&
      'format' in raw &&
      raw.format === STUDIO_PARTS_FORMAT &&
      (!('version' in raw) || raw.version !== STUDIO_PARTS_VERSION))
  let manifest: Pick<StudioPartsManifest, 'program' | 'assets'>
  if (sealedOrFuture) {
    const parsed = StudioSealedManifestSchema.safeParse(raw)
    if (
      !receipt ||
      !hashSupported() ||
      !canReadStudioSealedStorage(STUDIO_SEALED_STORAGE_READER, receipt.requirements) ||
      !parsed.success ||
      canonicalJson(parsed.data.requirements) !== canonicalJson(receipt.requirements) ||
      parsed.data.program.id !== downloaded.summary.itemId ||
      parsed.data.assets.length !== downloaded.parts.length ||
      parsed.data.assets.some((hash, index) => hash !== downloaded.parts[index]?.hash) ||
      (await sha256Hex(downloaded.json)) !== receipt.jsonSha256
    ) {
      throw new Error(
        'Esta revisão do Estúdio usa um armazenamento incompatível. O projeto foi preservado.',
      )
    }
    manifest = parsed.data
  } else {
    if (!isStudioPartsManifest(raw)) return raw
    manifest = raw
  }
  const local = new Map<string, unknown>()
  if (hashSupported()) {
    const daqui = typeof localAssets === 'function' ? await localAssets() : localAssets
    await Promise.all(
      daqui.map(async (asset) => {
        const json = canonicalJson(asset)
        local.set(await sha256Hex(json), sealedOrFuture ? JSON.parse(json) : asset)
      }),
    )
  }
  const missing = [...new Set(manifest.assets)].filter((hash) => !local.has(hash))
  const fetched = new Map<string, unknown>()
  await perfSpanAsync(
    'kids:studio:parts',
    async () => {
      let cursor = 0
      const worker = async () => {
        while (cursor < missing.length) {
          const hash = missing[cursor] as string
          cursor += 1
          fetched.set(hash, JSON.parse(await downloaded.fetchPart(hash)) as unknown)
        }
      }
      await Promise.all(
        Array.from({ length: Math.min(PART_FETCH_CONCURRENCY, missing.length) }, worker),
      )
    },
    { total: manifest.assets.length, fetched: missing.length },
  )
  return {
    ...manifest.program,
    assets: manifest.assets.map((hash) => local.get(hash) ?? fetched.get(hash)),
  }
}

const FIRST_LOAD_BUDGET_MS = 6000
/**
 * Prazo de CADA PÁGINA da lista da nuvem, não da lista inteira: desde que a capa viaja
 * (26/09/2026) cada linha traz a miniatura (7 a 12 KB), e 300 jogos num celular a ~2 Mbps
 * passam de 4 s somados. Medido pela lista inteira, nada descia e o selo dizia "guardado".
 */
const LIST_TIMEOUT_MS = 4000
/** O que não coube no orçamento (`deferred`) volta em passes seguidos, com esta folga, até este teto. */
const DEFERRED_PASS_DELAY_MS = 2000
const MAX_DEFERRED_PASSES = 5
/**
 * Teto da miniatura no índice (`CREATION_LIMITS.maxThumbChars` do members e `MAX_THUMB_CHARS`
 * do BFF): acima disso o servidor DESCARTA em silêncio. O pacote reduz até caber
 * (`loadProjectThumbForCloud`); a mesma régua do Molda.
 */
const MAX_CLOUD_THUMB_CHARS = 12_000

type StudioMirror = Parameters<StudioCloudModule['setStudioCloudMirror']>[0]
/** Mirror vigente por módulo carregado. Um cleanup antigo não pode apagar o sucessor. */
const activeMirrors = new WeakMap<StudioCloudModule, Exclude<StudioMirror, null>>()

/**
 * O fechamento da aba pode interromper um envio já iniciado. Só pedir ao
 * navegador o aviso de saída enquanto há uma gravação pendente deste jogo.
 */
export function guardStudioUpload(cloud: CreationsCloud, id: string, target: Window) {
  function warn(event: BeforeUnloadEvent) {
    event.preventDefault()
    event.returnValue = true
  }
  function update() {
    const { status } = cloud.getItemState(id)
    if (status === 'saving' || status === 'offline') target.addEventListener('beforeunload', warn)
    else target.removeEventListener('beforeunload', warn)
  }
  const unsubscribe = cloud.subscribeItems(update)
  update()
  return () => {
    unsubscribe()
    target.removeEventListener('beforeunload', warn)
  }
}

export function createStudioCloudSync(options: {
  studio: StudioCloudModule
  cloud: CreationsCloud
  viewerId: string
  localNamespace?: string
  marks?: SyncedMarks
  now?: () => number
  /** Avisos de saneamento das descidas (partes descartadas). Default: `console.warn`. */
  onWarnings?: (itemId: string, warnings: string[]) => void
  onConflictCopy?: (name: string) => void
  /** Prazo de cada PÁGINA da lista da nuvem (testes). Default: `LIST_TIMEOUT_MS`. */
  listTimeoutMs?: number
  /**
   * A revisão restaurada do Pensa que este aparelho ainda não alcançou (ver
   * `pensa-restore-pending.ts`): ler a revisão restaurada (`null` = nada) e apagar a marca.
   * Default: a marca guardada por perfil no `localStorage`.
   */
  pensaRestore?: { revision(itemId: string): number | null; clear(itemId: string): void }
}): {
  /** Liga o espelho (subidas automáticas). Devolve o desligar. */
  attach(): () => void
  /** A descida: compara local × nuvem e traz o que falta/está mais novo. */
  pullMissing(): Promise<void>
  /** Cancela imediatamente a descida desta instância (troca de perfil/desmontagem). */
  cancelPull(): void
  /**
   * Baixa UM projeto da nuvem já resolvido (manifesto + partes → `Project`; blob antigo passa
   * direto), SEM validar nem gravar. `null` = a nuvem não tem.
   */
  downloadProject(id: string): Promise<{ raw: unknown; summary: CloudCreationSummary } | null>
  /**
   * Baixa E RESTAURA um projeto da nuvem (para o host recuperar um projeto que a descida da
   * carga não alcançou — o do Pensa "recriar neste aparelho"), avançando a marca de sincronia
   * só depois de gravar: sem a marca, a primeira edição subiria com base 0 e viraria uma cópia
   * "(de outro aparelho)" espúria. `false` = a nuvem não tem.
   */
  restoreProject(id: string): Promise<boolean>
} {
  const { studio, cloud } = options
  const now = options.now ?? (() => Date.now())
  const marks =
    options.marks ??
    createStoredSyncedMarks(
      `sz:creations-synced:studio:${options.localNamespace ?? options.viewerId}`,
    )
  const pensaRestore = options.pensaRestore ?? {
    revision: (itemId: string) => pensaRestoreRevision(options.viewerId, itemId),
    clear: (itemId: string) => clearPensaRestore(options.viewerId, itemId),
  }
  const onWarnings =
    options.onWarnings ??
    ((itemId: string, warnings: string[]) => {
      console.warn('[estudio-nuvem] descida com partes descartadas', { itemId, warnings })
    })
  /**
   * Quando o envio de cada item COMEÇOU (o produtor foi ler o disco), por id. A confirmação do
   * commit compara esse instante com o `at` da lápide: uma exclusão que nasceu DEPOIS de o envio
   * começar não pode ser desfeita pela confirmação de um upload que já estava em voo.
   */
  const sendingAt = new Map<string, number>()
  /**
   * O que a NUVEM tem de miniatura por item, pelo que ela listou e pelo que este aparelho
   * confirmou subir. É a régua da subida "só pela capa" (`onThumbChanged`): uma revisão nova
   * invalida a base dos outros aparelhos (um editor aberto lá cairia em cópia "(de outro
   * aparelho)" por causa de uma FOTO), então a capa só justifica uma subida própria quando a
   * nuvem ainda não tem nenhuma; depois ela viaja de carona nas edições.
   */
  const cloudHasThumb = new Map<string, boolean>()
  /** Se o envio em voo de cada item levou miniatura (para o `onUploaded` atualizar o mapa). */
  const sendingThumb = new Map<string, boolean>()
  /**
   * Itens com uma subida SÓ pela capa pedida e ainda não confirmada. A fila guarda UM trabalho
   * por item: um `onChanged` que chegue depois substitui o trabalho e perderia a bandeira
   * `thumbOnly` (o produtor devolveria `null` com a marca igual, e a capa nunca subiria).
   */
  const pendingThumb = new Set<string>()
  const listTimeoutMs = options.listTimeoutMs ?? LIST_TIMEOUT_MS
  const restoring = new Map<
    string,
    {
      revision: number
      raw: unknown
      promise: ReturnType<StudioCloudModule['restoreProjectFromCloud']>
    }
  >()

  /** A cold deep link and the gallery can download the same revision together.
   * Share only an identical in-flight write; different content still faces native CAS. */
  function restoreCloudSnapshot(raw: unknown, summary: CloudCreationSummary) {
    const current = restoring.get(summary.itemId)
    if (current?.revision === summary.revision && canonicalJson(current.raw) === canonicalJson(raw))
      return current.promise
    const promise = studio
      .restoreProjectFromCloud(raw, {
        expectedId: summary.itemId,
        namespace: options.localNamespace ?? options.viewerId,
        thumb: summary.thumb,
      })
      .finally(() => {
        if (restoring.get(summary.itemId)?.promise === promise) restoring.delete(summary.itemId)
      })
    restoring.set(summary.itemId, { revision: summary.revision, raw, promise })
    return promise
  }

  function loadCloudThumb(id: string): Promise<string | null> {
    if (!studio.loadProjectThumbForCloud) return Promise.resolve(null)
    return studio
      .loadProjectThumbForCloud(id, {
        namespace: options.localNamespace ?? options.viewerId,
        maxChars: MAX_CLOUD_THUMB_CHARS,
      })
      .catch(() => null)
  }

  /**
   * Resolve o que desceu num `Project` completo: manifesto → monta `program + assets` (as
   * partes que este aparelho já tem do MESMO projeto não são baixadas; as outras descem com
   * o hash conferido); blob antigo (o `Project` inteiro) passa direto.
   */
  async function resolveCloudProject(downloaded: CloudDownload, itemId: string): Promise<unknown> {
    // Os assets daqui só são lidos quando o que desceu é um manifesto (blob antigo passa direto).
    return resolveStudioCloudDocument(downloaded, async () =>
      hashSupported() && studio.loadProjectAssetsSnapshotForCloud
        ? await studio
            .loadProjectAssetsSnapshotForCloud(itemId, {
              namespace: options.localNamespace ?? options.viewerId,
            })
            .catch(() => [] as unknown[])
        : [],
    )
  }

  function enqueue(id: string, flags: { thumbOnly?: boolean; firstSave?: boolean } = {}): void {
    // A bandeira sobrevive à substituição do trabalho na fila (ver `pendingThumb`).
    const thumbOnly = flags.thumbOnly === true || pendingThumb.has(id)
    cloud.enqueueUpload(
      id,
      async () => {
        // O instante em que ESTE envio começa, ANTES de ler o disco: uma exclusão feita durante
        // a leitura (ou durante o upload) é posterior a ele e vence a confirmação.
        sendingAt.set(id, now())
        const [project, thumb] = await Promise.all([
          studio.loadProjectSnapshotForCloud(id, {
            namespace: options.localNamespace ?? options.viewerId,
          }),
          loadCloudThumb(id),
        ])
        if (!project) {
          sendingAt.delete(id)
          return null
        }
        // Nada mudou desde a última sincronia confirmada (a marca JÁ é o `updatedAt` deste
        // disco): não sobe de novo — zero HTTP. Só pula quando a marca é igual; uma edição
        // nunca enviada tem `updatedAt` diferente da marca e sobe. A exceção é a subida SÓ
        // pela capa (`thumbOnly`, ver `onThumbChanged`): mesmo `updatedAt`, revisão nova.
        if (marks.get(id) === project.updatedAt && !(thumbOnly && thumb)) {
          sendingAt.delete(id)
          return null
        }
        sendingThumb.set(id, thumb !== null)
        return {
          ...(await buildStudioCloudSnapshot(project)),
          meta: {
            name: studioProjectIndexName(project.name),
            kind: project.kind === 'pro' ? 'pro' : 'classic',
            updatedAt: project.updatedAt,
            // A revisão que ESTE aparelho conhece (0 = nunca viu): a nuvem recusa base vencida.
            baseRevision: marks.revision(id) ?? 0,
            formatVersion: project.formatVersion,
            // A capa do card viaja com cada revisão (a lista da nuvem a mostra sem baixar o blob).
            thumb,
          },
        }
      },
      ({ itemId, updatedAt, revision }) => {
        const startedAt = sendingAt.get(itemId) ?? Number.POSITIVE_INFINITY
        sendingAt.delete(itemId)
        cloudHasThumb.set(itemId, sendingThumb.get(itemId) ?? false)
        sendingThumb.delete(itemId)
        pendingThumb.delete(itemId)
        marks.set(itemId, updatedAt, revision)
        // A criança apagou o jogo com este upload EM VOO (a lápide nasceu depois de o envio
        // começar)? Então a exclusão manda: a lápide FICA e passa a conhecer a revisão que o
        // commit acabou de confirmar, a base que o DELETE precisa levar. Limpar a lápide aqui
        // deixava o DELETE pendente sem ela e a próxima reconciliação trazia o jogo de volta;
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
      flags.firstSave ? 'immediate' : 'idle',
    )
  }

  /**
   * Base vencida: outro aparelho subiu este jogo depois da última vez que este viu a
   * nuvem. A versão da nuvem vira um jogo NOVO ("(de outro aparelho)"), a marca passa a
   * conhecer a revisão dela e o jogo daqui sobe de novo — nada se perde, e o jogo aberto
   * no editor continua com o id dele. Nuvem sem o item (apagado lá) → sobe direto (a
   * reserva aceita qualquer base numa linha apagada).
   */
  async function resolveStale(id: string): Promise<void> {
    // A restauração do Pensa exige alcançar a revisão da conta antes de reenviar o arquivo local.
    // Restaurar troca o arquivo NA CONTA e o
    // plano passa a apontar para a revisão restaurada: aqui a versão da nuvem é a que fica neste
    // id, e a daqui precisa virar a cópia. Isso só a DESCIDA faz direito (com o editor fechado
    // ela guarda o rascunho daqui como cópia e restaura a da nuvem no mesmo id), então o envio
    // para e pede para reabrir. Qualquer outro conflito de um jogo do Pensa (o caso comum de
    // dois aparelhos, ou um plano v1) segue a regra de sempre logo abaixo.
    if (isPensaRestorePending(pensaRestore.revision(id), marks.revision(id)))
      throw Object.assign(new Error('O jogo do Pensa precisa ser reaberto.'), {
        code: 'CREATION_REOPEN_REQUIRED',
      })
    const downloaded = await cloud.download(id)
    if (downloaded) {
      // A nuvem tem EXATAMENTE a versão que este aparelho já conhecia (outra aba deste perfil,
      // ou uma subida só pela capa): só a revisão é nova. Avança a marca e sobe de novo — sem
      // cópia "(de outro aparelho)" de um jogo idêntico.
      if (downloaded.summary.itemUpdatedAt === marks.get(id)) {
        marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
        enqueue(id)
        return
      }
      const raw = await resolveCloudProject(downloaded, id)
      const name =
        raw && typeof raw === 'object' && typeof (raw as { name?: unknown }).name === 'string'
          ? (raw as { name: string }).name
          : id
      // Cópia = jogo NOVO (id novo) — o import minta ulid, sanitiza e sobe pelo espelho. Nasce
      // com a capa que a nuvem listou (senão o card da cópia ficava em branco até ser aberto).
      const copy = await studio.importProjectSnapshot(raw, {
        name: studioProjectIndexName(`${name} (de outro aparelho)`),
        namespace: options.localNamespace ?? options.viewerId,
        thumb: downloaded.summary.thumb,
      })
      if (!pullAbort.signal.aborted) options.onConflictCopy?.(copy.project.name)
      marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
    }
    enqueue(id)
  }

  /**
   * A nuvem recusou o DELETE (409: a base enviada não é a revisão corrente). Decidido por
   * REVISÃO, nunca por relógio (a régua do reconcile em `creations-sync.ts`):
   * - alguém EDITOU depois (revisão corrente MAIOR que a que a lápide conhecia): uma exclusão
   *   velha não vence uma edição remota; a revisão corrente é restaurada no mesmo id, e a
   *   lápide só sai DEPOIS de gravar (se a descida falhar, o item continua apagado aqui);
   * - senão a exclusão é NOSSA e só a base estava errada (lápide sem revisão, ou a mesma da
   *   nuvem): reenvia UMA vez com a revisão autoritativa. ⚠️ Antes de 06/09 todo DELETE saía
   *   com base 0 e caía aqui, e a "restauração" era o defeito "apaguei e o jogo voltou".
   * Sem `currentRevision` (serviço antigo), a revisão vem do próprio download; nuvem sem o
   * item (já apagado lá) = lápide enviada.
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
    const raw = await resolveCloudProject(downloaded, id)
    const restored = await studio.restoreProjectFromCloud(raw, {
      expectedId: id,
      namespace: options.localNamespace ?? options.viewerId,
      thumb: downloaded.summary.thumb,
    })
    if (restored.project.id !== id) return
    marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
    marks.clearTombstone(id)
    console.warn('[estudio-nuvem] exclusão desfeita: o jogo mudou em outro aparelho', {
      itemId: id,
    })
  }

  function enqueueRemove(id: string): void {
    const at = now()
    // A revisão que ESTE aparelho conhece é a base do DELETE (a nuvem recusa base vencida).
    // Lida ANTES de a marca ser apagada: era o defeito de 06/09 (marca apagada → base 0 →
    // 409 → restauro → o jogo voltava).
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

  let pullInFlight: Promise<void> | null = null
  const pullAbort = new AbortController()
  /** Teto da espera pela fila antes de uma descida (um DELETE em voo sobe primeiro). */
  const FLUSH_BEFORE_PULL_MS = 3_000

  return {
    attach() {
      const mirror: Exclude<StudioMirror, null> = {
        // Um jogo sem revisão ainda não existe em outro aparelho. Não espere a janela
        // de autosave para começar o primeiro envio. A reconciliação em lote mantém a fila normal.
        onChanged: (id) => enqueue(id, { firstSave: marks.revision(id) === undefined }),
        onDeleted: (id) => {
          // A lápide (com a revisão conhecida) ANTES de apagar a marca.
          enqueueRemove(id)
          marks.delete(id)
          // O que este adaptador sabia da capa morre com o item (o mesmo id pode voltar).
          cloudHasThumb.delete(id)
          sendingThumb.delete(id)
          pendingThumb.delete(id)
        },
        // A capa gravada (ao sair do editor, ou escolhida): sobe SÓ por ela apenas quando se
        // SABE que a nuvem não tem miniatura deste jogo (a lista o listou sem capa, ou uma subida
        // daqui foi confirmada sem ela). Sem essa informação (a rota PRO só liga o espelho, a
        // lista ainda não chegou) a capa vai de carona na próxima edição: subir por uma foto
        // quando a nuvem talvez já tenha a dela geraria uma revisão à toa.
        onThumbChanged: (id) => {
          if (cloudHasThumb.get(id) !== false) return
          pendingThumb.add(id)
          enqueue(id, { thumbOnly: true })
        },
      }
      activeMirrors.set(studio, mirror)
      studio.setStudioCloudMirror(mirror)
      return () => {
        if (activeMirrors.get(studio) !== mirror) return
        activeMirrors.delete(studio)
        studio.setStudioCloudMirror(null)
      }
    },
    pullMissing() {
      if (pullAbort.signal.aborted) return Promise.resolve()
      if (!pullInFlight) {
        // O que está na fila (um DELETE, o último autosave) sobe ANTES de a lista da nuvem ser
        // lida: senão a descida via o item apagado ainda vivo lá e reenviava a remoção à toa.
        pullInFlight = perfSpanAsync('kids:studio:pull', () =>
          cloud
            .flush({ timeoutMs: FLUSH_BEFORE_PULL_MS })
            .catch(() => undefined)
            .then(() => pullMissingOnce()),
        ).finally(() => {
          pullInFlight = null
        })
      }
      return pullInFlight
    },
    cancelPull() {
      pullAbort.abort()
    },
    async downloadProject(id) {
      const downloaded = await cloud.download(id)
      if (!downloaded) return null
      return { raw: await resolveCloudProject(downloaded, id), summary: downloaded.summary }
    },
    async restoreProject(id) {
      const downloaded = await cloud.download(id)
      if (!downloaded) return false
      const raw = await resolveCloudProject(downloaded, id)
      // Compare the same admitted shape used by the gallery (defaults and field
      // normalization can differ from the wire JSON without changing its content).
      const { project, warnings } = await studio.validateCloudProjectSnapshot(raw, {
        expectedId: id,
      })
      if (warnings.length > 0) onWarnings(id, warnings)
      const restored = await restoreCloudSnapshot(project, downloaded.summary)
      if (restored.project.id !== id) return false
      marks.set(id, downloaded.summary.itemUpdatedAt, downloaded.summary.revision)
      marks.clearTombstone(id)
      return true
    },
  }

  async function pullMissingOnce(): Promise<void> {
    // O que não coube no orçamento desta carga (`deferred`) NÃO fica para o próximo F5: volta
    // em passes seguidos, com folga, até esvaziar (ou até o teto) — antes um aparelho novo com
    // 300 jogos precisava de vários recarregamentos, sem nenhuma pista.
    for (let pass = 0; pass < MAX_DEFERRED_PASSES; pass += 1) {
      if (pullAbort.signal.aborted) return
      const deferred = await pullPass()
      if (deferred === 0 || pullAbort.signal.aborted) return
      // Folga entre passes, cortada pelo `cancelPull` (troca de perfil não espera 2 s).
      await new Promise<void>((resolve) => {
        const timer = setTimeout(done, DEFERRED_PASS_DELAY_MS)
        function done() {
          clearTimeout(timer)
          pullAbort.signal.removeEventListener('abort', done)
          resolve()
        }
        pullAbort.signal.addEventListener('abort', done, { once: true })
      })
    }
  }

  /**
   * A lista da nuvem, com o prazo medido por PÁGINA (`listTimeoutMs`), nunca pela lista inteira.
   * `null` = não veio (cancelada, sem rede, ou uma página estourou o prazo, que sai no console:
   * antes isso morria em silêncio e o passe devolvia 0 como se não houvesse nada a descer).
   */
  async function listRemote(): Promise<CloudCreationSummary[] | null> {
    try {
      return await cloud.list({ signal: pullAbort.signal, pageTimeoutMs: listTimeoutMs })
    } catch (error) {
      if (pullAbort.signal.aborted) return null
      if (error instanceof CloudListTimeoutError) {
        console.warn('[criacoes-nuvem] a lista da nuvem estourou o prazo de uma página', {
          tool: cloud.tool,
          page: error.page,
          timeoutMs: error.timeoutMs,
        })
      }
      return null
    }
  }

  /** Um passe da descida; devolve quantos itens ficaram de fora por tempo. */
  async function pullPass(): Promise<number> {
    {
      if (!cloud.supported) return 0
      // A lista LEVE quando o pacote tem (a descida só compara ids e datas; a lista com capas
      // custa 1,5–12 MB por passe); senão a do adapter local.
      const list = studio.listProjectSummariesLightForCloud
        ? () =>
            studio.listProjectSummariesLightForCloud?.({
              namespace: options.localNamespace ?? options.viewerId,
            }) ?? []
        : studio.createLocalPersistenceAdapter({
            namespace: options.localNamespace ?? options.viewerId,
          }).list
      if (!list) return 0
      const [local, remote] = await Promise.all([list(), listRemote()])
      if (!remote) return 0
      for (const summary of remote) {
        if (summary.deletedAt) continue
        // A lista NUNCA rebaixa `true`: uma lista velha que chegue depois de uma subida
        // confirmada com capa não pode reabrir a porta da subida só pela capa.
        if (summary.thumb !== null) cloudHasThumb.set(summary.itemId, true)
        else if (!cloudHasThumb.has(summary.itemId)) cloudHasThumb.set(summary.itemId, false)
      }
      const report = await reconcileCreations<
        { id: string; name: string; updatedAt: number },
        unknown
      >({
        local,
        cloud: remote,
        marks,
        signal: pullAbort.signal,
        now,
        budgetMs: FIRST_LOAD_BUDGET_MS,
        // Aberto num editor: nem cópia nem restauro (o restauro seria recusado; a cópia de
        // conflito ficaria órfã a cada passe).
        isBusy: (itemId) => studio.isProjectOpenAnywhere?.(itemId) ?? false,
        // Mudou no disco depois do retrato (renomear/autosave no meio)? Não restaura por cima.
        localUpdatedAt: studio.loadProjectSummaryForCloud
          ? async (itemId) =>
              (
                await studio.loadProjectSummaryForCloud?.(itemId, {
                  namespace: options.localNamespace ?? options.viewerId,
                })
              )?.updatedAt ?? null
          : undefined,
        fetch: async (summary: CloudCreationSummary, signal: AbortSignal) => {
          const downloaded = await cloud.download(summary.itemId, { signal })
          if (!downloaded) return null
          try {
            const raw = await resolveCloudProject(downloaded, summary.itemId)
            // TODA a validação aqui, sem gravar (id, tetos, saneamento estrito): uma descida
            // recusada não pode deixar uma cópia "(deste computador)" órfã a cada carga.
            const { project, warnings } = await studio.validateCloudProjectSnapshot(raw, {
              expectedId: summary.itemId,
            })
            if (warnings.length > 0) onWarnings(summary.itemId, warnings)
            return project
          } catch (error) {
            console.warn('[estudio-nuvem] descida recusada', { itemId: summary.itemId, error })
            return null
          }
        },
        apply: async (summary, project) => {
          // Já conferido no `fetch`; o restauro sanea de novo (idempotente) e grava — com a
          // miniatura que a nuvem listou (o card nasce com capa sem abrir o jogo).
          const restored = await restoreCloudSnapshot(project, summary)
          return restored.project.id === summary.itemId
        },
        keepLocalCopy: async (item) => {
          const project = await studio.loadProjectSnapshotForCloud(item.id, {
            namespace: options.localNamespace ?? options.viewerId,
          })
          if (!project) {
            throw new Error('Projeto local sumiu antes de preservar o conflito.')
          }
          // Cópia = projeto NOVO (id novo) — o import já minta ulid e sobe pelo espelho.
          const imported = await studio.importProjectSnapshot(project, {
            name: studioProjectIndexName(`${project.name} (deste computador)`),
            namespace: options.localNamespace ?? options.viewerId,
            silent: true,
          })
          return {
            commit: () => {
              enqueue(imported.project.id)
              if (!pullAbort.signal.aborted) options.onConflictCopy?.(imported.project.name)
            },
            rollback: () =>
              studio.discardImportedProjectSnapshot(imported.project.id, {
                namespace: options.localNamespace ?? options.viewerId,
              }),
          }
        },
        deleteLocal: async (itemId) => {
          await studio.discardImportedProjectSnapshot(itemId, {
            namespace: options.localNamespace ?? options.viewerId,
          })
          return true
        },
        push: (item) => enqueue(item.id),
        remove: (itemId, cloudRevision) => {
          // A base é a revisão que a nuvem acabou de listar (a lápide pode não conhecer
          // revisão): a única que o servidor aceita.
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
      // A base antiga foi recusada e a descida agora confirmou a versão atual.
      // Reavalia o produtor para limpar o erro da fila; se nada mudou, ele devolve
      // null sem upload. Enquanto o editor está aberto a marca não avança.
      for (const summary of remote) {
        // A restauração chegou a este aparelho: a marca de pendência cumpriu o papel dela.
        const restoreRevision = pensaRestore.revision(summary.itemId)
        if (
          restoreRevision !== null &&
          !isPensaRestorePending(restoreRevision, marks.revision(summary.itemId))
        )
          pensaRestore.clear(summary.itemId)
        if (
          cloud.getItemState(summary.itemId).code === 'CREATION_REOPEN_REQUIRED' &&
          marks.revision(summary.itemId) === summary.revision &&
          !summary.deletedAt
        )
          enqueue(summary.itemId)
      }
      // As capas que a nuvem tem para jogos que JÁ estavam aqui sem capa (sincronizados antes
      // de a capa viajar, ou nunca abertos neste aparelho): sem baixar blob nenhum. Best-effort.
      if (studio.adoptCloudProjectThumbs && !pullAbort.signal.aborted) {
        const withThumb = remote.flatMap((summary) =>
          summary.thumb && !summary.deletedAt ? [{ id: summary.itemId, thumb: summary.thumb }] : [],
        )
        if (withThumb.length > 0) {
          await studio
            .adoptCloudProjectThumbs(withThumb, {
              namespace: options.localNamespace ?? options.viewerId,
            })
            .catch(() => 0)
        }
      }
      return report.deferred
    }
  }
}
