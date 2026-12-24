import { CENA_VIVA_PALCO_2D } from '@sistemazero/core/cena-art/defaults'
import { newInventorId } from '@sistemazero/core/creations/inventor-work'
import { CONSTRUTOR_FORMATO, INVENTOR_FORMATO } from '@sistemazero/core/creations/named-versions'
import {
  CreatorGalleryBandIntro,
  CreatorGalleryEmpty,
  type CreatorGalleryOrder,
  CreatorGalleryTable,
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
 * Tela inicial: a galeria de desenhos do perfil. CRUD completo (criar em 3
 * passos, renomear, duplicar, apagar com confirmação) + estados de
 * carregando/vazio/erro com retry.
 *
 * ⭐ 11/09/2026: o desenho das telas-modelo, o MESMO da galeria "Meus Jogos" do Estúdio: três
 * faixas de borda a borda que rolam juntas (creme com o cabeçalho de duas linhas, céu com a
 * grade e o cartão "Criar novo" na frente, lilás com o cartão de fechamento). As receitas
 * `sz-tool-*` vêm de `@sistemazero/ui/tool-chrome.css`, que o host importa (kids, playground).
 */
import type { JSX } from 'react'
import {
  lazy,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { isPintaMemoryAsset } from '../../core/assetMemory'
import { COPY } from '../../core/copy'
import {
  EMPTY_GALLERY_FILTERS,
  filterGalleryAssets,
  type GalleryFilters,
  type GalleryRoleFilter,
  type GalleryStyleFilter,
  hasActiveGalleryFilters,
} from '../../core/gallerySearch'
import { expandSelection } from '../../core/gallerySelection'
import { perfMeasure } from '../../core/perf'
import { isTilesetKind, pintaAssetDependencyIds, tilemapUsesTileset } from '../../core/project'
import type { PintaHostChromeStatus, PintaInitialIntent } from '../../core/types'
import { isTilemapBundle } from '../../export/assetJson'
import { type PintaBackupReadFailure, readPintaBackupFile } from '../../export/backupFile'
import { triggerDownload } from '../../export/download'
import { importPintaJson } from '../../export/projectJson'
import { zipGallery, zipRetainedRecoveryFiles } from '../../export/zip'
import { decodeImageFile, IMPORT_ACCEPT, MAX_IMAGE_FILE_BYTES } from '../../import/decodeImage'
import type { RGBAImage } from '../../import/quantize'
import { usePintaDrawingMarks } from '../../state/drawingMarks'
import { retainedRecoveryHelpReport } from '../../state/recoveryHelpReport'
import { isRegionalGalleryCard, type PintaGalleryEntry } from '../../state/regionGalleryIndex'
import { usePintaApp, usePintaGallery } from '../appContext'
import { HostBackLink, HostCloudStatus, HostMenuButton, usePintaHostChrome } from '../hostChrome'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import {
  Download,
  Grid3x3,
  Image as ImageIcon,
  type LucideIcon,
  Map as MapIcon,
  MessageCircle,
  Palette,
  PersonStanding,
  Plus,
  Puzzle,
  Search,
  Shapes,
  SquareCheckBig,
  Upload,
  X,
} from '../ui/icons'
import { useToast } from '../ui/Toast'
import { AssetCard } from './AssetCard'
import { customSizeSpecFor } from './customSize'
import { TiledImportButton } from './TiledImportButton'
import { useGallerySelection } from './useGallerySelection'

/**
 * "Trazer uma foto" carrega junto o quantizador (median-cut) e o decodificador — nada
 * disso é usado até a criança clicar; o chunk só entra quando o diálogo abre.
 */
const LazyImportImageDialog = lazy(() =>
  import('./ImportImageDialog').then((m) => ({ default: m.ImportImageDialog })),
)
// A galeria da Faísca (19/12/2026): pedaço próprio, carregado só nessa faixa.
const LazyFaiscaDrawingsGallery = lazy(() =>
  import('./faisca/FaiscaDrawingsGallery').then((m) => ({ default: m.FaiscaDrawingsGallery })),
)

// A galeria do Explorador (24/12/2026): outro pedaço, carregado só nessa faixa.
const LazyExploradorDrawingsGallery = lazy(() =>
  import('./explorador/ExploradorDrawingsGallery').then((m) => ({
    default: m.ExploradorDrawingsGallery,
  })),
)

import type { FaiscaChegada } from './faisca/FaiscaDrawingsGallery'
import type { FaiscaModelo } from './faisca/faiscaModelos'
import { NewAssetDialog } from './NewAssetDialog'

/**
 * Grade da galeria: a `.sz-tool-grid` COMPARTILHADA (11/09/2026), a mesma da galeria "Meus
 * Jogos" do Estúdio: `auto-fill` de 13,75rem, 4 colunas de ~246px a 1440px com o menu aberto
 * (a imagem-modelo) e mais colunas, não cartões mais largos, conforme a tela cresce. Era uma
 * grade própria de 164px (o piso das três ações de 44px, que cabem folgadas agora).
 */
const GALLERY_GRID_CLASS = 'sz-tool-grid'

/** Uma opção dos chips de filtro: rótulo visível, ícone de linha e o nome acessível. */
interface FilterOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  aria: string
}

/**
 * Os chips com os ÍCONES DE LINHA da imagem-modelo (os emojis saíram, como no Estúdio); o
 * "Todos" fica sem ícone. Constantes de módulo: a lista não muda de um render para o outro.
 */
const STYLE_FILTER_OPTIONS: ReadonlyArray<FilterOption<GalleryStyleFilter>> = [
  { value: 'all', label: COPY.gallery.filterAll, aria: COPY.gallery.filterAria.allStyles },
  {
    value: 'pixel',
    label: COPY.styles.pixel.title,
    icon: Grid3x3,
    aria: COPY.gallery.filterAria.pixel,
  },
  {
    value: 'vector',
    label: COPY.styles.vector.title,
    icon: Shapes,
    aria: COPY.gallery.filterAria.vector,
  },
]

const ROLE_FILTER_OPTIONS: ReadonlyArray<FilterOption<GalleryRoleFilter>> = [
  { value: 'all', label: COPY.gallery.filterAll, aria: COPY.gallery.filterAria.allRoles },
  {
    value: 'sprite',
    label: COPY.gallery.filterRoles.sprite,
    icon: PersonStanding,
    aria: COPY.gallery.filterAria.sprite,
  },
  {
    value: 'background',
    label: COPY.gallery.filterRoles.background,
    icon: ImageIcon,
    aria: COPY.gallery.filterAria.background,
  },
  {
    value: 'tileset',
    label: COPY.gallery.filterRoles.tileset,
    icon: Puzzle,
    aria: COPY.gallery.filterAria.tileset,
  },
  {
    value: 'tilemap',
    label: COPY.gallery.filterRoles.tilemap,
    icon: MapIcon,
    aria: COPY.gallery.filterAria.tilemap,
  },
]

/** O quadro do personagem do "Desenhar" da Faísca: o maior quadro vetorial (`VECTOR_SPRITE_SIZES`). */
export const FAISCA_CHARACTER_SIZE = 128

/** A folha tem a proporção da Cena Viva e uma área próxima à escolhida pelo responsável. */
function faiscaSceneSizeOf(size: { width: number; height: number } | undefined): {
  width: number
  height: number
} {
  const { width, height } = CENA_VIVA_PALCO_2D
  const defaultSize = { width: width / 2, height: height / 2 }
  const spec = customSizeSpecFor('vector-background')
  if (!size || !spec) return defaultSize
  const ok = (value: number) => Number.isInteger(value) && value >= spec.min && value <= spec.max
  if (!ok(size.width) || !ok(size.height)) return defaultSize
  // 59 × 30 é a menor folha inteira com essa proporção.
  const unitWidth = width / 20
  const unitHeight = height / 20
  const units = Math.round(Math.sqrt((size.width * size.height) / (unitWidth * unitHeight)))
  const allowedUnits = Math.max(1, Math.min(units, Math.floor(spec.max / unitWidth)))
  return { width: unitWidth * allowedUnits, height: unitHeight * allowedUnits }
}

export function GalleryScreen(): JSX.Element {
  // A tela inicial por faixa (11/12/2026): Faísca em blocos grandes, Explorador com a frase e o
  // "Novo desenho", Construtor na tabela de projetos. `null` = a galeria de sempre.
  const bandVisual = useCreatorGalleryBand()
  const faisca = bandVisual === 'faisca'
  const explorador = bandVisual === 'explorador'
  // Faísca (16/12/2026) e Explorador (17/12/2026): trazer e baixar arquivo moram na área do
  // responsável (aba "Criações" no Família). Sem Trazer foto, Trazer de volta, Trazer mapa,
  // Baixar tudo e Selecionar. A caixa do responsável (`guardianInbox`) vale em toda faixa.
  const semArquivos = faisca || explorador
  // Construtor (17/12/2026, com o formato novo ligado): a criança baixa o arquivo e faz a imagem,
  // mas TRAZER arquivo de fora fica com o responsável. Saem Trazer foto, Trazer de volta e Trazer
  // mapa; Selecionar e Baixar tudo ficam. Faixa EXATA: o Inventor (que usa a mesma galeria) não muda.
  const bandaExata = useCreatorPresentation()?.band
  const construtorSemTrazer = bandaExata === 'construtor' && CONSTRUTOR_FORMATO.grava
  // Inventor (17/12/2026, faixa EXATA e o formato do Inventor ligado): a galeria fica como é, mas o
  // "Trazer foto" pede o crédito (de onde veio) e o guarda no `credits` do desenho criado.
  const inventorPedeCredito = bandaExata === 'inventor' && INVENTOR_FORMATO.grava
  const semTrazer = semArquivos || construtorSemTrazer
  // As 7 faixas (C3, 12/12/2026): do Arquiteto em diante um só começo (o "Criar novo" do
  // cabeçalho), o portfólio do Visionário e a tabela do Realizador. Sem faixa, a de sempre.
  const look = useCreatorGalleryLook()
  const cardLayout = creatorGalleryLayout(look)
  const [order, setOrder] = useState<CreatorGalleryOrder>('recentes')
  const { adapter, gallery, persistence, openAsset, takeInitialIntent, initialIntentVersion } =
    usePintaApp()
  const hostChrome = usePintaHostChrome()
  const { showToast } = useToast()
  const recoveryNotice = usePintaGallery((state) => state.recoveryNotice)
  useEffect(() => {
    if (!recoveryNotice) return
    showToast(recoveryNotice)
    gallery.getState().acknowledgeRecovery()
  }, [gallery, recoveryNotice, showToast])
  const completeAssets = usePintaGallery((state) => state.assets)
  const regionCards = usePintaGallery((state) => state.regionCards)
  // Todos os desenhos deste aparelho; `assets` é o que a galeria MOSTRA (sem os tirados).
  const allAssets = useMemo(
    () =>
      regionCards.length
        ? [...completeAssets, ...regionCards].sort((a, b) => b.updatedAt - a.updatedAt)
        : completeAssets,
    [completeAssets, regionCards],
  )
  const loaded = usePintaGallery((state) => state.loaded)
  // As marcas do host (galeria do Pinta da Faísca, 19/12/2026): os tirados somem em toda faixa
  // (por 30 dias, o responsável pode trazer de volta); os vencidos e os nomes novos, o aparelho
  // resolve. Sem o adaptador, nada muda.
  const drawingMarks = usePintaDrawingMarks(adapter.drawingMarks, loaded, {
    drawings: () => {
      const state = gallery.getState()
      return [...state.assets, ...state.regionCards]
    },
    remove: (id) => gallery.getState().remove(id),
    // No Explorador o nome é livre: o do responsável entra com acento e espaço.
    rename: (id, name, title) =>
      explorador ? gallery.getState().retitle(id, title) : gallery.getState().rename(id, name),
  })
  const assets = useMemo(
    () =>
      drawingMarks.hidden.size > 0
        ? allAssets.filter((asset) => !drawingMarks.hidden.has(asset.id))
        : allAssets,
    [allAssets, drawingMarks.hidden],
  )
  const syncing = usePintaGallery((state) => state.syncing)
  const readIssues = usePintaGallery((state) => state.readIssues)
  const needsRetainedRecovery = usePintaGallery((state) => state.needsRetainedRecovery)
  // Medição: do início da leitura da galeria até a primeira renderização com os cards.
  useEffect(() => {
    if (loaded) perfMeasure('pinta:gallery:rendered', 'pinta:gallery:load:start')
  }, [loaded])
  const loading = usePintaGallery((state) => state.loading)
  const loadError = usePintaGallery((state) => state.loadError)
  const [createOpen, setCreateOpen] = useState(false)
  // Faísca: o bloco "Começar de um modelo" abre a MESMA janela só com os modelos prontos.
  const [onlyTemplates, setOnlyTemplates] = useState(false)
  const [creating, setCreating] = useState(false)
  // Intent do Pensa (missão de arte): abre o "Criar novo" pré-configurado. É
  // consumido no efeito (não no initializer) p/ o duplo-mount do StrictMode
  // não engolir o intent; o segundo run recebe null e não faz nada.
  const [intent, setIntent] = useState<PintaInitialIntent | null>(null)
  useEffect(() => {
    // O contador é o sinal para consumir um novo intent, mesmo que o callback
    // estável continue com a mesma identidade.
    void initialIntentVersion
    const taken = takeInitialIntent()
    if (taken) {
      setIntent(taken)
      setOnlyTemplates(false)
      // O Explorador tem a tela "Desenho para o jogo" no lugar da janela.
      if (!explorador) setCreateOpen(true)
    }
  }, [takeInitialIntent, initialIntentVersion, explorador])
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [removeId, setRemoveId] = useState<string | null>(null)
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null)
  const [zipping, setZipping] = useState(false)
  const [recoveryHelp, setRecoveryHelp] = useState<
    'sending' | { label: string; href: string } | null
  >(null)
  const [restoring, setRestoring] = useState(false)
  const photoRef = useRef<HTMLInputElement>(null)
  const [importImage, setImportImage] = useState<RGBAImage | null>(null)
  // O Inventor: a foto que espera o crédito e o crédito escrito (vai para o desenho criado).
  const [fotoSemCredito, setFotoSemCredito] = useState<RGBAImage | null>(null)
  const [creditoDaFoto, setCreditoDaFoto] = useState('')
  const [creditoAceito, setCreditoAceito] = useState<string | null>(null)
  const restoreRef = useRef<HTMLInputElement>(null)
  // Busca (nome, tipo, jogo) + filtros de estilo e tipo. Sem teto de desenhos, são
  // eles que mantêm a galeria navegável.
  const [filters, setFilters] = useState<GalleryFilters>(EMPTY_GALLERY_FILTERS)
  const query = filters.query
  const setQuery = (value: string) => setFilters((f) => ({ ...f, query: value }))
  const searchRef = useRef<HTMLInputElement>(null)
  const searching = hasActiveGalleryFilters(filters)
  // O campo responde na hora; a filtragem usa os filtros ADIADOS (React desprioriza a grade de
  // centenas de cards enquanto a criança ainda digita) e é memoizada — termos da busca uma vez
  // por tecla, texto de cada desenho do cache (não N normalizações por tecla).
  const deferredFilters = useDeferredValue(filters)
  const visibleAssets = useMemo(
    () =>
      hasActiveGalleryFilters(deferredFilters)
        ? filterGalleryAssets(assets, deferredFilters)
        : assets,
    [assets, deferredFilters],
  )
  const clearFilters = () => setFilters(EMPTY_GALLERY_FILTERS)

  const {
    selectionMode,
    selectedIds,
    selectedCount,
    enterSelection,
    exitSelection,
    clearSelection,
    toggleSelection,
    captureSelection,
    exitSelectionIfUnchanged,
  } = useGallerySelection(assets, searchRef)

  const renameTarget = assets.find((a) => a.id === renameId) ?? null
  const removeTarget = assets.find((a) => a.id === removeId) ?? null
  const dependentMaps =
    removeTarget && !isRegionalGalleryCard(removeTarget) && isTilesetKind(removeTarget)
      ? assets.filter(
          (asset) =>
            asset.kind === 'tilemap' &&
            (isRegionalGalleryCard(asset)
              ? asset.dependencies.includes(removeTarget.id)
              : tilemapUsesTileset(asset, removeTarget.id)),
        )
      : []
  const tilesets = useMemo(() => completeAssets.filter(isTilesetKind), [completeAssets])
  const lastStyle = usePintaGallery((state) => state.lastStyle)
  // Índice por id (o mapa de tiles procura as peças dele por card) e nomes já usados — uma vez
  // por lista, não uma busca linear por card nem um `Set` novo a cada render.
  const assetsById = useMemo(() => new Map(allAssets.map((a) => [a.id, a])), [allAssets])
  const findAsset = useCallback(
    (id: string) => {
      const asset = assetsById.get(id)
      return asset && !isRegionalGalleryCard(asset) ? asset : null
    },
    [assetsById],
  )
  // Os tirados continuam com o nome (voltam com ele): o nome segue em uso.
  const takenNames = useMemo(() => new Set(allAssets.map((a) => a.name)), [allAssets])

  // Agrupamento por jogo do Pensa: chave = projectRef.id (não o nome — dois
  // jogos homônimos não devem fundir). A ordem das seções segue o asset mais
  // recente (a lista já vem por updatedAt desc; o Map preserva a inserção).
  // A busca filtra ANTES do agrupamento: uma seção some quando nada nela casa.
  // O "Ordenar" é das tabelas (Construtor, Inventor e Realizador); nas outras faixas a lista
  // segue por mudança.
  const orderedAssets = useMemo(
    () =>
      cardLayout === 'row' && order !== 'recentes'
        ? sortCreatorGallery(visibleAssets, order, (asset) => asset)
        : visibleAssets,
    [cardLayout, order, visibleAssets],
  )
  const { projectSections, looseAssets } = useMemo(() => {
    const byProject = new Map<string, { name: string; assets: PintaGalleryEntry[] }>()
    const loose: PintaGalleryEntry[] = []
    for (const asset of orderedAssets) {
      const ref = asset.projectRef
      if (!ref) {
        loose.push(asset)
        continue
      }
      const entry = byProject.get(ref.id) ?? { name: ref.name, assets: [] }
      entry.assets.push(asset)
      byProject.set(ref.id, entry)
    }
    return { projectSections: [...byProject.entries()], looseAssets: loose }
  }, [orderedAssets])

  // Ações do card POR ID, estáveis (o card é `memo`): trocar de diálogo ou digitar na busca
  // não re-renderiza centenas de cards.
  const onOpenCard = useCallback((id: string) => openAsset(id), [openAsset])
  const onRenameCard = useCallback(
    (id: string) => {
      const target = assetsById.get(id)
      if (!target) return
      setRenameId(id)
      setRenameValue(target.name)
    },
    [assetsById],
  )
  const onDuplicateCard = useCallback(
    (id: string) =>
      gallery
        .getState()
        .duplicate(id)
        .then((copy) => {
          if (!copy) {
            const error = gallery.getState().mutateError
            if (error) showToast(error)
          }
        }),
    [gallery, showToast],
  )
  const onRemoveCard = useCallback((id: string) => setRemoveId(id), [])

  const renderCard = (asset: PintaGalleryEntry): JSX.Element => (
    <AssetCard
      key={asset.id}
      asset={asset}
      justCreated={asset.id === justCreatedId}
      findAsset={findAsset}
      onOpen={onOpenCard}
      onRename={onRenameCard}
      onDuplicate={onDuplicateCard}
      onRemove={onRemoveCard}
      selectable={selectionMode}
      selected={selectionMode && selectedIds.has(asset.id)}
      onToggleSelect={toggleSelection}
      layout={cardLayout}
    />
  )

  async function handleDownloadRecovery(): Promise<void> {
    if (zipping || !persistence.loadRetainedRecoveryFiles) return
    setZipping(true)
    try {
      const files = await persistence.loadRetainedRecoveryFiles()
      if (!files.size) {
        showToast(COPY.gallery.retainedRecoveryUnavailable)
        return
      }
      triggerDownload(await zipRetainedRecoveryFiles(files), 'edicoes-guardadas-pinta.zip')
      showToast(COPY.toast.downloadReady)
    } catch {
      showToast(COPY.gallery.zipError)
    } finally {
      setZipping(false)
    }
  }

  /** O pedido vai pelos recados do host e já leva o que identifica a recuperação. */
  async function handleRecoveryHelp(): Promise<void> {
    const help = hostChrome?.help
    if (!help || recoveryHelp !== null) return
    setRecoveryHelp('sending')
    try {
      const names = new Map(assets.map(({ id, name }) => [id, name]))
      setRecoveryHelp(await help.send(await retainedRecoveryHelpReport(persistence, names)))
      showToast(COPY.gallery.recoveryHelpSent)
    } catch {
      // A frase do erro vem no toast; o botão volta para a criança tentar de novo.
      setRecoveryHelp(null)
      showToast(COPY.gallery.recoveryHelpError)
    }
  }

  async function handleDownloadAll(): Promise<void> {
    if (zipping) return
    setZipping(true)
    try {
      const snapshot = gallery.getState()
      // The complete backup also carries the projected maps this version keeps but cannot open.
      const bytes = await zipGallery(
        snapshot.regionCards.length ? await persistence.listAllAssets() : snapshot.assets,
      )
      triggerDownload(
        new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/zip' }),
        'meus-desenhos-pinta.zip',
      )
      showToast(COPY.toast.downloadReady)
    } catch {
      showToast(COPY.gallery.zipError)
    } finally {
      setZipping(false)
    }
  }

  async function handleDownloadSelection(): Promise<void> {
    if (zipping) return
    // Expande na hora do download, sobre a galeria VIVA (nunca a lista filtrada
    // da tela): mapa marcado leva o tileset dele junto — sem as peças o
    // restauro recusaria o mapa. O snapshot também congela a IDENTIDADE da
    // marcação no clique: se a criança mexer na seleção durante um zip demorado
    // (Limpar, Cancelar + recomeçar, marcar mais um), o auto-fechar do sucesso
    // NÃO pode engolir a sessão nova — todo toggle cria um Set novo, então
    // identidade igual = ninguém tocou.
    const markedAtClick = captureSelection()
    setZipping(true)
    try {
      const snapshot = gallery.getState()
      const expanded = expandSelection(
        snapshot.regionCards.length
          ? (await persistence.listAllAssets()).filter(isPintaMemoryAsset)
          : snapshot.assets,
        markedAtClick.ids,
      )
      if (expanded.assets.length === 0) {
        showToast(COPY.gallery.drawingGone)
        return
      }
      const bytes = await zipGallery(expanded.assets, 'pack')
      triggerDownload(
        new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/zip' }),
        'pack-pinta.zip',
      )
      // A contagem é do que FOI para o zip (marcados + peças auto-incluídas),
      // coerente com o sufixo do tileset — o toast confere o pack sozinho.
      const done = COPY.gallery.downloadedSelection(expanded.assets.length)
      showToast(
        expanded.autoIncludedTilesetIds.length > 0
          ? `${done} ${COPY.gallery.selectionTilesetIncluded}`
          : done,
      )
      // Pack baixado = tarefa concluída; sair do modo devolve os cards ao normal.
      exitSelectionIfUnchanged(markedAtClick)
    } catch {
      showToast(COPY.gallery.zipError)
    } finally {
      setZipping(false)
    }
  }

  async function handlePhoto(file: File): Promise<void> {
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      showToast(COPY.gallery.importTooLarge)
      return
    }
    const decoded = await decodeImageFile(file)
    if (!decoded) {
      showToast(COPY.gallery.importDecodeError)
      return
    }
    if (inventorPedeCredito) {
      setCreditoDaFoto('')
      setCreditoAceito(null)
      setFotoSemCredito(decoded)
      return
    }
    setImportImage(decoded)
  }

  async function handleRestore(file: File): Promise<void> {
    if (restoring) return
    setRestoring(true)
    try {
      showToast((await importBackupFile(file)).message)
    } finally {
      setRestoring(false)
    }
  }

  /**
   * O caminho ÚNICO de trazer um arquivo do Pinta (`.zip` ou `.pinta.json`) para a galeria: o
   * "Trazer de volta" e os desenhos que o responsável manda (`adapter.guardianInbox`).
   */
  async function importBackupFile(file: File): Promise<{ added: number; message: string }> {
    try {
      const read = await readPintaBackupFile(file)
      if (!read.ok) {
        const messages: Record<PintaBackupReadFailure, string> = {
          'too-large': COPY.gallery.restoreTooLarge,
          'invalid-zip': COPY.gallery.restoreError,
          'missing-backup': COPY.gallery.restoreZipMissing,
          'duplicate-backup': COPY.gallery.restoreZipDuplicate,
          'read-error': COPY.gallery.restoreError,
        }
        return { added: 0, message: messages[read.reason] }
      }
      const { assets: restored, warnings } = persistence.workshopReader
        ? await (await import('../../export/workshopDocument')).readPintaWorkshopBackup(read.text)
        : importPintaJson(read.text)
      if (restored.length === 0)
        return { added: 0, message: warnings[0] ?? COPY.gallery.restoreError }
      const bundledMap = isTilemapBundle(restored)
      const { added, skipped } = await gallery
        .getState()
        .importAssets(restored, { atomic: bundledMap })
      if (added === 0)
        return { added: 0, message: gallery.getState().mutateError ?? COPY.gallery.restoreError }
      const suffix = skipped > 0 || warnings.length > 0 ? COPY.gallery.restorePartial : ''
      return {
        added,
        message:
          (bundledMap && added === restored.length
            ? COPY.gallery.restoredMapBundle
            : added === 1
              ? COPY.gallery.restoredOne
              : COPY.gallery.restoredMany(added)) + suffix,
      }
    } catch {
      return { added: 0, message: COPY.gallery.restoreError }
    }
  }
  const importBackupFileRef = useRef(importBackupFile)
  importBackupFileRef.current = importBackupFile

  // Os desenhos que o responsável mandou (16/12/2026): ao abrir a galeria, em qualquer faixa,
  // cada arquivo entra pelo MESMO caminho do "Trazer de volta" e só depois é confirmado ao host.
  // Falha não confirma (o arquivo volta na próxima vez) e não assusta a criança: fica no console.
  const guardianInbox = adapter.guardianInbox
  const inboxStarted = useRef(false)
  const [chegada, setChegada] = useState<FaiscaChegada | null>(null)
  const faiscaRef = useRef(faisca)
  faiscaRef.current = faisca
  useEffect(() => {
    if (!guardianInbox || !loaded || inboxStarted.current) return
    inboxStarted.current = true
    let vivo = true
    void (async () => {
      let chegaram = 0
      const antes = new Set(gallery.getState().assets.map((asset) => asset.id))
      try {
        const itens = await guardianInbox.list()
        for (const item of itens) {
          if (!vivo) return
          try {
            // Os bytes, não o Blob, viram o File: assim o nome (que diz se é .zip) vale sempre.
            const file =
              item.file instanceof File
                ? item.file
                : new File([await item.file.arrayBuffer()], item.name, { type: item.file.type })
            const { added, message } = await importBackupFileRef.current(file)
            if (added === 0) {
              console.warn('[pinta] desenho do responsável não entrou', item.id, message)
              continue
            }
            await guardianInbox.ack(item.id)
            chegaram += 1
          } catch (error) {
            console.warn('[pinta] desenho do responsável não entrou', item.id, error)
          }
        }
      } catch (error) {
        console.warn('[pinta] não consegui ler os desenhos do responsável', error)
      }
      if (!vivo || chegaram === 0) return
      if (faiscaRef.current) {
        // Na Faísca o recado fica na galeria, com o Ouvir e o "Ver" (o primeiro que chegou).
        const novo = gallery
          .getState()
          .assets.find((asset) => !antes.has(asset.id) && !isTilesetKind(asset))
        setChegada({ quantos: chegaram, abrir: novo?.id ?? null })
        return
      }
      showToast(chegaram === 1 ? COPY.faisca.inboxOne : COPY.faisca.inboxMany(chegaram))
    })()
    return () => {
      vivo = false
    }
  }, [gallery, guardianInbox, loaded, showToast])

  // A pílula do cabeçalho diz o que acontece AGORA (o selo do host) ou, em repouso, que a nuvem
  // da conta está ligada: a imagem-modelo mostra "Guardado na sua conta" sem nada acontecendo.
  // Fora do community-kids o `hostChrome` é `null` e nada disso aparece.
  const headerPill: PintaHostChromeStatus | null =
    hostChrome?.status ??
    (hostChrome?.account
      ? {
          tone: 'ok',
          icon: 'cloud',
          label: hostChrome.account.label,
          text: hostChrome.account.label,
        }
      : null)
  // O cartão da faixa lilás diz ONDE os desenhos estão: na conta (com a nuvem ligada) ou só
  // neste aparelho. Nunca promete a nuvem que não existe.
  const savedText =
    hostChrome?.account && headerPill?.tone === 'ok'
      ? COPY.gallery.savedAccount(assets.length)
      : COPY.gallery.savedDevice(assets.length)
  const savedTitleId = useId()
  // Só a primeira leitura da conta pode confirmar que ainda não há criações.
  const ready = loaded && !loadError && (!syncing || assets.length > 0)

  // Importar muda a galeria por baixo das marcas: sai do modo (mesma régua do "Criar novo").
  const openRestore = (): void => {
    if (selectionMode) exitSelection()
    restoreRef.current?.click()
  }
  const openPhoto = (): void => {
    if (selectionMode) exitSelection()
    photoRef.current?.click()
  }
  // Criar navega ao editor e a galeria DESMONTA: sair do modo aqui evita a marcação morrer em
  // silêncio no meio do gesto.
  const openCreate = (): void => {
    if (selectionMode) exitSelection()
    setOnlyTemplates(false)
    setCreateOpen(true)
  }

  // Faísca (17/12/2026): o "Desenhar" pergunta antes se é personagem ou cenário. Antes tudo nascia
  // cenário, e no Estúdio o desenho não aparecia em "Quem vai entrar?" (que só lista personagens).
  const startDrawing = async (what: 'personagem' | 'cenario') => {
    if (creating) return
    setCreating(true)
    if (selectionMode) exitSelection()
    // O cenário nasce "meu-cenario" (19/12/2026: a galeria mostra "meu cenário").
    const name = what === 'personagem' ? 'meu-personagem' : 'meu-cenario'
    const { width, height } = faiscaSceneSizeOf(adapter.newDrawingSize)
    try {
      const asset = await gallery
        .getState()
        .create(
          what === 'personagem'
            ? { kind: 'vector-sprite', name, frameSize: FAISCA_CHARACTER_SIZE }
            : { kind: 'vector-background', name, width, height },
          { autoName: true },
        )
      if (asset) openAsset(asset.id)
      else showToast(gallery.getState().mutateError ?? COPY.editor.saveError)
    } catch {
      showToast(COPY.editor.saveError)
    } finally {
      setCreating(false)
    }
  }

  // A Faísca: o modelo vira um desenho da criança (nome com número se já existir) e abre.
  const pickFaiscaModel = async (modelo: FaiscaModelo): Promise<boolean> => {
    if (creating) return false
    setCreating(true)
    try {
      const asset = await gallery.getState().createPrepared(modelo.montar())
      if (!asset) return false
      openAsset(asset.id)
      return true
    } catch {
      return false
    } finally {
      setCreating(false)
    }
  }
  // "Tirar daqui" depois do Desfazer: com as marcas do host, guarda por 30 dias (o desenho fica
  // neste aparelho, escondido); sem elas, o Pinta apaga como antes.
  const removeFaiscaDrawing = async (id: string, shownName?: string): Promise<boolean> => {
    if (drawingMarks.remove) {
      const name = shownName ?? assetsById.get(id)?.name ?? id
      try {
        await drawingMarks.remove(id, name)
        return true
      } catch {
        return false
      }
    }
    return gallery
      .getState()
      .remove(id)
      .catch(() => false)
  }
  // Um mapa (ou um conjunto) usa este desenho: tirar deixaria o mapa sem as peças.
  const drawingInUse = (id: string): boolean =>
    completeAssets.some((asset) => pintaAssetDependencyIds(asset).includes(id)) ||
    regionCards.some((card) => card.dependencies.includes(id))

  // O cartão "Criar novo" que abre a grade (a imagem-modelo): creme com o fio amarelo e o "+"
  // num círculo amarelo. É um BOTÃO de verdade, com nome próprio (título + dica), diferente do
  // "Criar novo" do cabeçalho, que os testes acham pelo nome exato. Some com busca ou filtro (no
  // meio de um resultado ele seria ruído). No modo seleção ele FICA, desligado, pela mesma régua
  // das ações dos cartões: sumir faria todos os desenhos andarem uma casa na grade justo quando
  // a criança vai tocar neles.
  // `min-h-40` e não a altura do cartão: numa fileira com desenhos a grade o estica até eles;
  // sozinho (a galeria vazia) ele não precisa de 326px vazios.
  // Um só botão de começar (C3): com faixa, o cartão da grade sai (o começo é o botão grande da
  // abertura até o Inventor e o "Criar novo" do cabeçalho do Arquiteto em diante).
  const showNewCard = ready && !searching && creatorGalleryHasNewCard(look)
  const newCard = showNewCard ? (
    <button
      type="button"
      className="sz-tool-card sz-tool-card--new min-h-40"
      disabled={selectionMode}
      onClick={openCreate}
    >
      <span className="sz-tool-new-dot" aria-hidden="true">
        <Plus />
      </span>
      <span className="sz-tool-card-title text-base">{COPY.gallery.create}</span>
      <span className="font-semibold text-pin-muted text-xs">{COPY.gallery.newCardHint}</span>
    </button>
  ) : null

  /**
   * A grade de cada faixa: blocos grandes na Faísca, a tabela de projetos no Construtor e a
   * grade de sempre nas outras. O cartão "Criar novo" mora só na grade de sempre: nas faixas o
   * botão grande da abertura é o convite (e o "Criar novo" segue no cabeçalho).
   */
  const renderItems = (items: readonly PintaGalleryEntry[], label: string): JSX.Element | null => {
    if (cardLayout === 'row') {
      return items.length > 0 ? (
        <CreatorGalleryTable label={label} tipo={look === 'realizador'}>
          {items.map(renderCard)}
        </CreatorGalleryTable>
      ) : null
    }
    const card = newCard
    if (!card && items.length === 0) return null
    return (
      <div className={look ? creatorGalleryListClass(look) : GALLERY_GRID_CLASS}>
        {card}
        {items.map(renderCard)}
      </div>
    )
  }
  // Linha 2, 28px abaixo do título (a imagem): os dois trilhos de chips à esquerda (com a legend
  // VISÍVEL: dois "Todos" precisam de nome), o contador (só ao buscar; o ÚNICO `role="status"` da
  // galeria) e a busca à direita. Na Faísca ela mora dentro do "Procurar"; no Construtor ganha o
  // "Ordenar" da tabela.
  const toolbar = (
    <div className="sz-tool-toolbar mt-7">
      <div className="sz-tool-toolbar__start">
        <FilterChips<GalleryStyleFilter>
          label={COPY.gallery.filterStyle}
          value={filters.style}
          onChange={(style) => setFilters((f) => ({ ...f, style }))}
          options={STYLE_FILTER_OPTIONS}
        />
        <FilterChips<GalleryRoleFilter>
          label={COPY.gallery.filterRole}
          value={filters.role}
          onChange={(role) => setFilters((f) => ({ ...f, role }))}
          options={ROLE_FILTER_OPTIONS}
        />
      </div>
      <div className="sz-tool-toolbar__end">
        {cardLayout === 'row' ? (
          <CreatorGalleryOrderChoice value={order} onChange={setOrder} />
        ) : null}
        {searching ? (
          <p role="status" className="font-semibold text-pin-muted text-sm">
            {COPY.gallery.searchCount(visibleAssets.length, assets.length)}
          </p>
        ) : null}
        <label className="sz-tool-search-wrap">
          <Search aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            name="pinta-gallery-search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              // Esc limpa (e o Dialog nunca está aberto aqui: o campo é da galeria).
              if (event.key === 'Escape' && query) {
                event.preventDefault()
                setQuery('')
              }
            }}
            aria-label={COPY.gallery.search}
            placeholder={COPY.gallery.searchPlaceholder}
            className="sz-tool-search pr-11"
          />
          {query ? (
            <button
              type="button"
              aria-label={COPY.gallery.searchClear}
              onClick={() => {
                setQuery('')
                searchRef.current?.focus()
              }}
              className="absolute right-1 inline-flex size-9 items-center justify-center rounded-full text-pin-muted hover:bg-pin-border/40 hover:text-pin-text"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </label>
      </div>
    </div>
  )

  // As janelas (criar, foto, crédito, renomear, apagar): as mesmas em toda faixa.
  const dialogs = (
    <>
      {/* Montado só quando aberto: o passo de estilo nasce do lastStyle ATUAL. */}
      <NewAssetDialog
        key={`${createOpen}-${onlyTemplates}`}
        open={createOpen}
        onlyTemplates={onlyTemplates}
        templateStyle={faisca ? 'vector' : null}
        tilesets={tilesets}
        takenNames={takenNames}
        nativeWriterVersion={persistence.nativeWriterVersion}
        creating={creating}
        initialStyle={intent?.style && intent.style !== 'either' ? intent.style : lastStyle}
        initialRole={intent?.artKind ?? null}
        suggestName={bandVisual === 'explorador' || Boolean(intent?.artKind)}
        projectName={intent?.projectRef.name ?? null}
        onClose={() => {
          // Fechar descarta o intent: o próximo "Criar novo" volta ao normal.
          setIntent(null)
          setCreateOpen(false)
        }}
        onCreate={(input, autoName) => {
          setCreating(true)
          const projectRef = intent?.projectRef
          void gallery
            .getState()
            .create(projectRef ? { ...input, projectRef } : input, { autoName })
            .then((asset) => {
              setCreating(false)
              if (asset) {
                setIntent(null)
                setCreateOpen(false)
                setJustCreatedId(asset.id)
                openAsset(asset.id)
              } else {
                // Sempre avisa (fallback) — nunca clique-morto se o create falhar.
                showToast(gallery.getState().mutateError ?? COPY.editor.saveError)
              }
            })
        }}
        onCreateFromTemplate={(input) => {
          setCreating(true)
          void gallery
            .getState()
            .createFromTemplate({ ...input, projectRef: intent?.projectRef })
            .then((asset) => {
              setCreating(false)
              if (asset) {
                setIntent(null)
                setCreateOpen(false)
                setJustCreatedId(asset.id)
                openAsset(asset.id)
              } else {
                // Sempre avisa (fallback) — nunca clique-morto se o create falhar.
                showToast(gallery.getState().mutateError ?? COPY.editor.saveError)
              }
            })
        }}
        // O cenário grande só existe no armazenamento da oficina, e fica fora do pedido de arte
        // de uma missão (que entrega o desenho pelo caminho de sempre).
        {...(persistence.workshopReader && !intent
          ? {
              onCreateRegionMap: (
                input: {
                  name: string
                  tilesetId: string
                  projection?: 'isometric' | 'hexagonal'
                },
                autoName: boolean,
              ) => {
                setCreating(true)
                void gallery
                  .getState()
                  .createRegionMap(input, { autoName })
                  .then((asset) => {
                    setCreating(false)
                    if (asset) {
                      setCreateOpen(false)
                      setJustCreatedId(asset.id)
                      openAsset(asset.id)
                    } else showToast(gallery.getState().mutateError ?? COPY.editor.saveError)
                  })
              },
            }
          : {})}
      />

      {importImage !== null ? (
        // Enquanto o diálogo (pedaço separado do bundle) carrega: um aviso, não tela morta.
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
              <div className="pin-panel px-5 py-3 font-bold text-pin-fg">
                {COPY.importImage.loading}
              </div>
            </div>
          }
        >
          <LazyImportImageDialog
            open
            image={importImage}
            onClose={() => {
              setImportImage(null)
              setCreditoAceito(null)
            }}
            onImport={(asset) => {
              // O Inventor: o crédito da foto vai para o desenho criado (o personagem e o cenário
              // de pixel levam `credits`; o conjunto de peças não tem onde guardar).
              const comCredito =
                creditoAceito &&
                (asset.kind === 'pixel-sprite' || asset.kind === 'pixel-background')
                  ? {
                      ...asset,
                      credits: [
                        { id: newInventorId('c'), kind: 'reuso' as const, text: creditoAceito },
                      ],
                    }
                  : asset
              setCreditoAceito(null)
              void gallery
                .getState()
                .importAssets([comCredito])
                .then(({ added }) => {
                  showToast(
                    added > 0
                      ? COPY.gallery.importDone
                      : (gallery.getState().mutateError ?? COPY.gallery.importDecodeError),
                  )
                })
            }}
          />
        </Suspense>
      ) : null}

      <Dialog
        open={fotoSemCredito !== null}
        onClose={() => setFotoSemCredito(null)}
        title={COPY.inventor.fotoTitulo}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            const texto = creditoDaFoto.replace(/\s+/g, ' ').trim().slice(0, 80)
            if (!texto) {
              showToast(COPY.inventor.fotoVazio)
              return
            }
            setCreditoAceito(texto)
            setImportImage(fotoSemCredito)
            setFotoSemCredito(null)
          }}
        >
          <p className="text-sm text-pin-muted">{COPY.inventor.fotoTexto}</p>
          <input
            name="pinta-foto-credito"
            autoComplete="off"
            maxLength={80}
            value={creditoDaFoto}
            onChange={(event) => setCreditoDaFoto(event.target.value)}
            aria-label={COPY.inventor.fotoCampo}
            placeholder={COPY.inventor.fotoCampo}
            className="min-h-11 rounded-xl border-2 border-pin-border bg-pin-bg px-4 text-base outline-none focus:border-pin-accent"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setFotoSemCredito(null)}>
              {COPY.inventor.fotoCancelar}
            </Button>
            <Button type="submit" variant="primary">
              {COPY.inventor.fotoSeguir}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={renameTarget !== null}
        onClose={() => setRenameId(null)}
        title={COPY.gallery.rename}
      >
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!renameTarget) return
            void gallery
              .getState()
              .rename(renameTarget.id, renameValue)
              .then((ok) => {
                if (ok) {
                  setRenameId(null)
                } else {
                  const error = gallery.getState().mutateError
                  if (error) showToast(error)
                }
              })
          }}
        >
          <input
            name="pinta-asset-name"
            autoComplete="off"
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            aria-label={COPY.newAsset.nameTitle}
            className="min-h-11 rounded-xl border-2 border-pin-border bg-pin-bg px-4 text-base outline-none focus:border-pin-accent"
          />
          <p className="text-sm text-pin-muted">{COPY.newAsset.nameHelp}</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setRenameId(null)}>
              {COPY.gallery.cancel}
            </Button>
            <Button type="submit" variant="primary">
              {COPY.gallery.rename}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={removeTarget !== null}
        onClose={() => setRemoveId(null)}
        title={
          dependentMaps.length > 0
            ? COPY.gallery.removeTilesetTitle
            : COPY.gallery.removeConfirmTitle
        }
      >
        <p className="text-base text-pin-muted">
          {dependentMaps.length > 0
            ? COPY.gallery.removeTilesetBody
            : COPY.gallery.removeConfirmBody}
        </p>
        {dependentMaps.length > 0 ? (
          <ul className="mt-3 list-inside list-disc text-pin-text text-sm">
            {dependentMaps.map((map) => (
              <li key={map.id}>{map.name}</li>
            ))}
          </ul>
        ) : null}
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRemoveId(null)}>
            {COPY.gallery.cancel}
          </Button>
          {dependentMaps.length === 0 ? (
            <Button
              variant="danger"
              onClick={() => {
                if (!removeTarget) return
                void gallery
                  .getState()
                  .remove(removeTarget.id)
                  .then((ok) => {
                    if (ok) setRemoveId(null)
                    else showToast(gallery.getState().mutateError ?? COPY.editor.saveError)
                  })
              }}
            >
              {COPY.gallery.removeConfirm}
            </Button>
          ) : null}
        </div>
      </Dialog>
    </>
  )

  // Os avisos que valem em toda faixa (formato novo, recuperação): no topo da lista.
  const avisos =
    readIssues.length > 0 || needsRetainedRecovery ? (
      <>
        {readIssues.length > 0 ? (
          // O desenho segue inteiro na conta: este código não o abre para não o cortar.
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border-2 border-pin-accent bg-pin-surface px-4 py-3"
          >
            <p className="min-w-0 flex-1 font-semibold text-pin-text text-sm">
              {COPY.gallery.newerFormat(readIssues.length)}
            </p>
            <Button variant="primary" onClick={() => window.location.reload()}>
              {COPY.gallery.newerFormatReload}
            </Button>
          </div>
        ) : null}
        {needsRetainedRecovery ? (
          <div
            role="alert"
            className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border-2 border-pin-accent bg-pin-surface px-4 py-3"
          >
            <p className="min-w-0 flex-1 font-semibold text-pin-text text-sm">
              {hostChrome?.help ? COPY.gallery.retainedRecoveryHelp : COPY.gallery.retainedRecovery}
            </p>
            {hostChrome?.help ? (
              <Button
                variant="pillPrimary"
                // Depois do envio o pedido já está com a equipe: o botão não manda de novo.
                disabled={recoveryHelp !== null}
                onClick={() => void handleRecoveryHelp()}
              >
                <MessageCircle aria-hidden="true" />
                {COPY.gallery.recoveryHelp}
              </Button>
            ) : null}
            <Button
              variant="pillSoft"
              disabled={zipping}
              onClick={() => void handleDownloadRecovery()}
            >
              <Download aria-hidden="true" />
              {COPY.gallery.downloadRetainedRecovery}
            </Button>
            {recoveryHelp && recoveryHelp !== 'sending' ? (
              <p className="w-full text-pin-text text-sm">
                {COPY.gallery.recoveryHelpAnswer(recoveryHelp.label)}{' '}
                <a className="font-semibold underline" href={recoveryHelp.href}>
                  {COPY.gallery.recoveryHelpSeeConversation}
                </a>
              </p>
            ) : null}
          </div>
        ) : null}
      </>
    ) : null

  // A Faísca (19/12/2026, canvas "Galeria do Pinta da Faísca"): a galeria dela, no lugar das
  // três faixas. A leitura, a criação e a caixa do responsável continuam aqui.
  if (faisca)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div data-pin-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
          <Suspense fallback={null}>
            <LazyFaiscaDrawingsGallery
              assets={assets}
              findAsset={findAsset}
              ready={ready}
              failed={Boolean(loadError)}
              onRetry={() => void gallery.getState().load()}
              onOpen={openAsset}
              onDraw={startDrawing}
              onPickModel={pickFaiscaModel}
              onCopy={async (id) => Boolean(await gallery.getState().duplicate(id))}
              onRemove={(id) => removeFaiscaDrawing(id)}
              inUse={drawingInUse}
              chegada={chegada}
              onChegadaVista={() => setChegada(null)}
              avisos={avisos}
            />
          </Suspense>
        </div>
        {dialogs}
      </div>
    )

  // O Explorador (24/12/2026): a galeria comum das quatro ferramentas, com os começos do Pinta.
  if (explorador)
    return (
      <div data-pin-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
        <Suspense fallback={null}>
          <LazyExploradorDrawingsGallery
            assets={assets}
            allAssets={allAssets}
            findAsset={findAsset}
            ready={ready}
            failed={Boolean(loadError)}
            onRetry={() => void gallery.getState().load()}
            onOpen={openAsset}
            tilesets={tilesets}
            intent={intent}
            onIntentDone={() => setIntent(null)}
            removed={drawingMarks.tirados}
            onRestore={drawingMarks.restore}
            onRemove={removeFaiscaDrawing}
            usedBy={(id) =>
              completeAssets.find((asset) => pintaAssetDependencyIds(asset).includes(id)) ??
              regionCards.find((card) => card.dependencies.includes(id)) ??
              null
            }
            newerFormat={readIssues.length > 0}
            recovery={needsRetainedRecovery}
          />
        </Suspense>
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* A área que ROLA: as três faixas de borda a borda, que rolam juntas (o cabeçalho não fica
          preso em cima). A barra do modo seleção NÃO mora aqui dentro: ela é a irmã de baixo, e
          assim fica sempre no rodapé sem cobrir a última fileira e sem precisar de `sticky` (com a
          última faixa esticando até o pé, um `sticky` depois dela faria a galeria sempre rolar
          a altura da barra). */}
      <div data-pin-scroll-root="" className="min-h-0 flex-1 overflow-y-auto">
        <div className="sz-tool-bands">
          <header className="sz-tool-band sz-tool-band--creme">
            {/* 48px em cima e 36px embaixo a partir de 1024px: o respiro medido na imagem (o
                título desce um pouco mais que o das outras faixas), igual ao Estúdio. */}
            <div className="sz-tool-band__inner lg:pt-12 lg:pb-9">
              {/* Linha 1: [menu][voltar] + título e subtítulo à esquerda; à direita o que a
                  imagem-modelo tem ali: o selo, o importar ("Trazer foto") e o "Criar novo". O
                  "Selecionar", o "Baixar tudo" e o "Trazer de volta" moram no cartão lilás do
                  fim (o arquivo dos desenhos: levar e trazer). Este é o título da página quando
                  o Pinta está embarcado, por isso mora aqui e some ao abrir o editor. */}
              <div className="sz-tool-header">
                <div className="sz-tool-header__lead">
                  {hostChrome?.menu || hostChrome?.back ? (
                    <div className="sz-tool-header__nav">
                      {hostChrome.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
                      <CreatorPresentationControls />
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
                  {/* Os dois campos de arquivo moram aqui, SEMPRE montados: o do "Trazer de
                      volta" é acionado pelo botão do cartão lilás, que só existe com a galeria
                      carregada. */}
                  <input
                    ref={restoreRef}
                    type="file"
                    accept=".pinta.json,.json,.zip,application/json,application/zip,application/x-zip-compressed"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void handleRestore(file)
                      event.target.value = ''
                    }}
                  />
                  <input
                    ref={photoRef}
                    type="file"
                    accept={IMPORT_ACCEPT}
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void handlePhoto(file)
                      event.target.value = ''
                    }}
                  />
                  {/* Na Faísca e no Explorador não há "Trazer foto": trazer arquivo é coisa do
                      responsável, na área dele (aba "Criações" no Família). */}
                  {semTrazer ? null : (
                    <Button variant="pill" onClick={openPhoto}>
                      <ImageIcon aria-hidden="true" />
                      {COPY.gallery.importImage}
                    </Button>
                  )}
                  {/* Um só botão de começar por galeria (C3, 12/12/2026): até o Inventor é o
                      botão grande da abertura (na Faísca o "Desenhar", que abre um desenho na
                      hora; no Explorador e nas tabelas o diálogo); do Arquiteto em diante, e sem
                      faixa, o "Criar novo" daqui. O "Desenhar" do cabeçalho saiu (era o
                      segundo começo). */}
                  {bandVisual ? null : (
                    <Button variant="pillPrimary" onClick={openCreate}>
                      <Plus aria-hidden="true" />
                      {COPY.gallery.create}
                    </Button>
                  )}
                </div>
              </div>

              {bandVisual ? (
                <CreatorGalleryBandIntro
                  tool="pinta"
                  visual={bandVisual}
                  disabled={creating}
                  onStart={openCreate}
                  zappy={!(ready && assets.length === 0)}
                />
              ) : null}
              {ready && assets.length > 0 ? toolbar : null}
            </div>
          </header>

          <div className="sz-tool-band sz-tool-band--ceu">
            <div className="sz-tool-band__inner">
              {syncing && loaded && !hostChrome?.status ? (
                // Sem `role="status"`: o contador da busca é o único status da tela (os testes o
                // procuram); isto é só um lembrete discreto de que mais desenhos podem chegar.
                // Com o selo do host no cabeçalho ("Buscando…"), a linha some: seria dito 2×.
                <p className="mb-5 font-semibold text-pin-muted text-sm">{COPY.gallery.syncing}</p>
              ) : null}
              {avisos}
              {loading && !loaded ? (
                <p className="py-12 text-center font-semibold text-base text-pin-muted">
                  {COPY.gallery.loading}
                </p>
              ) : null}

              {loadError ? (
                <div className="flex flex-col items-center gap-3 py-12">
                  <p className="font-semibold text-base text-pin-muted">{loadError}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <Button variant="pillPrimary" onClick={() => void gallery.getState().load()}>
                      {COPY.gallery.retry}
                    </Button>
                    {/* O cartão lilás não aparece sem a galeria: o backup continua à mão (fora
                        da Faísca, onde trazer arquivo é do responsável). */}
                    {semTrazer ? null : (
                      <Button
                        variant="pillSoft"
                        disabled={restoring}
                        aria-busy={restoring}
                        onClick={openRestore}
                      >
                        <Upload aria-hidden="true" />
                        {restoring ? COPY.gallery.restoring : COPY.gallery.restore}
                      </Button>
                    )}
                    {!selectionMode && !semTrazer ? <TiledImportButton /> : null}
                  </div>
                </div>
              ) : null}

              {ready && assets.length > 0 && searching && visibleAssets.length === 0 ? (
                <div className="flex flex-col items-start gap-3">
                  <p className="font-semibold text-base text-pin-muted">
                    {COPY.gallery.searchEmpty}
                  </p>
                  <Button variant="pill" onClick={clearFilters}>
                    {COPY.gallery.searchClearAll}
                  </Button>
                </div>
              ) : null}

              {ready && assets.length === 0 ? (
                // Primeiro uso: o recado e o cartão "Criar novo" sozinho na grade (o convite que
                // antes era um botão grande no meio da tela).
                <div className="flex flex-col gap-6">
                  {look ? (
                    // Nas faixas, o estado vazio cita o único botão de começar daquela faixa.
                    <CreatorGalleryEmpty tool="pinta" look={look} />
                  ) : (
                    <p className="font-semibold text-base text-pin-muted">{COPY.gallery.empty}</p>
                  )}
                  {renderItems([], COPY.gallery.title)}
                </div>
              ) : projectSections.length === 0 ? (
                renderItems(orderedAssets, COPY.gallery.title)
              ) : (
                // Seções por jogo do Pensa (desenhos com projectRef) + avulsos no fim. O cartão
                // "Criar novo" mora nos AVULSOS: é lá que o desenho novo vai aparecer.
                <div className="flex flex-col gap-8">
                  {projectSections.map(([projectId, section]) => (
                    <section key={projectId} aria-label={section.name}>
                      <h2 className="sz-tool-card-title mb-3 text-lg">
                        <span aria-hidden="true">🎮 </span>
                        {section.name}
                      </h2>
                      {renderItems(section.assets, section.name)}
                    </section>
                  ))}
                  {newCard || looseAssets.length > 0 ? (
                    <section aria-label={COPY.gallery.looseSection}>
                      <h2 className="sz-tool-card-title mb-3 text-lg text-pin-muted">
                        {COPY.gallery.looseSection}
                      </h2>
                      {renderItems(looseAssets, COPY.gallery.looseSection)}
                    </section>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* O fechamento da página (faixa lilás): ONDE os desenhos estão e o que se faz com o
              arquivo deles, levar (tudo ou só os escolhidos) e trazer de volta. Os três saíram do
              cabeçalho para ele ficar como o da imagem-modelo (o selo, "Trazer foto" e o "Criar
              novo"), como no Molda. Com a galeria VAZIA ele também aparece: num aparelho novo,
              trazer os desenhos de volta é justamente o primeiro passo. */}
          {ready ? (
            <section aria-labelledby={savedTitleId} className="sz-tool-band sz-tool-band--lilas">
              <div className="sz-tool-band__inner">
                <div className="sz-tool-cta-card">
                  <span className="sz-tool-tile sz-tool-tile--new" aria-hidden="true">
                    <Palette />
                  </span>
                  <div className="sz-tool-cta-card__body">
                    <h2 id={savedTitleId} className="sz-tool-cta-card__title">
                      {savedText}
                    </h2>
                    <p className="sz-tool-cta-card__text">
                      {semTrazer ? COPY.gallery.savedHintFaisca : COPY.gallery.savedHint}
                    </p>
                  </div>
                  {/* Na Faísca (16/12/2026) o cartão só diz onde os desenhos estão: escolher,
                      baixar e trazer arquivo moram na área do responsável. */}
                  {semArquivos ? null : (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {assets.length > 0 && !selectionMode ? (
                        <Button variant="pillSoft" onClick={enterSelection}>
                          <SquareCheckBig aria-hidden="true" />
                          {COPY.gallery.select}
                        </Button>
                      ) : null}
                      {/* Some no modo seleção: ele deslizaria para a posição do "Selecionar" que
                        acabou de desmontar (mesmo ícone) e baixaria a galeria INTEIRA ignorando
                        a marcação. A barra do modo é o comando dele. */}
                      {assets.length > 0 && !selectionMode ? (
                        <Button
                          variant="pillSoft"
                          disabled={zipping}
                          onClick={() => void handleDownloadAll()}
                        >
                          <Download aria-hidden="true" />
                          {COPY.gallery.downloadAll}
                        </Button>
                      ) : null}
                      {construtorSemTrazer ? null : (
                        <Button
                          variant="pillSoft"
                          disabled={restoring}
                          aria-busy={restoring}
                          onClick={openRestore}
                        >
                          <Upload aria-hidden="true" />
                          {restoring ? COPY.gallery.restoring : COPY.gallery.restore}
                        </Button>
                      )}
                      {!selectionMode && !construtorSemTrazer ? <TiledImportButton /> : null}
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : null}
        </div>
      </div>

      {selectionMode ? (
        // Barra do pack, IRMÃ de baixo da área que rola: fica sempre no rodapé, com a galeria
        // curta ou comprida, e nunca cobre a última fileira. O respiro dos lados é o das faixas
        // (16/32/64px). O contador NÃO é role=status: o da busca é o único status da tela.
        <div
          data-pin-selection-bar=""
          className="shrink-0 border-pin-border border-t bg-pin-surface px-4 py-2.5 md:px-8 lg:px-16"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-extrabold text-sm">{COPY.gallery.selectionCount(selectedCount)}</p>
            <div className="flex flex-wrap items-center gap-2">
              {/* Desmarca tudo e PERMANECE no modo (recomeçar a escolha); quem sai do modo é o
                  Cancelar ao lado. */}
              <Button
                variant="pill"
                disabled={selectedCount === 0}
                onClick={(event) => {
                  clearSelection()
                  // Com 0 marcados este botão vira disabled e o navegador derrubaria o foco no
                  // body (criança de teclado se perde): manda para o Cancelar, o irmão SEGUINTE
                  // nesta barra.
                  const next = event.currentTarget.nextElementSibling
                  if (next instanceof HTMLElement) next.focus()
                }}
              >
                {COPY.gallery.selectionClear}
              </Button>
              <Button variant="pill" onClick={exitSelection}>
                {COPY.gallery.cancel}
              </Button>
              <Button
                variant="pillPrimary"
                disabled={zipping || selectedCount === 0}
                aria-busy={zipping}
                onClick={() => void handleDownloadSelection()}
              >
                <Download aria-hidden="true" />
                {COPY.gallery.downloadSelection}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {dialogs}
    </div>
  )
}

/**
 * Uma fileira de chips exclusivos (rádio): "Todos" + as opções. `aria-pressed` diz qual está
 * ligado (o ativo é o azul da marca cheio); alvo de 40px no mouse e 44px no toque. A receita
 * (`.sz-tool-chips`/`.sz-tool-chip`) é a compartilhada com o Estúdio, e a legend fica INLINE
 * com os chips (a folha a flutua; sem isso o navegador a desenhava numa linha acima).
 */
function FilterChips<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: ReadonlyArray<FilterOption<T>>
  onChange: (value: T) => void
}): JSX.Element {
  return (
    <fieldset className="sz-tool-chips">
      <legend>{label}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          aria-label={option.aria}
          onClick={() => onChange(option.value)}
          className="sz-tool-chip"
        >
          {option.icon ? <option.icon aria-hidden="true" /> : null}
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
