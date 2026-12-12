import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import {
  learningDocumentScopeKey,
  learningProfileSelectionFromRequest,
  withLearningProfileHref,
} from '../src/lib/learning-profile-selection'

const profileId = randomUUID(),
  otherProfile = randomUUID(),
  accountId = randomUUID(),
  sessionId = randomUUID()

test('URL direta de conta ou gestão parental não seleciona o histórico de estudo', () => {
  for (const path of [
    '/conta',
    '/conta/compras',
    '/minha-familia',
    '/aprender/bibliotecas',
    '/ajuda/entrar',
  ]) {
    expect(
      learningProfileSelectionFromRequest(
        new Request(`https://familia.test${path}?perfilDeEstudo=${profileId}`),
      ),
    ).toMatchObject({ state: 'valid', profileId: null })
  }
})

test('URL e cabeçalho são intenções correlacionadas; duplicata ou perfil inválido falha fechado', () => {
  expect(
    learningProfileSelectionFromRequest(
      new Request(`https://familia.test/?perfilDeEstudo=${profileId}`),
    ),
  ).toMatchObject({ state: 'valid', profileId })
  expect(
    learningProfileSelectionFromRequest(
      new Request('https://familia.test/api/test', {
        headers: { [OWNED_LEARNING_PROFILE_HEADER]: profileId, 'x-sz-session': sessionId },
      }),
    ),
  ).toMatchObject({ state: 'valid', profileId, documentSessionId: sessionId })
  expect(
    learningProfileSelectionFromRequest(
      new Request('https://familia.test/', {
        headers: { [OWNED_LEARNING_PROFILE_HEADER]: profileId },
      }),
    ),
  ).toMatchObject({ state: 'valid', profileId: null })
  for (const url of [
    'https://familia.test/?perfilDeEstudo=invalid',
    `https://familia.test/?perfilDeEstudo=${profileId}&perfilDeEstudo=${otherProfile}`,
    'https://familia.test/?perfilDeEstudo=',
  ])
    expect(learningProfileSelectionFromRequest(new Request(url)).state).toBe('invalid')
  expect(
    learningProfileSelectionFromRequest(
      new Request(`https://familia.test/api/test?perfilDeEstudo=${profileId}`, {
        headers: { [OWNED_LEARNING_PROFILE_HEADER]: otherProfile },
      }),
    ).state,
  ).toBe('invalid')
})

test('links preservam caminho, demais parâmetros e âncora; destino externo não recebe perfil', () => {
  const href = withLearningProfileHref('/cursos/a?a=1&a=2#bloco', profileId)
  const parsed = new URL(href, 'https://familia.test')
  expect(parsed.pathname).toBe('/cursos/a')
  expect(parsed.searchParams.getAll('a')).toEqual(['1', '2'])
  expect(parsed.searchParams.get('perfilDeEstudo')).toBe(profileId)
  expect(parsed.hash).toBe('#bloco')
  expect(withLearningProfileHref(href, otherProfile)).toContain(`perfilDeEstudo=${otherProfile}`)
  expect(withLearningProfileHref(href, null)).toBe('/cursos/a?a=1&a=2#bloco')
  for (const external of [
    'https://externo.test/',
    '//externo.test/',
    'mailto:aluno@example.test',
    '#bloco',
  ])
    expect(withLearningProfileHref(external, profileId)).toBe(external)
})

test('conta, sujeito selecionado e sessão distinguem filas e rascunhos de outras montagens', () => {
  const key = learningDocumentScopeKey({ accountId, sessionId, profileId })
  expect(key).not.toBe(learningDocumentScopeKey({ accountId, sessionId, profileId: null }))
  expect(key).not.toBe(learningDocumentScopeKey({ accountId, sessionId, profileId: otherProfile }))
  expect(key).not.toBe(learningDocumentScopeKey({ accountId, sessionId: randomUUID(), profileId }))
  expect(key).not.toBe(learningDocumentScopeKey({ accountId: randomUUID(), sessionId, profileId }))
})
