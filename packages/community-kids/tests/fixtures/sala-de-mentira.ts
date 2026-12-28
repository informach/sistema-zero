import type { LiveCohort, LiveOccurrence, LiveRoomView } from '@sistemazero/core/live'
import type { LessonDetailView } from '../../src/lib/types'
import { DIA, em, encontro, TURMA } from './oficinas-de-mentira'

/** A sala de mentira das oficinas, a mesma no teste e na prova do navegador. */

export const CRIANCA = '33333333-3333-4333-8333-333333333333'
const HORA = 3_600_000

export type CenaDaSala =
  | 'marcada'
  | 'presencial'
  | 'recepcao'
  | 'aguardando'
  | 'aberta'
  | 'cancelada'
  | 'terminou'
  | 'gravacao'
  | 'venceu'

const PARTES = [
  ['partida', 'O robô anda pela sala', 0],
  ['chave', 'A chave abre a porta', 540],
  ['placar', 'O placar conta as chaves', 1380],
  ['festa', 'A festa do final', 2220],
] as const

/** A aula do encontro: quatro partes, só com texto. */
export const AULA: LessonDetailView = {
  id: 'aula',
  slug: 'o-robo-ganha-uma-missao',
  courseSlug: 'oficina-do-robo',
  moduleId: 'unidade',
  title: 'O robô ganha uma missão',
  completed: false,
  positionSeconds: null,
  estimatedMinutes: null,
  attachments: [{ id: 'mapa', label: 'O mapa da sala do robô', fileType: 'image/png' }],
  blocks: PARTES.map(([id, titulo], sortOrder) => ({
    id: `texto-${id}`,
    kind: 'rich_text',
    sortOrder,
    content: {
      kind: 'rich_text',
      markdown: `**${titulo}.** Encaixe os blocos junto com a turma e veja o que muda no jogo.`,
    },
  })),
  sections: PARTES.map(([id, title]) => ({
    id,
    title,
    blockIds: [`texto-${id}`],
    workspaceBlockId: null,
    externalTool: null,
  })),
} as unknown as LessonDetailView

const mensagem = (
  id: string,
  authorName: string,
  text: string,
  extra: Partial<LiveOccurrence['messages'][number]> = {},
) => ({
  id,
  authorId: null,
  authorName,
  role: 'learner' as const,
  text,
  createdAt: em(-60_000),
  removed: false,
  pinned: false,
  ...extra,
})

const CENAS: Record<
  CenaDaSala,
  {
    inicio: number
    estado: LiveOccurrence['state'] | null
    acesso: Partial<LiveRoomView['access']>
  }
> = {
  marcada: { inicio: 3 * DIA, estado: null, acesso: { status: 'scheduled', canOpen: false } },
  presencial: { inicio: 3 * DIA, estado: null, acesso: { status: 'scheduled', canOpen: false } },
  recepcao: {
    inicio: 10 * 60_000,
    estado: 'lobby',
    acesso: { status: 'scheduled', canOpen: false, canEnterLobby: true },
  },
  aguardando: { inicio: -5 * 60_000, estado: 'live', acesso: { canJoinMedia: false } },
  aberta: { inicio: -5 * 60_000, estado: 'live', acesso: { canJoinMedia: true } },
  cancelada: { inicio: -HORA, estado: 'cancelled', acesso: {} },
  terminou: { inicio: -2 * HORA, estado: 'ended', acesso: {} },
  gravacao: { inicio: -DIA, estado: 'ended', acesso: { canWatchRecording: true } },
  venceu: { inicio: -40 * DIA, estado: 'ended', acesso: { status: 'expired', canOpen: false } },
}

/** `aparelho`: a criança já entrou por ele. */
export function sala(cena: CenaDaSala, aparelho?: string): LiveRoomView {
  const { inicio, estado, acesso } = CENAS[cena]
  const session = encontro('missao', inicio, { title: 'O robô ganha uma missão' })
  const recording = {
    state: cena === 'gravacao' ? 'ready' : 'idle',
    published: cena === 'gravacao',
    version: 1,
    chapters: PARTES.map(([sectionId, , seconds]) => ({ sectionId, seconds })),
  }
  return {
    session,
    cohort: {
      ...TURMA,
      deliveryMode: cena === 'presencial' ? 'onsite' : 'online_live',
      recordingPolicy: { purpose: 'cohort_replay', retentionDays: 30, termsVersion: '1' },
      course: { id: 'curso', slug: 'oficina-do-robo', title: 'Oficina do robô', audience: 'kids' },
    } as unknown as LiveCohort,
    lesson: { courseId: 'curso', courseSlug: 'oficina-do-robo', lessonId: 'aula' },
    access: {
      status: 'available',
      canOpen: true,
      canJoinMedia: false,
      canEnterLobby: false,
      canWatchRecording: false,
      startsAt: session.startsAt,
      endsAt: session.accessEndsAt,
      ...acesso,
    },
    occurrence: estado
      ? ({
          id: session.occurrenceId,
          sessionId: session.id,
          state: estado,
          version: 1,
          startsAt: session.startsAt,
          endsAt: session.endsAt,
          hardEndsAt: session.endsAt,
          speakingMode: 'open',
          chatEnabled: true,
          teachers: {},
          participants: aparelho
            ? [
                {
                  learnerId: CRIANCA,
                  displayName: 'Bia',
                  deviceId: aparelho,
                  admission: cena === 'aguardando' ? 'waiting' : 'admitted',
                  joinedAt: em(0),
                  seenAt: em(0),
                  handAt: null,
                  helpAt: null,
                  microphoneLocked: false,
                  cameraLocked: false,
                  turnGranted: false,
                  muteEpoch: 0,
                },
              ]
            : [],
          messages:
            cena === 'aberta'
              ? [
                  mensagem('1', 'Helena', 'Oi, turma! Hoje o robô ganha uma missão.', {
                    role: 'teacher',
                    pinned: true,
                  }),
                  mensagem('2', 'Leo', 'O meu robô já anda!'),
                  mensagem('3', 'Bia', 'O meu também!', { authorId: CRIANCA }),
                ]
              : [],
          sections:
            cena === 'aberta' ? { openedIds: ['partida', 'chave'], currentId: 'chave' } : null,
          recording,
        } as unknown as LiveOccurrence)
      : null,
    recordings:
      cena === 'gravacao'
        ? ([
            { occurrenceId: session.occurrenceId, startsAt: session.startsAt, recording },
          ] as LiveRoomView['recordings'])
        : [],
    role: 'learner',
    actorId: CRIANCA,
    supervision: 'present',
    serverTime: em(0),
    mediaReady: false,
    presentCount: cena === 'recepcao' || cena === 'aberta' ? 3 : 0,
  }
}
