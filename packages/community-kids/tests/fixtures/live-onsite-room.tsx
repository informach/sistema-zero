import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { createElement } from 'react'

let deliveredStageLayout: unknown
const mediaOptions: any[] = []
mock.module('../../../member-shell/node_modules/next/dynamic.js', () => ({
  default: () => (props: any) => {
    return createElement('div', { 'data-testid': 'recording' }, props.occurrenceId)
  },
}))
mock.module('../../../member-shell/src/components/live/live-media-panel', () => ({
  useLiveMedia: (options: any) => {
    mediaOptions.push(options)
    return {
      local: {},
      remote: {},
      self: null,
      available: false,
      sessionReady: false,
      reconnecting: false,
      busy: false,
      cameraEffect: 'none',
      label: () => '',
      toggle: async () => {},
      stop: () => {},
      setCameraEffect: () => {},
    }
  },
  Stream: () => null,
}))
const { LiveLearnerRoom } = await import(
  '../../../member-shell/src/components/live/live-learner-room'
)
afterEach(() => {
  cleanup()
  mediaOptions.length = 0
})
const now = new Date().toISOString()
const room: any = {
  session: {
    id: 's',
    title: 'Cadê, Todo Mundo?',
    startsAt: now,
    endsAt: now,
    accessEndsAt: '2026-12-14T17:00:00Z',
    occurrenceId: 'o',
  },
  cohort: {
    id: 'c',
    title: 'Criadores de sábado',
    deliveryMode: 'onsite',
    timeZone: 'America/Sao_Paulo',
    teacherIds: ['t'],
    teacherNames: { t: 'Helena' },
    course: { id: 'course', slug: 'oficina', title: 'Nosso primeiro jogo', audience: 'kids' },
  },
  lesson: { courseId: 'course', courseSlug: 'oficina', lessonId: 'lesson' },
  access: {
    status: 'available',
    canOpen: true,
    canJoinMedia: true,
    canEnterLobby: true,
    canWatchRecording: false,
    startsAt: now,
    endsAt: '2026-12-14T17:00:00Z',
  },
  occurrence: {
    id: 'o',
    state: 'live',
    version: 1,
    startsAt: now,
    endsAt: now,
    hardEndsAt: '2026-12-14T17:00:00Z',
    speakingMode: 'open',
    chatEnabled: true,
    teachers: {},
    participants: [
      {
        learnerId: 'child',
        displayName: 'Bia',
        deviceId: 'device',
        admission: 'admitted',
        handAt: null,
        helpAt: null,
        microphoneLocked: false,
        cameraLocked: false,
      },
    ],
    messages: [
      {
        id: 'msg',
        authorId: 't',
        role: 'teacher',
        name: 'Helena',
        text: 'Vamos criar juntos!',
        createdAt: now,
      },
    ],
    sections: { openedIds: ['a', 'b'], currentId: 'a' },
    recording: { state: 'recording', version: 1, published: false },
  },
  actorId: 'child',
  role: 'learner',
  supervision: 'present',
  mediaReady: false,
  serverTime: now,
}

const noop = () => {}
function view(joined: boolean) {
  return render(
    createElement(LiveLearnerRoom, {
      room,
      deviceId: 'device',
      liveWorkspace: {
        sessionId: room.session.id,
        role: 'learner',
        actorId: room.actorId,
        learnerId: room.actorId,
        deviceId: 'device',
      },
      joined,
      takeover: false,
      stale: false,
      busy: false,
      error: null,
      connectionError: null,
      onDismissError: noop,
      onRetry: noop,
      onJoin: noop,
      perform: async () => true,
      onError: noop,
      currentSection: 'a',
      onSectionReport: noop,
      outline: null,
      onOutline: noop,
      renderLesson: (slot: any) => {
        deliveredStageLayout = slot.stageLayout
        return slot.stage
      },
    }),
  )
}

// ⚠️ Ausências conferidas como booleano (um nó do DOM no diff de uma falha trava a suíte).
test('presencial, antes de entrar: nada de câmera, microfone ou teste do computador', () => {
  room.occurrence.state = 'scheduled'
  room.access = { ...room.access, status: 'scheduled', canEnterLobby: false }
  view(false)
  expect(screen.getAllByText('Encontro presencial').length > 0).toBe(true)
  expect(screen.queryByText('Câmera e microfone') === null).toBe(true)
})

test('presencial, na porta: a frase diz que não há câmera nem microfone', () => {
  room.occurrence.state = 'live'
  room.access = { ...room.access, status: 'available', canEnterLobby: true }
  view(false)
  expect(screen.queryAllByText(/presencial: sem câmera nem microfone/).length > 0).toBe(true)
  expect(screen.queryByRole('button', { name: /Testar/ }) === null).toBe(true)
})

test('presencial, dentro da sala: a professora conduz aí, sem mídia nem controles de voz', () => {
  room.occurrence.state = 'live'
  room.access = { ...room.access, status: 'available', canEnterLobby: true }
  view(true)
  const notice = screen.getByLabelText('Encontro presencial')
  expect(notice !== null).toBe(true)
  expect(notice.classList.contains('aspect-video')).toBe(false)
  expect(deliveredStageLayout).toBe('compact')
  expect(screen.queryByRole('button', { name: 'Ligar o microfone' }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: 'Ligar a câmera' }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: /Quero falar/ }) === null).toBe(true)
  expect(screen.queryByRole('button', { name: /Mostrar tela/ }) === null).toBe(true)
  // Pedir ajuda continua (a professora vê no cartão).
  expect(screen.queryByRole('button', { name: /Pedir ajuda/ }) !== null).toBe(true)
  // A mídia nunca liga: o Members recusaria, e a tela nem pede.
  expect(mediaOptions.length > 0).toBe(true)
  expect(mediaOptions.every((options) => options?.enabled === false)).toBe(true)
})
