import { StudioCreationRefusedError } from '@sistemazero/core/studio/creation-refusal'
import { useCreatorPresentation } from '@sistemazero/ui/creator-presentation'
import type { JSX } from 'react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { listProTemplates } from '../components/code/pro-templates'
import { ThemeToggle } from '../components/layout/ThemeToggle'
import type {
  NewProjectCreateOptions,
  NewProjectModalProps,
} from '../components/projects/NewProjectModal'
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
import { useSettingsStore } from '../state/settingsStore'
import {
  isJavaScriptCreationSelectionOffered,
  isJavaScriptExtensionOffered,
  JAVASCRIPT_CREATION_ENGINES,
  type StudioExtensionPresentation,
} from '../studio/extension-presentation'
import { useStudioHostChrome } from '../studio/host-chrome'
import { useSharedT } from '../studio/shared-i18n'
import { type StudioTheme, StudioThemeProvider } from '../studio/theme'
import type { JogoPronto } from './galeria/jogos-prontos'
import { perguntarOnde } from './galeria/perguntar-onde'
import { type StudioGameMarksAdapter, useStudioGameMarks } from './gameMarks'

/** Folga para juntar os ids que chegam em rajada (descida da nuvem) numa leitura só. */
const REFRESH_COALESCE_MS = 40

/**
 * "Meus jogos" e o menu "Apoios" chegam SOB DEMANDA: as peças do design system e os ícones delas
 * passariam do teto da lista inicial (`initialBundleBudget.test.ts`).
 */
const Apoios = lazy(async () => {
  const module = await import('@sistemazero/ui/creator-presentation-controls')
  return { default: module.CreatorPresentationControls }
})

const GaleriaDeJogos = lazy(async () => {
  const module = await import('./galeria/galeria-de-jogos')
  return { default: module.GaleriaDeJogos }
})

const LazyKitGallery = lazy(async () => {
  const module = await import('./KitGallery')
  return { default: module.KitGallery }
})

const LazyNewProjectModal = lazy(async () => {
  const module = await import('../components/projects/NewProjectModal')
  return { default: module.NewProjectModal }
})

/** A extensão da nova criação das faixas Faísca e Explorador. */
const CENA_VIVA_EXTENSION_ID = 'cena-viva'

/** As faixas em que um jogo novo começa no palco ou na mesa 3D da Cena Viva. */
export type CenaVivaCreationMode = 'faisca' | 'explorador'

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
  /** Só amplia a apresentação da galeria clássica da equipe, sem conceder a extensão. */
  previewWorld3D?: boolean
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

/**
 * As extensões de jogo que viram ponto de partida no "Criar um jogo novo" (D5, 11/2026). O Jogo de
 * Treino abre a lista desde 31/12/2026: é o essencial do Realizador e do adulto do Família. Só
 * aparece o que a pessoa conquistou (`allowedExtensions`).
 */
