'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { PensaFaiscaStory } from '@sistemazero/core/pensa/faisca'
import {
  PensaBoardZappyVoice,
  PrivateZappyVoice,
} from '@sistemazero/member-shell/components/private-zappy-voice'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import {
  PensaApiError,
  type PensaHostAdapter,
  PensaStudioOpenError,
  type PensaTransport,
} from '@sistemazero/pensa'
import {
  CreatorPresentationActionsProvider,
  CreatorPresentationProvider,
} from '@sistemazero/ui/creator-presentation'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { creatorStorageNamespace } from '../../lib/creator-storage-namespace'
import type { HostEditorFrameData } from '../../lib/host-chrome'
import { pensaIdeaBoardPath, pensaIdeaStudioPath } from '../../lib/pensa-idea'
import { navigatePensaMission, pensaMissionPath } from '../../lib/pensa-next-mission'
import { createPensaPintaDrawings, importPensaActor } from '../../lib/pensa-pinta-drawings'
import {
  pensaPolishPath,
  rememberPensaSketchOrigin,
  takePensaSketchReturn,
} from '../../lib/pensa-pinta-sketch'
import { notePensaRestoreFromView, sendPensaWithSourcePause } from '../../lib/pensa-restore-pending'
import { pintaHiddenDrawings } from '../../lib/pinta-hidden-drawings'
import { createStudioGameMarks, PENSA_IDEA_MARKS_API } from '../../lib/studio-game-marks'
import { NaoAbriuDaFaixa } from '../estados/estados-da-faixa'
import { ZAPPY_SRC } from '../lesson-ui/mascot'
import { EMBEDDED_APP_FRAME, EmbeddedAppLoadingBody } from './embedded-app-loading'
import { ExploradorHostDaFerramenta } from './explorador-host'
import { useFocusMode } from './focus-mode'
import { useCreatorPresentationState } from './use-creator-presentation-state'
import { useHostChrome } from './use-host-chrome'
import { useStudioCreationLibraries } from './use-studio-creation-libraries'
import { renderZappyPlatformListen } from './zappy-platform-listen'

type PensaModule = typeof import('@sistemazero/pensa')

