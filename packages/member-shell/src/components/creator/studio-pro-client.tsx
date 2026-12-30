'use client'

import type { AiCreditsView } from '@sistemazero/core/ai-credits'

// O CSS do Estúdio é gerado pelo `@import` no globals.css (pipeline Tailwind) — ver
// o comentário no `studio-full-client.tsx`. Aqui só orquestramos o editor PRO.
import { StudioProEditor } from '@sistemazero/member-shell/components/studio/studio-pro-editor'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { avisarOJogo } from '../../lib/arquipelago-pro-mensagem'
import {
  creationSourceFromServer,
  type ServerCreationSource,
} from '../../lib/canonical-creations-cloud'
import type { CreationsCloud } from '../../lib/creations-cloud'
import { createStoredSyncedMarks } from '../../lib/creations-sync'
import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import { moldaHiddenModels } from '../../lib/molda-hidden-models'
import {
  clearPensaRestore,
  pensaRestoreRevision,
  reconcilePensaOpen,
} from '../../lib/pensa-restore-pending'
import { pintaHiddenDrawings } from '../../lib/pinta-hidden-drawings'
import { createStudioCloudSync } from '../../lib/studio-cloud'
import { createStudioCloudTransport } from '../../lib/studio-cloud-transport'
import { reportStudioError } from '../../lib/studio-error'
import { EMBEDDED_STUDIO_FRAME, EmbeddedAppLoadingBody } from './embedded-app-loading'
import { openCreationInMolda, openDrawingInPinta } from './open-creation-tab'
import { HostChromeAnnouncer, useHostChrome } from './use-host-chrome'
import { useHostMultiplayerOnline } from './use-host-multiplayer-online'
import {
  canOpenPensaMission,
  usePensaMissionHandoff,
  usePensaMissionOutline,
} from './use-pensa-mission-session'
import { usePensaTeamLibrary } from './use-pensa-team-library'
import { useStudioActivity } from './use-studio-activity'
import { useStudioCreationLibraries } from './use-studio-creation-libraries'
import { useStudioShare } from './use-studio-share'
import { useStudioTaskSession } from './use-studio-task-session'
import { useKidsStudioTutor } from './use-studio-tutor'

type StudioModule = typeof import('@sistemazero/studio')

/** Teto da espera pela fila ao sair do editor PRO (a fila segue sozinha; o /estudio completa). */
const EXIT_FLUSH_TIMEOUT_MS = 3000

/**
 * Wrapper KIDS fino da rota `/estudio/pro/[id]` (modo Código / WebContainer): provê
 * a plataforma + a volta p/ a lista ao `<StudioProEditor>` do
 * member-shell (reusável pelo adulto). A rota é a ÚNICA com COOP/COEP (headers
 * escopados no next.config) — por isso o PRO abre aqui, não no `/estudio` clássico.
 *
 * Reconcilia a nuvem antes da leitura local, inclusive em links diretos, e mantém
 * o espelho ligado durante a edição. O selo fica na
 * Topbar do editor; o controle do menu pertence à alça do shell Kids. O Provider vem
 * do MESMO módulo `@sistemazero/studio` que o `StudioProEditor` carrega
 * (mesma instância de contexto no bundle do kids), por isso o módulo é importado aqui
 * ANTES de montar o editor — importá-lo depois trocaria a árvore e remontaria o editor.
 */
export function StudioProClient(props: Parameters<typeof StudioProClientSession>[0]) {
  return (
    <StudioProClientSession
      key={JSON.stringify([props.viewerId, props.audience ?? 'kids', props.projectId])}
      {...props}
    />
  )
}

