import { expect, test } from 'bun:test'
import { SERVER_BLOCK_CATALOG } from '../blockly/blockCatalog'
import { PYTHON_MULTIPLAYER_CODECS } from '../python/extensions/multiplayer/catalog'
import { hasStudioLanguageAchievement } from './courseLanguageAccess'

test('a known achievement belongs only to its catalog language', () => {
  expect(hasStudioLanguageAchievement('javascript', ['sz_js_array_push'])).toBe(true)
  expect(hasStudioLanguageAchievement('python', ['sz_js_array_push'])).toBe(false)
  expect(hasStudioLanguageAchievement('python', ['sz_py_pass'])).toBe(true)
  expect(hasStudioLanguageAchievement('javascript', ['sz_py_pass'])).toBe(false)
  for (const language of ['javascript', 'python'] as const) {
    expect(hasStudioLanguageAchievement(language, [])).toBe(false)
    expect(hasStudioLanguageAchievement(language, ['sz_js_unknown', 'sz_py_unknown'])).toBe(false)
    expect(hasStudioLanguageAchievement(language, ['sz_js_array_push', 'sz_py_pass'])).toBe(true)
  }
})

test('Multiplayer blocks earned in a lesson or a library open no free creation on their own (MP-30)', () => {
  const javaScript = SERVER_BLOCK_CATALOG.filter(
    ({ extension }) => extension === 'multiplayer',
  ).map(({ type }) => type)
  const python = PYTHON_MULTIPLAYER_CODECS.map(({ id }) => id)
  expect(javaScript.length).toBeGreaterThan(0)
  expect(python.length).toBeGreaterThan(0)
  expect(hasStudioLanguageAchievement('javascript', javaScript)).toBe(false)
  expect(hasStudioLanguageAchievement('python', python)).toBe(false)
  expect(hasStudioLanguageAchievement('javascript', [...javaScript, 'sz_js_array_push'])).toBe(true)
  expect(hasStudioLanguageAchievement('python', [...python, 'sz_py_pass'])).toBe(true)
})
