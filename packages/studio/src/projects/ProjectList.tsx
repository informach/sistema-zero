import { StudioCreationRefusedError } from '@sistemazero/core/studio/creation-refusal'
import {
  CreatorGalleryBandIntro,
  CreatorGalleryEmpty,
  CreatorGalleryTableHead,
  creatorGalleryHasNewCard,
  creatorGalleryLayout,
  creatorGalleryListClass,
  useCreatorGalleryBand,
  useCreatorGalleryLook,
} from '@sistemazero/ui/creator-gallery-band'
import type { JSX } from 'react'
import {
  lazy,
  Suspense,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  IconBlocks,
  IconCamera,
  IconChevronDown,
  IconCode,
  IconGamepad,
  IconPlus,
  type IconProps,
  IconSearch,
  IconUpload,
} from '#ui'
import { listProTemplates } from '../components/code/pro-templates'
import { HostBackLink } from '../components/layout/HostBackLink'
import { HostMenuButton } from '../components/layout/HostMenuButton'
import { HOST_STATUS_ICON } from '../components/layout/hostStatusIcons'
import { ThemeToggle } from '../components/layout/ThemeToggle'
import type { CenaVivaCreationMode } from '../components/projects/CenaVivaStartDialog'
import { speakCenaVivaStartQuestion } from '../components/projects/cenaVivaStartSpeech'
import { ImportButton, type ImportButtonHandle } from '../components/projects/ImportButton'
import type {
  NewProjectCreateOptions,
  NewProjectModalProps,
} from '../components/projects/NewProjectModal'
import { ProjectCard } from '../components/projects/ProjectCard'
import type { PythonProjectCreationEnvironment } from '../core/freeProjectOptions'
import { perfMeasure, perfSpanAsync } from '../core/perf'
import type { StudioProjectFactoryContext } from '../core/projectFactory'
import { requestPythonStartingExtension } from '../python/extensions/startingExtension'
import {
  listAllProjects,
  loadProjectSummariesByIds,
  type ProjectSummary,
} from '../state/projectListStorage'
import {
  PROJECT_CHANGED_EVENT,
  PROJECT_THUMB_UPDATED_EVENT,
  type ProjectChangedDetail,
} from '../state/projectPersistenceEvents'
import { captureProjectStorageScope } from '../state/projectStorageRuntime'
import { type ProjectSortOrder, useSettingsStore } from '../state/settingsStore'
import {
  isJavaScriptCreationSelectionOffered,
  isJavaScriptExtensionOffered,
  JAVASCRIPT_CREATION_ENGINES,
  type StudioExtensionPresentation,
} from '../studio/extension-presentation'
import { type StudioHostChromeStatus, useStudioHostChrome } from '../studio/host-chrome'
import { useSharedT } from '../studio/shared-i18n'
import { type StudioTheme, StudioThemeProvider } from '../studio/theme'
import type { ExploradorModel } from './explorador/exploradorModels'
import type { FaiscaModel } from './faisca/faiscaModels'
import { type StudioGameMarksAdapter, useStudioGameMarks } from './gameMarks'
import {
  matchesNormalizedName,
  matchesProjectMode,
  normalizeProjectSearchText,
  type ProjectModeFilter,
  projectSearchTerms,
} from './projectSearch'

/** Folga para juntar os ids que chegam em rajada (descida da nuvem) numa leitura só. */
const REFRESH_COALESCE_MS = 40

/**
 * O menu "Apoios" da galeria SOB DEMANDA (12/12/2026): ele traz os controles da faixa
 * (`band-controls`), o `apoios-menu` e os ícones dele, que estouravam o teto da lista inicial
 * (`initialBundleBudget.test.ts`). A barra do editor o importa direto (é outro pedaço). Enquanto o
 * pedaço chega, nada aparece no lugar (é só o quadrado dos apoios ao lado do menu).
 */
const LazyCreatorPresentationControls = lazy(async () => {
  const module = await import('@sistemazero/ui/creator-presentation-controls')
  return { default: module.CreatorPresentationControls }
})

const LazyKitGallery = lazy(async () => {
  const module = await import('./KitGallery')
  return { default: module.KitGallery }
})

const LazyNewProjectModal = lazy(async () => {
  const module = await import('../components/projects/NewProjectModal')
  return { default: module.NewProjectModal }
})

const LazyCenaVivaStartDialog = lazy(async () => {
  const module = await import('../components/projects/CenaVivaStartDialog')
  return { default: module.CenaVivaStartDialog }
})

/**
 * A galeria da Faísca (18/12/2026, canvas "Galeria do Estúdio da Faísca"): as peças das páginas da
 * Faísca no Kids. SOB DEMANDA: a lista está no teto do pacote inicial (`initialBundleBudget.test.ts`).
 */
const LazyFaiscaGamesGallery = lazy(async () => {
  const module = await import('./faisca/FaiscaGamesGallery')
  return { default: module.FaiscaGamesGallery }
})

/** "Meus jogos" do Explorador (24/12/2026): a galeria comum das quatro ferramentas. Sob demanda. */
const LazyExploradorGamesGallery = lazy(async () => {
  const module = await import('./explorador/ExploradorGamesGallery')
  return { default: module.ExploradorGamesGallery }
})

/** A extensão da nova criação das faixas Faísca e Explorador. */
const CENA_VIVA_EXTENSION_ID = 'cena-viva'

