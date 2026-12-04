import { describe, expect, test } from 'bun:test'
import {
  type CourseHealthLesson,
  type CourseHealthView,
  courseHealthHighlights,
  healthCount,
  healthRate,
  minuteRangeLabel,
} from './index'

/** "O que olhar primeiro" da Saúde do curso (melhoria do admin, Lote 11). */
const lesson = (overrides: Partial<CourseHealthLesson>): CourseHealthLesson => ({
  lessonId: crypto.randomUUID(),
  title: 'Aula',
  moduleTitle: 'Módulo',
  reached: 40,
  completed: 30,
  completedRate: 0.75,
  questions: 0,
  busiestMinute: null,
  hasMaterials: false,
  downloaded: null,
  completedSinceDownloads: null,
  ...overrides,
})

const view = (
  lessons: CourseHealthLesson[],
  returnRate: number | null = 0.5,
): CourseHealthView => ({
  courseId: crypto.randomUUID(),
  title: 'Vilão em aliado',
  starters: 40,
  finishers: 20,
  eligibleForReturn: 30,
  returned: 15,
  returnRate,
  downloadsSince: '2026-11-01T00:00:00.000Z',
  lessons,
})

describe('Saúde do curso', () => {
  test('o piso de 10 esconde o número e a razão', () => {
    expect(healthCount(9)).toBeNull()
    expect(healthCount(10)).toBe(10)
    expect(healthRate(null, 40)).toBeNull()
    expect(healthRate(30, 40)).toBe(0.75)
  })

  test('aponta a maior queda, a aula com mais dúvidas, o material e a volta', () => {
    const highlights = courseHealthHighlights(
      view(
        [
          lesson({ title: 'Primeira', completedRate: 0.9 }),
          lesson({
            title: 'Segunda',
            completedRate: 0.6,
            questions: 8,
            busiestMinute: { minute: 3, questions: 5 },
          }),
          lesson({
            title: 'Terceira',
            completedRate: 0.55,
            hasMaterials: true,
            completed: 22,
            downloaded: null,
          }),
        ],
        0.1,
      ),
    )
    expect(highlights.map((item) => item.kind)).toEqual(['queda', 'duvidas', 'volta'])
    expect(highlights[0]?.text).toContain('"Segunda", 30% a menos')
    expect(highlights[1]?.text).toBe(
      'A aula "Segunda" tem 8 dúvidas; 5 delas entre 3:00 e 3:59 do vídeo.',
    )
    expect(highlights[2]?.text).toBe(
      'Só 10% voltaram ao curso 30 dias depois da primeira aula concluída.',
    )
  })

  test('nada para olhar quando os números estão bem ou escondidos', () => {
    expect(
      courseHealthHighlights(
        view([lesson({ completedRate: null }), lesson({ completedRate: 0.7 })], null),
      ),
    ).toEqual([])
    // Base pequena desde que a contagem começou: o "menos de 10" não diz nada.
    expect(
      courseHealthHighlights(
        view([lesson({ hasMaterials: true, completedSinceDownloads: 20, downloaded: null })]),
      ),
    ).toEqual([])
  })

  test('o material compara com quem concluiu desde que a contagem começou', () => {
    // 400 concluíram desde sempre, mas só 40 desde a contagem; 30 baixaram: está bem.
    expect(
      courseHealthHighlights(
        view([
          lesson({
            hasMaterials: true,
            completed: 400,
            completedSinceDownloads: 40,
            downloaded: 30,
          }),
        ]),
      ),
    ).toEqual([])
    // Base grande e "menos de 10" baixando: com certeza é pouca gente.
    const poucos = courseHealthHighlights(
      view([
        lesson({
          title: 'Com material',
          hasMaterials: true,
          completedSinceDownloads: 100,
          downloaded: null,
        }),
      ]),
    )
    expect(poucos.map((item) => item.kind)).toEqual(['material'])
    expect(minuteRangeLabel(0)).toBe('entre 0:00 e 0:59')
    expect(minuteRangeLabel(61)).toBe('entre 1:01:00 e 1:01:59')
  })
})