export function PensaClient({
  audience = 'kids',
  frame = null,
  initialProjectId = null,
  initialHelpMissionId = null,
  viewerId,
  voiceEnabled = false,
  narrationEnabled = false,
  supportReadOnly = false,
  band,
  aiAllowed = false,
  aiOff,
  initialBoardId = null,
  initialPlanner = false,
  studioIdeas = false,
  studioCreationSource,
  pintaDrawings = false,
}: {
  audience?: 'kids' | 'adult'
  /** A moldura do Família (`familia/src/lib/criar.ts`); só a página adulta manda. */
  frame?: HostEditorFrameData | null
  initialProjectId?: string | null
  initialHelpMissionId?: string | null
  viewerId?: string
  voiceEnabled?: boolean
  narrationEnabled?: boolean
  /** Sessão de suporte só leitura já conhecida pela página. Sem ela, o Pensa descobre pela
   * recusa `IMPERSONATION_READONLY` do BFF e liga a mesma faixa de leitura. */
  supportReadOnly?: boolean
  band?: AgeBand | null
  aiAllowed?: boolean
  /** Quem combinou de desligar a conversa com o Zappy, quando foi por isso que ela não vale. */
  aiOff?: 'familia' | 'escola'
  initialBoardId?: string | null
  initialPlanner?: boolean
  /**
   * "Fazer no Estúdio" no quadro da Faísca: a página decide no servidor (Estúdio comprado, na faixa,
   * com a Cena Viva liberada). Sem isso, o botão não aparece.
   */
  studioIdeas?: boolean
  studioCreationSource?: 'canonical_subject'
  /**
   * "Meus desenhos" no quadro da Faísca: a página decide no servidor (o Pinta comprado e na faixa).
   * Sem isso, a seção não aparece na folha de pôr.
   */
  pintaDrawings?: boolean
}) {
  const { presentation, controls: presentationControls } = useCreatorPresentationState({
    viewerId: viewerId ?? null,
    tool: 'pensa',
    band: band ?? (audience === 'adult' ? 'realizador' : null),
    readOnly: supportReadOnly,
  })
  const [planner, setPlanner] = useState(
    initialPlanner || Boolean(initialProjectId) || Boolean(initialHelpMissionId),
  )
  const [module, setModule] = useState<PensaModule | null>(null)
  const [loadError, setLoadError] = useState(false)
  const router = useRouter()
  const { setWorkspaceActive } = useFocusMode()
  const { chrome } = useHostChrome({ cloud: null, frame })
  const load = useCallback(async () => {
    setLoadError(false)
    try {
      setModule(await import('@sistemazero/pensa'))
    } catch {
      setLoadError(true)
    }
  }, [])
  useEffect(() => {
    void load()
  }, [load])
  const transport = useMemo<PensaTransport>(
    () => ({
      async request<T>(
        path: string,
        init?: { method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'; body?: unknown },
      ): Promise<T> {
        // A cópia e a restauração esperam a pausa da fonte das criações (virada, lote V2).
        const response = await sendPensaWithSourcePause(path, init?.method, () =>
          sessionFetch(`/api/pensa${path}`, {
            method: init?.method ?? 'GET',
            cache: 'no-store',
            headers: {
              ...(viewerId ? { 'x-sz-viewer': viewerId } : {}),
              ...(init?.body !== undefined ? { 'content-type': 'application/json' } : {}),
            },
            body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
          }),
        )
        const body: unknown =
          response.status === 204 ? null : await response.json().catch(() => null)
        if (!response.ok) {
          const envelope = body && typeof body === 'object' && 'error' in body ? body.error : null
          const message =
            envelope &&
            typeof envelope === 'object' &&
            'message' in envelope &&
            typeof envelope.message === 'string'
              ? envelope.message
              : 'Não consegui falar com seu plano. Tente novamente.'
          const code =
            envelope &&
            typeof envelope === 'object' &&
            'code' in envelope &&
            typeof envelope.code === 'string'
              ? envelope.code
              : 'REQUEST_FAILED'
          throw new PensaApiError(message, response.status, code)
        }
        notePensaRestoreFromView(viewerId ?? null, body)
        return body as T
      },
    }),
    [viewerId],
  )
  // Os desenhos tirados da galeria do Pinta não aparecem no quadro (19/12/2026).
  const hiddenPinta = useMemo(
    () => (audience === 'kids' ? pintaHiddenDrawings(viewerId) : undefined),
    [audience, viewerId],
  )
  // As marcas das ideias (galeria "Minhas ideias" da Faísca, 19/12/2026): o "Tirar daqui" esconde
  // por 30 dias (depois o servidor apaga) e o nome novo do responsável é aplicado aqui. Só o perfil
  // da criança no Kids, fora do suporte só leitura.
  const ideaMarks = useMemo(
    () =>
      audience === 'kids' && viewerId && !supportReadOnly
        ? createStudioGameMarks({ viewerId, basePath: PENSA_IDEA_MARKS_API })
        : undefined,
    [audience, viewerId, supportReadOnly],
  )
  const { pintaLibrary } = useStudioCreationLibraries(
    viewerId ? creatorStorageNamespace(viewerId, audience) : null,
    Boolean(studioIdeas && pintaDrawings && viewerId && audience === 'kids' && !supportReadOnly),
    false,
    viewerId,
    hiddenPinta,
    undefined,
    { audience, creationSource: studioCreationSource },
  )
  const adapter = useMemo<PensaHostAdapter>(
    () => ({
      transport,
      viewerId,
      mode: audience,
      theme: 'light',
      readOnly: supportReadOnly,
      aiAllowed,
      ...(aiOff && !aiAllowed ? { aiOff } : {}),
      renderListen:
        narrationEnabled && viewerId
          ? (reference) => <PrivateZappyVoice viewerId={viewerId} reference={reference} />
          : undefined,
      renderBoardListen:
        narrationEnabled && viewerId && !supportReadOnly
          ? ({ key, textos, rotulo, prepare }) => (
              <PensaBoardZappyVoice
                key={key}
                viewerId={viewerId}
                textos={textos}
                rotulo={rotulo}
                prepare={prepare}
              />
            )
          : undefined,
      // O "Ouvir" dos textos da tela da Faísca (perguntas do Zappy, nomes das figuras, a história):
      // a voz do Zappy (ElevenLabs) no texto da plataforma; o que a criança escreveu chega com
      // `textoLivre` e fica na voz do aparelho (nunca vira áudio público, proteção do menor).
      renderPlatformListen: renderZappyPlatformListen,
      renderVoiceInput:
        voiceEnabled && viewerId
          ? (input) => (
              <VoiceInputButton
                {...input}
                viewerId={viewerId}
                maxLength={4000}
                transcriptMaxChars={4000}
                context="Pensa: contar minha ideia de jogo"
                preserveOverflow
                onSpoken={() => {}}
              />
            )
          : undefined,
      mascotImages: audience === 'kids' ? ZAPPY_SRC : undefined,
      onOpenMission: (mission) =>
        navigatePensaMission(pensaMissionPath(mission), (path) => router.push(path)),
      ...(studioIdeas && viewerId && audience === 'kids' && !supportReadOnly
        ? {
            onOpenStudio: async ({
              story,
              boardId,
            }: {
              story: PensaFaiscaStory
              boardId: string
            }) => {
              const studio = await import('@sistemazero/studio/pensa-cena')
              const { id } = await studio.openCenaProjectFromPensaStory(story, {
                boardId,
                namespace: creatorStorageNamespace(viewerId, audience),
                ...(pintaLibrary
                  ? {
                      loadActor: (drawingId: string, image: string) =>
                        importPensaActor(pintaLibrary, drawingId, image),
                    }
                  : {}),
                async existsInCloud(projectId) {
                  const { createStudioCloudTransport } = await import(
                    '../../lib/studio-cloud-transport'
                  )
                  const cloud = createStudioCloudTransport({
                    viewerId,
                    source: studioCreationSource === 'canonical_subject' ? 'canonical' : 'legacy',
                  })
                  try {
                    if (!cloud.supported) throw new Error('Não foi possível conferir a conta')
                    return (
                      (await cloud.peek(projectId, { signal: AbortSignal.timeout(12000) })) !== null
                    )
                  } catch (cause) {
                    throw new PensaStudioOpenError('cloud-check', { cause })
                  } finally {
                    cloud.dispose()
                  }
                },
              })
              if (id !== studio.pensaIdeaProjectId(boardId)) throw new Error('Projeto inesperado')
              navigatePensaMission(pensaIdeaStudioPath(boardId), (path) => router.push(path))
            },
            // O selo "No Estúdio" da galeria: os projetos das ideias neste aparelho.
            ideasInStudio: async (boardIds: readonly string[], signal: AbortSignal) => {
              const studio = await import('@sistemazero/studio/pensa-cena')
              signal.throwIfAborted()
              return studio.pensaIdeaProjectsExisting(boardIds, {
                namespace: creatorStorageNamespace(viewerId, audience),
                signal,
              })
            },
          }
        : {}),
      ...(pintaDrawings && viewerId && audience === 'kids' && !supportReadOnly
        ? {
            pintaDrawings: createPensaPintaDrawings(creatorStorageNamespace(viewerId, audience), {
              ...(pintaLibrary
                ? {
                    listGallery: async (_namespace: string, signal: AbortSignal) =>
                      (await pintaLibrary.list({ signal })).map(({ id, name, thumbDataUrl }) => ({
                        id,
                        name,
                        thumbDataUrl: thumbDataUrl ?? null,
                      })),
                  }
                : hiddenPinta
                  ? { hidden: hiddenPinta }
                  : {}),
            }),
            onOpenPintaSketch: (boardId, original) => {
              rememberPensaSketchOrigin(viewerId, boardId, original)
              history.replaceState(history.state, '', pensaIdeaBoardPath(boardId))
              window.location.assign(pensaPolishPath(boardId))
            },
            takePintaSketchReturn: (boardId) => takePensaSketchReturn(viewerId, boardId),
          }
        : {}),
      ...(ideaMarks ? { ideaMarks } : {}),
      onOpenGame: (game) =>
        navigatePensaMission(
          game.studioAuthoring === 'code'
            ? `/estudio/pro/${encodeURIComponent(game.studioProjectId)}`
            : `/estudio?projeto=${encodeURIComponent(game.studioProjectId)}`,
          (path) => router.push(path),
        ),
    }),
    [
      transport,
      viewerId,
      narrationEnabled,
      voiceEnabled,
      router,
      audience,
      supportReadOnly,
      aiAllowed,
      aiOff,
      studioIdeas,
      studioCreationSource,
      pintaDrawings,
      pintaLibrary,
      hiddenPinta,
      ideaMarks,
    ],
  )
  return (
    <div className={EMBEDDED_APP_FRAME}>
      {loadError ? (
        <NaoAbriuDaFaixa
          ferramenta="pensa"
          tentarDeNovo={() => void load()}
          padrao={<PensaLoadError kids={audience === 'kids'} onRetry={() => void load()} />}
        />
      ) : module ? (
        <CreatorPresentationProvider value={presentation}>
          <CreatorPresentationActionsProvider value={presentationControls ?? null}>
            <ExploradorHostDaFerramenta
              viewerId={viewerId ?? null}
              enabled={audience === 'kids'}
              voice={voiceEnabled}
              context="Pensa: o nome da minha ideia"
            >
              <module.PensaHostChromeProvider value={chrome}>
                {planner ? (
                  <module.PensaApp
                    onOpenBoards={() => setPlanner(false)}
                    adapter={adapter}
                    initialProjectId={initialProjectId}
                    initialHelpMissionId={initialHelpMissionId}
                    onWorkspaceChange={setWorkspaceActive}
                  />
                ) : audience === 'adult' ? (
                  <module.PensaAdultApp
                    adapter={adapter}
                    aiAllowed={aiAllowed}
                    initialBoardId={initialBoardId}
                    onWorkspaceChange={setWorkspaceActive}
                  />
                ) : (
                  <module.PensaBoardApp
                    adapter={adapter}
                    presentation={presentation}
                    aiAllowed={aiAllowed}
                    initialBoardId={initialBoardId}
                    onOpenPlanner={() => setPlanner(true)}
                    onWorkspaceChange={setWorkspaceActive}
                  />
                )}
              </module.PensaHostChromeProvider>
            </ExploradorHostDaFerramenta>
          </CreatorPresentationActionsProvider>
        </CreatorPresentationProvider>
      ) : (
        <EmbeddedAppLoadingBody label="Carregando o Pensa…" ferramenta="pensa" />
      )}
    </div>
  )
}

/**
 * O Pensa não carregou (Canvas "Estados": "O Pensa não abriu agora"). Os jogos ficam no
 * servidor, então a frase diz que nada se perdeu e oferece tentar de novo. Sem atalho para o
 * Estúdio: aqui não dá para confirmar que a conta tem o Estúdio.
 * O Zappy pensando só aparece no Kids.
 */
function PensaLoadError({ kids, onRetry }: { kids: boolean; onRetry(): void }) {
  return (
    <div className="grid flex-1 place-items-center p-4">
      <section
        role="alert"
        aria-labelledby="pensa-load-error"
        className="flex w-full max-w-lg flex-col items-center gap-3 rounded-3xl bg-card p-7 text-center"
      >
        {kids ? (
          <img src={ZAPPY_SRC.thinking} alt="" width={96} height={96} className="size-24" />
        ) : null}
        <h2 id="pensa-load-error" className="font-extrabold text-2xl">
          O Pensa não abriu agora
        </h2>
        <p className="text-[0.9375rem] text-muted-foreground">
          Nada do que você fez no Pensa se perde. Tente de novo daqui a pouco.
        </p>
        <div className="mt-1 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 rounded-full bg-primary px-5 font-extrabold text-primary-foreground"
          >
            Tentar de novo
          </button>
        </div>
      </section>
    </div>
  )
}
