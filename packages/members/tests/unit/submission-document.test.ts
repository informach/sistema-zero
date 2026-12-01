import { expect, test } from 'bun:test'
import { ValidationError } from '@sistemazero/core/errors'
import { PayloadTooLargeError } from '@sistemazero/core/http'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createLessonAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import { MAX_STUDIO_PROJECT_CHARS } from '../../src/domain/course/lesson-block'
import {
  assertSubmissionDocumentSize,
  assertSubmissionTriangleLimit,
  prepareInlineSubmissionDocument,
  submissionNote,
} from '../../src/domain/learning/submission-document'
import { authoringFixture } from '../fakes/studio-authoring-policy'

test('recado canônico conserva fala somente quando existe texto e aplica o limite após trim', () => {
  expect(submissionNote('  Meu jogo  ', true)).toEqual({ note: 'Meu jogo', noteSpoken: true })
  expect(submissionNote('   ', true)).toEqual({ note: null, noteSpoken: false })
  expect(submissionNote(undefined, false)).toEqual({ note: null, noteSpoken: false })
  expect(submissionNote(` ${'a'.repeat(1000)} `, false).note).toHaveLength(1000)
  expect(() => submissionNote('a'.repeat(1001), true)).toThrow(ValidationError)
})

test('Pinta usa o transporte canônico real e rejeita documento parcial', () => {
  const wire = pintaAssetToWire(createLessonAsset('pixel-sprite', 32, 'heroi'))
  expect(prepareInlineSubmissionDocument('pinta', wire)).toEqual({
    project: wire,
    triangleCount: null,
  })
  expect(() => prepareInlineSubmissionDocument('pinta', { name: 'incompleto' })).toThrow(
    ValidationError,
  )
})

test('Molda prepara documento sem limite atual para sondar recibo e impõe limite autoral só ao efeito novo', () => {
  const wire = sceneToJson(
    createLessonSceneDocument({
      start: { kind: 'template', templateId: 'nave' },
      modelName: 'nave',
      id: 'modelo',
    }),
  )
  const prepared = prepareInlineSubmissionDocument('molda', wire)
  expect(prepared.project).toEqual(wire)
  expect(prepared.triangleCount).toBeGreaterThan(4)
  expect(() => assertSubmissionTriangleLimit(prepared.triangleCount, 4)).toThrow(ValidationError)
  expect(() => prepareInlineSubmissionDocument('molda', wire, 4)).toThrow(ValidationError)
  expect(() => prepareInlineSubmissionDocument('molda', { version: 0 })).toThrow(ValidationError)
})

test('Estúdio preserva snapshot JavaScript existente e valida estrutura do ambiente Python', async () => {
  const legacy = { formatVersion: 2, name: 'Projeto', files: { 'index.html': '<p>Oi</p>' } }
  expect(prepareInlineSubmissionDocument('studio', legacy)).toEqual({
    project: legacy,
    triangleCount: null,
  })
  const { project } = await authoringFixture('python', 'classic')
  const copy = structuredClone(project)
  expect(prepareInlineSubmissionDocument('studio', project).project).toEqual(copy)
  expect(project).toEqual(copy)
  expect(() => prepareInlineSubmissionDocument('studio', { ...project, runtime: null })).toThrow(
    ValidationError,
  )
})

test('limite de armazenamento vale também para snapshot de galeria e documento ausente é inválido', () => {
  expect(() =>
    assertSubmissionDocumentSize('studio', { payload: 'a'.repeat(MAX_STUDIO_PROJECT_CHARS) }),
  ).toThrow(PayloadTooLargeError)
  expect(() => assertSubmissionDocumentSize('studio', undefined)).toThrow(ValidationError)
})
