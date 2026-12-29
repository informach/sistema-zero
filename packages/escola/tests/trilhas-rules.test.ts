import { describe, expect, test } from 'bun:test'
import type { SchoolActivityView, SchoolBandTrackItemView } from '@sistemazero/core/institutions'
import {
  assignHref,
  bnccGroups,
  classBands,
  itemLine,
  itemTime,
  itemUse,
  otherBands,
  socioLabels,
  suggestedItem,
  trilhasHref,
} from '../src/lib/school-band-tracks'

/** Trilhas por faixa (U3, prancha Esc-Trilhas): as regras puras das Trilhas do professor. */

const lesson = (n: number, minutes: number | null, done = false) => ({
  lessonId: `bbbbbbbb-bbbb-4bbb-8bbb-${String(n).padStart(12, '0')}`,
  title: `Aula ${n}`,
  number: n,
  minutes,
  completedAt: done ? '2027-03-01T12:00:00.000Z' : null,
})
const course = (over: Partial<SchoolBandTrackItemView> = {}): SchoolBandTrackItemView => ({
  kind: 'course',
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001',
  slug: 'a-chave-do-farol',
  title: 'A Chave do Farol',
  subtitle: null,
  description: null,
  lessons: [lesson(1, 40), lesson(2, 40), lesson(3, 40)],
  schoolLibrary: false,
  done: false,
  bnccCodes: [],
  socioSkills: [],
  ...over,
})
const activity = (over: Partial<SchoolActivityView> & { kind: string; id: string }) =>
  ({
    status: 'ativa',
    className: '3º A',
    content: { kind: over.kind, id: over.id },
    ...over,
  }) as unknown as SchoolActivityView

describe('as Trilhas do professor (U3)', () => {
  test('as faixas das turmas na ordem das faixas, e as outras faixas', () => {
    const bands = classBands([
      { ageBand: 'construtor', name: '5º A' },
      { ageBand: 'explorador', name: '3º A' },
      { ageBand: 'explorador', name: '3º B' },
    ])
    expect(bands).toEqual([
      { band: 'explorador', classNames: ['3º A', '3º B'] },
      { band: 'construtor', classNames: ['5º A'] },
    ])
    expect(otherBands(['explorador', 'construtor'])).toEqual([
      'faisca',
      'inventor',
      'arquiteto',
      'visionario',
    ])
  })

  test('o que as turmas fazem com o item: as aulas do curso ou a atividade da biblioteca', () => {
    const item = course()
    const use = itemUse(item, [
      activity({ kind: 'jornada_aula', id: lesson(2, 40).lessonId, className: '3º B' }),
      activity({
        kind: 'jornada_aula',
        id: lesson(1, 40).lessonId,
        className: '3º A',
        status: 'encerrada',
      } as never),
      activity({
        kind: 'jornada_aula',
        id: lesson(3, 40).lessonId,
        className: '3º C',
        status: 'rascunho',
      } as never),
      activity({ kind: 'biblioteca_atividade', id: item.id, className: '4º A' }),
    ])
    expect(use).toEqual({ assigned: ['3º B', '3º A'], running: ['3º B'] })
    expect(itemLine({ ...item, done: true }, use)).toBe(
      'Curso · 3 aulas · você fez · em andamento no 3º B',
    )
    expect(itemLine(item, { assigned: ['3º A', '3º B'], running: [] })).toBe(
      'Curso · 3 aulas · atribuído ao 3º A e ao 3º B',
    )
    const library = { ...course(), kind: 'activity' as const, lessons: null, schoolLibrary: true }
    expect(itemLine(library, { assigned: ['3º A'], running: [] })).toBe(
      'Atividade · atribuída ao 3º A',
    )
    expect(itemLine({ ...library, schoolLibrary: false }, { assigned: [], running: [] })).toBe(
      'Atividade da biblioteca da família',
    )
  })

  test('o tempo, a BNCC por componente e as competências pelo nome', () => {
    expect(itemTime(course())).toBe('3 aulas de 40 min')
    expect(itemTime(course({ lessons: [lesson(1, 40), lesson(2, 70)] }))).toBe(
      '2 aulas, cerca de 110 min',
    )
    expect(itemTime(course({ lessons: [lesson(1, null)] }))).toBe('1 aula')
    expect(itemTime({ lessons: null })).toBeNull()
    const groups = bnccGroups(['EF03CO01', 'EF03CI02', 'EF03CO02'])
    expect(groups.map((g) => g.codes)).toEqual([['EF03CO01', 'EF03CO02'], ['EF03CI02']])
    expect(groups.every((g) => g.label.startsWith('BNCC '))).toBe(true)
    expect(socioLabels({ socioSkills: ['persistir-diante-do-erro'] })).toEqual([
      'Persistir diante do erro',
    ])
  })

  test('o item aberto é o próximo por fazer; os endereços levam a faixa, a turma e o P5', () => {
    expect(suggestedItem([{ done: true }, { done: false, id: 'b' }])).toEqual({
      done: false,
      id: 'b',
    })
    expect(suggestedItem([])).toBeNull()
    expect(
      trilhasHref({ faixa: 'explorador', area: 'criacao-de-jogos', turma: 't', todos: true }),
    ).toBe('/trilhas?faixa=explorador&area=criacao-de-jogos&turma=t&todos=1')
    expect(assignHref({ lessonId: 'aula-1' }, 'turma-1')).toBe(
      '/atividades/atribuir?aula=aula-1&turma=turma-1',
    )
    expect(assignHref({ activityId: 'atv-1' }, null)).toBe('/atividades/atribuir?atividade=atv-1')
    expect(assignHref({ activityId: 'atv-1' }, null, { someStudents: true })).toBe(
      '/atividades/atribuir?atividade=atv-1&para=alunos',
    )
  })
})

describe('os nomes das faixas como a autoria editou (U3)', () => {
  test('com o catálogo, o nome da autoria; sem ele, o padrão do core', async () => {
    const { bandNamesFrom } = await import('@sistemazero/core/band-authoring')
    const { bandName } = await import('../src/lib/school-band-tracks')
    const { zappyTip } = await import('../src/lib/school-classes')
    const names = bandNamesFrom({
      bands: [
        {
          band: 'explorador',
          displayName: 'Exploradores',
          ageLabel: '7 e 8 anos',
          minAge: 7,
          maxAge: 8,
          color: '#123456',
          phrase: '',
          suggestedGrades: [],
          guideCourseId: null,
          capabilities: [],
        },
      ],
      areas: [],
    })
    expect(bandName('explorador', names)).toBe('Exploradores')
    expect(bandName('explorador')).toBe('Explorador')
    expect(zappyTip('explorador', names)).toContain('Na faixa Exploradores')
  })
})
