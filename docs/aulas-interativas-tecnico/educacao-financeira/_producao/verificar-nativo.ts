/** Conferência independente pelos contratos e avaliadores reais do servidor. */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { initialArquitetoPlay } from '../../../../packages/core/src/activity-games/arquiteto-financas'
import { initialConstructorPlay } from '../../../../packages/core/src/activity-games/construtor-financas'
import { initialInventorPlay } from '../../../../packages/core/src/activity-games/inventor-financas'
import { toLearnerActivityInteraction } from '../../../../packages/core/src/activity-interactions'
import { evaluateActivityInteraction } from '../../../../packages/core/src/activity-interactions/evaluate'
import {
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../../../../packages/core/src/activity-library'
import {
  ActivityManifestSchema,
  materializeActivityManifestContent,
} from '../../../../packages/core/src/activity-manifests'
import { AGE_BAND_DEFINITIONS, AgeBandSchema } from '../../../../packages/core/src/age-bands'
import {
  evaluateLearning,
  isLearningManifest,
  publicInteractiveBlock,
} from '../../../../packages/core/src/learning'
import { isFaiscaGameActivityCompleta } from '../../../../packages/core/src/learning/faisca-game-server'
import { lerSimulado } from '../../../../packages/member-shell/src/components/activity-library/explorador-simulado/modelo'

const root = resolve(import.meta.dir, '../../../..')
const json = (path: string): unknown => JSON.parse(readFileSync(resolve(root, path), 'utf8'))
type Catalog = {
  courses: { lessons: string[] }[]
  libraries: { profile: string; tier: string; slug: string; activities: number; files: string[] }[]
  tracks: { profile: string; ageBand: string; items: { kind: string; slug: string }[] }[]
}
const catalog = json(
  'docs/aulas-interativas-tecnico/educacao-financeira/_producao/catalogo-nativo.json',
) as Catalog
type EditorialAssessment = {
  ageBand: string
  version: number
  notFormalExam?: boolean
  key?: string
  durationMinutes?: number
  maximumPoints?: number
  questions: {
    key: string
    prompt: string
    options: string[]
    correctAnswer: string
    explanation: string
    points?: number
    macro?: string
  }[]
}

const assessmentSizes = {
  faisca: 6,
  explorador: 15,
  construtor: 15,
  inventor: 20,
  arquiteto: 20,
  visionario: 20,
  realizador: 20,
} as const
const assessmentLibraries = catalog.libraries.filter(
  ({ tier }) => tier === 'avaliacao' || tier === 'desafio',
)
assert.deepEqual(
  assessmentLibraries.map(({ profile }) => profile).sort(),
  Object.keys(assessmentSizes).sort(),
)
const assessmentReport = assessmentLibraries.map(({ profile, files, slug }) => {
  const band = AgeBandSchema.parse(profile)
  const young = band === 'faisca'
  assert.equal(files.length, 1, slug)
  const track = catalog.tracks.find((track) => track.profile === band)
  assert.equal(track?.ageBand, band)
  assert.deepEqual(track?.items.at(-1), { kind: 'library', slug })
  const folder = `docs/aulas-interativas/${band}/educacao-financeira/avaliacao/`
  const editorialPath = folder + (young ? 'desafio-final.json' : 'simulado.json')
  const source = json(editorialPath) as EditorialAssessment
  const path = files[0]!
  const manifest = ActivityManifestSchema.parse(json(path))
  assert(manifest.kind === 'library')
  assert.equal(manifest.library.title.split(' • ')[1], AGE_BAND_DEFINITIONS[band].defaultName, path)
  assert.equal(manifest.contentVersion, young ? 3 : 4)
  assert.equal(manifest.activities.length, 1)
  const entry = manifest.activities[0]!
  assert.equal(entry.key, slug)
  assert.equal(entry.contentVersion, manifest.contentVersion)
  assert.equal(source.version, young ? 2 : 3)
  assert.equal(source.ageBand, band)
  assert.equal(source.questions.length, assessmentSizes[band])
  assert.equal(new Set(source.questions.map(({ key }) => key)).size, source.questions.length)
  const { record } = entry.content
  assert(record, `Avaliação sem ficha de faixa etária em ${path}`)
  const { minAge, maxAge } = AGE_BAND_DEFINITIONS[band]
  assert.equal(record.ageBand, band)
  assert.deepEqual(record.suggestedAges, maxAge === null ? null : { from: minAge, to: maxAge })
  if (young) {
    assert(source.notFormalExam)
    assert(!Object.hasOwn(source, 'durationMinutes'))
  } else {
    assert.equal(
      source.maximumPoints,
      source.questions.reduce((total, q) => total + q.points!, 0),
    )
    const positions = source.questions.map((q) => q.options.indexOf(q.correctAnswer))
    for (let position = 0; position < 5; position++) {
      assert.equal(positions.filter((value) => value === position).length, positions.length / 5)
    }
    assert(!positions.some((value, i) => value === positions[i + 1] && value === positions[i + 2]))
    const blueprint =
      source.questions.length === 15
        ? [
            [3, 3, 3, 3, 4, 4, 5, 5],
            [3, 3, 3, 4, 5],
            [3, 3],
          ]
        : [
            [3, 3, 3, 3, 3, 4, 4, 4, 5, 5],
            [3, 3, 3, 4, 4, 4, 5, 5],
            [3, 3],
          ]
    for (const [i, macro] of ['MA01', 'MA02', 'MA03'].entries()) {
      assert.deepEqual(
        source.questions.filter((question) => question.macro === macro).map(({ points }) => points),
        blueprint[i],
      )
    }
  }
  if (band === 'realizador') {
    const route = json(`${folder}configuracao.json`) as {
      finalAssessment: string
      requiresSchoolYearSelection: boolean
    }
    assert.equal(route.finalAssessment, source.key)
    assert.equal(route.requiresSchoolYearSelection, false)
  }
  let sequence = 0
  const content = materializeActivityManifestContent(entry.content, () => {
    sequence++
    return `00000000-0000-4000-8000-${sequence.toString(16).padStart(12, '0')}`
  })
  assert.equal(content.variants.length, 2)
  for (const variant of content.variants) {
    assert.equal(variant.interactionPolicy?.mode, young ? 'mastery' : 'assessment')
    assert.equal(variant.steps.length, source.questions.length)
    if (!young) assert.equal(variant.estimatedMinutes, source.durationMinutes)
    const learner = toLearnerActivityContent(content, variant.id)
    assert(learner)
    const review = toActivityAssessmentReview(content, variant.id)
    assert.equal(review.length, young ? 0 : source.questions.length)
    if (!young) {
      // É o mesmo leitor que dá entrada às seis telas de prova dos perfis do Kids.
      const exam = lerSimulado(learner)
      assert.equal(exam?.questoes.length, source.questions.length)
      assert(exam?.questoes.every(({ alternativas }) => alternativas.length === 5))
    }
    for (const [i, step] of variant.steps.entries()) {
      const question = source.questions[i]!
      const definition = step.workspace?.kind === 'interactive' && step.workspace.interaction
      assert(definition)
      assert.equal(definition.prompt, question.prompt)
      if (young) {
        // O desafio da Faísca é jogo: três cartas, uma certa e um recado para cada engano.
        assert(definition.kind === 'faisca_game' && definition.config.mechanic === 'planejamento')
        const [part] = definition.config.steps
        assert(part)
        assert.deepEqual(
          part.options.map(({ label }) => label),
          question.options,
        )
        const feedbacks = part.options.map(({ label }, carta) => {
          const { result, feedback } = evaluateActivityInteraction(definition, {
            kind: 'faisca_game',
            play: {
              mechanic: 'planejamento',
              step: 0,
              moves: [{ picks: [carta], trials: [], amounts: [] }],
            },
          })
          assert.equal(result, label === question.correctAnswer ? 'passed' : 'not_yet')
          return feedback
        })
        assert.equal(new Set(feedbacks).size, 3)
        assert.equal(step.learning?.sourceItemId, question.key)
        assert(!Object.hasOwn(toLearnerActivityInteraction(definition), 'solution'))
        continue
      }
      assert(definition.kind === 'choice')
      assert.equal(definition.solution.explanation, question.explanation)
      assert.deepEqual(
        definition.config.choices.filter(({ id }) => id !== 'blank').map(({ label }) => label),
        question.options,
      )
      assert.equal(
        definition.config.choices.some(({ id }) => id === 'blank'),
        !young,
      )
      const correct = definition.config.choices.find(
        ({ id }) => id === definition.solution.answerId,
      )
      assert.equal(correct?.label, question.correctAnswer)
      assert.equal(step.learning?.sourceItemId, question.key)
      if (!young) {
        assert.equal(review[i]?.assessmentWeight, question.points)
        assert(step.learning?.problemFamilyKey?.startsWith(`simulado-${band}:educacao-financeira:`))
      }
      const projected = toLearnerActivityInteraction(definition)
      assert(!Object.hasOwn(projected, 'solution'))
      assert(!Object.hasOwn(projected, 'feedbackByChoiceId'))
    }
  }
  return {
    band,
    kind: young ? 'desafio' : 'simulado',
    questions: source.questions.length,
    files: [editorialPath, path].map((file) => ({
      file,
      sha256: createHash('sha256')
        .update(readFileSync(resolve(root, file)))
        .digest('hex'),
    })),
  }
})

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
    `docs/aulas-interativas/${slug.split('-')[2]}/bibliotecas/educacao-financeira/importacao/${slug}-jogos-03.biblioteca.json`,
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
let praticasAdultos = 0
let simuladosFormacao = 0
for (const course of catalog.courses) {
  for (const path of course.lessons) {
    const aula = json(path)
    assert(isLearningManifest(aula), `Manifesto de aula inválido: ${path}`)
    if (
      aula.courseSlug === 'educacao-financeira-faisca' ||
      aula.courseSlug === 'educacao-financeira-explorador' ||
      aula.courseSlug === 'educacao-financeira-construtor' ||
      aula.courseSlug === 'educacao-financeira-inventor' ||
      aula.courseSlug === 'educacao-financeira-arquiteto' ||
      aula.courseSlug === 'educacao-financeira-visionario' ||
      aula.courseSlug === 'educacao-financeira-realizador'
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
      if (aula.courseSlug === 'educacao-financeira-realizador') {
        assert.equal(
          aula.blocks.filter((b) => 'content' in b && b.content.kind === 'interactive').length,
          1,
          path,
        )
        praticasAdultos += atividade.momentos.length
      }
      assert(
        aula.sections?.some(
          (s) => s.intent === 'application' && s.completion?.blockIds.includes('faca-voce'),
        ),
        path,
      )
    }
    if (path.endsWith('/simulado-final-formacao.manifesto.json')) {
      assert.equal(path, course.lessons.at(-1))
      assert(
        aula.blocks.some((b) => 'content' in b && b.content.kind === 'quiz'),
        path,
      )
      simuladosFormacao++
      lessons++
      continue
    }
    if (
      [
        'educacao-financeira-realizador-responsaveis',
        'educacao-financeira-realizador-educadores',
      ].includes(aula.courseSlug)
    ) {
      const pratica = aula.sections.at(-1)
      const chaves = ['faca-voce-explorar', 'faca-voce-aplicar']
      assert.equal(pratica?.key, 'faca-voce', path)
      assert.equal(pratica.intent, 'application', path)
      assert.deepEqual(pratica.blockKeys, chaves, path)
      assert.deepEqual(pratica.completion?.blockIds, chaves, path)
      for (const chave of chaves) {
        const item = aula.blocks.find((b) => b.key === chave)
        assert(item && 'content' in item && item.content.kind === 'interactive', path)
        const bloco = item.content
        assert(bloco.required && bloco.checkpoint && bloco.activity.type === 'html', path)
        const { correctChoiceId, choices, explanation } = bloco.checkpoint
        const incorreta = choices.find((opcao) => opcao.id !== correctChoiceId)
        assert(incorreta, path)
        assert(!evaluateLearning(bloco, { checkpoint: correctChoiceId }).passed, path)
        assert(
          !evaluateLearning(bloco, { checkpoint: incorreta.id, participated: true }).passed,
          path,
        )
        const resultado = evaluateLearning(bloco, {
          checkpoint: correctChoiceId,
          participated: true,
        })
        assert(resultado.passed && resultado.verifiedBy === 'server', path)
        assert(!('correctChoiceId' in (publicInteractiveBlock(bloco).checkpoint ?? {})), path)
        assert(!bloco.activity.html.includes(explanation), path)
        praticasAdultos++
      }
    }
    lessons++
  }
}
assert.equal(catalog.courses.length, 9)
assert.equal(lessons, 135)
assert.equal(simuladosFormacao, 2)
assert.equal(praticasAdultos, 108)
assert.equal(catalog.tracks.length, 9)
const report = {
  courses: 9,
  lessonPlacements: lessons,
  adultLessonPractices: praticasAdultos,
  adultCourseAssessments: simuladosFormacao,
  libraries: catalog.libraries.length,
  manifests,
  activities,
  steps,
  closedChecks,
  assessments: assessmentReport,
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
