import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ComputingAssessmentReview } from '../src/components/activity-library/computing-assessment-review'
import { lerSimulado } from '../src/components/activity-library/explorador-simulado/modelo'
import { tentativaDoSimulado } from './support/simulado-falso'

test('a correção de Computação só aparece após a entrega e diferencia acerto de branco', () => {
  const file = resolve(
    import.meta.dir,
    '../../../docs/aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json',
  )
  const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
  if (manifest.kind !== 'library') throw Error('Simulado sem biblioteca')
  const content = materializeActivityManifestContent(manifest.activities[0]!.content, () =>
    randomUUID(),
  )
  const workspace = content.variants[0]?.steps[0]?.workspace
  if (workspace?.kind !== 'interactive' || workspace.interaction.kind !== 'choice')
    throw Error('Primeira questão sem alternativas')
  const publicacao = ActivityPublicationContentSchema.parse(content)
  const inProgress = tentativaDoSimulado(publicacao).view()
  const second = publicacao.variants[0]?.steps[1]?.workspace
  if (second?.kind !== 'interactive' || second.interaction.kind !== 'choice')
    throw Error('Segunda questão sem alternativas')
  const { answerId } = second.interaction.solution
  const wrong = second.interaction.config.choices.find(
    ({ id }) => id !== answerId && id !== 'blank',
  )
  expect(wrong).toBeDefined()
  const done = tentativaDoSimulado(publicacao, {
    respostas: [workspace.interaction.solution.answerId, wrong!.id],
  }).view()
  expect(inProgress.content.assessmentSubject).toBe('computacao')
  expect(lerSimulado(inProgress.content)).toBeNull()
  const html = (view: typeof done) =>
    renderToStaticMarkup(createElement(ComputingAssessmentReview, { view }))
  expect(html(inProgress)).toBe('')
  expect(html(done)).toContain('Resultado do simulado')
  expect(html(done).replaceAll('<!-- -->', '')).toContain('Acertou 1 de 15 questões.')
  expect(html(done)).toContain('Em branco')
  expect(html(done)).toContain('Para rever')
  expect(html(done)).toContain(workspace.interaction.solution.explanation)
  expect(html({ ...done, attempt: { ...done.attempt, state: 'in_progress' } })).toBe('')
})
