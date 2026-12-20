/** Conferência independente pelos contratos e avaliadores reais do servidor. */
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { initialArquitetoPlay } from '../../../../packages/core/src/activity-games/arquiteto-financas'
import { initialConstructorPlay } from '../../../../packages/core/src/activity-games/construtor-financas'
import { initialInventorPlay } from '../../../../packages/core/src/activity-games/inventor-financas'
import { toLearnerActivityInteraction } from '../../../../packages/core/src/activity-interactions'
import { evaluateActivityInteraction } from '../../../../packages/core/src/activity-interactions/evaluate'
import { toLearnerActivityContent } from '../../../../packages/core/src/activity-library'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../packages/core/src/activity-manifests'
import { isLearningManifest } from '../../../../packages/core/src/learning'

import { isFaiscaGameActivityCompleta } from '../../../../packages/core/src/learning/faisca-game-server'

const root = resolve(import.meta.dir, '../../../..')
const json = (path: string): unknown => JSON.parse(readFileSync(resolve(root, path), 'utf8'))
type Catalog = {
  courses: { lessons: string[] }[]
  libraries: { slug: string; activities: number; files: string[] }[]
  tracks: unknown[]
}
const catalog = json(
  'docs/aulas-interativas/educacao-financeira/_producao/catalogo-nativo.json',
) as Catalog
let manifests = 0
let activities = 0
let steps = 0
let closedChecks = 0
let lessons = 0
const checked = new Set<string>()
const games = new Map([
  ['educacao-financeira-inventor-basico', 46],
  ['educacao-financeira-inventor-intermediario', 46],
  ['educacao-financeira-inventor-avancado', 46],
  ['educacao-financeira-arquiteto-basico', 48],
  ['educacao-financeira-arquiteto-intermediario', 48],
  ['educacao-financeira-arquiteto-avancado', 48],
  ['educacao-financeira-visionario-basico', 48],
  ['educacao-financeira-visionario-intermediario', 48],
  ['educacao-financeira-visionario-avancado', 48],
  ['educacao-financeira-realizador-basico', 48],
  ['educacao-financeira-realizador-intermediario', 48],
  ['educacao-financeira-realizador-avancado', 48],
  ['educacao-financeira-construtor-basico', 44],
  ['educacao-financeira-construtor-intermediario', 44],
  ['educacao-financeira-construtor-avancado', 44],
  ['educacao-financeira-explorador-basico', 44],
  ['educacao-financeira-explorador-intermediario', 44],
  ['educacao-financeira-explorador-avancado', 44],
  ['educacao-financeira-faisca-basico', 9],
  ['educacao-financeira-faisca-intermediario', 17],
  ['educacao-financeira-faisca-avancado', 17],
])
for (const [slug, count] of games) {
  const matches = catalog.libraries.filter((library) => library.slug === slug)
  assert.equal(matches.length, 1, slug)
  assert.equal(matches[0]?.activities, count, slug)
  assert.deepEqual(matches[0]?.files, [
    `docs/aulas-interativas/${slug.split('-')[2]}/educacao-financeira/nativo/${slug}-jogos-03.biblioteca.json`,
  ])
}
for (const library of catalog.libraries) {
  const previous = activities
  for (const path of library.files) {
    const manifest = ActivityManifestSchema.parse(json(path))
    assert.equal(manifest.kind, 'library')
    if (manifest.kind !== 'library') continue
    assert.equal(manifest.library.slug, library.slug, path)
    if (games.has(library.slug)) assert.equal(manifest.contentVersion, 3, path)
    manifests++
    for (const entry of manifest.activities) {
      assert(!checked.has(entry.key), `Identidade duplicada: ${entry.key}`)
      checked.add(entry.key)
      activities++
      let sequence = 0
      const content = materializeActivityManifestContent(entry.content, () => {
        sequence++
        return `00000000-0000-4000-8000-${sequence.toString(16).padStart(12, '0')}`
      })
      const variant = content.variants[0]!
      if (games.has(library.slug)) {
        assert.equal(variant.steps.length, 3, entry.key)
        for (const { workspace } of variant.steps) {
          assert(
            workspace?.kind === 'interactive' && workspace.interaction.kind === 'faisca_game',
            entry.key,
          )
        }
      }
      const learner = toLearnerActivityContent(content, variant.id)
      assert(learner)
      assert(!JSON.stringify(learner).includes('sampleResponse'))
      assert(
        !/olitef-[a-z0-9-]+/.test(JSON.stringify(learner)),
        'Identidade interna no texto do aluno',
      )
      assert(
        content.variants.every((v) => v.prerequisites.every((p) => !p.startsWith('olitef-'))),
        'Requisito precisa de título legível',
      )
      for (const step of variant.steps) {
        assert(step.workspace, entry.key)
        if (step.workspace.kind !== 'interactive') continue
        steps++
        const definition = step.workspace.interaction
        const publicData = toLearnerActivityInteraction(definition)
        assert(!Object.hasOwn(publicData, 'solution'))
        if (
          definition.kind === 'faisca_game' &&
          (definition.config.mechanic === 'fin_arquiteto' ||
            definition.config.mechanic === 'fin_visionario' ||
            definition.config.mechanic === 'fin_realizador')
        ) {
          const { solution, config } = definition
          assert.equal(
            library.slug,
            config.mechanic === 'fin_realizador'
              ? 'educacao-financeira-realizador-' + (config.tier ?? 'basico')
              : config.mechanic === 'fin_visionario'
                ? 'educacao-financeira-visionario-' + (config.tier ?? 'basico')
                : 'educacao-financeira-arquiteto-' + (config.tier ?? 'basico'),
          )
          assert(solution.mechanic === config.mechanic)
          for (const values of solution.accepted) {
            const play: ReturnType<typeof initialArquitetoPlay> = {
              mechanic: solution.mechanic,
              ...((solution.mechanic === 'fin_visionario' ||
                solution.mechanic === 'fin_realizador') &&
              solution.investigation !== undefined
                ? { investigation: solution.investigation }
                : {}),
              values,
              reason: solution.reason,
              proving: solution.reason >= 0,
            }
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play }).result,
              'passed',
            )
            const wrong: ReturnType<typeof initialArquitetoPlay> =
              solution.reason >= 0
                ? { ...play, reason: (play.reason + 1) % 3 }
                : initialArquitetoPlay(config)
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play: wrong }).result,
              'not_yet',
            )
            closedChecks += 2
          }
        } else if (
          definition.kind === 'faisca_game' &&
          definition.config.mechanic === 'fin_inventor'
        ) {
          const { solution, config } = definition
          assert.equal(library.slug, 'educacao-financeira-inventor-' + (config.tier ?? 'basico'))
          assert(solution.mechanic === 'fin_inventor')
          for (const values of solution.accepted) {
            const play: ReturnType<typeof initialInventorPlay> = {
              mechanic: solution.mechanic,
              values,
              reason: solution.reason,
              proving: solution.reason >= 0,
            }
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play }).result,
              'passed',
            )
            const wrong: ReturnType<typeof initialInventorPlay> =
              solution.reason >= 0
                ? { ...play, reason: (play.reason + 1) % 3 }
                : initialInventorPlay(config)
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play: wrong }).result,
              'not_yet',
            )
            closedChecks += 2
          }
        } else if (
          definition.kind === 'faisca_game' &&
          definition.config.mechanic === 'fin_construtor'
        ) {
          const { solution, config } = definition
          assert(solution.mechanic === 'fin_construtor')
          assert.equal(config.tier ?? 'basico', library.slug.split('-').at(-1))
          const twice = !config.tier && config.game === 1 && config.round === 3
          for (const values of solution.accepted) {
            const first = twice ? solution.accepted.find((x) => x !== values) : undefined
            const play: ReturnType<typeof initialConstructorPlay> = {
              mechanic: solution.mechanic,
              values,
              reason: solution.reason,
              proving: config.round === 3,
              ...(first ? { first } : {}),
            }
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play }).result,
              'passed',
            )
            const wrong =
              config.round === 3
                ? { ...play, reason: (play.reason + 1) % 3 }
                : initialConstructorPlay(config)
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play: wrong }).result,
              'not_yet',
            )
            closedChecks += 2
          }
        } else if (definition.kind === 'faisca_game' && definition.config.mechanic === 'vila') {
          assert(definition.solution.mechanic === 'vila')
          for (const play of definition.solution.accepted) {
            const wrong =
              play.answer < 0
                ? { ...play, links: [1, 0] }
                : { ...play, answer: play.answer === 0 ? 1 : 0 }
            assert.equal(
              evaluateActivityInteraction(definition, { kind: 'faisca_game', play }).result,
              'passed',
            )
            assert.equal(
              evaluateActivityInteraction(definition, {
                kind: 'faisca_game',
                play: wrong as typeof play,
              }).result,
              'not_yet',
            )
            closedChecks += 2
          }
        } else if (definition.kind === 'choice') {
          for (const option of definition.config.choices) {
            const result = evaluateActivityInteraction(definition, {
              kind: 'choice',
              choiceId: option.id,
            })
            assert.equal(
              result.result,
              option.id === definition.solution.answerId ? 'passed' : 'not_yet',
            )
            closedChecks++
          }
        } else if (definition.kind === 'numeric') {
          const value = String(definition.solution.value).replace('.', ',')
          assert.equal(
            evaluateActivityInteraction(definition, { kind: 'numeric', answer: value }).result,
            'passed',
          )
          assert.equal(
            evaluateActivityInteraction(definition, {
              kind: 'numeric',
              answer: String(definition.solution.value + 10),
            }).result,
            'not_yet',
          )
          closedChecks += 2
        } else if (definition.kind === 'justification') {
          assert.equal(
            evaluateActivityInteraction(definition, {
              kind: 'justification',
              answer: 'Eu comparei os dados do caso.',
            }).result,
            'recorded',
          )
        }
      }
    }
  }
  assert.equal(activities - previous, library.activities, library.slug)
}
for (const course of catalog.courses) {
  for (const path of course.lessons) {
    const aula = json(path)
    assert(isLearningManifest(aula), `Manifesto de aula inválido: ${path}`)
    if (
      aula.courseSlug === 'educacao-financeira-faisca' ||
      aula.courseSlug === 'educacao-financeira-explorador'
    ) {
      const pratica = aula.blocks.find((b) => b.key === 'faca-voce')
      assert(
        pratica &&
          'content' in pratica &&
          pratica.content?.kind === 'interactive' &&
          pratica.content.required,
        path,
      )
      const atividade = pratica.content.activity
      assert(
        atividade.type === 'faisca-game' &&
          atividade.momentos.length === 2 &&
          isFaiscaGameActivityCompleta(atividade),
        path,
      )
      assert(
        aula.sections?.some(
          (s) => s.intent === 'application' && s.completion?.blockIds.includes('faca-voce'),
        ),
        path,
      )
    }
    lessons++
  }
}
assert.equal(catalog.courses.length, 9)
assert.equal(lessons, 127)
assert.equal(catalog.tracks.length, 9)
const report = {
  courses: 9,
  lessonPlacements: lessons,
  libraries: catalog.libraries.length,
  manifests,
  activities,
  steps,
  closedChecks,
  errors: [],
  limits: [
    'Não valida compreensão com estudantes.',
    'Não comprova importação ou publicação remota.',
    'Em produção, a publicação exige revisão independente.',
  ],
}
writeFileSync(
  resolve(import.meta.dir, 'verificacao-nativa.json'),
  `${JSON.stringify(report, null, 2)}\n`,
)
console.log(JSON.stringify(report))
