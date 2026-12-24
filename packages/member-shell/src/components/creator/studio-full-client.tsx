'use client'

import type { AiCreditsView } from '@sistemazero/core/ai-credits'
import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import { useFreeStudioOptions } from '@sistemazero/member-shell/components/studio/use-free-options'
// O CSS do Estúdio (tokens + @theme que GERA as utilitárias sz-*) é carregado pelo
// `@import` em `app/globals.css`, DENTRO do pipeline Tailwind — um JS-import aqui só
// traz os tokens, NÃO registra as cores p/ gerar as utilitárias (sem isso os modais e
// menus do editor saem sem fundo/cor). Ver o comentário no globals.css.
import { requestPersistentStorage } from '@sistemazero/member-shell/lib/persistent-storage'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import type { StudioTier } from '@sistemazero/member-shell/lib/studio-tier'
import { useIsDesktop } from '@sistemazero/member-shell/lib/use-is-desktop'
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { enderecoDoPro } from '../../lib/arquipelago-pro-mensagem'
import { concluirStudio } from '../../lib/arquipelago-studio'
import {
  creationSourceFromServer,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import type { CreationsCloud } from '../../lib/creations-cloud'
import { createStoredSyncedMarks } from '../../lib/creations-sync'
import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import type { EmbeddedCreationControl } from '../../lib/embedded-creation-control'
import type { HostEditorFrameData } from '../../lib/host-chrome'
import { moldaHiddenModels } from '../../lib/molda-hidden-models'
import { createMultiplayerOnlineAdapter, kidsInvitationLink } from '../../lib/multiplayer-online'
import { loadPensaIdeaStory, pensaIdeaBoardPath, resolvePensaIdeaBoard } from '../../lib/pensa-idea'
import { editorExitPath, linkStudioMission } from '../../lib/pensa-mission-link'
import {
  clearPensaRestore,
  isPensaRestorePending,
  PensaOpenRefused,
  pensaRestoreRevision,
  reconcilePensaOpen,
} from '../../lib/pensa-restore-pending'
import {
  assertPensaJavaScriptProject,
  PensaProjectLanguageRefused,
  pensaPlanIdFromStudioProjectId,
  pensaStudioProjectId,
} from '../../lib/pensa-studio-link'
import { pintaHiddenDrawings } from '../../lib/pinta-hidden-drawings'
import { resumeExistingCreation } from '../../lib/resume-creation'
import { createStudioCloudSync, guardStudioUpload } from '../../lib/studio-cloud'
import { createStudioCloudTransport } from '../../lib/studio-cloud-transport'
import { watchStudioGallery } from '../../lib/studio-gallery-refresh'
import { createStudioGameMarks } from '../../lib/studio-game-marks'
import { authorizeJavaScriptCreation } from '../../lib/studio-javascript-creation'
import { studioPresentationForTier } from '../../lib/studio-presentation'
import { ArquipelagoProFrame } from '../arquipelago-pro-frame'
import { NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { EMBEDDED_STUDIO_FRAME, EmbeddedAppLoadingBody } from './embedded-app-loading'
import { ExploradorHostDaFerramenta } from './explorador-host'
import { PensaMissionBlocked } from './pensa-mission-blocked'
import { StudioFullEditor } from './studio-full-editor'
import * as studioGallery from './studio-gallery'
import { VozDoZappyNoEstudio } from './studio-zappy-voice'
import { useCreatorPresentationState } from './use-creator-presentation-state'
import { HostChromeAnnouncer, useHostChrome } from './use-host-chrome'
import {
  canOpenPensaMission,
  usePensaMissionHandoff,
  usePensaMissionOutline,
} from './use-pensa-mission-session'
import { usePensaTeamLibrary } from './use-pensa-team-library'
import { useStudioCreationLibraries } from './use-studio-creation-libraries'
import { useStudioShare } from './use-studio-share'
import { useStudioTaskSession } from './use-studio-task-session'
import { useKidsStudioTutor } from './use-studio-tutor'
import { renderZappyPlatformListen } from './zappy-platform-listen'

// O package do Estúdio é pesado (Monaco/Blockly/IndexedDB) e NÃO roda no SSR — por
// isso carregamos a galeria DENTRO de um effect (igual ao public-player) e o
// server renderiza só o placeholder. `mod` guarda os exports carregados.
type StudioModule = typeof studioGallery
type View =
  | { name: 'list' }
  | { name: 'editor' | 'pro'; projectId: string }
  | { name: 'pro-denied' }

/**
 * Estúdio Completo embarcado na comunidade kids (produto vendável). Hospeda a navegação
 * lista ⇄ editor (o package não tem router — quem roteia é o host; aqui é estado local)
 * com persistência LOCAL (IndexedDB do navegador, a experiência do playground). Recursos
 * CLÁSSICOS: o `<StudioEditor>` já vem com terminal/IA/profissional OFF por default —
 * por isso NÃO passamos `features` (sem WebContainer = sem necessidade de COOP/COEP). O
 * botão "Compartilhar" publica no Mural via o caminho standalone (sem aula).
 */
export function StudioFullClient({
  viewerId,
  audience = 'kids',
  frame = null,
  hostBack = true,
  creationSource,
  challenge = null,
  tier,
  showExamples = false,
  multiplayerLab = false,
  multiplayerRooms,
  exampleFilesBaseUrl,
  showPythonCreation = false,
  zappyEnabled = false,
  aiChatOff = false,
  aiCredits = null,
  taskId = null,
  initialProjectId = null,
  ideaBoardId: linkedBoardId = null,
  pintaOwned = false,
  moldaOwned = false,
  narrationEnabled = false,
  voiceInputEnabled = false,
  recordedSpeechAllowed = false,
  onCompletionControlChange,
  embeddedInArquipelago = false,
  preferencesReadOnly = false,
}: {
  viewerId: string | null
  /** Virada, lote V6: onde as criações moram, pela leitura de acesso da página (o servidor decide). */
  creationSource?: ServerCreationSource
  audience?: 'adult' | 'kids'
  /** A moldura do Família (`familia/src/lib/criar.ts`); só a página adulta manda. */
  frame?: HostEditorFrameData | null
  /** `false` quando o host já mostra a seta de voltar por cima (o cabeçalho do Família). */
  hostBack?: boolean
  /**
   * DESAFIO do mês (game jam) — presente SÓ quando a criança possui Clube +
   * Estúdio (a página checa as refs): liga o checkbox "Participar do Desafio"
   * no Compartilhar. O gate REAL da tag é o do hub no publish.
   */
  challenge?: { key: string; title: string } | null
  /** Modos pelas capacidades canônicas e blocos pelos CURSOS concluídos. */
  tier: StudioTier
  /**
   * Mostrar os EXEMPLOS prontos — a vitrine "Que jogo você quer criar?" na lista
   * E os "Exemplos clássicos" no painel de Extensões. Ligado SÓ p/ a equipe
   * interna enquanto o catálogo é validado (a página deriva de `session.role`);
   * o cliente segue sem exemplos. Default `false`.
   */
  showExamples?: boolean
  /** Laboratório do Multiplayer, só para a equipe interna (a página deriva de `session.role`). */
  multiplayerLab?: boolean
  /**
   * MP-45: `'child'` liga a aba "Jogar junto" da criança (a página do Kids decide no servidor: o
   * Multiplayer aberto para as famílias e a chave "Abrir salas com os jogos que criou").
   */
  multiplayerRooms?: 'child'
  /**
   * Onde a galeria busca os arquivos dos exemplos GRANDES (o jogo E), do mesmo domínio
   * (`studioExampleFilesBase()` do servidor). Sem ele, esses cards não aparecem.
   */
  exampleFilesBaseUrl?: string
  /** Oferta de criação Python decidida pelo host; a autorização permanece no servidor. */
  showPythonCreation?: boolean
  /** Capacidade de oferta derivada no servidor; o BFF mantém o gate autoritativo. */
  zappyEnabled?: boolean
  /** Os pais desligaram a conversa com o Zappy (Kids): sem a descrição com ajuda dele. */
  aiChatOff?: boolean
  /** Saldo lido no Server Component. Nulo = não sei → o medidor não aparece. */
  aiCredits?: AiCreditsView | null
  /** Cartão de Criação aberto por `/estudio?missao=<id>`. */
  taskId?: string | null
  /** Resume an existing item from the creator hub; never creates a replacement. */
  initialProjectId?: string | null
  /**
   * O quadro do Pensa Faísca de onde veio o projeto (`?ideia=`, "Fazer no Estúdio"). Só vale com o
   * `initialProjectId` daquele quadro: o editor mostra a faixa "Minha ideia" relida do quadro.
   */
  ideaBoardId?: string | null
  /**
   * Posse do PINTA (a página checa `refs=pinta,estudio-completo` numa ida) —
   * liga o "Trazer do Pinta" na aba "Imagens". Produtos vendidos à parte:
   * sem posse, o adapter nem é criado e o Estúdio esconde o botão.
   */
  pintaOwned?: boolean
  /**
   * Posse do MOLDA (a mesma ida `refs=estudio-completo,pinta,molda`) — liga o "Trazer
   * do Molda" na aba "Modelos 3D" (modelos .glb, texturas .png, céus .hdr). Sem
   * posse, o adapter nem é criado e o Estúdio esconde o botão.
   */
  moldaOwned?: boolean
  narrationEnabled?: boolean
  voiceInputEnabled?: boolean
  /**
   * O gravador das falas da Cena Viva: a chave "Falas gravadas" dos pais, decidida pela página no
   * servidor (só o Kids passa). Desligado (o padrão), o gravador não aparece.
   */
  recordedSpeechAllowed?: boolean
  onCompletionControlChange?: (control: EmbeddedCreationControl | null) => void
  embeddedInArquipelago?: boolean
  /** Sessão de suporte em leitura: conserva a escolha, sem oferecer gravação. */
  preferencesReadOnly?: boolean
}) {
  const localNamespace = creatorStorageNamespace(viewerId, audience)
  // As marcas dos jogos (18/12/2026): o "Tirar daqui" esconde por 30 dias e o nome novo do
  // responsável é aplicado aqui. Só o perfil da criança no Kids (o adulto não tem marcas).
  const studioGameMarks = useMemo(
    () => (audience === 'kids' && viewerId ? createStudioGameMarks({ viewerId }) : undefined),
    [audience, viewerId],
  )
  const router = useRouter()
  const curatedPresentation = tier.presentationPolicy?.catalog === 'earned'
  const {
    presentation: pedagogicalPresentation,
    controls: presentationControls,
    preference: presentationPreference,
    band: creatorBand,
  } = useCreatorPresentationState({
    tool: 'studio',
    viewerId: curatedPresentation ? viewerId : null,
    band: tier.presentationPolicy?.band ?? (audience === 'adult' ? 'realizador' : null),
    readOnly: preferencesReadOnly,
  })
  const extensionPresentation = useMemo(
    () => studioPresentationForTier(tier, presentationPreference.preference),
    [tier, presentationPreference.preference],
  )
  const [mod, setMod] = useState<StudioModule | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [view, setView] = useState<View>({ name: 'list' })
  const viewRef = useRef(view)
  const editorControl = useRef<{ flush(): Promise<{ id: string; snapshot: unknown }> } | null>(null)
  useLayoutEffect(() => {
    viewRef.current = view
  }, [view])
  const registerCompletionControl = useCallback(
    (control: { flush(): Promise<{ id: string; snapshot: unknown }> } | null) => {
      editorControl.current = control
    },
    [],
  )
  const pythonCreationVisible = !taskId && showPythonCreation
  const freeOptions = useFreeStudioOptions(viewerId, pythonCreationVisible, audience)
  const [openingProject, setOpeningProject] = useState<'loading' | 'error' | null>(
    initialProjectId && !taskId ? 'loading' : null,
  )
  // A frase que explica por que o jogo não abriu, quando há uma melhor que o recado genérico
  // (ex.: "Feche o jogo em outras abas"). `null` = o recado de sempre.
  const [openingError, setOpeningError] = useState<string | null>(null)
  /** O jogo aberto por `?projeto=` é de um plano do Pensa: a saída do erro volta ao plano. */
  const openingPlanId = initialProjectId ? pensaPlanIdFromStudioProjectId(initialProjectId) : null
  // "Guardado na sua conta": a fila da nuvem por perfil (o selo lê daqui) JUNTO do
  // desligar do espelho DELA — o par vive num estado só, para o cleanup de uma fila
  // nunca desligar o espelho da fila seguinte (era o que um ref compartilhado fazia).
  const [cloudSync, setCloudSync] = useState<{
    cloud: CreationsCloud
    detach: () => void
    cancelPull: () => void
    /** A descida (single-flight): de novo ao voltar à lista, para o que ficou de fora entrar. */
    pullMissing: () => Promise<void>
    /** Baixa E restaura um projeto (marca de sincronia avançada só depois de gravar). */
    restoreProject: (id: string) => Promise<boolean>
    downloadProject: ReturnType<typeof createStudioCloudSync>['downloadProject']
  } | null>(null)
  useEffect(() => {
    if (!onCompletionControlChange) return
    onCompletionControlChange({
      async concluir() {
        const before = viewRef.current
        if (before.name === 'list') return null
        if (before.name === 'pro-denied') throw new Error('O modo Pro não está disponível')
        const editor = editorControl.current
        if (!editor || !cloudSync) throw new Error('O Estúdio ainda não está pronto')
        const id = await concluirStudio(editor, {
          confirm: (id, options) => cloudSync.cloud.confirm(id, options),
          downloadProject: (id) => cloudSync.downloadProject(id),
        })
        const after = viewRef.current
        if (
          (after.name !== 'editor' && after.name !== 'pro') ||
          after.projectId !== before.projectId ||
          editorControl.current !== editor ||
          id !== before.projectId
        )
          throw new Error('O projeto aberto mudou durante o salvamento')
        return id
      },
    })
    return () => onCompletionControlChange(null)
  }, [cloudSync, onCompletionControlChange])
  // A DESCIDA está em andamento (a lista já está na tela; o selo avisa "buscando…").
  const [syncing, setSyncing] = useState(false)
  const pullCancellationRef = useRef<{
    viewerId: string
    cancelPull: () => void
  } | null>(null)
  const cloud = cloudSync?.cloud ?? null
  const editingId = view.name === 'editor' ? view.projectId : null
  useEffect(() => {
    if (!cloud?.supported || !editingId) return
    return guardStudioUpload(cloud, editingId, window)
  }, [cloud, editingId])

  useEffect(() => {
    if (!cloudSync?.cloud.supported || view.name !== 'list' || taskId || initialProjectId) return
    return watchStudioGallery(cloudSync.pullMissing)
  }, [cloudSync, view.name, taskId, initialProjectId])
  /** Reconcile the authoritative saved revision before opening a restored game. */
  const preparePensaOpen = useCallback(
    async (projectId: string): Promise<void> => {
      if (!viewerId) return
      const marks = createStoredSyncedMarks(`sz:creations-synced:studio:${localNamespace}`)
      await reconcilePensaOpen({
        restoreRevision: pensaRestoreRevision(viewerId, projectId),
        syncedRevision: () => marks.revision(projectId),
        clear: () => clearPensaRestore(viewerId, projectId),
        pull: cloudSync ? () => cloudSync.pullMissing() : null,
        peek: cloudSync ? () => cloudSync.cloud.peek(projectId) : null,
      })
    },
    [cloudSync, viewerId, localNamespace],
  )
  const precisaPrepararAbertura = useCallback(
    (projectId: string): boolean => {
      if (!viewerId) return false
      const restoreRevision = pensaRestoreRevision(viewerId, projectId)
      if (restoreRevision === null) return false
      const marks = createStoredSyncedMarks(`sz:creations-synced:studio:${localNamespace}`)
      return isPensaRestorePending(restoreRevision, marks.revision(projectId))
    },
    [viewerId, localNamespace],
  )
  useEffect(() => {
    if (!mod || !initialProjectId || taskId) return
    let active = true
    setOpeningProject('loading')
    setOpeningError(null)
    const persistence = mod.createLocalPersistenceAdapter({ namespace: localNamespace })
    void resumeExistingCreation(
      initialProjectId,
      (id) => persistence.load(id),
      cloudSync?.restoreProject ?? null,
      () => preparePensaOpen(initialProjectId),
    )
      .then((project) => {
        if (!active) return
        if (!project) {
          // O jogo de um plano do Pensa que ainda não começou no Estúdio (a criança foi testar
          // antes da primeira missão): dizer onde ele nasce, em vez de "outro aparelho".
          if (pensaPlanIdFromStudioProjectId(initialProjectId))
            setOpeningError(
              'Seu jogo ainda não começou no Estúdio. Volte ao plano e abra a missão do Estúdio para começar.',
            )
          setOpeningProject('error')
          return
        }
        assertPensaJavaScriptProject(project)
        setView({ name: 'editor', projectId: initialProjectId })
        setOpeningProject(null)
      })
      .catch((error: unknown) => {
        if (!active) return
        setOpeningError(
          error instanceof PensaOpenRefused || error instanceof PensaProjectLanguageRefused
            ? error.message
            : null,
        )
        setOpeningProject('error')
      })
    return () => {
      active = false
    }
  }, [mod, initialProjectId, taskId, cloudSync, preparePensaOpen, localNamespace])
  const [taskError, setTaskError] = useState<string | null>(null)
  const [missingTaskProject, setMissingTaskProject] = useState<{
    projectId: string
    projectName: string
  } | null>(null)
  const openedTaskKeyRef = useRef<string | null>(null)
  // "Tentar de novo" depois de uma abertura recusada: o efeito da abertura só roda de novo quando
  // algo muda, e reler o guia com o MESMO progresso não mudava nada (a tela caía na lista).
  const [openAttempt, setOpenAttempt] = useState(0)
  // O Estúdio SEGUE a plataforma (hoje só claro) — sem toggle próprio e sem
  // destoar do app ao redor. `resolvedTheme` é undefined no 1º render → cai em claro.
  // ⚠️ O tema escuro não existe nesta plataforma desde 11/09/2026: este valor era uma
  // CONSTANTE calculada por um hook. Trocar por literal é apagar código morto, não mudar
  // comportamento. Se o eixo claro/escuro voltar, ele volta com atributo e hook próprios.
  const studioTheme: 'light' | 'dark' = 'light'
  // Só a Lenda/admin (tier.pro) E no desktop pode criar projetos PRO (modo Código):
  // o WebContainer não roda no celular/tablet, então nem oferecemos a escolha lá. É
  // um PRÉ-FILTRO; o gate real é a capacidade (`canRunProMode`) na rota /estudio/pro.
  const isDesktop = useIsDesktop()
  const proAvailable = tier.pro && isDesktop
  const openEmbeddedPro = useCallback(
    (project: { id: string }) => {
      setView(proAvailable ? { name: 'pro', projectId: project.id } : { name: 'pro-denied' })
    },
    [proAvailable],
  )
  const {
    data: taskHandoff,
    status: taskHandoffStatus,
    error: taskHandoffError,
    retry: retryTaskHandoff,
    update: updateTaskProgress,
  } = usePensaMissionHandoff(taskId, 'studio', viewerId)

  const source = creationSourceFromServer(creationSource)
  const loadStudio = useCallback(
    async (isCurrent?: () => boolean) => {
      setMod(null)
      setLoadError(false)
      // Os projetos da criança vivem no IndexedDB: pede persistência p/ o navegador não
      // despejá-los (Safari ~7 dias sem visita; pressão de disco). Best-effort, 1×/sessão.
      requestPersistentStorage()
      try {
        // A galeria chega junto com esta rota autorizada, sem esperar pela hidratação
        // para iniciar outra rodada de downloads. O editor continua sob demanda.
        // Deixe a limpeza de uma montagem cancelada ocorrer antes de ligar o espelho.
        const m = await Promise.resolve(studioGallery)
        if (isCurrent && !isCurrent()) return
        // Isola o armazenamento LOCAL por PERFIL (kids): irmãos no mesmo navegador NÃO compartilham
        // a lista de projetos. ANTES de renderizar a ProjectList. Vazio (sem sessão) = store padrão.
        m.setStudioStorageNamespace(localNamespace)
        // "Guardado na sua conta" (só com PERFIL — sem sessão de perfil não há dono na nuvem):
        // liga o espelho (toda gravação local sobe) e dispara a DESCIDA em SEGUNDO PLANO. A
        // lista aparece já com o que há neste aparelho (décimos de segundo) e os jogos de outro
        // computador vão entrando conforme descem — cada restauro passa por `persistProject`,
        // que avisa `PROJECT_CHANGED_EVENT`, e a lista relê só aquele card. (Antes a lista
        // esperava a descida inteira: até ~10 s de "Carregando…" com tudo já no IndexedDB.)
        // Se a criança abrir um jogo durante a descida, o restauro DELE é recusado pela guarda
        // de projeto aberto e a subida seguinte cai em `onStale` (cópia "(de outro aparelho)").
        if (viewerId) {
          // O projeto INTEIRO sobe a cada folga (vários MB comprimidos): a folga é maior
          // que a do Pinta. `viewerId` vai em toda chamada (`x-sz-viewer`): o BFF recusa se
          // a sessão já trocou de perfil. A fila anterior é desligada pelo cleanup do
          // efeito `[cloudSync]` (nunca aqui dentro nem num updater).
          const nextCloud = createStudioCloudTransport({
            viewerId,
            idleMs: 10_000,
            source,
          })
          const sync = createStudioCloudSync({
            studio: m,
            cloud: nextCloud,
            viewerId,
            localNamespace,
          })
          const detach = sync.attach()
          pullCancellationRef.current = { viewerId, cancelPull: sync.cancelPull }
          setCloudSync({
            cloud: nextCloud,
            detach,
            cancelPull: sync.cancelPull,
            pullMissing: sync.pullMissing,
            restoreProject: sync.restoreProject,
            downloadProject: sync.downloadProject,
          })
          setSyncing(true)
          void sync
            .pullMissing()
            .catch(() => {
              // Sem nuvem agora: fica com o que há neste aparelho.
            })
            .finally(() => {
              if (!isCurrent || isCurrent()) setSyncing(false)
            })
        } else {
          setCloudSync(null)
          setSyncing(false)
        }
        setMod(m)
      } catch {
        if (isCurrent && !isCurrent()) return
        setLoadError(true)
      }
    },
    [viewerId, localNamespace, source],
  )

  useEffect(() => {
    let active = true
    void loadStudio(() => active)
    return () => {
      active = false
      if (viewerId && pullCancellationRef.current?.viewerId === viewerId) {
        pullCancellationRef.current.cancelPull()
      }
    }
  }, [loadStudio, viewerId])

  // Ao sair da página (ou trocar de fila): o espelho DESTA fila desliga, o que estiver
  // pendente sobe INTEIRO e só então a fila fecha (`dispose()` antes do fim do `flush`
  // deixava só um item subir). Se o pacote já foi trocado por outra fila, o `attach`
  // dela veio depois e vence (o espelho é global no pacote).
  useEffect(() => {
    if (!cloudSync) return
    const { cloud: current, detach, cancelPull } = cloudSync
    return () => {
      cancelPull()
      if (pullCancellationRef.current?.cancelPull === cancelPull) {
        pullCancellationRef.current = null
      }
      detach()
      // Com teto (sem internet a fila espera o backoff): o que ficar sobe na próxima carga.
      void current.flush({ timeoutMs: 5000 }).finally(() => current.dispose())
    }
  }, [cloudSync])

  const handoffTaskId = taskHandoff?.mission.id ?? null
  const handoffProjectId = taskHandoff?.project.id ?? null
  const handoffProjectName = taskHandoff?.project.name ?? null
  const handoffOwned = taskHandoff ? canOpenPensaMission(taskHandoff) : false
  const handoffStatus = taskHandoff?.progress.status ?? null
  const openingHandoffRef = useRef(taskHandoff)
  openingHandoffRef.current = taskHandoff
  const handoffOutputProjectId =
    taskHandoff?.gameCreation?.creationId ??
    taskHandoff?.progress.deliveries.find((delivery) => delivery.creation.tool === 'studio')
      ?.creation.creationId ??
    null

  // O backup e o vínculo vivem no host do Estúdio. O id é determinístico e a
  // chave inclui viewer + projeto Pensa para irmãos/dispositivos não colidirem.
  useEffect(() => {
    if (
      !mod ||
      !handoffOwned ||
      !handoffTaskId ||
      !handoffProjectId ||
      handoffProjectName == null
    ) {
      if (!handoffTaskId) openedTaskKeyRef.current = null
      return
    }
    const openKey = `${handoffTaskId}:${handoffProjectId}:${openAttempt}`
    if (openedTaskKeyRef.current === openKey) return
    openedTaskKeyRef.current = openKey
    let active = true
    let finished = false
    void (async () => {
      const deterministicId = pensaStudioProjectId(handoffProjectId)
      const projectId = deterministicId
      const persistence = mod.createLocalPersistenceAdapter({ namespace: localNamespace })
      // Reconcile a pending restore before loading the existing project.
      await preparePensaOpen(projectId)
      let project = await persistence.load(projectId)
      if (!project && cloudSync) {
        const saved = await cloudSync.cloud.peek(projectId)
        if (saved) {
          await cloudSync.restoreProject(projectId)
          project = await persistence.load(projectId)
          if (!project) {
            if (active) setMissingTaskProject({ projectId, projectName: handoffProjectName })
            return
          }
        }
      }
      if (!project && viewerId && !cloudSync)
        throw new Error('Espere a conta carregar antes de abrir o jogo.')
      if (!project) {
        if (handoffOutputProjectId) {
          if (active) setMissingTaskProject({ projectId, projectName: handoffProjectName })
          return
        }
        project = mod.createEmptyProject(projectId, handoffProjectName)
        await persistence.save(project)
      }
      if (!active) return
      assertPensaJavaScriptProject(project)
      setMissingTaskProject(null)
      if (handoffStatus && handoffStatus !== 'completed') {
        const latest = openingHandoffRef.current
        if (latest?.mission.id === handoffTaskId) {
          if (!viewerId) throw new Error('Abra seu perfil para continuar esta missão.')
          const linked = await linkStudioMission({ fetch, handoff: latest, viewerId })
          if (active) updateTaskProgress(linked)
        }
      }
      if (active) {
        finished = true
        setView({ name: 'editor', projectId })
      }
    })().catch((error: unknown) => {
      if (!active) return
      openedTaskKeyRef.current = null
      if (active)
        setTaskError(
          error instanceof PensaOpenRefused || error instanceof PensaProjectLanguageRefused
            ? error.message
            : 'Não consegui abrir o jogo desta missão.',
        )
    })
    return () => {
      active = false
      if (!finished && openedTaskKeyRef.current === openKey) openedTaskKeyRef.current = null
    }
  }, [
    mod,
    handoffOwned,
    handoffTaskId,
    handoffProjectId,
    handoffProjectName,
    handoffStatus,
    handoffOutputProjectId,
    cloudSync,
    openAttempt,
    preparePensaOpen,
    updateTaskProgress,
    viewerId,
    localNamespace,
  ])

  // Os jogos dos planos do Pensa (`pensa-<32 hex>`) numa faixa própria da galeria (15/10/2026):
  // no meio dos jogos livres eles pareciam um projeto qualquer, sem dizer de onde vieram nem que
  // as missões seguem pelo plano.
  const projectSections = useMemo(
    () => [
      {
        key: 'pensa',
        title: 'Jogos dos seus planos',
        description:
          'Cada jogo aqui nasceu de um plano do Pensa. Para seguir as missões, abra pelo plano.',
        includes: (project: { id: string }) => pensaPlanIdFromStudioProjectId(project.id) !== null,
        action: {
          label: 'Abrir meus planos',
          href: '/pensa',
          onNavigate: () => router.push('/pensa'),
        },
      },
    ],
    [router],
  )

  const restoreMissingTaskProject = useCallback(async () => {
    if (!mod || !missingTaskProject) return
    setTaskError(null)
    try {
      const persistence = mod.createLocalPersistenceAdapter({ namespace: localNamespace })
      const restored = await resumeExistingCreation(
        missingTaskProject.projectId,
        (id) => persistence.load(id),
        cloudSync?.restoreProject ?? null,
        () => preparePensaOpen(missingTaskProject.projectId),
      )
      if (!restored) throw new Error('Saved game is not available')
      setMissingTaskProject(null)
      setView({ name: 'editor', projectId: restored.id })
    } catch {
      setTaskError(
        'N\u00e3o consegui buscar o jogo guardado na conta. Confira a conex\u00e3o e tente novamente.',
      )
    }
  }, [cloudSync, missingTaskProject, mod, preparePensaOpen, localNamespace])

  const navigateTask = useCallback((path: string) => router.push(path), [router])
  const taskOutline = usePensaMissionOutline(taskHandoff, viewerId)
  const taskSession = useStudioTaskSession({
    handoff: taskHandoff,
    projectId: view.name === 'editor' ? view.projectId : null,
    viewerId,
    cloud,
    retry: retryTaskHandoff,
    update: updateTaskProgress,
    navigate: navigateTask,
    narrationEnabled,
    outline: taskOutline,
  })

  // No Kids a descrição com o Zappy vale sem o posto, mas some com a conversa desligada pelos pais.
  // Sala online do laboratório (Etapa 6.4): só junto do laboratório, que só a equipe recebe.
  const multiplayerOnline = useMemo(
    () =>
      multiplayerLab || multiplayerRooms === 'child'
        ? createMultiplayerOnlineAdapter(
            undefined,
            // A criança chama pelo link (`/sala#<código>` deste app); a equipe, pelo código.
            multiplayerRooms === 'child' ? { invitationLink: kidsInvitationLink } : {},
          )
        : undefined,
    [multiplayerLab, multiplayerRooms],
  )
  const share = useStudioShare(
    challenge,
    audience === 'kids' ? !aiChatOff : zappyEnabled,
    audience === 'kids',
  )
  const tutor = useKidsStudioTutor({
    viewerId,
    zappyEnabled,
    aiCredits,
    narrationEnabled,
    voiceInputEnabled,
    taskId: handoffTaskId,
    audience,
  })

  // Os desenhos tirados da galeria do Pinta não aparecem no "Trazer do Pinta" (19/12/2026).
  const hiddenPinta = useMemo(
    () => (audience === 'kids' ? pintaHiddenDrawings(viewerId) : undefined),
    [audience, viewerId],
  )
  const hiddenMolda = useMemo(
    () => (audience === 'kids' ? moldaHiddenModels(viewerId) : undefined),
    [audience, viewerId],
  )
  const { pintaLibrary, moldaLibrary } = useStudioCreationLibraries(
    localNamespace,
    pintaOwned,
    moldaOwned,
    viewerId,
    hiddenPinta,
    hiddenMolda,
    { audience, creationSource },
  )

  // "Trazer da equipe": só no jogo de um plano do Pensa em equipe, para quem programa, e só
  // quando já há arte entregue (o hook confere no servidor; o editor abre sem esperar).
  const teamLibrary = usePensaTeamLibrary({
    projectId: view.name === 'editor' ? view.projectId : null,
    viewerId,
  })

  const openProject = useCallback(
    async (projectId: string) => {
      // O caminho de sempre abre NA HORA (sem tela de espera): só a restauração pendente espera.
      if (!precisaPrepararAbertura(projectId)) {
        setView({ name: 'editor', projectId })
        return
      }
      setOpeningProject('loading')
      setOpeningError(null)
      try {
        await preparePensaOpen(projectId)
        setView({ name: 'editor', projectId })
        setOpeningProject(null)
      } catch (error) {
        setOpeningError(error instanceof PensaOpenRefused ? error.message : null)
        setOpeningProject('error')
      }
    },
    [precisaPrepararAbertura, preparePensaOpen],
  )
  // "Fazer no Estúdio" (Pensa Faísca): a faixa "Minha ideia" relê o quadro. Quadro que não é uma
  // ideia da Faísca: sem faixa. Falha de rede ou do servidor: a faixa diz "Sua ideia não veio
  // agora" com "Tentar de novo" (canvas "Estados da Faísca, parte 2"); o jogo abre igual.
  const ideaProjectId = !taskId && view.name === 'editor' ? view.projectId : null
  const ideaBoardId = resolvePensaIdeaBoard(
    ideaProjectId,
    ideaProjectId === initialProjectId ? linkedBoardId : null,
    creatorBand === 'faisca',
  )
  const [loadedIdea, setLoadedIdea] = useState<{
    story: PensaFaiscaStory | 'failed'
    boardId: string
    viewerId: string | null
  } | null>(null)
  const [ideaAttempt, setIdeaAttempt] = useState(0)
  const ideaStory =
    loadedIdea && loadedIdea.boardId === ideaBoardId && loadedIdea.viewerId === viewerId
      ? loadedIdea.story
      : null
  useEffect(() => {
    if (!ideaProjectId || !ideaBoardId) return
    void ideaAttempt
    const controller = new AbortController()
    void loadPensaIdeaStory(ideaBoardId, viewerId, controller.signal).then(
      (story) => {
        if (!controller.signal.aborted)
          setLoadedIdea(story ? { story, boardId: ideaBoardId, viewerId } : null)
      },
      () => {
        if (!controller.signal.aborted)
          setLoadedIdea({ story: 'failed', boardId: ideaBoardId, viewerId })
      },
    )
    return () => controller.abort()
  }, [ideaProjectId, ideaBoardId, viewerId, ideaAttempt])
  const pensaIdea = useMemo(
    () =>
      ideaStory && ideaProjectId && ideaBoardId
        ? {
            story: ideaStory === 'failed' ? null : ideaStory,
            ...(ideaStory === 'failed' ? { retry: () => setIdeaAttempt((n) => n + 1) } : {}),
            projectId: ideaProjectId,
            sync: async () => {
              if (cloud?.supported) await cloud.confirm(ideaProjectId, { timeoutMs: 12000 })
            },
            onBack: () => window.location.assign(pensaIdeaBoardPath(ideaBoardId)),
          }
        : undefined,
    [ideaStory, ideaProjectId, ideaBoardId, cloud],
  )
  const backToList = useCallback(() => {
    setView({ name: 'list' })
    // De volta à lista: uma descida de novo (single-flight, barata — a lista da nuvem e a
    // comparação), para o que ficou de fora enquanto um jogo estava ABERTO (a descida nem
    // copia nem restaura um projeto aberto) entrar agora, e não só no próximo F5.
    if (cloudSync) {
      setSyncing(true)
      void cloudSync
        .pullMissing()
        .catch(() => {})
        .finally(() => setSyncing(false))
    }
  }, [cloudSync])
  // Sair do editor: o plano da missão, o plano do jogo aberto pelo "Abrir meu jogo" (antes ia
  // para a galeria) ou a lista (ver `editorExitPath`).
  const exitPath = editorExitPath({
    missionId: taskId ?? null,
    handoffProjectId,
    openingPlanId,
    initialProjectId: initialProjectId ?? null,
    openProjectId: view.name === 'editor' ? view.projectId : null,
  })
  const exitEditor = useCallback(() => {
    if (exitPath) window.location.assign(exitPath)
    else backToList()
  }, [backToList, exitPath])

  // O selo "Guardado na sua conta" fica na Topbar do editor e no cabeçalho da lista.
  // O menu lateral é controlado pela alça do shell Kids (`hostChrome.menu` é null).
  // UM provider cobre as duas raízes (lista e editor).
  const { chrome: hostChrome, announcement } = useHostChrome({ cloud, syncing, frame, hostBack })
  // O "Ouvir" da plataforma (a voz do Zappy) para a galeria do Estúdio da Faísca (18/12/2026). Só o
  // desenho do botão; quem decide o que é texto da criança (voz do aparelho) é a galeria.
  const studioHostChrome = useMemo(
    () => ({ ...hostChrome, syncing, listen: renderZappyPlatformListen }),
    [hostChrome, syncing],
  )
  // A Faísca com um jogo aberto (galeria do Estúdio da Faísca, 18/12/2026): a tela cheia da Faísca,
  // como no Pinta e no Molda (`html[data-faisca-tela-cheia]`, regra no `faisca.css` do Kids). A
  // galeria segue com o menu (e o tablet em pé com a barra de baixo); o jogo aberto ocupa a tela, sem
  // a barra de abas do celular por cima do editor.
  const faiscaJogoAberto =
    tier.presentationPolicy?.band === 'faisca' && (view.name === 'editor' || view.name === 'pro')
  useEffect(() => {
    if (!faiscaJogoAberto) return
    const raiz = document.documentElement
    raiz.setAttribute('data-faisca-tela-cheia', '')
    return () => raiz.removeAttribute('data-faisca-tela-cheia')
  }, [faiscaJogoAberto])

  // O editor PREENCHE o espaço disponível: `flex-1` dentro do <main> do MainContainer
  // (no /estudio o main é `flex flex-col` de largura+altura totais). `min-h-[34rem]`
  // mantém a usabilidade em telas baixas (a página rola se não couber — quem
  // garante isso TAMBÉM no desktop é o `md:min-h-[34rem]` do MainContainer,
  // par deste piso + zero de padding; mexeu num, mexa no outro).
  // ⚠️ A moldura é COMPARTILHADA com o `loading.tsx` da rota (ver
  // `embedded-app-loading.tsx`): sem card, porque o Estúdio é uma SEÇÃO da
  // comunidade, e idêntica à da espera anterior — é o que faz a troca ser
  // invisível em vez de um piscar. Segue BLOCO (não coluna flex): os filhos se
  // dimensionam por `h-full` contando com isso.
  return (
    <div className={EMBEDDED_STUDIO_FRAME}>
      <VozDoZappyNoEstudio />
      {taskHandoffStatus === 'error' ||
      // Missão de outra pessoa: depois de reler o guia, a tela certa é a da missão bloqueada
      // (com "Voltar ao plano"), e não o erro da abertura.
      (taskError && !(taskHandoff && !canOpenPensaMission(taskHandoff))) ? (
        <div className="grid h-full place-items-center p-6 text-center">
          <div className="flex max-w-sm flex-col items-center gap-3">
            <p className="font-semibold">{taskHandoffError ?? taskError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                // Enquanto o guia é relido, tentar de novo começaria uma abertura que a releitura
                // derruba no meio (a criança ficava sem tela e sem erro).
                disabled={taskHandoffStatus === 'loading'}
                onClick={() => {
                  setTaskError(null)
                  openedTaskKeyRef.current = null
                  if (taskHandoffStatus === 'error') retryTaskHandoff()
                  else setOpenAttempt((n) => n + 1)
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-bold text-primary-foreground disabled:opacity-60"
              >
                <RefreshCw className="size-4" /> Tentar de novo
              </button>
              {taskId ? (
                // A frase costuma mandar voltar ao plano ("a missão saiu do plano"): a saída
                // precisa estar aqui, e não só o "Tentar de novo" que repete a mesma recusa.
                <a
                  href={
                    handoffProjectId
                      ? `/pensa?plano=${encodeURIComponent(handoffProjectId)}`
                      : '/pensa'
                  }
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-border px-4 font-bold"
                >
                  Voltar ao plano
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : taskHandoff && !canOpenPensaMission(taskHandoff) ? (
        // A missão é de outra pessoa da equipe (ou a conta não tem o Estúdio): sem guia, sem
        // concluir, e com o caminho de volta ao plano.
        <PensaMissionBlocked
          reason={taskHandoff.availability.message}
          onBackToPlan={() =>
            router.push(`/pensa?plano=${encodeURIComponent(taskHandoff.project.id)}`)
          }
        />
      ) : missingTaskProject ? (
        <div className="grid h-full place-items-center p-6 text-center">
          <div className="flex max-w-md flex-col items-center gap-3">
            <h2 className="font-black text-xl">Este projeto não está neste aparelho</h2>
            <p className="text-muted-foreground">
              Seu plano e seu progresso continuam guardados. Vamos buscar o jogo salvo na sua conta
              para continuar.
            </p>
            <button
              type="button"
              onClick={() => void restoreMissingTaskProject()}
              className="min-h-11 rounded-full bg-primary px-5 font-bold text-primary-foreground"
            >
              Buscar jogo na conta
            </button>
            <button
              type="button"
              onClick={() => window.location.assign('/pensa')}
              className="min-h-11 rounded-full border border-border px-5 font-bold"
            >
              Voltar ao meu plano
            </button>
          </div>
        </div>
      ) : loadError ? (
        <NaoAbriuDaFaixa
          ferramenta="estudio"
          tentarDeNovo={() => void loadStudio()}
          padrao={
            <div className="grid h-full place-items-center p-6 text-center">
              <div className="flex max-w-sm flex-col items-center gap-3">
                <p className="font-semibold">Não consegui carregar o Estúdio.</p>
                <button
                  type="button"
                  onClick={() => void loadStudio()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 font-bold text-primary-foreground"
                >
                  <RefreshCw className="size-4" /> Tentar de novo
                </button>
              </div>
            </div>
          }
        />
      ) : openingProject === 'error' ? (
        <div className="grid h-full place-items-center p-6 text-center">
          <div className="flex max-w-md flex-col gap-3">
            <h2 className="sz-display text-xl">Não conseguimos abrir este jogo</h2>
            <p className="text-sm text-muted-foreground">
              {openingError ??
                'Ele pode estar em outro aparelho ou aguardando conexão. Tente novamente ou procure na sua galeria.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 rounded-full bg-primary px-5 font-bold text-primary-foreground"
            >
              Tentar novamente
            </button>
            {openingPlanId ? (
              <a
                href={`/pensa?plano=${encodeURIComponent(openingPlanId)}`}
                className="inline-flex min-h-11 items-center justify-center font-bold text-primary"
              >
                Voltar ao meu plano
              </a>
            ) : (
              <a
                href="/estudio"
                className="inline-flex min-h-11 items-center justify-center font-bold text-primary"
              >
                Voltar à galeria
              </a>
            )}
          </div>
        </div>
      ) : openingProject === 'loading' ? (
        <EmbeddedAppLoadingBody label="Abrindo seu jogo…" ferramenta="estudio" />
      ) : // Espera do guia da tarefa (deep link do Pensa) e espera do pacote viram
      // UMA só: os dois correm em paralelo, e mostrar dois textos diferentes em
      // sequência fazia `/estudio?missao=` ter uma tela a mais.
      // ⚠️ Com a missão anterior ainda na mão (troca de missão no MESMO editor), a espera da
      // nova NÃO troca o editor pela tela de carregamento: canvas, desfazer e posição ficam
      // (ver `useStudioTaskHandoff`).
      (taskHandoffStatus === 'loading' && !taskHandoff) || mod === null ? (
        <EmbeddedAppLoadingBody label="Carregando o Estúdio…" ferramenta="estudio" />
      ) : (
        // A moldura é BLOCO e a lista/o editor se dimensionam por `h-full`; o Provider
        // não é elemento DOM, então nada entra no fluxo. A região viva do selo fica no
        // host (sr-only, absoluta: também fora do fluxo).
        <CreatorPresentationProvider value={pedagogicalPresentation ?? null}>
          <CreatorPresentationActionsProvider value={presentationControls ?? null}>
            <ExploradorHostDaFerramenta
              viewerId={viewerId}
              enabled={audience === 'kids'}
              voice={voiceInputEnabled}
              context="Estúdio: o nome do meu jogo"
              mural={Boolean(share)}
            >
              <mod.StudioHostChromeProvider value={studioHostChrome}>
                <HostChromeAnnouncer text={announcement} />
                {view.name === 'list' ? (
                  <div className="flex h-full min-h-0 flex-col">
                    {pythonCreationVisible &&
                      (freeOptions.loading || freeOptions.error || freeOptions.unavailable) && (
                        <div
                          role={freeOptions.error ? 'alert' : 'status'}
                          className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm"
                        >
                          {freeOptions.error ??
                            (freeOptions.loading
                              ? 'Consultando ambientes Python…'
                              : 'Python ainda não está disponível para novos projetos.')}
                          {freeOptions.error && (
                            <button
                              type="button"
                              className="min-h-10 rounded px-3 font-semibold underline"
                              onClick={freeOptions.retry}
                            >
                              Tentar novamente
                            </button>
                          )}
                        </div>
                      )}
                    <div className="min-h-0 flex-1">
                      <mod.ProjectList
                        onOpenProject={openProject}
                        theme={studioTheme}
                        professional={proAvailable}
                        javascriptAvailable={
                          tier.allowBlocks === undefined || tier.allowBlocks.length > 0
                        }
                        authorizeJavaScript={authorizeJavaScriptCreation}
                        authorizePythonImport={freeOptions.authorizeImport}
                        pythonCreation={pythonCreationVisible ? freeOptions.creation : undefined}
                        pythonDiscovery={pythonCreationVisible ? freeOptions : undefined}
                        initialExtensions={tier.initialExtensions}
                        // Faísca e Explorador: o "Novo projeto" escolhe o palco da Cena Viva (C7b-a).
                        cenaVivaCreation={tier.cenaViva}
                        cenaVivaOtherGames={tier.cenaVivaOtherGames === true}
                        allowedExtensions={tier.allowedExtensions}
                        extensionPresentation={extensionPresentation}
                        grantedBlockIds={tier.allowBlocks}
                        showExamples={showExamples}
                        exampleFilesBaseUrl={exampleFilesBaseUrl}
                        sections={projectSections}
                        gameMarks={studioGameMarks}
                      />
                    </div>
                  </div>
                ) : view.name === 'pro-denied' ? (
                  <div
                    role="alert"
                    className="grid h-full place-content-center gap-4 p-6 text-center"
                  >
                    <p>O modo Pro não está disponível nesta conta ou neste dispositivo.</p>
                    <button
                      type="button"
                      onClick={() => setView({ name: 'list' })}
                      className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground"
                    >
                      Voltar à galeria
                    </button>
                  </div>
                ) : view.name === 'pro' ? (
                  // O modo Código por cima do jogo abre a rota isolada num quadro (lacunas, 01/11/2026):
                  // a página do jogo fica sem `unsafe-eval`; o quadro reconcilia a nuvem e, ao sair,
                  // sobe o projeto e avisa aqui.
                  <ArquipelagoProFrame
                    src={enderecoDoPro({ projetoId: view.projectId })}
                    titulo="Estúdio Pro"
                    onMensagem={(m) => {
                      if (m.evento === 'saiu') exitEditor()
                    }}
                  />
                ) : (
                  <StudioFullEditor
                    key={JSON.stringify([viewerId, view.projectId])}
                    audience={audience}
                    mod={mod}
                    projectId={view.projectId}
                    viewerId={viewerId}
                    onExit={exitEditor}
                    share={share}
                    tutor={tutor}
                    theme={studioTheme}
                    tier={tier}
                    pedagogicalPresentation={pedagogicalPresentation}
                    creatorBand={creatorBand}
                    presentationControls={presentationControls}
                    extensionPresentation={extensionPresentation}
                    showExamples={showExamples}
                    multiplayerLab={multiplayerLab}
                    multiplayerRooms={multiplayerRooms}
                    multiplayerOnline={multiplayerOnline}
                    recordedSpeechAllowed={recordedSpeechAllowed}
                    professional={proAvailable && tier.canPromoteToPro}
                    taskSession={taskSession}
                    {...(pensaIdea && view.projectId === pensaIdea.projectId ? { pensaIdea } : {})}
                    pintaLibrary={pintaLibrary}
                    moldaLibrary={moldaLibrary}
                    teamLibrary={teamLibrary}
                    onCompletionControlChange={registerCompletionControl}
                    onOpenEmbeddedPro={embeddedInArquipelago ? openEmbeddedPro : undefined}
                    // A versão em blocos de um Pro convertido abre como qualquer projeto da lista.
                    onOpenProject={embeddedInArquipelago ? undefined : openProject}
                  />
                )}
              </mod.StudioHostChromeProvider>
            </ExploradorHostDaFerramenta>
          </CreatorPresentationActionsProvider>
        </CreatorPresentationProvider>
      )}
    </div>
  )
}