const JS_STARTING_EXTENSIONS = ['jogo-de-treino', 'game-2d', 'game-3d'] as const
const PREVIEW_ENGINES = [...JS_STARTING_EXTENSIONS, 'world-3d'] as const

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
  previewWorld3D = false,
  exampleFilesBaseUrl,
  sections,
  gameMarks,
}: ProjectListProps): JSX.Element {
  const t = useSharedT()
  // Sem faixa (Família, Escola, playground), a galeria é a do Realizador: a ferramenta original.
  const faixa = useCreatorPresentation()?.band ?? cenaVivaCreation ?? 'realizador'
  const explorador = faixa === 'explorador'
  const [storedProjects, setProjects] = useState<ProjectSummary[] | null>(null)
  // A leitura da lista falhou (a galeria mostra "Seus jogos não vieram agora").
  const [loadFailed, setLoadFailed] = useState(false)
  /** Os nomes em uso, lidos na hora de criar. */
  const takenNamesRef = useRef<ReadonlySet<string>>(new Set())
  const [modalOpen, setModalOpen] = useState(false)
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
  const hostChrome = useStudioHostChrome()
  const marks = useStudioGameMarks(gameMarks, storedProjects, refreshProject, hostChrome?.syncing)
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

  /** `true` quando o jogo abriu; `false` quando a conta ou o direito mudou no meio (nada a dizer). */
  const handleCreate = async (name: string, opts?: NewProjectCreateOptions): Promise<boolean> => {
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
      if (!current()) return false
      const { createProject, createProjectFromIR, createProProject, createPythonProject } =
        useProjectStore.getState()
      const environment = python ? await creationPython.current!.prepare(python) : null
      if (!python)
        await javaScriptAuthorization.current?.(
          opts && 'templateId' in opts ? 'pro' : 'classic',
          scope.signal,
        )
      if (!current()) return false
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
      if (!current()) return false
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
      if (!current()) return false
      // Turtle / Pygame Zero: o editor do Python instala ao abrir (precisa do ambiente).
      if (python?.startingExtensionId)
        requestPythonStartingExtension(created.id, python.startingExtensionId)
      setModalOpen(false)
      onOpenProject(created.id)
      return true
    } catch (error) {
      // Uma conclusão da tela anterior não apresenta erro nem fecha a janela da atual.
      if (current()) throw error
      return false
    }
  }

  /**
   * Um jogo pronto da Cena Viva vira um jogo novo da criança. Os mesmos portões do começo da Cena
   * Viva: a oferta, o JavaScript liberado pelo host (`authorizeJavaScript`) e os blocos do
   * repertório (`grantedBlockIds`).
   */
  const handleCreateFromModel = async (jogo: JogoPronto, name: string): Promise<boolean> => {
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
      if (!current()) return false
      const granted = creationPresentation.current.grantedBlockIds
      if (
        granted !== undefined &&
        unavailableJavaScriptStarterBlocksFromIR(jogo.ir, granted).length > 0
      )
        throw new StudioCreationRefusedError(
          'Este ponto de partida usa blocos que você ainda não conquistou.',
        )
      await javaScriptAuthorization.current?.('classic', scope.signal)
      if (!current()) return false
      const { nomeLivre } = await import('./galeria/nomes')
      const project = buildProjectFromIR(nomeLivre(name, takenNamesRef.current), jogo.ir)
      await persistProject(project, {}, scope)
      if (!current()) return false
      onOpenProject(project.id)
      return true
    } catch (error) {
      if (current()) throw error
      return false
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

  // O filtro de linguagem só aparece quando faz sentido: jogos nas duas, ou o Python liberado.
  const duasLinguagens =
    pythonCreation !== undefined ||
    (projects?.some((p) => p.programmingLanguage === 'python') === true &&
      projects.some((p) => p.programmingLanguage === 'javascript'))
  const abrirNovoProjeto = () => setModalOpen(true)
  const exemplos = showExamples ? (
    <Suspense
      fallback={
        <p role="status" className="kz-apoio">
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
            ? { ...pythonCreation, authorizeExample: pythonCreation.authorizeExample }
            : undefined
        }
        pythonDiscovery={pythonDiscovery}
      />
    </Suspense>
  ) : undefined

  return (
    <StudioThemeProvider value={theme}>
      <div
        data-sz-theme={theme}
        className="flex h-full flex-col bg-sz-bg text-sz-fg"
        style={{ fontFamily: 'var(--font-family-sans)' }}
      >
        {/* Nada de `<main>`: a lista mora dentro do `<main>` do host. */}
        <div className="min-h-0 flex-1 overflow-auto">
          <Suspense
            fallback={
              <p role="status" className="sr-only">
                Abrindo os seus jogos
              </p>
            }
          >
            <GaleriaDeJogos
              faixa={faixa}
              jogos={projects}
              falhou={loadFailed}
              aoTentar={() => void reload().catch(() => {})}
              aoAbrir={onOpenProject}
              aoMudar={refreshProject}
              nomesEmUso={takenNames}
              marcas={marks}
              tirados={storedProjects?.filter((project) => marks.hidden.has(project.id)) ?? []}
              origens={sections ?? []}
              criar={{
                cenaViva: cenaVivaOffered,
                grantedBlockIds,
                motores: exploradorEngines,
                outros: (explorador ? hasMoreWays : otherGamesOffered) ? abrirNovoProjeto : null,
                naCena: (palco, name) => handleCreate(name, { kind: 'cena-viva', palco }),
                noMotor: (id, name) => handleCreate(name, { kind: 'classic', extensionIds: [id] }),
                deUmPronto: handleCreateFromModel,
              }}
              aoCriarProjeto={abrirNovoProjeto}
              // A pergunta sai DENTRO do toque (o iOS recusa a primeira fala fora de um gesto).
              aoPerguntarOnde={
                faixa === 'faisca' ? () => perguntarOnde(otherGamesOffered) : undefined
              }
              quemPode={{
                javascriptAvailable,
                authorizeJavaScript,
                authorizePython: authorizePythonImport,
                allowedExtensions,
              }}
              duasLinguagens={duasLinguagens}
              apoios={
                <>
                  <Suspense fallback={null}>
                    <Apoios so="apoios" />
                  </Suspense>
                  {themeProp === undefined ? <ThemeToggle className="sz-tool-icon-btn" /> : null}
                </>
              }
              exemplos={exemplos}
            />
          </Suspense>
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
              onCreate={async (name, opts) => void (await handleCreate(name, opts))}
              professionalAvailable={professional}
              javascriptAvailable={javascriptAvailable}
              pythonEnvironments={pythonCreation?.environments}
              pythonDiscovery={pythonDiscovery}
              templates={templates}
              existingNames={existingNames}
              javascriptStartingExtensions={(extensionPresentation
                ? JAVASCRIPT_CREATION_ENGINES
                : previewWorld3D && allowedExtensions?.includes('world-3d')
                  ? PREVIEW_ENGINES
                  : JS_STARTING_EXTENSIONS
              ).filter((id) => !allowedExtensions || allowedExtensions.includes(id))}
              defaultStartingExtensions={initialExtensions}
              extensionPresentation={extensionPresentation}
            />
          </Suspense>
        ) : null}
      </div>
    </StudioThemeProvider>
  )
}
