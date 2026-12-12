import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { ActivityDraftViewSchema } from '@sistemazero/core/activity-library'
import { materializeActivityManifestContent } from '../../../core/src/activity-manifests/conversion'
import { createActivityTryHandlers } from '../../src/server/activity-try-handlers'

const manifest = JSON.parse(
  readFileSync(
    new URL(
      '../../../../docs/aulas-interativas/faisca/matematica-olimpica/bibliotecas/importacao/matematica-faisca-basico-01.json',
      import.meta.url,
    ),
    'utf8',
  ),
)
const content = materializeActivityManifestContent(manifest.activities[0].content, () =>
  randomUUID(),
)
const draft = ActivityDraftViewSchema.parse({
  id: randomUUID(),
  activityId: randomUUID(),
  libraryId: randomUUID(),
  version: 3,
  content,
  state: 'active',
  updatedAt: new Date().toISOString(),
})
const handlers = createActivityTryHandlers(async () => ({
  status: 200,
  body: structuredClone(draft),
}))
const variant = draft.content.variants[0]!
const step = variant.steps.find(
  (s) => s.workspace?.kind === 'interactive' && s.workspace.interaction.kind === 'numeric',
)!
if (step.workspace?.kind !== 'interactive' || step.workspace.interaction.kind !== 'numeric')
  throw Error('Referência numérica ausente')
const body = {
  expectedVersion: 3,
  variantId: variant.id,
  stepId: step.id,
  state: { kind: 'numeric', answer: String(step.workspace.interaction.solution.value) },
}
const request = (input: unknown) =>
  new Request('https://admin.example.test/api/activity-library/drafts/' + draft.id + '/try', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  })

test('teste da equipe conserva a recusa da leitura autorizada', async () => {
  const denied = createActivityTryHandlers(async () => ({
    status: 401,
    body: { error: { code: 'UNAUTHORIZED' } },
  }))
  expect((await denied.GET(draft.id)).status).toBe(401)
  expect((await denied.POST(draft.id, request(body))).status).toBe(401)
})
test('leitura projeta o conteúdo do aluno sem gabaritos ou proveniência', async () => {
  const response = await handlers.GET(draft.id)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const text = await response.text()
  expect(text.includes('"solution"')).toBe(false)
  expect(text.includes('"provenance"')).toBe(false)
  expect(JSON.parse(text).variants[0].steps.length).toBe(2)
})
test('conferência usa o gabarito salvo, sem alterar o rascunho', async () => {
  const before = JSON.stringify(draft)
  const correct = await handlers.POST(draft.id, request(body))
  expect(correct.status).toBe(200)
  expect((await correct.json()).result).toBe('passed')
  const wrong = await handlers.POST(
    draft.id,
    request({ ...body, state: { kind: 'numeric', answer: '999' } }),
  )
  expect((await wrong.json()).result).toBe('not_yet')
  expect(JSON.stringify(draft)).toBe(before)
})
test('conferência recusa versão antiga, etapa de outra variante e gabarito no comando', async () => {
  expect((await handlers.POST(draft.id, request({ ...body, expectedVersion: 2 }))).status).toBe(409)
  expect(
    (await handlers.POST(draft.id, request({ ...body, variantId: randomUUID() }))).status,
  ).toBe(404)
  expect(
    (await handlers.POST(draft.id, request({ ...body, solution: { value: 999 } }))).status,
  ).toBe(400)
  expect(
    (
      await handlers.POST(
        draft.id,
        request({ ...body, state: { kind: 'choice', choiceId: randomUUID() } }),
      )
    ).status,
  ).toBe(400)
})
test('resposta excessiva e rascunho arquivado não são testados', async () => {
  expect(
    (
      await handlers.POST(
        draft.id,
        request({ ...body, state: { kind: 'numeric', answer: '9'.repeat(130 * 1024) } }),
      )
    ).status,
  ).toBe(400)
  const archived = createActivityTryHandlers(async () => ({
    status: 200,
    body: { ...draft, state: 'archived' },
  }))
  expect((await archived.GET(draft.id)).status).toBe(409)
  expect((await handlers.GET('not-an-id')).status).toBe(404)
})
