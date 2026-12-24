import { CONSTRUTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import {
  CreatorGalleryBandIntro,
  CreatorGalleryEmpty,
  type CreatorGalleryOrder,
  CreatorGalleryTableHead,
  creatorGalleryHasNewCard,
  creatorGalleryLayout,
  creatorGalleryListClass,
  sortCreatorGallery,
  useCreatorGalleryBand,
  useCreatorGalleryLook,
} from '@sistemazero/ui/creator-gallery-band'
import { CreatorGalleryOrderChoice } from '@sistemazero/ui/creator-gallery-order'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import { CreatorPresentationControls } from '@sistemazero/ui/creator-presentation-controls'
/**
 * A galeria "Minhas criações 3D": cabeçalho com as ações, busca + filtro de
 * tipo, a grade de cards e os diálogos (criar, renomear, apagar). O import do
 * backup entra por um `<input type="file">` escondido.
 *
 * ⭐ 11/09/2026: o desenho das telas-modelo, o MESMO da galeria "Meus Jogos" do Estúdio e da
 * galeria do Pinta: três faixas de borda a borda que rolam juntas (creme com o cabeçalho de duas
 * linhas, céu com a grade e o cartão "Nova criação" na frente, lilás com o cartão de fechamento).
 * As receitas `sz-tool-*` vêm de `@sistemazero/ui/tool-chrome.css`, que o host importa (o kids e
 * o playground); o Molda só roda nesses dois.
 *
 * ⭐ 11/12/2026, a tela inicial por faixa (`useCreatorGalleryBand`): Faísca com o Zappy, o
 * "Montar" enorme, blocos grandes e a busca no "Procurar"; Explorador com a frase e o "Novo
 * modelo"; Construtor com "Na sua faixa: Intermediário", o "Novo projeto", a tabela de projetos e
 * o "Ordenar". O botão grande abre o MESMO diálogo do "Criar novo", que sai do cabeçalho nessas
 * faixas. Sem faixa e do Inventor em diante, nada muda.
 */
import type { ChangeEvent, JSX } from 'react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { type MoldaAssetSummary, unlistedReadIssues } from '../../core/assetSummary'
import { COPY } from '../../core/copy'
import { FAISCA_SCENE_COPY } from '../../core/faiscaSceneCopy'
import {
  EMPTY_GALLERY_FILTERS,
  filterGalleryAssets,
  type GalleryFilters,
  type GalleryKindFilter,
  hasActiveGalleryFilters,
} from '../../core/gallerySearch'
import { GALLERY_SHELL_COPY } from '../../core/galleryShellCopy'
import type { MoldaHostChromeStatus } from '../../core/hostChrome'
import { NEW_MODEL_TEXELS_PER_UNIT } from '../../core/limits'
import { MOLDA_ASSET_KINDS } from '../../core/model'
import { uniqueAssetName } from '../../core/names'
import {
  type MoldaBackupReadFailure,
  readMoldaBackupFile,
  readMoldaBackupProjects,
} from '../../export/backupFile'
import { MAX_BACKUP_FILE_BYTES } from '../../export/backupFormat'
import { triggerDownload } from '../../export/download'
import { importMoldaJson } from '../../export/projectJson'
import { GALLERY_ZIP_FILE_NAME, GalleryZipError, zipGalleryBlob } from '../../export/zip'
import { readSceneDocument } from '../../scene/readDocument'
import { createGalleryPreviews } from '../../state/galleryPreviews'
import { useMoldaModelMarks } from '../../state/modelMarks'
import { newModelIntent } from '../../state/newModelIntent'
import { findTemplate } from '../../templates/catalog'
import { useGallery, useMoldaApp } from '../appContext'
import { HostBackLink, HostCloudStatus, HostMenuButton, useMoldaHostChrome } from '../hostChrome'
import {
  Box,
  Download,
  ExternalLink,
  Loader2,
  Mountain,
  Plus,
  Search,
  Upload,
  X,
} from '../ui/icons'
import { useToast } from '../ui/Toast'
import { AssetCard } from './AssetCard'
import { ConfirmDialog } from './ConfirmDialog'
import type { FaiscaChegada } from './faisca/FaiscaModelsGallery'
import { KIND_ICONS } from './kinds'
import { NewAssetDialog } from './NewAssetDialog'
import { RecoveryNotice } from './RecoveryNotice'
import { RenameDialog } from './RenameDialog'

// A galeria "Meus modelos" da Faísca (19/12/2026) só baixa quando a faixa é a Faísca.
const LazyFaiscaModelsGallery = lazy(async () => {
  const module = await import('./faisca/FaiscaModelsGallery')
  return { default: module.FaiscaModelsGallery }
})

// A do Explorador (24/12/2026): outro pedaço, só nessa faixa.
const LazyExploradorModelsGallery = lazy(async () => {
  const module = await import('./explorador/ExploradorModelsGallery')
  return { default: module.ExploradorModelsGallery }
})

const KIND_FILTERS: readonly GalleryKindFilter[] = ['all', ...MOLDA_ASSET_KINDS]
const GALLERY_PAGE_SIZE = 60

const RESTORE_MESSAGES: Record<MoldaBackupReadFailure, string> = {
  'too-large': COPY.gallery.restoreTooLarge(MAX_BACKUP_FILE_BYTES / (1024 * 1024)),
  'invalid-zip': COPY.gallery.importFailed,
  'missing-backup': COPY.gallery.restoreZipMissing,
  'duplicate-backup': COPY.gallery.restoreZipDuplicate,
  'read-error': COPY.gallery.importFailed,
}

/** O botão inteligente aceita o ZIP do "Baixar tudo" e o JSON solto. */
const RESTORE_ACCEPT = '.zip,.json,application/zip,application/x-zip-compressed,application/json'

/**
 * A grade: a `.sz-tool-grid` COMPARTILHADA, a mesma do Estúdio e do Pinta (`auto-fill` de
 * 13,75rem: 4 colunas de ~246px a 1440px com o menu aberto, a imagem-modelo, e mais colunas,
 * não cartões mais largos, conforme a tela cresce). Era uma grade própria de 164px.
 */
const GALLERY_GRID_CLASS = 'sz-tool-grid'

export function GalleryScreen({ onOpen }: { onOpen: (id: string) => void }): JSX.Element {
  const { adapter, gallery, persistence, scene } = useMoldaApp()
  const bandVisual = useCreatorGalleryBand()
  const faisca = bandVisual === 'faisca'
  const explorador = bandVisual === 'explorador'
  // Trazer e baixar arquivos é do responsável na Faísca e, desde 17/12/2026, no Explorador (a área
  // do responsável). O `creatorBandVisual` devolve a própria faixa nessas duas.
  const adultFiles = faisca || explorador
  // No Construtor (17/12/2026, com a tela nova: `CONSTRUTOR_FORMATO.grava`) só o "Importar
  // projeto" sai: trazer arquivo de fora é do responsável; baixar continua com a criança.
  const presentationBand = useCreatorPresentation()?.band
  const adultImport = adultFiles || (presentationBand === 'construtor' && CONSTRUTOR_FORMATO.grava)
  // As 7 faixas (C3, 12/12/2026): do Arquiteto em diante um só começo (o "Criar novo" do
  // cabeçalho; sai o cartão "Nova criação" da grade), o portfólio do Visionário e a tabela do
  // Realizador. Sem faixa, a galeria de sempre.
  const look = useCreatorGalleryLook()
  const cardLayout = creatorGalleryLayout(look)
  const hasNewCard = creatorGalleryHasNewCard(look)
  const [order, setOrder] = useState<CreatorGalleryOrder>('recentes')
  const hostChrome = useMoldaHostChrome()
  // Todas as criações deste aparelho; `assets` é o que a galeria MOSTRA (sem as tiradas).
  const allAssets = useGallery((state) => state.assets)
  // A lista da geração seguinte não respondeu nesta leitura. A galeria v1 fica de pé, mas o
  // "Baixar tudo" promete o pacote COMPLETO: um ZIP sem as criações promovidas, anunciado
  // como pronto, é o único backup da criança mentindo para ela.
  const sceneUnavailable = useGallery((state) => state.sceneUnavailable)
  const loaded = useGallery((state) => state.loaded)
  // As marcas do host (galeria "Meus modelos" da Faísca, 19/12/2026): as tiradas somem em toda
  // faixa (por 30 dias, o responsável pode trazer de volta); as vencidas e os nomes novos, o
  // aparelho resolve. Sem o adaptador, nada muda.
  const modelMarks = useMoldaModelMarks(adapter.modelMarks, loaded, {
    assets: () => gallery.getState().assets,
    remove: async (id) => (await gallery.getState().remove(id)).ok,
    rename: async (id, name) => (await gallery.getState().rename(id, name)) === 'ok',
  })
  const assets = useMemo(
    () =>
      modelMarks.hidden.size > 0
        ? allAssets.filter((asset) => !modelMarks.hidden.has(asset.id))
        : allAssets,
    [allAssets, modelMarks.hidden],
  )
  const loading = useGallery((state) => state.loading)
  const syncing = useGallery((state) => state.syncing)
  const error = useGallery((state) => state.error)
  const readIssues = unlistedReadIssues(persistence.getReadIssues?.() ?? [], allAssets)
  const { showToast } = useToast()
  const [previews] = useState(() => createGalleryPreviews(persistence))
  useEffect(() => () => previews.clear(), [previews])

  const [filters, setFilters] = useState<GalleryFilters>(EMPTY_GALLERY_FILTERS)
  const [visibleLimit, setVisibleLimit] = useState(GALLERY_PAGE_SIZE)
  const [newOpen, setNewOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<MoldaAssetSummary | null>(null)
  const [removeTarget, setRemoveTarget] = useState<MoldaAssetSummary | null>(null)
  const [removing, setRemoving] = useState(false)
  const [packing, setPacking] = useState(false)
  const [packingProgress, setPackingProgress] = useState(0)
  const [restoring, setRestoring] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const createButtonRef = useRef<HTMLButtonElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const packingAbortRef = useRef<AbortController | null>(null)

  useEffect(() => () => packingAbortRef.current?.abort(), [])

  const visible = useMemo(() => {
    const found = filterGalleryAssets(assets, filters)
    // O "Ordenar" é das tabelas (Construtor, Inventor e Realizador); nas outras faixas a lista
    // segue como chega.
    return cardLayout === 'row' && order !== 'recentes'
      ? sortCreatorGallery(found, order, (asset) => asset)
      : found
  }, [assets, filters, cardLayout, order])
  const page = visible.slice(0, visibleLimit)
  const filtered = hasActiveGalleryFilters(filters)

  function changeFilters(next: GalleryFilters): void {
    setFilters(next)
    setVisibleLimit(GALLERY_PAGE_SIZE)
  }

  async function downloadAll(): Promise<void> {
    if (assets.length === 0 || packing) return
    // Inventário da geração seguinte mudo: nenhuma criação promovida foi sequer LISTADA,
    // então a contagem de faltantes daria ZERO e o pacote sairia anunciado como completo.
    // Recusar e pedir para tentar de novo é o único recado honesto que cabe aqui.
    if (sceneUnavailable) {
      showToast(COPY.gallery.downloadFailed)
      return
    }
    const controller = new AbortController()
    packingAbortRef.current = controller
    setPacking(true)
    setPackingProgress(0)
    showToast(COPY.gallery.downloadPreparing)
    try {
      // Explicit backup requests content; ordinary listing/filtering never does.
      const content = await persistence.loadAll()
      let missing = 0
      const scenes = assets
        .filter((asset) => asset.formatVersion === 2)
        .map((asset) => ({
          name: asset.name,
          async read() {
            const json = await scene.readProject(asset.id)
            if (json === null) missing++
            return json
          },
        }))
      const blob = await zipGalleryBlob(content, {
        signal: controller.signal,
        scenes,
        onProgress: ({ processed }) => setPackingProgress(processed),
      })
      // Uma criação da geração seguinte que não pôde ser lida agora ficaria de fora em
      // silêncio; dizer isso vale mais do que um pacote que parece completo e não é.
      showToast(
        !triggerDownload(blob, GALLERY_ZIP_FILE_NAME)
          ? COPY.gallery.downloadFailed
          : missing > 0
            ? COPY.gallery.downloadSkippedScene(missing)
            : COPY.gallery.downloadReady,
      )
    } catch (error) {
      showToast(
        error instanceof GalleryZipError && error.code === 'aborted'
          ? COPY.gallery.downloadCancelled
          : COPY.gallery.downloadFailed,
      )
    } finally {
      packingAbortRef.current = null
      setPacking(false)
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || restoring) return
    setRestoring(true)
    try {
      const result = await restoreBackupFile(file)
      showToast(result.message)
    } finally {
      setRestoring(false)
    }
  }

  /**
   * O caminho do "Importar projeto", sem tela: lê o `.zip` ou o `.molda.json` e grava as
   * criações como da criança. `ok` só quando tudo entrou (é o que deixa confirmar o envio do
   * responsável). Nunca lança.
   */
  async function restoreBackupFile(file: File): Promise<{ ok: boolean; message: string }> {
    try {
      const read = await readMoldaBackupFile(file)
      if (!read.ok) return { ok: false, message: RESTORE_MESSAGES[read.reason] }
      const bundle = await readMoldaBackupProjects(file)
      if (!bundle.ok) return { ok: false, message: RESTORE_MESSAGES[bundle.reason] }
      const raw = read.source === 'json' ? JSON.parse(read.text) : null
      const native = raw?.kind === 'model' && raw.formatVersion >= 2
      const parsed = native ? null : importMoldaJson(read.text)
      const texts = bundle.projects.slice()
      if (!parsed && read.source === 'json') texts.push(read.text)
      if (!parsed && !texts.length) return { ok: false, message: COPY.gallery.importFailed }
      // Validate all project entries before the first write, including unknown future versions.
      const projects: Array<{ name: string; json: string }> = []
      for (const json of texts) {
        const project = readSceneDocument(JSON.parse(json))
        if (project.status !== 'valid') return { ok: false, message: COPY.gallery.importFailed }
        projects.push({ name: project.document.name, json })
      }
      const total = (parsed?.assets.length ?? 0) + projects.length
      if (!total) return { ok: false, message: COPY.gallery.importedNone }
      let imported = 0
      const previous = await gallery.getState().importAssets(parsed?.assets ?? [])
      imported += previous.imported
      if (previous.reason)
        return {
          ok: false,
          message:
            previous.reason === 'storage-budget'
              ? COPY.gallery.storageBudget
              : COPY.toast.saveFailed,
        }
      const next = projects.length
        ? await gallery.getState().importProjects(projects)
        : { imported: 0 }
      imported += next.imported
      if (next.reason || parsed?.skipped)
        return { ok: false, message: COPY.gallery.importedPartial(imported) }
      return { ok: true, message: COPY.gallery.imported(imported) }
    } catch {
      return { ok: false, message: COPY.gallery.importFailed }
    }
  }

  // As criações que o responsável mandou (16/12/2026, a aba "Criações" do Família): ao abrir a
  // galeria, em qualquer faixa, cada arquivo entra pelo MESMO caminho do "Importar projeto" e só
  // então é confirmado; o que falha fica para a próxima vez. Um aviso só, mesmo com vários.
  // O adapter pode mudar de identidade a cada render do host: a leitura é uma por montagem, e um
  // envio que já entrou nesta montagem nunca é importado de novo (nem antes do `ack` chegar).
  // Na Faísca o que chegou vira o recado com "Ver" (o primeiro modelo que entrou).
  const [chegada, setChegada] = useState<FaiscaChegada | null>(null)
  const faiscaRef = useRef(faisca)
  faiscaRef.current = faisca
  const inboxRef = useRef(adapter.guardianInbox)
  inboxRef.current = adapter.guardianInbox
  const hasInbox = adapter.guardianInbox !== undefined
  const inboxDone = useRef(new Set<string>())
  const restoreRef = useRef(restoreBackupFile)
  restoreRef.current = restoreBackupFile
  useEffect(() => {
    const inbox = inboxRef.current
    if (!hasInbox || !inbox) return
    let cancelled = false
    void (async () => {
      let received = 0
      let primeiro: string | null = null
      try {
        const pending = await inbox.list()
        for (const entry of pending) {
          if (cancelled) return
          if (inboxDone.current.has(entry.id)) continue
          inboxDone.current.add(entry.id)
          const file = new File([entry.file], entry.name, { type: entry.file.type })
          const antes = new Set(gallery.getState().assets.map((asset) => asset.id))
          const result = await restoreRef.current(file)
          if (result.ok && !primeiro)
            primeiro = gallery.getState().assets.find((asset) => !antes.has(asset.id))?.id ?? null
          if (!result.ok) {
            // Não entrou: fica pendente para a próxima abertura.
            inboxDone.current.delete(entry.id)
            continue
          }
          try {
            await inbox.ack(entry.id)
          } catch {
            // Sem a confirmação o arquivo volta na próxima abertura; a criação já entrou.
          }
          received++
        }
      } catch {
        return
      }
      if (!received || cancelled) return
      if (faiscaRef.current) setChegada({ quantos: received, abrir: primeiro })
      else showToast(FAISCA_SCENE_COPY.inbox)
    })()
    return () => {
      cancelled = true
    }
  }, [hasInbox, showToast, gallery])

  async function duplicate(asset: MoldaAssetSummary): Promise<void> {
    const copy = await gallery.getState().duplicate(asset.id)
    showToast(copy ? COPY.toast.duplicated : COPY.toast.saveFailed)
  }

  async function confirmRemove(): Promise<void> {
    const target = removeTarget
    if (!target || removing) return
    setRemoving(true)
    const result = await gallery.getState().remove(target.id)
    setRemoving(false)
    if (!result.ok) {
      showToast(
        result.reason === 'storage-budget' ? COPY.gallery.storageBudget : COPY.toast.saveFailed,
      )
      return
    }
    setRemoveTarget(null)
    showToast(COPY.toast.removed)
  }

  // A pílula do cabeçalho diz o que acontece AGORA (o selo do host) ou, em repouso, que a nuvem
  // da conta está ligada: a imagem-modelo mostra "Guardado na sua conta" sem nada acontecendo.
  // Fora do community-kids o `hostChrome` é `null` e nada disso aparece.
  const headerPill: MoldaHostChromeStatus | null =
    hostChrome?.status ??
    (hostChrome?.account
      ? {
          tone: 'ok',
          icon: 'cloud',
          label: hostChrome.account.label,
          text: hostChrome.account.label,
        }
      : null)
  // O cartão lilás diz ONDE as criações estão: na conta (com a nuvem ligada) ou só neste
  // aparelho. Nunca promete a nuvem que não existe.
  const savedText =
    hostChrome?.account && headerPill?.tone === 'ok'
      ? GALLERY_SHELL_COPY.savedAccount(assets.length)
      : GALLERY_SHELL_COPY.savedDevice(assets.length)
  const canDownloadAll = !adultFiles && (assets.length > 0 || packing)
  // Só a primeira leitura da conta pode confirmar que ainda não há criações.
  const ready = loaded && !error && (!syncing || assets.length > 0)
  const empty = ready && assets.length === 0 && readIssues.length === 0

  // "Importar projeto": no cartão lilás e, se a galeria não carregou, junto do "Tentar de novo"
  // (antes do desenho das faixas ele morava no cabeçalho e estava sempre à mão).
  const restoreButton = (
    <button
      type="button"
      className="sz-tool-pill sz-tool-pill--creme"
      disabled={restoring}
      aria-busy={restoring}
      title={COPY.gallery.importHint}
      onClick={() => fileInputRef.current?.click()}
    >
      {restoring ? (
        <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
      ) : (
        <Upload aria-hidden="true" />
      )}
      {COPY.gallery.importJson}
    </button>
  )

  // O cartão amarelo que abre a grade (a imagem-modelo): um BOTÃO de verdade com nome próprio
  // (título + dica), diferente do "Criar novo" do cabeçalho, que os e2e acham pelo nome. Some
  // com busca ou filtro (no meio de um resultado ele seria ruído). `min-h-40` e não a altura do
  // cartão: numa fileira com criações a grade o estica até elas; sozinho (a galeria vazia) ele
  // não precisa de 272px vazios.
  const newCard = (
    <button
      type="button"
      className="sz-tool-card sz-tool-card--new min-h-40 w-full flex-1"
      onClick={() => setNewOpen(true)}
    >
      <span className="sz-tool-new-dot" aria-hidden="true">
        <Plus />
      </span>
      <span className="sz-tool-card-title text-base">{GALLERY_SHELL_COPY.newCardTitle}</span>
      <span className="font-semibold text-mld-muted text-xs">{GALLERY_SHELL_COPY.newCardHint}</span>
    </button>
  )

  // Linha 2, 28px abaixo do título (a imagem): os chips de tipo à esquerda, com os ícones de linha
  // no lugar dos emojis, e a busca à direita. Na Faísca ela mora no "Procurar"; no Construtor ganha
  // o "Ordenar" da tabela.
  const toolbar = (
    <div className="sz-tool-toolbar mt-7">
      <div className="sz-tool-toolbar__start">
        <fieldset className="sz-tool-chips">
          <legend className="sr-only">{COPY.a11y.kindFilter}</legend>
          {KIND_FILTERS.map((kind) => {
            const Icon = kind === 'all' ? null : KIND_ICONS[kind]
            return (
              <button
                key={kind}
                type="button"
                aria-pressed={filters.kind === kind}
                aria-label={COPY.gallery.filterAria[kind]}
                onClick={() => changeFilters({ ...filters, kind })}
                className="sz-tool-chip"
              >
                {Icon ? <Icon aria-hidden="true" /> : null}
                {kind === 'all' ? COPY.gallery.filterAll : COPY.kinds[kind].plural}
              </button>
            )
          })}
        </fieldset>
      </div>
      <div className="sz-tool-toolbar__end">
        {cardLayout === 'row' ? (
          <CreatorGalleryOrderChoice value={order} onChange={setOrder} />
        ) : null}
        <label className="sz-tool-search-wrap">
          <Search aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            name="molda-gallery-search"
            autoComplete="off"
            value={filters.query}
            onChange={(event) => changeFilters({ ...filters, query: event.target.value })}
            onKeyDown={(event) => {
              // Esc limpa a busca (o campo é da galeria: nenhum diálogo aberto aqui).
              if (event.key === 'Escape' && filters.query) {
                event.preventDefault()
                changeFilters({ ...filters, query: '' })
              }
            }}
            aria-label={COPY.gallery.search}
            placeholder={COPY.gallery.searchPlaceholder}
            className="sz-tool-search pr-11"
          />
          {filters.query ? (
            <button
              type="button"
              aria-label={COPY.gallery.searchClear}
              onClick={() => {
                changeFilters({ ...filters, query: '' })
                searchRef.current?.focus()
              }}
              className="absolute right-0 inline-flex size-10 items-center justify-center rounded-full text-mld-muted hover:bg-mld-border/40 hover:text-mld-text any-pointer-coarse:size-11"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </label>
      </div>
    </div>
  )

  // "Tirar daqui" depois do Desfazer: com as marcas do host, guarda por 30 dias (a criação fica
  // neste aparelho, escondida); sem elas, o Molda apaga como antes.
  const tirarModelo = async (id: string): Promise<boolean> => {
    if (modelMarks.remove) {
      const name = allAssets.find((asset) => asset.id === id)?.name ?? id
      try {
        await modelMarks.remove(id, name)
        return true
      } catch {
        return false
      }
    }
    return (await gallery.getState().remove(id)).ok
  }

  if (explorador)
    // O Explorador (24/12/2026): a galeria comum das quatro ferramentas, com os começos do Molda.
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div data-mld-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={null}>
            <LazyExploradorModelsGallery
              assets={[...assets].sort((a, b) => b.updatedAt - a.updatedAt)}
              allAssets={allAssets}
              previews={previews}
              ready={ready}
              failed={Boolean(error)}
              onRetry={() => void gallery.getState().load()}
              onOpen={onOpen}
              removed={modelMarks.tirados}
              onRestore={modelMarks.restore}
              onRemove={tirarModelo}
              issues={readIssues}
            />
          </Suspense>
        </div>
      </div>
    )

  if (faisca) {
    // A galeria "Meus modelos" da Faísca (19/12/2026): só desenha. Criar, copiar, tirar e a caixa
    // do responsável continuam aqui.
    const tomados = () => new Set(gallery.getState().assets.map((asset) => asset.name))
    const montar = async (): Promise<boolean> => {
      const name = uniqueAssetName('meu-modelo', tomados())
      if (!name) return false
      const result = await gallery
        .getState()
        .create({ kind: 'model', name, texelsPerUnit: NEW_MODEL_TEXELS_PER_UNIT })
      if (!result.ok) return false
      newModelIntent.mark(result.asset.id)
      onOpen(result.asset.id)
      return true
    }
    const doModelo = async (templateId: string): Promise<boolean> => {
      const template = findTemplate(templateId)
      const name = template ? uniqueAssetName(template.suggestedName, tomados()) : null
      if (!template || !name) return false
      const result = await gallery.getState().createFromTemplate({ templateId, name })
      if (!result.ok) return false
      if (result.asset.kind === 'model') newModelIntent.mark(result.asset.id)
      onOpen(result.asset.id)
      return true
    }
    const recentes = [...assets].sort((a, b) => b.updatedAt - a.updatedAt)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div data-mld-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={null}>
            <LazyFaiscaModelsGallery
              assets={recentes}
              previews={previews}
              ready={ready}
              failed={Boolean(error)}
              onRetry={() => void gallery.getState().load()}
              onOpen={onOpen}
              onMontar={montar}
              onPickModel={doModelo}
              onCopy={async (id) => Boolean(await gallery.getState().duplicate(id))}
              onRemove={tirarModelo}
              chegada={chegada}
              onChegadaVista={() => setChegada(null)}
              avisos={<RecoveryNotice issues={readIssues} persistence={persistence} />}
              onOpenCenarios={adapter.onOpenCenarios}
              cenariosLabel={COPY.gallery.openCenarios}
            />
          </Suspense>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* A área que ROLA: as três faixas de borda a borda, que rolam juntas (o cabeçalho não fica
          preso em cima). Sem `<main>` próprio: o host já tem o dele. */}
      <div data-mld-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
        <div className="sz-tool-bands">
          <header data-mld-band="creme" className="sz-tool-band sz-tool-band--creme">
            {/* 48px em cima e 36px embaixo a partir de 1024px: o respiro medido na imagem (o
                título desce um pouco mais que o das outras faixas), igual ao Estúdio e ao Pinta. */}
            <div className="sz-tool-band__inner lg:pt-12 lg:pb-9">
              {/* Linha 1: [menu][voltar] + título e subtítulo à esquerda; à direita o selo, o
                  atalho do Estúdio (com a posse dele) e o "Criar novo". O "Baixar tudo" e o
                  "Importar projeto" moram no cartão lilás do fim (o arquivo das criações: levar e
                  trazer), como no Pinta. */}
              <div className="sz-tool-header">
                <div className="sz-tool-header__lead">
                  {hostChrome?.menu || hostChrome?.back ? (
                    <div className="sz-tool-header__nav">
                      {hostChrome.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
                      {faisca ? null : <CreatorPresentationControls />}
                      {hostChrome.back ? <HostBackLink back={hostChrome.back} /> : null}
                    </div>
                  ) : null}
                  <div className="sz-tool-header__title">
                    <h1 className="sz-tool-title">{COPY.gallery.title}</h1>
                    <p className="sz-tool-subtitle">{COPY.gallery.subtitle}</p>
                  </div>
                </div>
                <div className="sz-tool-header__actions">
                  {headerPill ? <HostCloudStatus status={headerPill} variant="header" /> : null}
                  {/* Na Faísca o "Cenários" e o "Abrir o Estúdio" moram na linha do Zappy, em
                      blocos brancos ao lado do "Montar" (a imagem-modelo de 14/12/2026). */}
                  {adapter.onOpenCenarios && !faisca ? (
                    <button
                      type="button"
                      className="sz-tool-pill sz-tool-pill--quiet"
                      onClick={adapter.onOpenCenarios}
                      title={COPY.gallery.cenariosHint}
                    >
                      <Mountain aria-hidden="true" />
                      {COPY.gallery.openCenarios}
                    </button>
                  ) : null}
                  {adapter.studioOwned && adapter.onOpenStudio && !faisca ? (
                    <button
                      type="button"
                      className="sz-tool-pill sz-tool-pill--quiet"
                      onClick={adapter.onOpenStudio}
                      title={
                        bandVisual === 'explorador'
                          ? COPY.gallery.studioHintMesa
                          : COPY.gallery.studioHint
                      }
                    >
                      <ExternalLink aria-hidden="true" />
                      {COPY.gallery.openStudio}
                    </button>
                  ) : null}
                  {bandVisual ? null : (
                    <button
                      ref={createButtonRef}
                      type="button"
                      className="sz-tool-pill sz-tool-pill--primary"
                      onClick={() => setNewOpen(true)}
                    >
                      <Plus aria-hidden="true" />
                      {COPY.gallery.create}
                    </button>
                  )}
                  {/* O campo de arquivo mora aqui, SEMPRE montado: o botão que o aciona fica no
                      cartão lilás, que só existe com a galeria carregada. */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    name="molda-backup"
                    accept={RESTORE_ACCEPT}
                    onChange={importFile}
                    aria-label={COPY.gallery.importJson}
                    className="hidden"
                  />
                  {/* Na Faísca o "Ouvir" e os "Apoios" ficam no canto direito do cabeçalho. */}
                  {faisca ? <CreatorPresentationControls lado="fim" /> : null}
                </div>
              </div>

              {bandVisual ? (
                <CreatorGalleryBandIntro
                  tool="molda"
                  visual={bandVisual}
                  onStart={() => setNewOpen(true)}
                  zappy={!empty}
                  extra={
                    faisca ? (
                      <>
                        {adapter.onOpenCenarios ? (
                          <button
                            type="button"
                            className="sz-tool-band-start sz-tool-band-start--faisca sz-tool-band-start--branco"
                            onClick={adapter.onOpenCenarios}
                            title={COPY.gallery.cenariosHint}
                          >
                            <Mountain aria-hidden="true" />
                            {COPY.gallery.openCenarios}
                          </button>
                        ) : null}
                        {adapter.studioOwned && adapter.onOpenStudio ? (
                          <button
                            type="button"
                            className="sz-tool-band-start sz-tool-band-start--faisca sz-tool-band-start--branco"
                            onClick={adapter.onOpenStudio}
                            title={COPY.gallery.faiscaStudioHint}
                          >
                            <ExternalLink aria-hidden="true" />
                            {COPY.gallery.openStudio}
                          </button>
                        ) : null}
                      </>
                    ) : null
                  }
                  end={
                    faisca && ready && assets.length > 0 ? (
                      // Faísca: poucas palavras na frente. Os filtros e a busca seguem guardados no
                      // "Procurar" (aberto, é a mesma linha de sempre).
                      <details className="sz-tool-band-search">
                        <summary className="sz-tool-pill sz-tool-pill--quiet w-fit cursor-pointer list-none">
                          <Search aria-hidden="true" />
                          Procurar
                        </summary>
                        {toolbar}
                      </details>
                    ) : null
                  }
                />
              ) : null}
              {ready && assets.length > 0 && !faisca ? toolbar : null}
            </div>
          </header>

          <div data-mld-band="ceu" className="sz-tool-band sz-tool-band--ceu">
            <div className="sz-tool-band__inner">
              <RecoveryNotice issues={readIssues} persistence={persistence} />

              {error ? (
                <div className="flex flex-col items-start gap-3">
                  <p className="font-semibold text-base text-mld-muted">{error}</p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      className="sz-tool-pill sz-tool-pill--primary"
                      onClick={() => void gallery.getState().load()}
                    >
                      {COPY.gallery.retry}
                    </button>
                    {/* O cartão lilás não aparece sem a galeria: o backup continua à mão (menos na
                        Faísca e no Explorador, em que trazer arquivo é do responsável). */}
                    {adultImport ? null : restoreButton}
                  </div>
                </div>
              ) : empty ? (
                // Primeiro uso: o recado e o cartão "Nova criação" sozinho na grade (o convite
                // que antes era um botão grande no meio da tela).
                <div className="flex flex-col gap-6">
                  {/* Nas faixas o estado vazio cita o ÚNICO botão de começar (a abertura até o
                      Inventor, o "Criar novo" do cabeçalho depois); sem faixa, o cartão novo. */}
                  {look ? (
                    <CreatorGalleryEmpty tool="molda" look={look} />
                  ) : (
                    <p className="font-semibold text-base text-mld-muted">{COPY.gallery.empty}</p>
                  )}
                  {hasNewCard ? <div className={GALLERY_GRID_CLASS}>{newCard}</div> : null}
                </div>
              ) : loaded && visible.length === 0 && filtered ? (
                <div className="flex flex-col items-start gap-3">
                  <p className="font-semibold text-base text-mld-muted">
                    {COPY.gallery.searchEmpty}
                  </p>
                  <button
                    type="button"
                    className="sz-tool-pill sz-tool-pill--quiet"
                    onClick={() => changeFilters(EMPTY_GALLERY_FILTERS)}
                  >
                    {COPY.gallery.searchClearAll}
                  </button>
                </div>
              ) : ready ? (
                <>
                  {cardLayout === 'row' ? (
                    // A cabeça da tabela de projetos (decorativa: cada linha diz tudo no nome).
                    <CreatorGalleryTableHead tipo={look === 'realizador'} />
                  ) : null}
                  <ul
                    id="molda-gallery-grid"
                    aria-label={COPY.a11y.galleryGrid}
                    className={look ? creatorGalleryListClass(look) : GALLERY_GRID_CLASS}
                  >
                    {/* O cartão novo é o PRIMEIRO item da grade, como na imagem-modelo; os testes
                        o separam das criações por este marcador. Nas faixas o convite é o botão
                        grande da abertura. */}
                    {filtered || !hasNewCard ? null : (
                      <li data-mld-new-card="" className="flex">
                        {newCard}
                      </li>
                    )}
                    {page.map((asset) => (
                      <AssetCard
                        key={asset.id}
                        asset={asset}
                        previews={previews}
                        onOpen={onOpen}
                        onRename={setRenameTarget}
                        onDuplicate={(item) => void duplicate(item)}
                        onRemove={setRemoveTarget}
                        layout={cardLayout}
                      />
                    ))}
                  </ul>
                  {page.length < visible.length ? (
                    <div className="flex justify-center pt-6">
                      <button
                        type="button"
                        className="sz-tool-pill sz-tool-pill--quiet"
                        aria-controls="molda-gallery-grid"
                        onClick={() =>
                          setVisibleLimit((current) =>
                            Math.min(current + GALLERY_PAGE_SIZE, visible.length),
                          )
                        }
                      >
                        {COPY.gallery.loadMore}
                      </button>
                    </div>
                  ) : null}
                </>
              ) : null}

              {/* Rodapé: o contador (e, enquanto a nuvem busca ou a galeria abre, o recado disso).
                  É o ÚNICO `role="status"` da galeria; monta sempre, vazio quando não há o que
                  dizer (região viva inserida já preenchida não é anunciada). Com o selo do host
                  no cabeçalho ("Buscando…"), o "buscando" daqui sai: seria dito duas vezes. */}
              <p
                role="status"
                className={empty ? 'sr-only' : 'mt-6 min-h-5 font-semibold text-mld-muted text-sm'}
              >
                {syncing && !hostChrome?.status ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin motion-reduce:animate-none"
                    />
                    {COPY.gallery.syncing}
                  </span>
                ) : loaded ? (
                  empty ? null : (
                    COPY.gallery.resultCount(visible.length, assets.length)
                  )
                ) : loading ? (
                  COPY.gallery.loading
                ) : null}
              </p>
            </div>
          </div>

          {/* O fechamento da página (faixa lilás): ONDE as criações estão e o que se faz com o
              arquivo delas, levar (tudo) e trazer de volta. Com a galeria VAZIA ele também
              aparece: num aparelho novo, trazer as criações de volta é justamente o primeiro
              passo. */}
          {ready ? (
            <section
              aria-labelledby="molda-gallery-saved"
              data-mld-band="lilas"
              className="sz-tool-band sz-tool-band--lilas"
            >
              <div className="sz-tool-band__inner">
                <div className="sz-tool-cta-card">
                  <span className="sz-tool-tile sz-tool-tile--new" aria-hidden="true">
                    <Box />
                  </span>
                  <div className="sz-tool-cta-card__body">
                    <h2 id="molda-gallery-saved" className="sz-tool-cta-card__title">
                      {savedText}
                    </h2>
                    <p className="sz-tool-cta-card__text">
                      {GALLERY_SHELL_COPY.savedHint(canDownloadAll, !adultImport)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {canDownloadAll ? (
                      <button
                        type="button"
                        className="sz-tool-pill sz-tool-pill--creme"
                        aria-busy={packing}
                        onClick={() =>
                          packing ? packingAbortRef.current?.abort() : void downloadAll()
                        }
                      >
                        {packing ? (
                          <Loader2
                            aria-hidden="true"
                            className="animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <Download aria-hidden="true" />
                        )}
                        {packing
                          ? `${COPY.gallery.cancel} (${packingProgress}/${assets.length})`
                          : COPY.gallery.downloadAll}
                      </button>
                    ) : null}
                    {adultImport ? null : restoreButton}
                  </div>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      <NewAssetDialog
        faisca={faisca}
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreated={(asset) => {
          setNewOpen(false)
          onOpen(asset.id)
        }}
      />
      <RenameDialog asset={renameTarget} onClose={() => setRenameTarget(null)} />
      <ConfirmDialog
        open={removeTarget !== null}
        title={COPY.gallery.removeConfirmTitle}
        body={COPY.gallery.removeConfirmBody}
        confirmLabel={COPY.gallery.removeConfirm}
        busy={removing}
        onConfirm={() => void confirmRemove()}
        onClose={() => setRemoveTarget(null)}
      />
    </div>
  )
}
