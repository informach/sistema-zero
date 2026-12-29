import { describe, expect, test } from 'bun:test'
import { creationPartStorageKey, creationStorageKey } from '../src/creations'
import {
  canonicalLearnerLessonCreationObjectKey,
  canonicalLessonCreationObjectKey,
} from '../src/creations/lesson-creation-intent'
import {
  isSchoolWallCursor,
  normalizeSchoolWallQuery,
  normalizeSchoolWallReason,
  parseSchoolWallAttention,
  parseSchoolWallDecisionInput,
  parseSchoolWallHubCounts,
  parseSchoolWallHubPage,
  parseSchoolWallHubPost,
  parseSchoolWallListView,
  parseSchoolWallReviewItem,
  parseSchoolWallReviewView,
  parseSchoolWallSources,
  parseSchoolWallSubmitInput,
  SCHOOL_WALL_STAFF_TEXTS,
  SCHOOL_WALL_TEXTS,
  type SchoolWallHubPost,
  sameSchoolWallSource,
  schoolWallCursorAfter,
  schoolWallSegmentGrades,
  schoolWallState,
} from '../src/institutions'

const FP = `v2:${'a'.repeat(64)}`
const OTHER = `v2:${'b'.repeat(64)}`
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

function hubPost(patch: Partial<SchoolWallHubPost> = {}): SchoolWallHubPost {
  return {
    id: id(1),
    institutionId: id(2),
    profileId: id(3),
    classId: id(4),
    lessonId: id(5),
    blockId: id(6),
    revision: 3,
    contentFingerprint: FP,
    title: 'O farol que pisca',
    status: 'esperando',
    reason: null,
    decidedByAccountId: null,
    decidedRole: null,
    decidedAt: null,
    createdAt: '2026-12-06T12:00:00.123456Z',
    updatedAt: '2026-12-06T12:00:00.123456Z',
    ...patch,
  }
}

