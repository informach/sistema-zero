import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { isLearningProfilePath, learningNavigationTarget } from '../src/lib/learning-navigation'

test('learning links preserve profile while account, billing and parental routes open a new document', () => {
  const profile = randomUUID()
  expect(learningNavigationTarget('/cursos/jogos?a=1&a=2#parte', profile)).toEqual({
    href: `/cursos/jogos?a=1&a=2&perfilDeEstudo=${profile}#parte`,
    profileId: profile,
    documentNavigation: false,
  })
  for (const path of [
    '/conta',
    '/conta/assinaturas',
    '/minha-familia',
    '/pacote',
    '/kids',
    '/ajuda/entrar',
    '/aprender/bibliotecas',
    '/aprender/bibliotecas/experimentar',
  ]) {
    expect(learningNavigationTarget(`${path}?perfilDeEstudo=${profile}#fim`, profile)).toEqual({
      href: `${path}#fim`,
      profileId: null,
      documentNavigation: true,
    })
  }
  expect(isLearningProfilePath('/cursos-alheios')).toBe(false)
})

test('explicit profile transition creates a document; fragments, external URLs and account context stay unchanged', () => {
  const profile = randomUUID(),
    other = randomUUID()
  expect(
    learningNavigationTarget(`/aprender?perfilDeEstudo=${profile}`, null).documentNavigation,
  ).toBe(true)
  expect(
    learningNavigationTarget(`/aprender?perfilDeEstudo=${other}`, profile).documentNavigation,
  ).toBe(true)
  expect(learningNavigationTarget('?pagina=2', profile, '/aprender')).toEqual({
    href: `?pagina=2&perfilDeEstudo=${profile}`,
    profileId: profile,
    documentNavigation: false,
  })
  for (const href of ['https://example.invalid/cursos', '//example.invalid/cursos'])
    expect(learningNavigationTarget(href, profile)).toEqual({
      href,
      profileId: null,
      documentNavigation: true,
    })
  for (const href of ['#parte', 'mailto:help@example.invalid'])
    expect(learningNavigationTarget(href, profile)).toEqual({
      href,
      profileId: profile,
      documentNavigation: false,
    })
  expect(learningNavigationTarget('/cursos/teste', null)).toEqual({
    href: '/cursos/teste',
    profileId: null,
    documentNavigation: false,
  })
})

test('URL objects preserve repeated queries and search precedence without mutating the input', () => {
  const profile = randomUUID(),
    query = { tag: ['a', 'b'], page: 2 },
    href = { pathname: '/aprender', query, hash: 'parte' }
  expect(learningNavigationTarget(href, profile)).toEqual({
    href: { ...href, query: { ...query, perfilDeEstudo: profile } },
    profileId: profile,
    documentNavigation: false,
  })
  expect(href.query).toBe(query)
  expect(href.query).toEqual({ tag: ['a', 'b'], page: 2 })
  expect(
    learningNavigationTarget(
      { pathname: '/aprender', search: '?tag=a&tag=b', query: { ignored: true } },
      profile,
    ),
  ).toEqual({
    href: {
      pathname: '/aprender',
      search: `?tag=a&tag=b&perfilDeEstudo=${profile}`,
      query: undefined,
    },
    profileId: profile,
    documentNavigation: false,
  })
  const external = { protocol: 'https:', host: 'example.invalid', pathname: '/cursos' }
  expect(learningNavigationTarget(external, profile).href).toBe(external)
  const fragment = { hash: 'parte' }
  expect(learningNavigationTarget(fragment, profile).href).toBe(fragment)
  const switched = learningNavigationTarget(`/aprender?perfilDeEstudo=${profile}`, null)
  expect(learningNavigationTarget('/aprender', switched.profileId).href).toBe(
    `/aprender?perfilDeEstudo=${profile}`,
  )
})

test('malformed or duplicated profile intent never becomes another learning context', () => {
  const profile = randomUUID()
  expect(() => learningNavigationTarget('/aprender?perfilDeEstudo=invalid', profile)).toThrow()
  expect(() =>
    learningNavigationTarget(
      `/aprender?perfilDeEstudo=${profile}&perfilDeEstudo=${profile}`,
      profile,
    ),
  ).toThrow()
  expect(() =>
    learningNavigationTarget(
      { pathname: '/aprender', query: { perfilDeEstudo: [profile, profile] } },
      profile,
    ),
  ).toThrow()
})