function StudioProClientSession({
  viewerId,
  audience = 'kids',
  sonoraBand,
  projectId,
  taskId = null,
  zappyEnabled = false,
  aiChatOff = false,
  pintaOwned = false,
  moldaOwned = false,
  challenge = null,
  aiCredits = null,
  narrationEnabled = false,
  voiceInputEnabled = false,
  incorporadoNoArquipelago = false,
  creationSource,
  multiplayerLab = false,
  multiplayerRooms,
}: {
  viewerId: string | null
  audience?: 'adult' | 'kids'
  sonoraBand?: import('@sistemazero/core/age-bands/vocabulary').AgeBand
  /** Virada, lote V6: onde as criações moram, pela leitura de acesso da página (o servidor decide). */
  creationSource?: ServerCreationSource
  projectId: string
  taskId?: string | null
  /** Capacidade de oferta derivada no servidor; o BFF mantém o gate autoritativo. */
  zappyEnabled?: boolean
  /** Os pais desligaram a conversa com o Zappy (Kids): sem a descrição com ajuda dele. */
  aiChatOff?: boolean
  pintaOwned?: boolean
  moldaOwned?: boolean
  challenge?: { key: string; title: string } | null
  aiCredits?: AiCreditsView | null
  narrationEnabled?: boolean
  voiceInputEnabled?: boolean
  /**
   * Aberto num quadro por cima do jogo (`?embed=arquipelago`, lacunas de 01/11/2026): ao sair, o
   * projeto sobe e a rota avisa o jogo, em vez de navegar.
   */
  incorporadoNoArquipelago?: boolean
  /**
   * Laboratório do Multiplayer ("Quatro jogadores" e a sala online), só para a equipe: a página
   * decide no servidor pelo mesmo portão do `/estudio` clássico (MP-44).
   */
  multiplayerLab?: boolean
  /** MP-45: a aba "Jogar junto" da criança, pela mesma chave do Clássico (a página decide). */
  multiplayerRooms?: 'child'
}) {
  // ⚠️ O tema escuro não existe nesta plataforma desde 11/09/2026: este valor era uma
  // CONSTANTE calculada por um hook. Trocar por literal é apagar código morto, não mudar
  // comportamento. Se o eixo claro/escuro voltar, ele volta com atributo e hook próprios.
  const theme: 'light' | 'dark' = 'light'
  const localNamespace = creatorStorageNamespace(viewerId, audience)
  const router = useRouter()
  const handoff = usePensaMissionHandoff(taskId, 'studio', viewerId)
  const boundHandoff =
    handoff.data && canOpenPensaMission(handoff.data) && handoff.data.studioProjectId === projectId
      ? handoff.data
      : null
  const teamLibrary = usePensaTeamLibrary({ projectId, viewerId })
  const [mod, setMod] = useState<StudioModule | null>(null)
  const [cloud, setCloud] = useState<CreationsCloud | null>(null)
  const [preparation, setPreparation] = useState<{
    viewerId: string
    run: () => Promise<void>
  } | null>(null)
  const prepareProject = preparation?.viewerId === viewerId ? preparation.run : undefined
  const [loadIssue, setLoadIssue] = useState<string | null>(null)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [syncing, setSyncing] = useState(false)
  // Os desenhos tirados da galeria do Pinta não aparecem no "Trazer do Pinta" (19/12/2026).
  const hiddenPinta = useMemo(
    () => (audience === 'kids' ? pintaHiddenDrawings(viewerId) : undefined),
    [audience, viewerId],
  )
  const hiddenMolda = useMemo(
    () => (audience === 'kids' ? moldaHiddenModels(viewerId) : undefined),
    [audience, viewerId],
  )
  const { pintaLibrary, moldaLibrary, sonoraLibrary } = useStudioCreationLibraries(
    localNamespace,
    pintaOwned,
    moldaOwned,
    viewerId,
    hiddenPinta,
    hiddenMolda,
    { audience, creationSource, sonoraBand: sonoraBand },
  )
  // Carga COMPLETA (não soft-nav): sair da rota PRO larga o cross-origin isolation
  // (COEP) limpo, evitando que o /estudio clássico herde o COEP do documento isolado.
  // Antes de sair, o que estiver pendente sobe — com TETO: sem internet (a fila espera o
  // backoff) ou com um projeto de vários MB, a criança não pode ficar presa no editor. O
  // `pagehide` da fila também cobre, e o `/estudio` reconcilia e sobe o que ficou.
  const onExit = useCallback(() => {
    const leave = () =>
      incorporadoNoArquipelago && avisarOJogo({ tipo: 'arquipelago-pro', evento: 'saiu' })
        ? undefined
        : window.location.assign(
            boundHandoff
              ? `/pensa?plano=${encodeURIComponent(boundHandoff.project.id)}`
              : '/estudio',
          )
    if (!cloud) return leave()
    if (cloud.getState().status === 'offline') return leave()
    void cloud.flush({ timeoutMs: EXIT_FLUSH_TIMEOUT_MS }).finally(leave)
  }, [cloud, boundHandoff, incorporadoNoArquipelago])
  // "Abrir a versão em blocos" (proposta aprovada em 21/11/2026): a cópia em blocos abre no
  // `/estudio` clássico pelo `?projeto=`, com a mesma carga completa e a mesma subida com teto da
  // saída. Dentro do jogo do Arquipélago não há para onde ir: o item não aparece.
  const openProject = useCallback(
    (id: string) => {
      const go = () => window.location.assign(`/estudio?projeto=${encodeURIComponent(id)}`)
      if (!cloud || cloud.getState().status === 'offline') return go()
      void cloud.flush({ timeoutMs: EXIT_FLUSH_TIMEOUT_MS }).finally(go)
    },
    [cloud],
  )
  const navigateTask = useCallback(
    (path: string) => {
      if (path.startsWith('/estudio/pro/') && path.split('?')[0] === window.location.pathname)
        router.push(path)
      else window.location.assign(path)
    },
    [router],
  )
  const taskOutline = usePensaMissionOutline(boundHandoff, viewerId)
  const taskSession = useStudioTaskSession({
    handoff: boundHandoff,
    projectId,
    viewerId,
    cloud,
    retry: handoff.retry,
    update: handoff.update,
    navigate: navigateTask,
    narrationEnabled,
    outline: taskOutline,
  })
  // No Kids a descrição com o Zappy vale sem o posto, mas some com a conversa desligada pelos pais.
  const share = useStudioShare(
    challenge,
    audience === 'kids' ? !aiChatOff : zappyEnabled,
    audience === 'kids',
  )
  const handleActivity = useStudioActivity(taskSession, false)
  const tutor = useKidsStudioTutor({
    viewerId,
    zappyEnabled,
    aiCredits,
    narrationEnabled,
    voiceInputEnabled,
    taskId: boundHandoff?.mission.id ?? null,
    audience,
  })

  // O módulo do Estúdio: é o mesmo que o editor PRO carrega por dentro (chunk já em
  // cache). Sempre, com ou sem perfil — o Provider do chrome precisa dele.
  // biome-ignore lint/correctness/useExhaustiveDependencies: retry repeats a failed chunk load.
  useEffect(() => {
    let active = true
    setLoadIssue(null)
    void import('@sistemazero/studio')
      .then((m) => {
        if (active) setMod(m)
      })
      .catch(() => {
        if (active)
          setLoadIssue('Não consegui carregar o Estúdio. Confira a conexão e tente novamente.')
      })
    return () => {
      active = false
    }
  }, [loadAttempt])

  // Espelho da nuvem (só com PERFIL). O `setStudioCloudMirror` é global no pacote; o
  // namespace por viewer é definido pelo próprio editor antes de gravar.
  useEffect(() => {
    if (!viewerId || !mod) return
    let active = true
    mod.setStudioStorageNamespace(localNamespace)
    const created = createStudioCloudTransport({
      viewerId,
      idleMs: 10_000,
      source: creationSourceFromServer(creationSource),
    })
    const sync = createStudioCloudSync({
      studio: mod,
      cloud: created,
      viewerId,
      localNamespace,
    })
    const detach = sync.attach()
    setPreparation({
      viewerId,
      run: async () => {
        if (!active) throw new Error('O perfil mudou durante a abertura do projeto.')
        setSyncing(true)
        try {
          await sync.pullMissing()
          if (!active) throw new Error('O perfil mudou durante a abertura do projeto.')
          const marks = createStoredSyncedMarks(`sz:creations-synced:studio:${localNamespace}`)
          await reconcilePensaOpen({
            restoreRevision: pensaRestoreRevision(viewerId, projectId),
            syncedRevision: () => marks.revision(projectId),
            clear: () => {
              if (active) clearPensaRestore(viewerId, projectId)
            },
            pull: () => sync.pullMissing(),
            peek: () => created.peek(projectId),
          })
        } finally {
          if (active) setSyncing(false)
        }
      },
    })
    setCloud(created)
    return () => {
      active = false
      sync.cancelPull()
      detach()
      void created.flush({ timeoutMs: EXIT_FLUSH_TIMEOUT_MS }).finally(() => created.dispose())
      setCloud(null)
      setPreparation(null)
    }
  }, [viewerId, projectId, mod, localNamespace, creationSource])

  const { chrome: hostChrome, announcement } = useHostChrome({ cloud, syncing })
  const multiplayerOnline = useHostMultiplayerOnline(multiplayerLab, multiplayerRooms)

  return (
    // O card daqui era órfão: saiu dos outros três em 08/2026 e ficou. Não era só
    // cosmético — o `estudio/loading.tsx` TAMBÉM cobre `/estudio/pro/[id]`, então
    // a espera vinha sem card e o editor entrava dentro de um.
    // A moldura segue BLOCO (o editor se dimensiona por `h-full`).
    <div className={EMBEDDED_STUDIO_FRAME}>
      {loadIssue ? (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center"
        >
          <p>{loadIssue}</p>
          <button
            type="button"
            className="underline"
            onClick={() => setLoadAttempt((attempt) => attempt + 1)}
          >
            Tentar de novo
          </button>
        </div>
      ) : mod && (!viewerId || prepareProject) ? (
        <mod.StudioHostChromeProvider value={hostChrome}>
          <HostChromeAnnouncer text={announcement} />
          {taskId &&
            (handoff.status === 'error' || (handoff.status === 'success' && !boundHandoff)) && (
              <div role="alert" className="shrink-0 p-2 text-sm">
                {handoff.error ??
                  'Esta missão não está vinculada a este jogo. Seu projeto continua aberto.'}
                <button type="button" className="ml-2 underline" onClick={handoff.retry}>
                  Tentar de novo
                </button>
              </div>
            )}
          <StudioProEditor
            audience={audience}
            freeRuntime
            viewerId={viewerId}
            storageNamespace={localNamespace}
            projectId={projectId}
            theme={theme}
            onExit={onExit}
            onOpenProject={incorporadoNoArquipelago ? undefined : openProject}
            tutor={tutor}
            share={share}
            onChange={handleActivity}
            onError={reportStudioError}
            prepareProject={prepareProject}
            pintaLibrary={pintaLibrary}
            moldaLibrary={moldaLibrary}
            sonoraLibrary={sonoraLibrary}
            teamLibrary={teamLibrary}
            taskSession={taskSession}
            onEditDrawing={pintaLibrary ? openDrawingInPinta : undefined}
            onEditCreation={moldaLibrary ? openCreationInMolda : undefined}
            multiplayerLab={multiplayerLab}
            multiplayerRooms={multiplayerRooms}
            multiplayerOnline={multiplayerOnline}
          />
        </mod.StudioHostChromeProvider>
      ) : (
        <EmbeddedAppLoadingBody label="Carregando o Estúdio…" ferramenta="estudio" />
      )}
    </div>
  )
}
