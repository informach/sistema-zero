import { expect, test } from 'bun:test'
import type { HomeData, StudyCourseItem } from '../src/lib/home-data'
import { cursosDaConta } from '../src/lib/inicio'
import { focoAdulto, prazoDoCurso } from '../src/lib/inicio-adulto'

const curso = {
  courseId: 'a',
  courseSlug: 'curso-a',
  title: 'Curso A',
  subtitle: null,
  coverImageUrl: null,
  accessReason: 'direct-purchase',
  progress: { completedLessons: 1, totalLessons: 3 },
  continueLessonId: 'aula-2',
  access: { accessType: 'course', expiresAt: '2027-06-01T00:30:00.000Z' },
} as StudyCourseItem
const conta = {
  myCourses: [curso],
  nextCourse: curso,
  course: null,
  next: null,
  semPlanoConfirmado: true,
  vagaParaCrianca: false,
  savedCourses: { state: 'ok', value: [] },
  catalog: { state: 'ok', value: [] },
} as unknown as HomeData

test('a assinatura só é sugerida com compras individuais e ausência de plano confirmada', () => {
  expect(focoAdulto(conta).avulso).toBe(true)
  for (const variante of [
    { semPlanoConfirmado: false },
    { semPlanoConfirmado: undefined },
    { vagaParaCrianca: true },
    { myCourses: [] },
    { myCourses: [curso, { ...curso, accessReason: 'parents' as const }] },
  ]) {
    expect(focoAdulto({ ...conta, ...variante }).avulso).toBe(false)
  }
})

test('o prazo usa a matrícula individual e a hora de Brasília, inclusive na virada do dia', () => {
  expect(prazoDoCurso(curso)).toContain('31/05/2027')
  expect(prazoDoCurso(curso)).toContain('21:30')
  for (const expiresAt of [null, 'invalido'])
    expect(prazoDoCurso({ ...curso, access: { ...curso.access, expiresAt } })).toBeNull()
  expect(prazoDoCurso({ ...curso, accessReason: 'parents' })).toBeNull()
})

test('respeita a ordem dos interesses mesmo quando o Kids ficou para depois', () => {
  const editada = { ...conta, semPlanoConfirmado: false, boasVindas: 'child_later' as const }
  expect(focoAdulto({ ...editada, propositos: ['acompanhar', 'criar', 'aprender'] }).criar).toBe(
    true,
  )
  expect(focoAdulto({ ...editada, propositos: ['aprender', 'criar'] }).criar).toBe(false)
  expect(
    focoAdulto({ ...editada, diretorioFalhou: true, boasVindas: 'me_and_child_now' }).agora,
  ).toBe(false)
})

test('a outra compra continua visível depois da conclusão sem repetir o curso em destaque', () => {
  const fim = {
    ...curso,
    courseId: 'b',
    courseSlug: 'curso-b',
    progress: { ...curso.progress, completedLessons: 3 },
  }
  const comDois = { ...conta, myCourses: [fim, curso] }
  expect(cursosDaConta(comDois).map((c) => c.courseId)).toEqual(['a', 'b'])
  expect(cursosDaConta(comDois, 'a').map((c) => c.courseId)).toEqual(['b'])
})
