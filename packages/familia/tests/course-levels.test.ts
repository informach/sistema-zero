import { describe, expect, test } from 'bun:test'
import { courseKicker, greetingFor, isCourseDone } from '../src/lib/course-levels'
import { lessonNumbers, moduleNumber, nextLessonOf } from '../src/lib/course-outline'
import type { ModuleOutlineView } from '../src/lib/types'

describe('níveis e trilhas', () => {
  test('curso sem eixo ou nível (members antigo) cai em 2D Iniciante', () => {
    expect(courseKicker({})).toBe('Jogos 2D · Iniciante')
    expect(courseKicker({ track: '3d', level: 'avancado' })).toBe('Jogos 3D · Avançado')
  })

  test('concluído pelo marco ou por todas as aulas, nunca por curso vazio', () => {
    expect(isCourseDone({ milestones: { completed: true } })).toBe(true)
    expect(isCourseDone({ progress: { completedLessons: 6, totalLessons: 6 } })).toBe(true)
    expect(isCourseDone({ progress: { completedLessons: 4, totalLessons: 10 } })).toBe(false)
    expect(isCourseDone({ progress: { completedLessons: 0, totalLessons: 0 } })).toBe(false)
    expect(isCourseDone({})).toBe(false)
  })

  test('saudação pela hora de São Paulo', () => {
    expect(greetingFor(new Date('2026-10-19T11:00:00Z'))).toBe('Bom dia')
    expect(greetingFor(new Date('2026-10-19T17:30:00Z'))).toBe('Boa tarde')
    expect(greetingFor(new Date('2026-10-19T23:30:00Z'))).toBe('Boa noite')
    expect(greetingFor(new Date('2026-10-19T06:00:00Z'))).toBe('Boa noite')
  })
})

const lesson = (id: string, completed: boolean, locked: boolean) => ({
  id,
  slug: id,
  title: id,
  sortOrder: 0,
  estimatedMinutes: 20,
  completed,
  locked,
})
const modules: ModuleOutlineView[] = [
  {
    id: 'm1',
    title: 'Comece aqui',
    summary: null,
    sortOrder: 0,
    chest: null,
    lessons: [lesson('a', true, false)],
  },
  {
    id: 'm2',
    title: 'A nave',
    summary: null,
    sortOrder: 1,
    chest: null,
    lessons: [lesson('b', true, false), lesson('c', false, false), lesson('d', false, true)],
  },
]

describe('índice do curso', () => {
  test('numera as aulas no curso inteiro e os módulos com dois dígitos', () => {
    expect([...lessonNumbers(modules).entries()]).toEqual([
      ['a', 1],
      ['b', 2],
      ['c', 3],
      ['d', 4],
    ])
    expect(moduleNumber(0)).toBe('01')
  })

  test('continua pela aula do servidor, senão pela primeira liberada não concluída', () => {
    expect(nextLessonOf({ continueLessonId: 'b', modules })?.number).toBe(2)
    const next = nextLessonOf({ continueLessonId: null, modules })
    expect(next?.lesson.id).toBe('c')
    expect(next?.moduleIndex).toBe(1)
    expect(nextLessonOf({ continueLessonId: 'sumiu', modules })?.lesson.id).toBe('c')
    expect(nextLessonOf({ continueLessonId: null, modules: [] })).toBeNull()
  })
})