export interface ProjectListProps {
  /** Chamado quando um projeto deve abrir no editor (criado, importado ou clicado). */
  onOpenProject: (projectId: string) => void
  /** Habilita a criação de projetos profissionais (host com COOP/COEP). */
  professional?: boolean
  javascriptAvailable?: boolean
  authorizeJavaScript?: (kind: 'classic' | 'pro', signal?: AbortSignal) => Promise<void>
  authorizePythonImport?: (snapshot: unknown, signal?: AbortSignal) => Promise<void>
  pythonDiscovery?: NewProjectModalProps['pythonDiscovery']
  pythonCreation?: {
    environments: readonly PythonProjectCreationEnvironment[]
    /** Fresh authenticated discovery immediately before creating a new document. */
    prepare: (selection: {
      kind: 'classic' | 'pro'
      environmentKey: string
    }) => Promise<StudioProjectFactoryContext>
    signal?: AbortSignal
    authorizeExample?: import('../examples/pythonCatalog').PythonExampleCreationPort['authorizeExample']
  }
  /** Extensões instaladas automaticamente num projeto básico novo. */
  initialExtensions?: readonly string[]
  /**
   * A nova criação da Cena Viva (C7b-a), decidida pelo host para as faixas Faísca e Explorador:
   * "Novo projeto" abre a escolha entre o palco 2D e a mesa 3D, pela figura (com "Ouvir"), e o
   * jogo nasce em Blocos com a Cena Viva. "Outro jogo" (a janela de sempre) aparece no
   * `explorador` sempre e na `faisca` quando a criança tem como criar outro jogo (nada liberado é
   * retirado): outra extensão em `allowedExtensions`, a criação Python ou `cenaVivaOtherGames`. Só
   * vale com a Cena Viva em `allowedExtensions` e o JavaScript liberado.
   */
  cenaVivaCreation?: CenaVivaCreationMode
  /**
   * O host sabe que a criança tem blocos de outros jogos além da Cena Viva (por exemplo, os blocos
   * do núcleo de um curso antigo, que não aparecem em `allowedExtensions`): a Faísca também ganha
   * "Outro jogo".
   */
  cenaVivaOtherGames?: boolean
  /** Extensões que a jornada permite; usadas também pelo aviso de importação. */
  allowedExtensions?: readonly string[]
  /** Oferta de novas criações JavaScript; não filtra projetos guardados nem importações. */
  extensionPresentation?: StudioExtensionPresentation
  /** Repertório conferido pelo host, usado quando um ponto de partida materializa blocos. */
  grantedBlockIds?: readonly string[]
  /**
   * Tema FIXADO pelo host (ex.: a comunidade controla claro/escuro). Quando
   * definido, a lista segue ESTE tema e ESCONDE o botão de alternar — assim o
   * Estúdio embarcado não destoa do app ao redor. Ausente = preferência do
   * usuário (settingsStore), com o toggle visível (uso standalone/playground).
   */
  theme?: StudioTheme
  /**
   * Mostra a vitrine de "jogos prontos" (KitGallery) — os EXEMPLOS das extensões
   * + os clássicos. Default `false`: os exemplos são material de teste do admin e
   * podem estar desatualizados/com erro, então ficam escondidos para alunos.
   * O host libera para sua equipe admitida ou no playground. Espelha `showExamples` do editor (a lista vive fora
   * do StudioCore, então recebe a flag por prop). Sem os kits, o estado vazio
   * mantém o "criar do zero".
   */
  showExamples?: boolean
  /**
   * Onde a galeria busca os arquivos dos exemplos GRANDES que moram fora do pacote (o jogo E, 20
   * MB): uma rota do próprio host, no mesmo domínio. Sem ela, esses cards não aparecem.
   */
  exampleFilesBaseUrl?: string
  /**
   * Seções da galeria definidas pelo HOST (15/10/2026): os projetos que `includes` aceita saem da
   * grade principal e ganham uma faixa própria, com título, frase e um atalho. O Estúdio não sabe
   * quem cria esses jogos (no kids, o Pensa): só agrupa. A busca e o filtro de modo valem para
   * todas as seções, e o contador segue contando tudo. Sem seções, a galeria é a de sempre.
   */
  sections?: readonly ProjectListSection[]
  /**
   * As marcas dos jogos guardadas pelo host (galeria do Estúdio da Faísca, 18/12/2026): esconde os
   * jogos tirados, aplica os nomes novos do responsável e apaga de vez os tirados há mais de 30
   * dias. Com ela, o "Tirar daqui" da Faísca guarda a marca em vez de apagar. Ver `gameMarks.ts`.
   */
  gameMarks?: StudioGameMarksAdapter
}

/** Uma seção da galeria (ver `ProjectListProps.sections`). */
export interface ProjectListSection {
  /** Chave estável: vira o id do título no DOM. */
  key: string
  title: string
  description?: string
  /** O projeto pertence a esta seção? (o primeiro `includes` que aceitar vence) */
  includes: (project: { id: string; name: string }) => boolean
  /**
   * Atalho no cabeçalho da seção. É um LINK de verdade: o clique simples chama `onNavigate`
   * (a navegação do host, sem recarregar) e Ctrl/Cmd/botão do meio ficam com o navegador.
   */
  action?: { label: string; href: string; onNavigate?: () => void }
}

/** As extensões de jogo que viram ponto de partida no "Criar um jogo novo" (D5, 11/2026). */
const JS_STARTING_EXTENSIONS = ['game-2d', 'game-3d'] as const

/** Um comparador por módulo (o `localeCompare(.., 'pt-BR')` criava um Collator por comparação). */
const COLLATOR = new Intl.Collator('pt-BR')

/**
 * Os chips de modo, com os ícones de linha da imagem-modelo (os emojis 🧩/💻 saíram). A grade
 * dos cartões é a `.sz-tool-grid` compartilhada (auto-fill de 13,75rem: 4 colunas de ~245px a
 * 1440px com o menu aberto, a medida da imagem; a largura do cartão fica estável e é a
 * QUANTIDADE de colunas que acompanha a tela). É a mesma grade das galerias do Pinta e do Molda.
 */
const MODE_FILTERS: ReadonlyArray<{
  value: ProjectModeFilter
  label: string
  icon?: (props: IconProps) => JSX.Element
}> = [
  { value: 'all', label: 'projects.filterAll' },
  { value: 'blocks', label: 'projects.filterBlocks', icon: IconBlocks },
  { value: 'code', label: 'projects.filterCode', icon: IconCode },
]

/**
 * "Guardado na sua conta" do host como a PÍLULA compartilhada (`.sz-tool-status`, a mesma do
 * Pinta). O `title` é o que dá NOME ao status para o leitor de tela; quem anuncia offline/erro
 * é a região viva do host (`aria-live="off"` aqui).
 */
function HostStatusPill({ status }: { status: StudioHostChromeStatus }): JSX.Element {
  const Icon = HOST_STATUS_ICON[status.icon]
  return (
    <span
      role="status"
      aria-live="off"
      title={status.text}
      className={`sz-tool-status sz-tool-status--${status.tone}`}
    >
      <Icon />
      {status.text}
    </span>
  )
}

