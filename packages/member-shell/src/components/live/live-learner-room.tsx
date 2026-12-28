'use client'

import type { LiveRecordingChapter, LiveRecordingVimeo, LiveRoomView } from '@sistemazero/core/live'
import {
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type {
  LiveLessonOutline,
  LiveLessonSlotProps,
  LiveLessonWorkspace,
  LiveSectionReport,
} from '../../lib/live/lesson-slot'
import { liveRoomIsOnsite } from '../../lib/live/onsite'
import { friendlyWhen } from '../../lib/live/schedule'
import { chapterSeconds, learnerSectionControl } from '../../lib/live/sections'
import { TELAS_DO_ADULTO } from './adulto'
import { LiveGuidancePointer } from './live-guidance'
import { LegacyCohortNotice } from './live-legacy-notice'
import { useLiveMedia } from './live-media-panel'
import { useLiveRoomOptions } from './live-room-options'
import { type ParteDaGravacao, StageContext, type StageDoor, type StageModel } from './live-stage'
import { doorCopy, presentLabel, teacherNameOf } from './sala'
import type { PainelDaSala, TelasDaSala } from './telas-da-sala'
import { LiveLessonSkeleton } from './use-live-lesson'
import { useUnread } from './use-sala'

// A conversa cabe ao lado da aula em uma janela larga. A escolha explícita da
// pessoa prevalece quando ela gira o aparelho ou redimensiona a sala.
const SALA_LARGA = '(min-width: 75rem) and (min-height: 42rem)'
function observarSala(mudou: () => void) {
  const tela = window.matchMedia?.(SALA_LARGA)
  tela?.addEventListener('change', mudou)
  return () => tela?.removeEventListener('change', mudou)
}
const salaLarga = () => window.matchMedia?.(SALA_LARGA).matches ?? false

/**
 * A sala de quem participa. Desde 14/10/2026 (cursos ao vivo) é o LAYOUT DA AULA GRAVADA: a aula do
 * encontro entra pelo slot `renderLesson` (o player de aula de verdade), com a transmissão fixa no
 * alto da coluna da esquerda e a atividade da parte na direita. As partes são conduzidas pela
 * professora durante o encontro; fora dele, a gravação ocupa o lugar da transmissão e tudo abre.
 * A barra da chamada (microfone, câmera, falar, ajuda, conversa, materiais) fica no rodapé, acima
 * dos botões da aula.
 *
 * Aqui mora só o que acontece. O desenho é das `telas` do app (`TelasDaSala`): o Kids passa as
 * dele; sem elas, vale a da comunidade adulta.
 */
export function LiveLearnerRoom({
  room,
  deviceId,
  joined,
  takeover,
  stale,
  checkingAccess,
  busy,
  error,
  connectionError,
  onDismissError,
  onRetry,
  onJoin,
  perform,
  onError,
  renderLesson,
  liveWorkspace,
  onSectionReport,
  currentSection,
  outline,
  onOutline,
}: {
  room: LiveRoomView | null
  deviceId: string
  joined: boolean
  takeover: boolean
  stale: boolean
  checkingAccess?: boolean
  busy: boolean
  error: string | null
  connectionError: string | null
  onDismissError(): void
  onRetry(): void
  onJoin(): void
  perform(path: string, body: unknown): Promise<boolean>
  onError(message: string): void
  renderLesson?: (props: LiveLessonSlotProps) => ReactNode
  liveWorkspace?: LiveLessonWorkspace
  onSectionReport(info: LiveSectionReport): void
  /** A parte aberta na aula agora (os capítulos da gravação). */
  currentSection: string | null
  outline: LiveLessonOutline | null
  onOutline(outline: LiveLessonOutline): void
}) {
  const [escolha, setPanel] = useState<PainelDaSala>()
  const { telas = TELAS_DO_ADULTO, kids } = useLiveRoomOptions()
  const larga = useSyncExternalStore(observarSala, salaLarga, () => false)
  const { Moldura, Alto, Erro, Marcado, Porta, Preparar, Recepcao, Encerrado, Fim } = telas
  if (!room) {
    const falha = error ?? connectionError
    return falha ? (
      <telas.NaoAbriu erro={falha} acao="Tentar de novo" onAcao={onRetry} />
    ) : (
      <telas.Abrindo />
    )
  }
  const self = room.occurrence?.participants.find((item) => item.learnerId === room.actorId)
  const admitted = joined && self?.admission === 'admitted' && self.deviceId === deviceId
  const state = room.occurrence?.state
  const teacherName = teacherNameOf(room)
  const ended = state === 'ended' || state === 'cancelled'
  const onsite = liveRoomIsOnsite(room)
  // Os 15 minutos antes: só a recepção abre (o conteúdo e a câmera da turma, no horário).
  const recepcao = room.access.status === 'scheduled'
  const doorText = doorCopy(room, teacherName, takeover, recepcao)
  const door = {
    room,
    teacherName,
    takeover,
    busy: busy || stale || !deviceId,
    onJoin,
  }
  if (
    Preparar &&
    !joined &&
    !ended &&
    !onsite &&
    (recepcao ? room.access.canEnterLobby : room.access.canOpen && doorText.canJoin)
  )
    return <Preparar {...door} erro={error ?? connectionError} />
  const naChamada = joined && !ended
  const automatica = escolha === undefined && !!kids && larga && !onsite && state === 'live'
  const podeMostrar = !kids || (naChamada && admitted)
  const panel = podeMostrar ? (automatica ? 'chat' : (escolha ?? null)) : null
  // Com a gravação, o vídeo vem primeiro onde a tela pede. As chaves guardam a aula na troca.
  const gravacaoPrimeiro = telas.gravacaoPrimeiro && room.access.canWatchRecording
  const fim = ended ? <Fim key="fim" room={room} teacherName={teacherName} /> : null
  return (
    <Moldura
      revisao={
        kids && state === 'ended' && room.lesson && room.access.canOpen
          ? gravacaoPrimeiro
            ? 'gravacao'
            : 'fim'
          : undefined
      }
      alto={
        <Alto
          room={room}
          teacherName={teacherName}
          naChamada={naChamada}
          stale={stale && !checkingAccess}
          outline={outline}
          currentSection={currentSection}
        />
      }
    >
      <LiveGuidancePointer
        guidance={room.occurrence?.guidance}
        actorId={room.actorId}
        serverTime={room.serverTime}
      />
      <Erro
        erro={error}
        conexao={connectionError}
        naTransmissao={naChamada && !onsite}
        onEntendi={onDismissError}
      />
      {recepcao && !room.access.canEnterLobby ? (
        <Marcado room={room} teacherName={teacherName} />
      ) : recepcao ? (
        joined ? (
          <Recepcao room={room} admitted={admitted} />
        ) : (
          <Porta {...door} />
        )
      ) : !room.access.canOpen ? (
        <Encerrado room={room} />
      ) : (
        <>
          {gravacaoPrimeiro ? null : fim}
          {/* A porta da sala mora DENTRO do palco (16:9): entrar troca o que está no palco, sem
              nada pular na página. */}
          <LessonRoom
            key="aula"
            telas={telas}
            room={room}
            deviceId={deviceId}
            joined={joined}
            admitted={admitted}
            checkingAccess={checkingAccess}
            stale={stale}
            busy={busy}
            ended={ended}
            panel={panel}
            quieto={automatica}
            onPanel={setPanel}
            teacherName={teacherName}
            perform={perform}
            onError={onError}
            door={{
              ...doorText,
              busy: door.busy,
              takeover,
              present: presentLabel(room.presentCount, telas === TELAS_DO_ADULTO),
              onsite,
              onJoin,
            }}
            renderLesson={renderLesson}
            liveWorkspace={liveWorkspace}
            onSectionReport={onSectionReport}
            currentSection={currentSection}
            outline={outline}
            onOutline={onOutline}
          />
          {gravacaoPrimeiro ? fim : null}
        </>
      )}
    </Moldura>
  )
}

/** O palco que a aula guarda: um elemento só, que lê o que desenhar do contexto. */
function StageSlot() {
  const model = useContext(StageContext)
  const { Palco } = useLiveRoomOptions().telas ?? TELAS_DO_ADULTO
  return model ? (
    <Palco model={model} />
  ) : (
    <section aria-label="Transmissão" className="aspect-video w-full" />
  )
}
const STAGE_ELEMENT = <StageSlot />

/**
 * A AULA do encontro, montada pelo slot do app (o player de aula de sempre), com a transmissão no
 * lugar do vídeo, a barra da chamada e a conversa.
 *
 * ⚠️⚠️ O elemento da aula é MEMORIZADO com propriedades estáveis (a aula, as partes abertas, o
 * projeto ao vivo, os relatos) e o palco é um elemento só, alimentado pelo `StageContext`: a
 * consulta da sala re-renderiza esta função e a barra da chamada, mas o React reaproveita a aula
 * inteira (o mesmo elemento) e só o palco, quando o que ele desenha muda.
 */
function LessonRoom({
  telas,
  room,
  deviceId,
  joined,
  admitted,
  stale,
  checkingAccess,
  busy,
  ended,
  panel,
  quieto,
  onPanel,
  teacherName,
  perform,
  onError,
  door,
  renderLesson,
  liveWorkspace,
  onSectionReport,
  currentSection,
  outline,
  onOutline,
}: {
  telas: TelasDaSala
  room: LiveRoomView
  deviceId: string
  joined: boolean
  admitted: boolean
  stale: boolean
  checkingAccess?: boolean
  busy: boolean
  ended: boolean
  panel: PainelDaSala
  quieto: boolean
  onPanel(panel: PainelDaSala): void
  teacherName: string | null
  perform(path: string, body: unknown): Promise<boolean>
  onError(message: string): void
  door: StageDoor & { onJoin(): void }
  renderLesson?: (props: LiveLessonSlotProps) => ReactNode
  liveWorkspace?: LiveLessonWorkspace
  onSectionReport(info: LiveSectionReport): void
  currentSection: string | null
  outline: LiveLessonOutline | null
  onOutline(outline: LiveLessonOutline): void
}) {
  const { Gravacoes, Controles, Painel } = telas
  // A entrada pelo palco, com uma função ESTÁVEL (a da sala é nova a cada render).
  const joinRef = useRef(door.onJoin)
  joinRef.current = door.onJoin
  const join = useCallback(() => joinRef.current(), [])
  const onsite = liveRoomIsOnsite(room)
  // Presencial: nada de transmissão (o Members também recusa a mídia).
  const media = useLiveMedia({
    room,
    deviceId,
    stale,
    onError,
    enabled: admitted && !onsite,
    autoConnect: true,
  })
  const unread = useUnread(room, panel === 'chat')
  const live = room.occurrence?.state === 'live'
  const inCall = joined && !ended
  const [selectedReplay, setSelectedReplay] = useState<string | null>(null)
  const recordings = room.access.canWatchRecording
    ? (room.recordings ?? []).filter(
        (item) => item.recording.published && item.recording.state === 'ready',
      )
    : []
  const replayChoice = selectedReplay ?? (ended ? recordings[0]?.occurrenceId : null) ?? 'current'
  const selected = recordings.find((item) => item.occurrenceId === replayChoice)
  const recording = selected?.recording
  const recordingState = recording?.state ?? room.occurrence?.recording.state
  const mode: StageModel['mode'] = inCall
    ? onsite
      ? 'onsite'
      : 'call'
    : selected
      ? 'recording'
      : !joined && !ended
        ? 'door'
        : 'placeholder'
  // Listas que chegam com identidade nova a cada consulta: comparadas pelo conteúdo.
  const chaptersKey = JSON.stringify(recording?.chapters ?? null)
  const vimeoKey = JSON.stringify(recording?.vimeo ?? null)
  const chapters = useMemo(
    () => (JSON.parse(chaptersKey) as LiveRecordingChapter[] | null) ?? undefined,
    [chaptersKey],
  )
  const partesKey = JSON.stringify(
    (outline?.sections ?? []).flatMap(({ id, title }) => {
      const seconds = chapterSeconds(recording?.chapters, id)
      return seconds === null ? [] : [{ id, title, seconds }]
    }),
  )
  const partes = useMemo(() => JSON.parse(partesKey) as ParteDaGravacao[], [partesKey])
  const vimeo = useMemo(() => JSON.parse(vimeoKey) as LiveRecordingVimeo | null, [vimeoKey])
  const removed = media.self?.admission === 'removed'
  // Só a gravação usa a parte (os capítulos): na chamada, trocar de parte não toca o palco.
  const stageSection = mode === 'recording' ? currentSection : null
  const {
    title: doorTitle,
    text: doorText,
    canJoin,
    busy: doorBusy,
    takeover,
    present: doorPresent,
    onsite: doorOnsite,
  } = door
  const stageModel = useMemo<StageModel>(
    () => ({
      recordingVersion: recording?.version ?? 0,
      mode,
      door:
        mode === 'door'
          ? {
              title: doorTitle,
              text: doorText,
              canJoin,
              busy: doorBusy,
              takeover,
              present: doorPresent,
              onsite: doorOnsite,
              onJoin: join,
            }
          : null,
      admitted,
      removed,
      teacherName,
      recordingState,
      onsite,
      supervised: room.supervision === 'present',
      reconnecting: !checkingAccess && media.reconnecting,
      stale: mode === 'call' && stale && !checkingAccess,
      sessionReady: media.sessionReady,
      remote: media.remote,
      localCamera: media.local.camera,
      label: media.label,
      ended,
      sessionId: room.session.id,
      occurrenceId: selected?.occurrenceId,
      sectionId: stageSection,
      chapters,
      partes,
      vimeo,
    }),
    [
      mode,
      doorTitle,
      doorText,
      canJoin,
      doorBusy,
      takeover,
      doorPresent,
      doorOnsite,
      join,
      admitted,
      onsite,
      removed,
      teacherName,
      recordingState,
      room.supervision,
      checkingAccess,
      media.reconnecting,
      media.sessionReady,
      media.remote,
      media.local.camera,
      media.label,
      ended,
      room.session.id,
      selected?.occurrenceId,
      recording?.version,
      stageSection,
      chapters,
      partes,
      vimeo,
      stale,
    ],
  )
  // A aula: as propriedades do slot comparadas pelo conteúdo (as partes abertas, a aula).
  const lessonRef = room.lesson
  const courseId = lessonRef?.courseId
  const courseSlug = lessonRef?.courseSlug
  const lessonId = lessonRef?.lessonId
  const control = mode === 'recording' ? null : learnerSectionControl(room)
  const controlKey = control ? `${control.openedIds.join(',')}|${control.currentId ?? ''}` : ''
  const audience = room.cohort.course?.audience
  const lessonElement = useMemo(() => {
    if (!renderLesson || !courseId || !courseSlug || !lessonId) return null
    // Keep the lesson closed until its live authority exists; absence means recorded elsewhere.
    // O mesmo formato da aula (transmissão em 16:9 e cartão), para nada pular quando ela chega.
    if (!liveWorkspace)
      return <LiveLessonSkeleton stage={STAGE_ELEMENT} label="Preparando seu projeto…" />
    const [opened = '', current = ''] = controlKey ? controlKey.split('|') : []
    return renderLesson({
      lesson: { courseId, courseSlug, lessonId },
      stage: STAGE_ELEMENT,
      stageLayout: onsite ? 'compact' : 'video',
      sectionControl: controlKey
        ? { openedIds: opened ? opened.split(',') : [], currentId: current || null }
        : null,
      teacher: false,
      onSectionReport,
      liveWorkspace,
      onOutline,
      audience,
      occurrenceId: mode === 'recording' ? null : (room.occurrence?.id ?? null),
    })
  }, [
    mode,
    room.occurrence?.id,
    renderLesson,
    courseId,
    courseSlug,
    lessonId,
    controlKey,
    onSectionReport,
    liveWorkspace,
    onOutline,
    audience,
    onsite,
  ])
  return (
    <>
      {!inCall && recordings.length > 0 ? (
        <Gravacoes
          escolhida={selected?.occurrenceId ?? 'current'}
          onEscolher={setSelectedReplay}
          opcoes={[
            { id: 'current', nome: 'Encontro mais recente' },
            ...recordings.map((item) => ({
              id: item.occurrenceId,
              nome: `Gravação de ${friendlyWhen(item.startsAt, room.cohort.timeZone).toLowerCase()}`,
            })),
          ]}
        />
      ) : null}
      <StageContext.Provider value={stageModel}>
        {room.lesson ? lessonElement : <LegacyCohortNotice />}
      </StageContext.Provider>
      {joined && admitted && !ended ? (
        <Controles
          room={room}
          onsite={onsite}
          media={media}
          busy={busy}
          stale={stale}
          perform={perform}
          deviceId={deviceId}
          panel={panel}
          unread={unread}
          onPanel={onPanel}
        />
      ) : null}
      <Painel
        quieto={quieto}
        room={room}
        panel={panel}
        onPanel={onPanel}
        canSendChat={joined && admitted && live && !stale && room.supervision === 'present'}
        busy={busy}
        perform={perform}
        deviceId={deviceId}
        admitted={joined && admitted}
        outline={outline}
      />
    </>
  )
}
