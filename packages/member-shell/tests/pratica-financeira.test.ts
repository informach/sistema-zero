import { expect, test } from 'bun:test'
import { bibliotecasFinanceiras } from '../src/server/bibliotecas-financeiras'

for (const app of ['familia', 'escola'] as const) {
  test('Três níveis com 36 casos de reflexão acessíveis no curso certo · ' + app, () => {
    const slug =
      'educacao-financeira-realizador-' + (app === 'familia' ? 'responsaveis' : 'educadores')
    const course = { slug, viewMode: 'study' }
    expect(bibliotecasFinanceiras(app, { slug, viewMode: 'content_preview' })).toBeNull()
    expect(bibliotecasFinanceiras(app === 'familia' ? 'escola' : 'familia', course)).toBeNull()
    expect(
      bibliotecasFinanceiras(app, { ...course, slug: 'educacao-financeira-realizador' }),
    ).toBeNull()
    const libs = bibliotecasFinanceiras(app, course)
    expect(libs?.map((x) => x.nome)).toEqual(['Básico', 'Intermediário', 'Avançado'])
    const cases = libs?.flatMap((l) => l.casos) ?? []
    expect(new Set(cases.map((c) => c.id)).size).toBe(36)
    for (const c of cases) {
      expect(c.pergunta.trim().length).toBeGreaterThan(10)
      expect(c.criterios.length).toBeGreaterThanOrEqual(2)
      expect(c.exemplo.length).toBeGreaterThan(10)
    }
  })
}
