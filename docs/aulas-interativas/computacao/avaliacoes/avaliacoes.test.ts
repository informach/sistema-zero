import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { deriveCompletionPolicy } from '../../../../packages/core/src/activity-attempts'
import { evaluateActivityInteraction } from '../../../../packages/core/src/activity-interactions/evaluate'
import { ActivityPublicationContentSchema } from '../../../../packages/core/src/activity-library/content'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../packages/core/src/activity-library/learner'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '../../../../packages/core/src/activity-manifests'
import { bnccSkillAppliesToBand, findBnccSkill } from '../../../../packages/core/src/bncc'
import { ComputingAssessmentReview } from '../../../../packages/member-shell/src/components/activity-library/computing-assessment-review'
import { lerSimulado } from '../../../../packages/member-shell/src/components/activity-library/explorador-simulado/modelo'
import { tentativaDoSimulado } from '../../../../packages/member-shell/tests/support/simulado-falso'
import { questoes } from './questoes'

for (const band of Object.keys(questoes) as (keyof typeof questoes)[]) {
  test('encerramento de Computação · ' + band, () => {
    const faisca = band === 'faisca'
    const slug = 'computacao-' + band + (faisca ? '-desafio-final' : '-simulado-final')
    const file = resolve(import.meta.dir, '../..', band, 'computacao/avaliacoes', slug + '.json')
    const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
    if (manifest.kind !== 'library') throw Error('Manifesto precisa conter uma biblioteca')
    expect(manifest.library.slug).toBe(slug)
    expect(manifest.activities).toHaveLength(1)
    const content = materializeActivityManifestContent(manifest.activities[0]!.content, randomUUID)
    expect(content.record).toMatchObject({ ageBand: band, learningArea: 'computacao' })
    expect(content.variants.map((variant) => variant.audience)).toEqual(['home', 'professional'])
    expect(content.curricularReferences.map((ref) => ref.code)).toEqual([
      ...new Set(questoes[band].map(([code]) => code)),
    ])
    for (const { code } of content.curricularReferences) {
      const skill = findBnccSkill(code)
      expect(skill?.document).toBe('computacao')
      expect(
        skill &&
          (band === 'realizador'
            ? skill.years.includes('em')
            : bnccSkillAppliesToBand(skill, band)),
      ).toBe(true)
    }
    for (const variant of content.variants) {
      expect(deriveCompletionPolicy(content, variant.id)?.interactionMode).toBe(
        faisca ? 'practice' : 'assessment',
      )
      expect(variant.steps).toHaveLength(faisca ? 6 : 9)
      const learner = toLearnerActivityContent(content, variant.id)
      const review = toActivityAssessmentReview(content, variant.id)
      expect(review).toHaveLength(faisca ? 0 : variant.steps.length)
      for (const [i, step] of variant.steps.entries()) {
        const workspace = learner?.steps[i]?.workspace
        if (workspace?.kind !== 'interactive' || step.workspace.kind !== 'interactive')
          throw Error('Etapa interativa ausente')
        expect(workspace.interaction).not.toHaveProperty('solution')
        const interaction = step.workspace.interaction
        if (interaction.kind !== 'choice') throw Error('Questão sem alternativas')
        const [code, prompt, correct] = questoes[band][i]!
        expect(step.learning?.skillKey).toBe(code)
        expect(interaction.prompt).toBe(prompt)
        expect(interaction.config.choices).toHaveLength(faisca ? 3 : 5)
        expect(interaction.config.choices.some(({ id }) => id === 'blank')).toBe(!faisca)
        if (faisca) expect(interaction.figure?.kind).toBe('illustration')
        else expect(review[i]?.answerId).toBe(interaction.solution.answerId)
        for (const option of interaction.config.choices) {
          const outcome = evaluateActivityInteraction(interaction, {
            kind: 'choice',
            choiceId: option.id,
          })
          expect(outcome.result).toBe(option.label === correct ? 'passed' : 'not_yet')
          expect(outcome.feedback.length).toBeGreaterThan(0)
        }
      }
    }
  })
}

test('a correção de Computação só aparece após a entrega e diferencia acerto de branco', () => {
  const file = resolve(
    import.meta.dir,
    '../../explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json',
  )
  const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
  if (manifest.kind !== 'library') throw Error('Simulado sem biblioteca')
  const content = materializeActivityManifestContent(manifest.activities[0]!.content, randomUUID)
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
  expect(html(done).replaceAll('<!-- -->', '')).toContain('Acertou 1 de 9 questões.')
  expect(html(done)).toContain('Em branco')
  expect(html(done)).toContain('Para rever')
  expect(html(done)).toContain(workspace.interaction.solution.explanation)
  expect(html({ ...done, attempt: { ...done.attempt, state: 'in_progress' } })).toBe('')
})
