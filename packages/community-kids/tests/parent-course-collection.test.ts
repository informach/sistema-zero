import { expect, test } from 'bun:test'
import { resolveParentArea } from '../src/app/pais/parent-access'

test('prévia de cursos não prova compra nem ausência de curso para liberar a área parental', () => {
  expect(
    resolveParentArea({
      profilesCount: 0,
      allowance: { kind: 'none' },
      parentCourses: { status: 200, body: { viewMode: 'content_preview', courses: [] } },
    }),
  ).toEqual({ tela: 'indisponivel' })
  expect(
    resolveParentArea({
      profilesCount: 0,
      allowance: { kind: 'none' },
      parentCourses: { status: 200, body: { viewMode: 'study', courses: [] } },
    }),
  ).toEqual({ tela: 'nao-incluido' })
  expect(
    resolveParentArea({
      profilesCount: 1,
      allowance: { kind: 'none' },
      parentCourses: { status: 503, body: null },
    }),
  ).toMatchObject({ tela: 'area' })
})