describe('C4: o mural da escola no core', () => {
  test('a aprovação vale só para a mesma revisão e a mesma impressão', () => {
    const post = { revision: 3, contentFingerprint: FP }
    expect(schoolWallState('aprovado', post, { revision: 3, contentFingerprint: FP })).toBe(
      'no_mural',
    )
    expect(schoolWallState('esperando', post, { revision: 3, contentFingerprint: FP })).toBe(
      'esperando',
    )
    // Editar: outra revisão ou outra impressão. A aprovação não passa para a versão nova.
    expect(schoolWallState('aprovado', post, { revision: 4, contentFingerprint: FP })).toBe('mudou')
    expect(schoolWallState('aprovado', post, { revision: 3, contentFingerprint: OTHER })).toBe(
      'mudou',
    )
    // O jogo sumiu ou não deu para ler: nunca "no mural".
    expect(schoolWallState('aprovado', post, null)).toBe('mudou')
    expect(schoolWallState('recusado', post, null)).toBe('recusado')
    expect(schoolWallState('retirado', post, null)).toBe('retirado')
    expect(schoolWallState('substituido', post, post)).toBeNull()
    expect(schoolWallState('cancelado', post, post)).toBeNull()
    expect(sameSchoolWallSource(post, { revision: 3, contentFingerprint: 'v2:torta' })).toBe(false)
    expect(sameSchoolWallSource(null, post)).toBe(false)
  })

  test('os segmentos: anos iniciais, anos finais e ensino médio', () => {
    expect(schoolWallSegmentGrades('ef5')).toEqual(['ef1', 'ef2', 'ef3', 'ef4', 'ef5'])
    expect(schoolWallSegmentGrades('ef6')).toEqual(['ef6', 'ef7', 'ef8', 'ef9'])
    expect(schoolWallSegmentGrades('em2')).toEqual(['em1', 'em2', 'em3'])
    let failed = false
    try {
      schoolWallSegmentGrades('ef10' as never)
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
  })

  test('o envio e a decisão: só a forma certa passa', () => {
    expect(
      parseSchoolWallSubmitInput({
        lessonId: id(5).toUpperCase(),
        blockId: id(6),
        revision: 2,
        contentFingerprint: FP,
        requestId: id(7),
      }),
    ).toEqual({
      lessonId: id(5),
      blockId: id(6),
      revision: 2,
      contentFingerprint: FP,
      requestId: id(7),
    })
    expect(
      parseSchoolWallSubmitInput({
        lessonId: id(5),
        blockId: id(6),
        revision: 0,
        contentFingerprint: FP,
        requestId: id(7),
      }),
    ).toBeNull()
    expect(
      parseSchoolWallDecisionInput({
        decision: 'aprovar',
        revision: 2,
        contentFingerprint: FP,
        reason: 'não guarda',
      }),
    ).toEqual({ decision: 'aprovar', revision: 2, contentFingerprint: FP, reason: null })
    expect(
      parseSchoolWallDecisionInput({
        decision: 'recusar',
        revision: 2,
        contentFingerprint: FP,
        reason: '  falta   o título  ',
      }),
    ).toEqual({
      decision: 'recusar',
      revision: 2,
      contentFingerprint: FP,
      reason: 'falta o título',
    })
    expect(
      parseSchoolWallDecisionInput({ decision: 'publicar', revision: 2, contentFingerprint: FP }),
    ).toBeNull()
    expect(normalizeSchoolWallReason('x'.repeat(301))).toBeUndefined()
    expect(normalizeSchoolWallReason('   ')).toBeNull()
    expect(normalizeSchoolWallQuery(`  ${'f'.repeat(80)}  `)).toBe('f'.repeat(60))
    expect(normalizeSchoolWallQuery('   ')).toBeNull()
  })

  test('o hub e o Members: corpo torto vira null e a ordem do pedido é conferida', () => {
    expect(parseSchoolWallHubPost(hubPost())).toEqual(hubPost())
    expect(parseSchoolWallHubPost({ ...hubPost(), status: 'publicado' })).toBeNull()
    expect(parseSchoolWallHubPost({ ...hubPost(), contentFingerprint: 'x' })).toBeNull()
    expect(parseSchoolWallHubPage({ items: [hubPost()], nextCursor: null })?.items.length).toBe(1)
    expect(parseSchoolWallHubPage({ items: [{}], nextCursor: null })).toBeNull()
    const asked = [{ profileId: id(3), lessonId: id(5), blockId: id(6) }]
    expect(
      parseSchoolWallSources(
        { items: [{ ...asked[0], source: { revision: 2, contentFingerprint: FP, title: 'T' } }] },
        asked,
      ),
    ).toEqual([{ revision: 2, contentFingerprint: FP, title: 'T' }])
    expect(parseSchoolWallSources({ items: [{ ...asked[0], source: null }] }, asked)).toEqual([
      null,
    ])
    // Outro perfil na resposta: recusa a resposta inteira.
    expect(
      parseSchoolWallSources({ items: [{ ...asked[0], profileId: id(9), source: null }] }, asked),
    ).toBeNull()
    expect(parseSchoolWallSources({ items: [] }, asked)).toBeNull()
  })

  test('as vistas das telas', () => {
    const list = {
      schoolName: 'Escola Ipê Amarelo',
      canPublish: true,
      paused: false,
      view: 'todos',
      items: [
        {
          id: id(1),
          title: 'O farol que pisca',
          authorNickname: 'Bruno T.',
          className: '5º ano B',
          mine: false,
          state: 'no_mural',
          createdAt: '2026-12-06T12:00:00.000Z',
          reason: null,
        },
      ],
      nextCursor: null,
    }
    expect(parseSchoolWallListView(list)?.items[0]?.authorNickname).toBe('Bruno T.')
    expect(parseSchoolWallListView({ ...list, view: 'escola' })).toBeNull()
    expect(
      parseSchoolWallReviewView({ pending: [], onWall: [], pendingCount: 0 })?.pendingCount,
    ).toBe(0)
    expect(parseSchoolWallReviewView({ pending: [{}], onWall: [], pendingCount: 1 })).toBeNull()
    // P1: o total é a soma das turmas; turma sem jogo esperando não vem.
    const turma = 'c1c1c1c1-c1c1-4c1c-8c1c-c1c1c1c1c1c1'
    expect(
      parseSchoolWallAttention({ pending: 2, classes: [{ classId: turma, pending: 2 }] }),
    ).toEqual({ pending: 2, classes: [{ classId: turma, pending: 2 }] })
    expect(parseSchoolWallAttention({ pending: 0, classes: [] })?.pending).toBe(0)
    expect(
      parseSchoolWallAttention({ pending: 3, classes: [{ classId: turma, pending: 2 }] }),
    ).toBeNull()
    expect(
      parseSchoolWallAttention({ pending: 0, classes: [{ classId: turma, pending: 0 }] }),
    ).toBeNull()
    expect(parseSchoolWallAttention({ pending: 1 })).toBeNull()
    expect(parseSchoolWallReviewItem({ id: 'x' })).toBeNull()
  })

  test('revisão final: o cursor logo depois de um envio, para juntar os lotes de autores', () => {
    expect(schoolWallCursorAfter({ createdAt: '2026-12-06T12:00:00.123456Z', id: id(1) })).toBe(
      `2026-12-06T12:00:00.123456Z|${id(1)}`,
    )
    expect(schoolWallCursorAfter({ createdAt: '2026-12-06T12:00:00Z', id: id(1) })).toBeNull()
    expect(
      schoolWallCursorAfter({ createdAt: '2026-12-06T12:00:00.123456Z', id: 'nao-e-uuid' }),
    ).toBeNull()
  })

  test('revisão do C4: o cursor do mural tem uma forma só; o torto é recusado, nunca ignorado', () => {
    const cursor = `2026-12-06T12:00:00.123456Z|${id(1)}`
    expect(isSchoolWallCursor(cursor)).toBe(true)
    for (const bad of [
      '',
      'x',
      `2026-12-06T12:00:00Z|${id(1)}`,
      `${cursor}x`,
      `2026-12-06T12:00:00.123456Z|nao-e-uuid`,
      `2026-12-06T12:00:00.123456Z|A7A7A7A7-A7A7-4A7A-8A7A-A7A7A7A7A7A7`,
      42,
      null,
    ])
      expect(isSchoolWallCursor(bad)).toBe(false)
    expect(parseSchoolWallHubPage({ items: [], nextCursor: cursor })?.nextCursor).toBe(cursor)
    expect(parseSchoolWallHubPage({ items: [], nextCursor: 'torto' })).toBeNull()
    const list = {
      schoolName: 'Escola Ipê Amarelo',
      canPublish: true,
      paused: false,
      view: 'todos',
      items: [],
      nextCursor: cursor,
    }
    expect(parseSchoolWallListView(list)?.nextCursor).toBe(cursor)
    expect(parseSchoolWallListView({ ...list, nextCursor: 'torto' })).toBeNull()
  })

  test('revisão do C4: a conta exata do hub vem por autor, só dos autores pedidos', () => {
    const asked = [id(3), id(7)]
    expect(
      parseSchoolWallHubCounts(
        {
          counts: [
            { profileId: id(3), count: 2 },
            { profileId: id(7), count: 120 },
          ],
        },
        asked,
      ),
    ).toEqual(
      new Map([
        [id(3), 2],
        [id(7), 120],
      ]),
    )
    expect(parseSchoolWallHubCounts({ counts: [] }, asked)).toEqual(new Map())
    // Autor fora do pedido, repetido ou conta torta: recusa a resposta inteira.
    expect(parseSchoolWallHubCounts({ counts: [{ profileId: id(9), count: 1 }] }, asked)).toBeNull()
    expect(
      parseSchoolWallHubCounts(
        {
          counts: [
            { profileId: id(3), count: 1 },
            { profileId: id(3), count: 1 },
          ],
        },
        asked,
      ),
    ).toBeNull()
    expect(parseSchoolWallHubCounts({ counts: [{ profileId: id(3), count: 0 }] }, asked)).toBeNull()
    expect(
      parseSchoolWallHubCounts({ counts: [{ profileId: id(3), count: 1.5 }] }, asked),
    ).toBeNull()
    expect(parseSchoolWallHubCounts({}, asked)).toBeNull()
  })

  test('os textos não têm travessão', () => {
    const texts = JSON.stringify(SCHOOL_WALL_TEXTS) + JSON.stringify(SCHOOL_WALL_STAFF_TEXTS)
    expect(texts.includes('—')).toBe(false)
    expect(SCHOOL_WALL_STAFF_TEXTS.attention(1)).toBe('1 publicação esperando o mural')
    expect(SCHOOL_WALL_STAFF_TEXTS.attention(2)).toBe('2 publicações esperando o mural')
  })

  test('o endereço do jogo de um autor sai só do perfil e da geração, igual ao do C1', () => {
    const profileId = id(3)
    const generation = '2026-12-01T10:00:00.123456Z'
    const identity = {
      kind: 'learner_profile' as const,
      profileId,
      creatorAccountSnapshotId: id(8),
    }
    const main = creationStorageKey(profileId, 'lesson-studio', id(6), 4, 'kids')
    const part = creationPartStorageKey(
      profileId,
      'lesson-studio',
      id(6),
      'c'.repeat(64),
      2,
      'kids',
    )
    expect(canonicalLearnerLessonCreationObjectKey(profileId, generation, main)).toBe(
      canonicalLessonCreationObjectKey(identity, generation, main),
    )
    expect(canonicalLearnerLessonCreationObjectKey(profileId, generation, part)).toBe(
      canonicalLessonCreationObjectKey(identity, generation, part),
    )
    // O endereço de outro perfil nunca passa.
    let failed = false
    try {
      canonicalLearnerLessonCreationObjectKey(id(9), generation, main)
    } catch {
      failed = true
    }
    expect(failed).toBe(true)
  })
})