export function ProjectList({
  onOpenProject,
  professional = false,
  javascriptAvailable = true,
  authorizeJavaScript,
  authorizePythonImport,
  pythonCreation,
  pythonDiscovery,
  initialExtensions,
  cenaVivaCreation,
  cenaVivaOtherGames = false,
  allowedExtensions,
  extensionPresentation,
  grantedBlockIds,
  theme: themeProp,
  showExamples = false,
  exampleFilesBaseUrl,
  sections,
  gameMarks,
}: ProjectListProps): JSX.Element {
  const t = useSharedT()
  // A tela inicial por faixa (11/12/2026): Faísca em cartões grandes com o "Criar um jogo"
  // enorme, Explorador com a frase e o "Novo jogo", Construtor na tabela de projetos com o nível
  // ("Jogo 2D"). `null` (sem faixa, Inventor em diante) = a galeria de sempre. O botão grande é o
  // MESMO "Novo projeto" (a Cena Viva na Faísca e no Explorador, a janela de sempre no resto).
  const bandVisual = useCreatorGalleryBand()
  const faisca = bandVisual === 'faisca'
  const explorador = bandVisual === 'explorador'
  // As 7 faixas (C3, 12/12/2026): do Arquiteto em diante a galeria de sempre com um só começo (o
  // "+ Novo projeto" do cabeçalho; o cartão da grade sai), o portfólio do Visionário e a tabela do
  // Realizador. O cartão "Novo projeto" da grade fica só sem faixa (playgrounds, Família).
  const look = useCreatorGalleryLook()
  const cardLayout = creatorGalleryLayout(look)
  const gridClass = creatorGalleryListClass(look)
  const hasNewCard = creatorGalleryHasNewCard(look)
  /** As versões e a publicação aparecem no portfólio e na tabela (só quando o dado existe). */
  const showMeta = look === 'visionario' || look === 'realizador'
  const [storedProjects, setProjects] = useState<ProjectSummary[] | null>(null)
  // A leitura da lista falhou (a galeria da Faísca mostra "Seus jogos não vieram agora").
  const [loadFailed, setLoadFailed] = useState(false)
  /** Os nomes em uso, para o nome do jogo novo da Faísca (lidos na hora de criar). */
  const takenNamesRef = useRef<ReadonlySet<string>>(new Set())
  const [search, setSearch] = useState('')
  // Filtro de modo (Blocos × Código): junto da busca, é o que mantém a lista navegável
  // sem teto de quantidade de projetos.
  const [modeFilter, setModeFilter] = useState<ProjectModeFilter>('all')
  // Linguagem (redesenho de 11/2026): "Meus jogos" junta JavaScript e Python.
  const [languageFilter, setLanguageFilter] = useState<'all' | 'javascript' | 'python'>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [stageChoiceOpen, setStageChoiceOpen] = useState(false)
  const cenaVivaOffered =
    cenaVivaCreation !== undefined &&
    javascriptAvailable &&
    isJavaScriptExtensionOffered(CENA_VIVA_EXTENSION_ID, allowedExtensions, extensionPresentation)
  /** "Outro jogo" na escolha do palco: o Explorador sempre; a Faísca com outros jogos liberados. */
  const otherGamesOffered =
    cenaVivaCreation === 'explorador' ||
    cenaVivaOtherGames ||
    pythonCreation !== undefined ||
    (extensionPresentation
      ? extensionPresentation.offeredIds.some(
          (id) =>
            id !== CENA_VIVA_EXTENSION_ID &&
            isJavaScriptExtensionOffered(id, allowedExtensions, extensionPresentation),
        )
      : !allowedExtensions || allowedExtensions.some((id) => id !== CENA_VIVA_EXTENSION_ID))
  /** "Novo projeto": a escolha do palco da Cena Viva (Faísca e Explorador) ou a janela de sempre. */
  const openCreation = () => {
    if (!cenaVivaOffered) {
      setModalOpen(true)
      return
    }
    // A pergunta sai DENTRO do toque (o iOS recusa a primeira fala fora de um gesto); a janela
    // ainda carrega sob demanda. Só na Faísca: o Explorador lê.
    if (cenaVivaCreation === 'faisca') speakCenaVivaStartQuestion(otherGamesOffered)
    setStageChoiceOpen(true)
  }
  // Vitrine de kits: aberta por padrão só no primeiro uso (lista vazia).
  const [kitsOpen, setKitsOpen] = useState(false)
  // A lista vive FORA do <Studio>, então aplica o tema por conta própria: o host
  // pode FIXAR o tema (`themeProp`); senão cai na preferência do settingsStore
  // (singleton compartilhado com o editor), carregada no mount.
  const settingsTheme = useSettingsStore((s) => s.theme)
  const theme = themeProp ?? settingsTheme
  const loadSettings = useSettingsStore((s) => s.load)

  /**
   * Atualização INCREMENTAL: relê só os projetos que mudaram (capa pronta, renomear,
   * duplicar, apagar, restauro da nuvem) em vez de reler meta + capa de TODOS (1,5–12 MB
   * com centenas de projetos). Os ids chegam por evento e são drenados juntos, num
   * `getMany` só; sem id (caminhos antigos) cai no `reload()` completo.
   *
   * Enquanto a PRIMEIRA leitura da lista está em voo (`projects === null`), os ids que
   * chegam — a descida da nuvem começa antes de a lista montar — não podem ser jogados fora:
   * o `keys()` daquela leitura é anterior à gravação, e sem isto o jogo restaurado só
   * aparecia no F5. Ficam em `missedIds` e são reaplicados logo depois do `reload()`.
   */
  const pendingIds = useRef<Set<string> | null>(null)
  const missedIds = useRef<Set<string>>(new Set())
  const reloadRef = useRef<() => Promise<void>>(async () => {})
  const refreshProjects = useCallback(async (ids: ReadonlySet<string>) => {
    const list = [...ids]
    let fresh: Array<ProjectSummary | null>
    try {
      fresh = await loadProjectSummariesByIds(list)
    } catch {
      // Leitura incremental falhou: volta para a leitura completa (o card não fica velho).
      void reloadRef.current().catch(() => {})
      return
    }
    setProjects((current) => {
      if (!current) {
        for (const id of list) missedIds.current.add(id)
        return current
      }
      const byId = new Map(current.map((p) => [p.id, p]))
      list.forEach((id, index) => {
        const summary = fresh[index]
        if (summary) byId.set(id, summary)
        else byId.delete(id)
      })
      return [...byId.values()]
    })
  }, [])
  const reload = useCallback(async () => {
    let list: ProjectSummary[]
    try {
      list = await perfSpanAsync('studio:list:load', () => listAllProjects())
    } catch (error) {
      setLoadFailed(true)
      throw error
    }
    setLoadFailed(false)
    setProjects(list)
    // O que mudou DURANTE a leitura (restauro da nuvem, capa) entra por cima agora.
    const missed = missedIds.current
    if (missed.size > 0) {
      missedIds.current = new Set()
      await refreshProjects(missed)
    }
  }, [refreshProjects])
  reloadRef.current = reload

  useEffect(() => {
    void reload().catch(() => {})
  }, [reload])

  // Medição: do início da leitura até a PRIMEIRA renderização com os cards (uma vez).
  const renderedMeasured = useRef(false)
  useEffect(() => {
    if (storedProjects !== null && !renderedMeasured.current) {
      renderedMeasured.current = true
      perfMeasure('studio:list:rendered', 'studio:list:load:start')
    }
  }, [storedProjects])

  const refreshProject = useCallback(
    (id: string | undefined) => {
      if (!id) {
        void reload().catch(() => {})
        return
      }
      if (!pendingIds.current) {
        pendingIds.current = new Set([id])
        // Coalesce numa folga curta (não em rAF: em aba oculta o rAF não dispara e os ids
        // ficavam presos; uma descida traz vários ids em sequência).
        setTimeout(() => {
          const ids = pendingIds.current
          pendingIds.current = null
          if (ids) void refreshProjects(ids)
        }, REFRESH_COALESCE_MS)
        return
      }
      pendingIds.current.add(id)
    },
    [reload, refreshProjects],
  )

  // As marcas do host (18/12/2026): o jogo tirado fica escondido por 30 dias (o responsável pode
  // trazer de volta); o nome novo do responsável é aplicado aqui, como dono.
  const storedIds = useMemo(() => storedProjects?.map((p) => p.id) ?? null, [storedProjects])
  const marks = useStudioGameMarks(gameMarks, storedIds, refreshProject)
  const hostChrome = useStudioHostChrome()
  const visibleProjects = useMemo(
    () =>
      storedProjects && marks.hidden.size > 0
        ? storedProjects.filter((p) => !marks.hidden.has(p.id))
        : storedProjects,
    [storedProjects, marks.hidden],
  )

  // O primeiro aparelho pode ter uma lista local vazia antes de receber os jogos da conta.
  // Use a espera normal da galeria, sem esconder as criações que já chegaram.
  const projects =
    hostChrome?.syncing && !loadFailed && visibleProjects?.length === 0 ? null : visibleProjects

  // A miniatura é gravada em 2º plano DEPOIS que o aluno volta à lista (captura
  // fire-and-forget do exit) — e toda escrita local avisa `PROJECT_CHANGED_EVENT`
  // (inclusive o restauro da nuvem): a lista ganha/atualiza SÓ aquele card.
  useEffect(() => {
    const onThumb = (event: Event) =>
      refreshProject(
        typeof (event as CustomEvent).detail === 'string'
          ? (event as CustomEvent<string>).detail
          : undefined,
      )
    const onChanged = (event: Event) => {
      const detail = (event as CustomEvent<ProjectChangedDetail | undefined>).detail
      refreshProject(detail?.id)
    }
    window.addEventListener(PROJECT_THUMB_UPDATED_EVENT, onThumb)
    window.addEventListener(PROJECT_CHANGED_EVENT, onChanged)
    return () => {
      window.removeEventListener(PROJECT_THUMB_UPDATED_EVENT, onThumb)
      window.removeEventListener(PROJECT_CHANGED_EVENT, onChanged)
    }
  }, [refreshProject])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const projectSort = useSettingsStore((s) => s.projectSort)
  const setProjectSort = useSettingsStore((s) => s.setProjectSort)

  // O campo responde na hora; a filtragem usa o valor ADIADO (React desprioriza a lista de
  // centenas de cards enquanto a criança ainda digita).
  const deferredSearch = useDeferredValue(search)
  // Índice de busca: o nome normalizado UMA vez por projeto (não N vezes por tecla).
  const searchIndex = useMemo(
    () => (projects ?? []).map((p) => ({ p, text: normalizeProjectSearchText(p.name) })),
    [projects],
  )
  const searchTerms = useMemo(() => projectSearchTerms(deferredSearch), [deferredSearch])
  const filtered = useMemo(() => {
    if (!projects) return null
    // Busca com a mesma régua do Pinta (sem acento, minúsculas, vários termos) + modo.
    const base = searchIndex
      .filter(
        ({ p, text }) =>
          matchesProjectMode(p.mode, modeFilter) &&
          (languageFilter === 'all' || p.programmingLanguage === languageFilter) &&
          matchesNormalizedName(text, searchTerms),
      )
      .map(({ p }) => p)
    if (projectSort === 'name') base.sort((a, b) => COLLATOR.compare(a.name, b.name))
    else base.sort((a, b) => b.updatedAt - a.updatedAt)
    return base
  }, [projects, searchIndex, searchTerms, modeFilter, languageFilter, projectSort])
  // As seções do host: cada projeto vai para a primeira seção que o aceitar; o resto fica na grade
  // principal. Seção sem projeto (depois do filtro) não aparece.
  const grouped = useMemo(() => {
    if (!filtered) return null
    if (!sections?.length) return { main: filtered, groups: [] }
    const groups = sections.map((section) => ({ section, items: [] as ProjectSummary[] }))
    const main: ProjectSummary[] = []
    for (const project of filtered) {
      const group = groups.find(({ section }) => section.includes(project))
      if (group) group.items.push(project)
      else main.push(project)
    }
    return { main, groups: groups.filter((group) => group.items.length > 0) }
  }, [filtered, sections])
  // Filtro ATIVO = há termos de busca de verdade (só símbolos, "!!!", normalizam para nada e
  // casam tudo — não é filtro) ou um modo escolhido.
  const filtering = searchTerms.length > 0 || modeFilter !== 'all' || languageFilter !== 'all'
  const clearFilters = () => {
    setSearch('')
    setModeFilter('all')
    setLanguageFilter('all')
  }
  // O filtro de linguagem só aparece quando faz sentido: jogos nas duas, ou o Python liberado.
  const showLanguageFilter =
    Boolean(pythonCreation) ||
    (projects?.some((p) => p.programmingLanguage === 'python') === true &&
      projects.some((p) => p.programmingLanguage === 'javascript'))

  const defaultName = useMemo(() => {
    const base = 'Meu projeto'
    if (!projects?.length) return base
    const used = new Set(projects.map((p) => p.name))
    let n = projects.length + 1
    while (used.has(`${base} ${n}`)) n++
    return `${base} ${n}`
  }, [projects])

  // Nomes em uso: memoizados pelo CONJUNTO de nomes (não pela lista), senão cada atualização
  // incremental (uma capa pronta) trocava a referência e re-renderizava TODOS os cards.
  const namesKey = useMemo(
    () =>
      (storedProjects ?? [])
        .map((p) => p.name)
        .sort()
        .join('\u0000'),
    [storedProjects],
  )
  // Os escondidos também contam: o jogo tirado pode voltar, e dois "Zappy na praia" confundiriam.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `namesKey` é a chave derivada de `storedProjects`.
  const existingNames = useMemo(() => (storedProjects ?? []).map((p) => p.name), [namesKey])
  const takenNames = useMemo(() => new Set(existingNames), [existingNames])
  takenNamesRef.current = takenNames
  // O nome de cada projeto pelo id: o cartão do Pro convertido diz de qual cópia em blocos veio.
  const nameById = useMemo(
    () => new Map((projects ?? []).map((project) => [project.id, project.name])),
    [projects],
  )

  // Referência estável: inline, `listProTemplates()` novo a cada render entraria
  // nas deps do reset do modal e apagaria o nome enquanto a criança digita.
  const templates = useMemo(() => (professional ? listProTemplates() : undefined), [professional])
  const creationTemplates = useRef(templates)
  creationTemplates.current = templates
  const creationPython = useRef(pythonCreation)
  creationPython.current = pythonCreation
  const creationProAvailable = useRef(professional)
  creationProAvailable.current = professional
  const creationJavaScriptAvailable = useRef(javascriptAvailable)
  creationJavaScriptAvailable.current = javascriptAvailable
  const javaScriptAuthorization = useRef(authorizeJavaScript)
  javaScriptAuthorization.current = authorizeJavaScript
  const creationPresentation = useRef({ allowedExtensions, extensionPresentation, grantedBlockIds })
  creationPresentation.current = { allowedExtensions, extensionPresentation, grantedBlockIds }

  const creationSequence = useRef(0)
  const creationMounted = useRef(true)
  useEffect(() => {
    creationMounted.current = true
    return () => {
      creationMounted.current = false
      creationSequence.current++
    }
  }, [])

  const handleCreate = async (name: string, opts?: NewProjectCreateOptions) => {
    // Antes até do import: um chunk lento não pode começar a criação no perfil seguinte.
    const scope = captureProjectStorageScope()
    const sequence = ++creationSequence.current
    const python = opts && 'programmingLanguage' in opts ? opts : null
    const requestedExtensions =
      opts?.kind === 'cena-viva'
        ? [CENA_VIVA_EXTENSION_ID]
        : opts && 'extensionIds' in opts
          ? opts.extensionIds
          : opts
            ? []
            : (initialExtensions ?? [])
    const selectionOffered = () =>
      isJavaScriptCreationSelectionOffered(
        requestedExtensions,
        creationPresentation.current.allowedExtensions,
        creationPresentation.current.extensionPresentation,
      )
    if (!python && !selectionOffered())
      throw new StudioCreationRefusedError(
        'Esta criação não está sendo oferecida agora. Escolha outro ponto de partida.',
      )
    const current = () =>
      creationMounted.current &&
      creationSequence.current === sequence &&
      captureProjectStorageScope() === scope &&
      (python
        ? (python.kind !== 'pro' || creationProAvailable.current) &&
          Boolean(
            creationPython.current?.environments.some(
              (environment) =>
                environment.key === python.environmentKey && environment.kind === python.kind,
            ),
          )
        : creationJavaScriptAvailable.current &&
          selectionOffered() &&
          (!opts ||
            !('templateId' in opts) ||
            Boolean(
              creationTemplates.current?.some((template) => template.id === opts.templateId),
            )))
    try {
      const { useProjectStore } = await import('../state/projectStore')
      if (!current()) return
      const { createProject, createProjectFromIR, createProProject, createPythonProject } =
        useProjectStore.getState()
      const environment = python ? await creationPython.current!.prepare(python) : null
      if (!python)
        await javaScriptAuthorization.current?.(
          opts && 'templateId' in opts ? 'pro' : 'classic',
          scope.signal,
        )
      if (!current()) return
      const cenaStarter =
        opts?.kind === 'cena-viva' ? await import('../official-extensions/cena-viva/starter') : null
      const starter =
        cenaStarter && opts?.kind === 'cena-viva' ? cenaStarter.cenaVivaStarterIR(opts.palco) : null
      if (starter && creationPresentation.current.grantedBlockIds !== undefined) {
        const { unavailableJavaScriptStarterBlocksFromIR } = await import('./projectFromIR')
        if (
          unavailableJavaScriptStarterBlocksFromIR(
            starter,
            creationPresentation.current.grantedBlockIds,
          ).length > 0
        )
          throw new StudioCreationRefusedError(
            'Este ponto de partida usa blocos que você ainda não conquistou.',
          )
      }
      if (!current()) return
      const created =
        python && environment
          ? await createPythonProject(name, python.kind, environment, { isCurrent: current })
          : opts && 'templateId' in opts
            ? await createProProject(name, opts.templateId, { isCurrent: current })
            : starter
              ? // A Cena Viva já nasce com o palco escolhido nos dados do projeto.
                // e com o Zappy (a folha 2D ou o modelo 3D) entre os materiais.
                await createProjectFromIR(name, starter, {
                  isCurrent: current,
                  assets:
                    cenaStarter && opts?.kind === 'cena-viva'
                      ? cenaStarter.cenaVivaStarterAssets(opts.palco)
                      : undefined,
                })
              : // O ponto de partida manda (D5: "Em branco" = nenhuma extensão); sem ele, o padrão
                // do host de antes.
                await createProject(
                  name,
                  opts && 'extensionIds' in opts ? opts.extensionIds : initialExtensions,
                )
      if (!current()) return
      // Turtle / Pygame Zero: o editor do Python instala ao abrir (precisa do ambiente).
      if (python?.startingExtensionId)
        requestPythonStartingExtension(created.id, python.startingExtensionId)
      setModalOpen(false)
      setStageChoiceOpen(false)
      onOpenProject(created.id)
    } catch (error) {
      // Uma conclusão da tela anterior não apresenta erro nem fecha o modal da atual.
      if (current()) throw error
    }
  }

  const handleImported = (id: string) => {
    onOpenProject(id)
  }

  // O nome de um jogo novo da Cena Viva: na Faísca, o da escolha ("Zappy na praia"); nas outras
  // faixas, o "Meu projeto N" de sempre. Sob demanda (o módulo dos nomes não entra no pacote inicial).
  const createCenaViva = async (palco: '2d' | '3d') => {
    let name = defaultName
    if (faisca) {
      const { FAISCA_STAGE_GAME_NAME, faiscaUniqueName } = await import('./faisca/faiscaNames')
      name = faiscaUniqueName(FAISCA_STAGE_GAME_NAME[palco], takenNamesRef.current)
    }
    await handleCreate(name, { kind: 'cena-viva', palco })
  }

  /**
   * "Começar de um modelo" na Faísca: um exemplo da Cena Viva vira um jogo novo da criança, com o
   * nome do modelo (no Explorador, o que ela escolheu). Os mesmos portões do começo da Cena Viva: a oferta, o JavaScript liberado pelo
   * host (`authorizeJavaScript`) e os blocos do repertório (`grantedBlockIds`).
   */
  const handleCreateFromModel = async (
    model: FaiscaModel | ExploradorModel,
    name: string = model.name,
  ) => {
    const scope = captureProjectStorageScope()
    const sequence = ++creationSequence.current
    const offered = () =>
      isJavaScriptCreationSelectionOffered(
        [CENA_VIVA_EXTENSION_ID],
        creationPresentation.current.allowedExtensions,
        creationPresentation.current.extensionPresentation,
      )
    const current = () =>
      creationMounted.current &&
      creationSequence.current === sequence &&
      captureProjectStorageScope() === scope &&
      creationJavaScriptAvailable.current &&
      offered()
    if (!offered())
      throw new StudioCreationRefusedError(
        'Esta criação não está sendo oferecida agora. Escolha outro ponto de partida.',
      )
    try {
      const [{ buildProjectFromIR, unavailableJavaScriptStarterBlocksFromIR }, { persistProject }] =
        await Promise.all([import('./projectFromIR'), import('../state/persistence')])
      if (!current()) return
      const granted = creationPresentation.current.grantedBlockIds
      if (
        granted !== undefined &&
        unavailableJavaScriptStarterBlocksFromIR(model.ir, granted).length > 0
      )
        throw new StudioCreationRefusedError(
          'Este ponto de partida usa blocos que você ainda não conquistou.',
        )
      await javaScriptAuthorization.current?.('classic', scope.signal)
      if (!current()) return
      const { faiscaUniqueName } = await import('./faisca/faiscaNames')
      const project = buildProjectFromIR(faiscaUniqueName(name, takenNamesRef.current), model.ir)
      await persistProject(project, {}, scope)
      if (!current()) return
      onOpenProject(project.id)
    } catch (error) {
      if (current()) throw error
    }
  }

  // Os motores de "Outros tipos de jogo" do Explorador e o que só a janela de sempre oferece.
  const exploradorEngines = explorador
    ? ['game-2d', 'game-3d', 'world-3d'].filter(
        (id) =>
          javascriptAvailable &&
          isJavaScriptCreationSelectionOffered([id], allowedExtensions, extensionPresentation),
      )
    : []
  const hasMoreWays =
    pythonCreation !== undefined ||
    professional ||
    (javascriptAvailable &&
      JAVASCRIPT_CREATION_ENGINES.some(
        (id) =>
          id !== CENA_VIVA_EXTENSION_ID &&
          !['game-2d', 'game-3d', 'world-3d'].includes(id) &&
          allowedExtensions?.includes(id) === true &&
          isJavaScriptExtensionOffered(id, allowedExtensions, extensionPresentation),
      ))

  // O chrome do host (community-kids): o menu lateral, a seta de volta para Criar, o selo da nuvem
  // e o sinal da conta. `null` fora dele (playground, adulto).
  const hasProjects = Boolean(projects && projects.length > 0)
  // A pílula do cabeçalho diz o que acontece AGORA (o selo do host) ou, em repouso, que a nuvem
  // da conta está ligada: a imagem-modelo mostra "Guardado na sua conta" sem nada acontecendo.
  const pill: StudioHostChromeStatus | null =
    hostChrome?.status ??
    (hostChrome?.account
      ? {
          tone: 'ok',
          icon: 'cloud',
          label: hostChrome.account.label,
          text: hostChrome.account.label,
        }
      : null)
  // O cartão da faixa lilás diz ONDE os projetos estão: na conta (com a nuvem ligada) ou só
  // neste aparelho (sem perfil, no playground). Nunca promete a nuvem que não existe, nem quando
  // ela existe e está falhando: com o selo dizendo "Sem internet agora" ou "Não consegui
  // guardar", o cartão logo abaixo não pode afirmar "na sua conta" (full review de 11/09/2026).
  // "Neste aparelho" é verdade nos dois casos: a cópia local sempre existe.
  const savedCount = projects?.length ?? 0
  const savedText =
    hostChrome?.account && pill?.tone === 'ok'
      ? savedCount === 1
        ? t('projects.saved.accountOne')
        : t('projects.saved.account', { count: savedCount })
      : savedCount === 1
        ? t('projects.saved.deviceOne')
        : t('projects.saved.device', { count: savedCount })
  // O "Importar um jogo" do cartão usa o MESMO input e o MESMO aviso do "Importar" do cabeçalho.
  const importRef = useRef<ImportButtonHandle | null>(null)
  // O painel dos kits abre entre a linha de ferramentas e a grade; "Precisa de ajuda para
  // começar?" (rodapé) abre e rola até ele.
  const kitsRef = useRef<HTMLDivElement | null>(null)
  const openKits = () => {
    setKitsOpen(true)
    requestAnimationFrame(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      kitsRef.current?.scrollIntoView?.({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    })
  }
  // "Mostrando N de M projetos": permanente como frase no rodapé; `role="status"` SÓ quando
  // filtra (a régua dos testes: um status ao filtrar, nenhum sem filtro).
  const countText =
    filtered && projects
      ? filtered.length === 1
        ? t('projects.searchCountOne', { total: projects.length })
        : t('projects.searchCount', { shown: filtered.length, total: projects.length })
      : ''

  // O cartão "Novo projeto" que abre a grade (a imagem-modelo): creme com o fio amarelo e o "+"
  // num círculo amarelo. É um BOTÃO de verdade, com nome próprio (título + dica), diferente do
  // "+ Novo projeto" do cabeçalho, que os e2e usam por nome exato. Some quando a lista está
  // filtrada: no meio de um resultado de busca ele seria ruído.
  // `min-h-40` e não `h-72`: numa fileira com projetos a grade o estica até a altura deles; sozinho
  // numa coluna (celular) ele não precisa de 288px vazios.
  const newCard = (
    <button
      type="button"
      className="sz-tool-card sz-tool-card--new min-h-40"
      onClick={openCreation}
    >
      <span className="sz-tool-new-dot" aria-hidden="true">
        <IconPlus />
      </span>
      <span className="sz-tool-card-title text-base">{t('projects.new')}</span>
      <span className="text-sz-fg-soft text-xs">{t('projects.newCard.hint')}</span>
    </button>
  )

  // A linha 2 do cabeçalho (filtros, jogos prontos, busca e "Ordenar").
  const toolbar = (
    <div className="sz-tool-toolbar mt-7">
      <div className="sz-tool-toolbar__start">
        {/* Filtro de modo (só com projetos). A legend fica para o leitor de tela
            (o `role="group"` "Modo"); o trilho de chips é autoexplicativo. */}
        {hasProjects ? (
          <fieldset className="sz-tool-chips">
            <legend className="sr-only">{t('projects.filterMode')}</legend>
            {MODE_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={option.value === modeFilter}
                onClick={() => setModeFilter(option.value)}
                className="sz-tool-chip"
              >
                {option.icon ? <option.icon /> : null}
                {t(option.label)}
              </button>
            ))}
          </fieldset>
        ) : null}
        {hasProjects && showLanguageFilter ? (
          <fieldset className="sz-tool-chips">
            <legend className="sr-only">{t('projects.filterLanguage')}</legend>
            {(['all', 'javascript', 'python'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === languageFilter}
                onClick={() => setLanguageFilter(value)}
                className="sz-tool-chip"
              >
                {value === 'all'
                  ? t('projects.filterLanguageAll')
                  : value === 'python'
                    ? 'Python'
                    : 'JavaScript'}
              </button>
            ))}
          </fieldset>
        ) : null}
        {showExamples && hasProjects ? (
          <button
            type="button"
            className="sz-tool-chip"
            aria-expanded={kitsOpen}
            aria-controls="sz-kits-panel"
            onClick={() => setKitsOpen((value) => !value)}
          >
            <IconGamepad />
            {kitsOpen ? t('kits.hide') : t('kits.show')}
          </button>
        ) : null}
      </div>
      <div className="sz-tool-toolbar__end">
        <label className="sz-tool-search-wrap">
          <IconSearch />
          <input
            name="project-search"
            type="search"
            aria-label={t('projects.search')}
            autoComplete="off"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && search) {
                e.preventDefault()
                setSearch('')
              }
            }}
            placeholder={t('projects.search')}
            className="sz-tool-search"
          />
        </label>
        {look ? (
          // Nas faixas, sem lista nativa: os dois botões lado a lado, no desenho dos filtros
          // (`aria-pressed`). Não é a `Escolha` da ui de propósito: ela entraria na lista inicial,
          // que tem teto (`initialBundleBudget.test.ts`).
          <fieldset className="sz-tool-chips sz-tool-order">
            <legend className="sr-only">{t('projects.sort')}</legend>
            {(['recent', 'name'] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={projectSort === value}
                onClick={() => {
                  if (projectSort !== value) void setProjectSort(value)
                }}
                className="sz-tool-chip"
              >
                {t(value === 'recent' ? 'projects.sortRecent' : 'projects.sortName')}
              </button>
            ))}
          </fieldset>
        ) : (
          <span className="sz-tool-select-wrap">
            <select
              name="project-sort"
              aria-label={t('projects.sort')}
              value={projectSort}
              onChange={(e) => void setProjectSort(e.target.value as ProjectSortOrder)}
              className="sz-tool-select"
            >
              <option value="recent">{t('projects.sortRecent')}</option>
              <option value="name">{t('projects.sortName')}</option>
            </select>
            <IconChevronDown />
          </span>
        )}
      </div>
    </div>
  )

  return (
    <StudioThemeProvider value={theme}>
      <div
        data-sz-theme={theme}
        className="flex h-full flex-col bg-sz-bg text-sz-fg"
        style={{ fontFamily: 'var(--font-family-sans)' }}
      >
        {/* A galeria no desenho das telas-modelo (11/09/2026): três faixas de borda a borda que
            rolam JUNTAS (creme com o cabeçalho de duas linhas, céu com a grade, lilás com o cartão
            de fechamento), as mesmas das páginas do kids e das galerias do Pinta, do Pensa e do
            Molda. As receitas `sz-tool-*` vêm de `@sistemazero/ui/tool-chrome.css` (o host importa;
            ver docs/embedding.md). Nada de `<main>`: a lista mora dentro do `<main>` do host. */}
        <div className="min-h-0 flex-1 overflow-auto">
          {faisca ? (
            <Suspense
              fallback={
                <div className="sz-fx-galeria">
                  <p role="status" className="sz-fx-espera fx-espera">
                    Abrindo os seus jogos
                  </p>
                </div>
              }
            >
              <LazyFaiscaGamesGallery
                projects={projects}
                failed={loadFailed}
                onRetry={() => void reload().catch(() => {})}
                onOpenProject={onOpenProject}
                onCreate={openCreation}
                stageChoice={cenaVivaOffered}
                models={cenaVivaOffered ? { grantedBlockIds, onPick: handleCreateFromModel } : null}
                takenNames={takenNames}
                onChanged={refreshProject}
                onRemove={marks.remove}
                apoios={
                  <Suspense fallback={null}>
                    <LazyCreatorPresentationControls lado="fim" />
                  </Suspense>
                }
                renderRecoveryCard={(summary) => (
                  <ProjectCard
                    summary={summary}
                    takenNames={takenNames}
                    onChanged={refreshProject}
                    onOpen={onOpenProject}
                    layout="block"
                  />
                )}
              />
            </Suspense>
          ) : explorador ? (
            <Suspense
              fallback={
                <p role="status" className="sr-only">
                  Abrindo os seus jogos
                </p>
              }
            >
              <LazyExploradorGamesGallery
                projects={projects}
                failed={loadFailed && !projects}
                onRetry={() => void reload().catch(() => {})}
                onOpenProject={onOpenProject}
                stageChoice={cenaVivaOffered}
                grantedBlockIds={grantedBlockIds}
                engines={exploradorEngines}
                onCreateStage={(palco, name) => handleCreate(name, { kind: 'cena-viva', palco })}
                onCreateEngine={(id, name) =>
                  handleCreate(name, { kind: 'classic', extensionIds: [id] })
                }
                onCreateFromModel={handleCreateFromModel}
                onMoreWays={hasMoreWays ? () => setModalOpen(true) : null}
                takenNames={takenNames}
                onChanged={refreshProject}
                onRemove={marks.remove}
                removed={marks.tirados}
                removedProjects={
                  storedProjects?.filter((project) => marks.hidden.has(project.id)) ?? []
                }
                onRestore={marks.restore}
                importing={{
                  javascriptAvailable,
                  authorizeJavaScript,
                  authorizePython: authorizePythonImport,
                  allowedExtensions,
                }}
                apoios={
                  <Suspense fallback={null}>
                    <LazyCreatorPresentationControls lado="fim" />
                  </Suspense>
                }
              />
            </Suspense>
          ) : (
            <div className="sz-tool-bands">
              <header className="sz-tool-band sz-tool-band--creme">
                {/* 48px em cima e 36px embaixo a partir de 1024px: o respiro medido na imagem
                  (o título desce um pouco mais que o das outras faixas). */}
                <div className="sz-tool-band__inner lg:pt-12 lg:pb-9">
                  <div className="sz-tool-header">
                    <div className="sz-tool-header__lead">
                      {/* O menu da comunidade e a seta de volta para Criar vêm ANTES do título, no
                        quadrado das barras da imagem. */}
                      {hostChrome?.menu || hostChrome?.back ? (
                        <div className="sz-tool-header__nav">
                          {hostChrome.menu ? <HostMenuButton menu={hostChrome.menu} /> : null}
                          {/* Na Faísca os apoios vão para a direita do cabeçalho (com a nuvem). */}
                          {faisca ? null : (
                            <Suspense fallback={null}>
                              <LazyCreatorPresentationControls />
                            </Suspense>
                          )}
                          {hostChrome.back ? <HostBackLink back={hostChrome.back} /> : null}
                        </div>
                      ) : null}
                      <div className="sz-tool-header__title">
                        <h1 className="sz-tool-title">{t('projects.heroTitle')}</h1>
                        <p className="sz-tool-subtitle">{t('projects.subtitle')}</p>
                      </div>
                    </div>
                    <div className="sz-tool-header__actions">
                      {pill ? <HostStatusPill status={pill} /> : null}
                      {themeProp === undefined && <ThemeToggle className="sz-tool-icon-btn" />}
                      <ImportButton
                        ref={importRef}
                        hidden={faisca}
                        javascriptAvailable={javascriptAvailable}
                        authorizeJavaScript={authorizeJavaScript}
                        authorizePython={authorizePythonImport}
                        onImported={handleImported}
                        allowedExtensions={allowedExtensions}
                      />
                      {/* Nas faixas o começar é o botão grande da abertura, logo abaixo. */}
                      {bandVisual ? null : (
                        <button
                          type="button"
                          className="sz-tool-pill sz-tool-pill--primary"
                          onClick={openCreation}
                        >
                          + {t('projects.new')}
                        </button>
                      )}
                      {faisca ? (
                        <Suspense fallback={null}>
                          <LazyCreatorPresentationControls lado="fim" />
                        </Suspense>
                      ) : null}
                    </div>
                  </div>

                  {bandVisual ? (
                    <CreatorGalleryBandIntro
                      tool="estudio"
                      visual={bandVisual}
                      onStart={openCreation}
                      zappy={projects?.length !== 0}
                      extra={
                        faisca ? (
                          // O "Importar" da Faísca é um bloco branco na linha do Zappy (o mesmo
                          // input e o mesmo aviso do botão do cabeçalho, pelo `importRef`).
                          <button
                            type="button"
                            className="sz-tool-band-start sz-tool-band-start--faisca sz-tool-band-start--branco"
                            onClick={() => importRef.current?.open()}
                          >
                            <IconUpload />
                            {t('projects.import')}
                          </button>
                        ) : null
                      }
                      end={
                        // Os filtros, a busca e a ordenação moram no "Procurar", à direita da
                        // linha do Zappy (poucas palavras na frente).
                        faisca ? (
                          <details className="sz-tool-band-search">
                            <summary className="sz-tool-pill sz-tool-pill--quiet w-fit cursor-pointer list-none">
                              <IconSearch />
                              Procurar
                            </summary>
                            {toolbar}
                          </details>
                        ) : null
                      }
                    />
                  ) : null}

                  {/* Linha 2: os filtros de modo e os jogos prontos à esquerda, a busca e a
                    ordenação à direita. 28px abaixo do título, como na imagem. */}
                  {faisca ? null : toolbar}
                </div>
              </header>

              <section
                aria-labelledby="sz-projects-title"
                className="sz-tool-band sz-tool-band--ceu"
              >
                <div className="sz-tool-band__inner">
                  {/* O heading da seção segue no DOM para o leitor de tela; visualmente o título
                    da página já diz tudo. */}
                  <h2 id="sz-projects-title" className="sr-only">
                    {t('projects.title')}
                  </h2>

                  {/* Os jogos prontos abrem ENTRE a linha de ferramentas e a grade. No primeiro
                    uso a galeria já vem aberta, junto do recado da lista vazia. */}
                  {showExamples && hasProjects && kitsOpen ? (
                    <div id="sz-kits-panel" ref={kitsRef} className="sz-tool-card mb-6 p-5">
                      <Suspense
                        fallback={
                          <p role="status" className="text-sm text-sz-fg-soft">
                            {t('kits.loading')}
                          </p>
                        }
                      >
                        <LazyKitGallery
                          onOpenProject={onOpenProject}
                          javascriptAvailable={javascriptAvailable}
                          authorizeJavaScript={authorizeJavaScript}
                          exampleFilesBaseUrl={exampleFilesBaseUrl}
                          professional={professional}
                          pythonCreation={
                            pythonCreation?.authorizeExample
                              ? {
                                  ...pythonCreation,
                                  authorizeExample: pythonCreation.authorizeExample,
                                }
                              : undefined
                          }
                          pythonDiscovery={pythonDiscovery}
                        />
                      </Suspense>
                    </div>
                  ) : null}

                  {filtered === null ? (
                    // Skeleton na MESMA grade dos cartões (h-72): sem layout shift nem tela
                    // "travada" enquanto o IndexedDB responde.
                    <output aria-label="Carregando projetos" className="block">
                      <div className="sz-tool-grid">
                        {[0, 1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="h-72 animate-pulse rounded-[1.25rem] bg-sz-panel motion-reduce:animate-none"
                          />
                        ))}
                      </div>
                    </output>
                  ) : filtered.length === 0 && projects?.length === 0 ? (
                    // Primeiro uso: o recado, os jogos prontos (só onde os exemplos estão
                    // liberados, o playground) e o cartão "Novo projeto" sozinho na grade.
                    <div className="flex flex-col gap-6">
                      {look ? (
                        <CreatorGalleryEmpty tool="estudio" look={look} />
                      ) : (
                        <p className="font-semibold text-base text-sz-fg-soft">
                          {t('projects.empty')}
                        </p>
                      )}
                      {showExamples ? (
                        <div className="sz-tool-card p-5">
                          <Suspense
                            fallback={
                              <p role="status" className="text-sm text-sz-fg-soft">
                                {t('kits.loading')}
                              </p>
                            }
                          >
                            <LazyKitGallery
                              onOpenProject={onOpenProject}
                              javascriptAvailable={javascriptAvailable}
                              authorizeJavaScript={authorizeJavaScript}
                              exampleFilesBaseUrl={exampleFilesBaseUrl}
                              professional={professional}
                              pythonCreation={
                                pythonCreation?.authorizeExample
                                  ? {
                                      ...pythonCreation,
                                      authorizeExample: pythonCreation.authorizeExample,
                                    }
                                  : undefined
                              }
                              pythonDiscovery={pythonDiscovery}
                            />
                          </Suspense>
                        </div>
                      ) : null}
                      {/* Nas faixas o convite é o ÚNICO botão de começar (a abertura até o Inventor, o
                        do cabeçalho depois), e o recado é o estado vazio da faixa. */}
                      {hasNewCard ? <div className="sz-tool-grid">{newCard}</div> : null}
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-start gap-3">
                      <p className="font-semibold text-base text-sz-fg-soft">
                        {t('projects.emptySearch')}
                      </p>
                      <button
                        type="button"
                        className="sz-tool-pill sz-tool-pill--quiet"
                        onClick={clearFilters}
                      >
                        {t('projects.searchClearAll')}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* A grade principal: os projetos sem seção (com o "Novo projeto" na frente
                        quando não há filtro). Com filtro e nenhum projeto aqui, ela some. */}
                      {cardLayout === 'row' && grouped?.main.length ? (
                        // A cabeça da tabela de projetos (decorativa: cada linha diz tudo).
                        <CreatorGalleryTableHead tipo={look === 'realizador'} />
                      ) : null}
                      {(!filtering && hasNewCard) || grouped?.main.length ? (
                        <div className={gridClass}>
                          {filtering || !hasNewCard ? null : newCard}
                          {grouped?.main.map((summary) => (
                            <ProjectCard
                              key={summary.id}
                              summary={summary}
                              takenNames={takenNames}
                              originName={
                                summary.originProjectId
                                  ? nameById.get(summary.originProjectId)
                                  : undefined
                              }
                              onChanged={refreshProject}
                              onOpen={onOpenProject}
                              layout={cardLayout}
                              meta={showMeta}
                            />
                          ))}
                        </div>
                      ) : null}
                      {grouped?.groups.map(({ section, items }, index) => (
                        <section
                          key={section.key}
                          aria-labelledby={`sz-projects-section-${section.key}`}
                          className={
                            index === 0 && filtering && !grouped.main.length ? '' : 'mt-10'
                          }
                        >
                          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                            <div className="min-w-0">
                              <h3
                                id={`sz-projects-section-${section.key}`}
                                className="sz-tool-section-title"
                              >
                                {section.title}
                              </h3>
                              {section.description ? (
                                <p className="sz-tool-section-text">{section.description}</p>
                              ) : null}
                            </div>
                            {section.action ? <SectionAction action={section.action} /> : null}
                          </div>
                          <div className={gridClass}>
                            {items.map((summary) => (
                              <ProjectCard
                                key={summary.id}
                                summary={summary}
                                takenNames={takenNames}
                                originName={
                                  summary.originProjectId
                                    ? nameById.get(summary.originProjectId)
                                    : undefined
                                }
                                onChanged={refreshProject}
                                onOpen={onOpenProject}
                                layout={cardLayout}
                                meta={showMeta}
                              />
                            ))}
                          </div>
                        </section>
                      ))}
                    </>
                  )}

                  {/* Rodapé: o contador (frase permanente; `role="status"` só ao filtrar) e a
                    ajuda, que abre os jogos prontos (só quando eles existem). */}
                  {hasProjects && filtered ? (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 font-semibold text-sm text-sz-fg-soft">
                      {filtering ? <p role="status">{countText}</p> : <p>{countText}</p>}
                      {showExamples ? (
                        <button
                          type="button"
                          className="font-bold text-sz-accent hover:underline"
                          onClick={openKits}
                        >
                          {t('projects.help')}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </section>

              {/* O fechamento da página (faixa lilás, só com projetos): onde eles estão guardados
                e o segundo caminho do import, a pílula creme da imagem. */}
              {hasProjects ? (
                <section
                  aria-labelledby="sz-projects-saved"
                  className="sz-tool-band sz-tool-band--lilas"
                >
                  <div className="sz-tool-band__inner">
                    <div className="sz-tool-cta-card">
                      <span className="sz-tool-tile sz-tool-tile--new" aria-hidden="true">
                        <IconCamera />
                      </span>
                      <div className="sz-tool-cta-card__body">
                        <h2 id="sz-projects-saved" className="sz-tool-cta-card__title">
                          {savedText}
                        </h2>
                        <p className="sz-tool-cta-card__text">{t('projects.saved.hint')}</p>
                      </div>
                      <button
                        type="button"
                        className="sz-tool-pill sz-tool-pill--creme"
                        onClick={() => importRef.current?.open()}
                      >
                        <IconUpload />
                        {t('projects.importCta')}
                      </button>
                    </div>
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </div>

        {modalOpen ? (
          <Suspense
            fallback={
              <p role="status" className="sr-only">
                {t('app.loading')}
              </p>
            }
          >
            <LazyNewProjectModal
              open
              defaultName={defaultName}
              onClose={() => setModalOpen(false)}
              onCreate={handleCreate}
              professionalAvailable={professional}
              javascriptAvailable={javascriptAvailable}
              pythonEnvironments={pythonCreation?.environments}
              pythonDiscovery={pythonDiscovery}
              templates={templates}
              existingNames={existingNames}
              javascriptStartingExtensions={(extensionPresentation
                ? JAVASCRIPT_CREATION_ENGINES
                : JS_STARTING_EXTENSIONS
              ).filter((id) => !allowedExtensions || allowedExtensions.includes(id))}
              defaultStartingExtensions={initialExtensions}
              extensionPresentation={extensionPresentation}
            />
          </Suspense>
        ) : null}
        {stageChoiceOpen && cenaVivaCreation ? (
          <Suspense
            fallback={
              <p role="status" className="sr-only">
                {t('app.loading')}
              </p>
            }
          >
            <LazyCenaVivaStartDialog
              open
              mode={cenaVivaCreation}
              onClose={() => setStageChoiceOpen(false)}
              onCreate={createCenaViva}
              onOther={
                otherGamesOffered
                  ? () => {
                      setStageChoiceOpen(false)
                      setModalOpen(true)
                    }
                  : undefined
              }
            />
          </Suspense>
        ) : null}
      </div>
    </StudioThemeProvider>
  )
}

/** O atalho do cabeçalho de uma seção: link de verdade, com a navegação do host no clique simples. */
function SectionAction({
  action,
}: {
  action: NonNullable<ProjectListSection['action']>
}): JSX.Element {
  return (
    <a
      href={action.href}
      className="sz-tool-pill sz-tool-pill--quiet"
      onClick={(event) => {
        if (
          !action.onNavigate ||
          event.button !== 0 ||
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        event.preventDefault()
        action.onNavigate()
      }}
    >
      {action.label}
    </a>
  )
}
