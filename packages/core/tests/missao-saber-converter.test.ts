import { describe, expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { destinoDaMissaoSaber } from '../../../scripts/missao-saber/destinos'
import { manifestRoot, readMissaoSaberSnapshot } from '../../../scripts/missao-saber/files'
import { toLearnerActivityInteraction } from '../src/activity-interactions'
import { evaluateActivityInteraction } from '../src/activity-interactions/evaluate'
import {
  MISSAO_SABER_SKILL_LABELS,
  MISSAO_SABER_SKILL_NAMESPACE,
  missaoSaberSkillLabel,
} from '../src/activity-learning/skill-labels'
import {
  exportActivityManifestContent,
  materializeActivityManifestContent,
} from '../src/activity-manifests/conversion'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_MAX_BYTES,
} from '../src/activity-manifests/limits'
import { ActivityManifestSchema } from '../src/activity-manifests/schemas'
import { canonicalJson } from '../src/creations/content-fingerprint'
import {
  convertMissaoSaberItem,
  createMissaoSaberConversionBundle,
  missaoSaberConversionIndex,
  missaoSaberIndividualManifest,
  missaoSaberManifestKey,
  missaoSaberTrackIndex,
} from '../src/missao-saber/converter'
import {
  auditMissaoSaberSnapshot,
  MISSAO_SABER_SOURCE,
  type MissaoSaberSnapshot,
  missaoSaberSha256,
} from '../src/missao-saber/snapshot'

const snapshot = await readMissaoSaberSnapshot()
const bundle = createMissaoSaberConversionBundle(snapshot)
const units = [...snapshot.lessons, ...snapshot.recoveryLessons, ...snapshot.assessmentBanks]

describe('acervo autoral do Missão Saber', () => {
  test('prende o catálogo, todas as revisões autorais e a reserva de avaliação', () => {
    expect(snapshot.source.commit).toBe(MISSAO_SABER_SOURCE.commit)
    const audit = auditMissaoSaberSnapshot(snapshot)
    expect(audit.valid).toBe(true)
    expect(audit.counts).toEqual({
      missions: 291,
      recovery: 116,
      assessmentBanks: 28,
      units: 435,
      items: 3308,
      teachingItems: 2972,
      assessmentItems: 336,
      skills: 58,
      tracks: 14,
      deepChallenges: 58,
      homeSupport: 116,
      byFormat: { choice: 1752, numeric: 1206, ordering: 175, justification: 175 },
    })
    expect(snapshot.sourceReview.audit).toEqual({
      reviewed: 3308,
      missing: [],
      changed: [],
      orphaned: [],
    })
  })

  test('recusa fonte adulterada, identidades duplicadas e mistura de famílias reservadas', () => {
    const copy = structuredClone(snapshot)
    const item = copy.lessons[0]?.items[0]
    const reserved = copy.assessmentBanks[0]?.items[0]
    if (!item || !reserved) throw new Error('Fixture incompleta.')
    item.prompt = 'Enunciado alterado sem revisão.'
    reserved.familyId = item.familyId
    copy.lessons.push(copy.lessons[0]!)
    const audit = auditMissaoSaberSnapshot(copy)
    expect(audit.valid).toBe(false)
    expect(audit.errors.duplicateUnits.length).toBe(1)
    expect(audit.errors.changedOrMissingSourceReviews.includes(item.id)).toBe(true)
    expect(audit.errors.reservedFamiliesInPractice).toEqual([item.familyId])
    expect(() => createMissaoSaberConversionBundle(copy)).toThrow('integridade')
  })

  test('mantém todas as missões, os itens, a ordem, os objetivos e as identidades na conversão', () => {
    expect(bundle.activities.length).toBe(502)
    expect(new Set(bundle.activities.map((activity) => activity.entry.key)).size).toBe(502)
    for (const unit of units) {
      const activity = bundle.activities.find((entry) => entry.sourceId === unit.id)
      if (!activity) throw new Error(`Unidade perdida: ${unit.id}`)
      expect(activity.itemIds.join('|')).toBe(unit.items.map((item) => item.id).join('|'))
      expect(activity.entry.content.title).toBe(unit.title)
      expect(activity.entry.content.objectives[0]?.observableResult).toBe(unit.objective)
      expect(activity.entry.content.learning?.sourceKey).toBe(unit.id)
      expect(activity.entry.content.learning?.prerequisiteKeys.join('|')).toBe(
        unit.prerequisites.join('|'),
      )
      const steps = activity.entry.content.variants[0]?.steps ?? []
      expect(steps.length).toBe(unit.items.length)
      for (const [index, item] of unit.items.entries()) {
        const step = steps[index]
        if (step?.workspace.kind !== 'interactive') throw new Error(`Etapa perdida: ${item.id}`)
        expect(step.learning?.problemFamilyKey).toBe(item.familyId)
        expect(step.learning?.purpose).toBe(item.purpose)
        expect(step.learning?.skillKey).toBe(item.skillId)
        expect(step.workspace.interaction.kind).toBe(item.type)
        expect(step.workspace.interaction.hints.join('|')).toBe(item.hints.join('|'))
        expect(step.workspace.interaction.solution.explanation).toBe(item.explanation)
        expect(step.workspace.interaction.figure ?? null).toEqual(item.figure ?? null)
      }
    }
    expect(bundle.activities.reduce((total, activity) => total + activity.itemIds.length, 0)).toBe(
      3308,
    )
  })

  test('preserva respostas numéricas, alternativas, devolutivas e ordenação parcial da fonte', () => {
    let checked = 0
    let precedence = 0
    for (const unit of units)
      for (const item of unit.items) {
        const interaction = convertMissaoSaberItem(item, unit.version)
        if (interaction.kind === 'choice' && item.type === 'choice') {
          const answer = interaction.config.choices.find((choice) => choice.label === item.answer)
          expect(answer?.id).toBe(interaction.solution.answerId)
          expect(
            evaluateActivityInteraction(interaction, { kind: 'choice', choiceId: answer?.id })
              .result,
          ).toBe('passed')
          for (const option of interaction.config.choices)
            if (option.id !== answer?.id) {
              const result = evaluateActivityInteraction(interaction, {
                kind: 'choice',
                choiceId: option.id,
              })
              expect(result.result).toBe('not_yet')
              const feedback = item.misconceptions[option.label]
              if (!feedback) throw new Error(`Devolutiva ausente: ${item.id}`)
              expect(result.feedback).toBe(feedback)
            }
          checked++
        } else if (interaction.kind === 'numeric' && item.type === 'numeric') {
          const result = evaluateActivityInteraction(interaction, {
            kind: 'numeric',
            answer: String(item.grading.value).replace('.', ','),
          })
          if (result.result !== 'passed')
            throw new Error(`Número deixou de ser aceito: ${item.id}: ${result.feedback}`)
          expect(interaction.solution.tolerance).toBe(item.grading.tolerance)
          expect(interaction.solution.misreads).toEqual(item.misreads)
          expect(interaction.config.acceptedForms).toEqual(item.grading.acceptedForms)
          checked++
        } else if (interaction.kind === 'ordering' && item.type === 'ordering') {
          expect(interaction.solution.mode).toBe(item.grading.mode)
          if (interaction.solution.mode === 'exact' && item.grading.mode === 'exact') {
            expect(interaction.solution.order).toEqual(item.grading.order)
            expect(
              evaluateActivityInteraction(interaction, {
                kind: 'ordering',
                order: item.grading.order,
              }).result,
            ).toBe('passed')
          } else if (
            interaction.solution.mode === 'precedence' &&
            item.grading.mode === 'precedence'
          ) {
            expect(interaction.solution.constraints).toEqual(item.grading.constraints)
            precedence++
          }
          checked++
        }
        const publicInteraction = toLearnerActivityInteraction(interaction)
        expect('solution' in publicInteraction).toBe(false)
        expect('provenance' in publicInteraction).toBe(false)
      }
    expect(checked).toBe(3133)
    expect(precedence).toBe(8)
  })

  test('registra justificativas e investigações sem declarar acerto nem inventar modelo', () => {
    let sourceJustifications = 0
    for (const unit of units)
      for (const item of unit.items) {
        if (item.type !== 'justification') continue
        const interaction = convertMissaoSaberItem(item, unit.version)
        if (interaction.kind !== 'justification') throw new Error('Formato alterado.')
        expect(interaction.solution.rubric).toEqual(item.rubric)
        expect(interaction.solution.sampleResponse).toBe(item.sampleResponse)
        expect(
          evaluateActivityInteraction(interaction, {
            kind: 'justification',
            answer: 'Ainda estou investigando.',
          }).result,
        ).toBe('recorded')
        sourceJustifications++
      }
    expect(sourceJustifications).toBe(175)
    const investigations = bundle.activities.filter(
      (activity) => activity.sourceKind === 'deep-challenge',
    )
    expect(investigations.length).toBe(58)
    for (const activity of investigations) {
      expect(activity.entry.content.variants[0]?.steps.length).toBe(3)
      for (const step of activity.entry.content.variants[0]?.steps ?? []) {
        if (
          step.workspace.kind !== 'interactive' ||
          step.workspace.interaction.kind !== 'justification'
        )
          throw new Error('Investigação convertida para correção automática.')
        expect(step.workspace.interaction.solution.sampleResponse).toBeUndefined()
        expect(step.workspace.interaction.solution.rubric.length).toBe(4)
        expect(
          evaluateActivityInteraction(step.workspace.interaction, {
            kind: 'justification',
            answer: 'Meu exemplo.',
          }).result,
        ).toBe('recorded')
      }
    }
  })

  test('preserva os 116 apoios familiares e expõe apenas rótulos conhecidos para acompanhamento', () => {
    let supports = 0
    for (const skill of snapshot.skills) {
      const activity = bundle.activities.find(
        (entry) => entry.sourceId === `investigacao:${skill.id}`,
      )
      if (!activity) throw new Error(`Investigação ausente: ${skill.id}`)
      for (const guidance of skill.homeSupport) {
        expect(activity.entry.content.homeGuidance?.includes(guidance)).toBe(true)
        supports++
      }
      expect(missaoSaberSkillLabel(skill.id)).toBe(skill.name)
    }
    expect(supports).toBe(116)
    expect(Object.keys(MISSAO_SABER_SKILL_LABELS).length).toBe(58)
    expect(MISSAO_SABER_SKILL_NAMESPACE).toBe('informach.missao-saber.acervo')
    expect(missaoSaberSkillLabel('habilidade-desconhecida')).toBeNull()
    expect(missaoSaberSkillLabel('constructor')).toBeNull()
  })

  test('mantém bancos separados e limita arquivos sem duplicar atividades', () => {
    const seen = new Set<string>()
    for (const file of bundle.files) {
      const parsed = ActivityManifestSchema.parse(file.manifest)
      if (parsed.kind !== 'library') throw new Error('Parte precisa conter biblioteca.')
      expect(parsed.activities.length <= ACTIVITY_MANIFEST_ACTIVITIES_MAX).toBe(true)
      expect(
        new TextEncoder().encode(JSON.stringify(parsed, null, 2)).length + 1 <=
          ACTIVITY_MANIFEST_MAX_BYTES,
      ).toBe(true)
      for (const activity of parsed.activities) {
        expect(seen.has(activity.key)).toBe(false)
        seen.add(activity.key)
        for (const variant of activity.content.variants)
          expect(variant.interactionPolicy?.mode).toBe(
            // Reunir o recorte antigo não muda sua regra de conclusão legada.
            activity.sourceNamespace === 'informach.missao-saber'
              ? undefined
              : file.reserved
                ? 'assessment'
                : 'practice',
          )
      }
    }
    expect(seen.size).toBe(502)
    expect(bundle.activities.filter((activity) => activity.reserved).length).toBe(28)
    expect(new Set(bundle.files.map((file) => file.manifest.key)).size).toBe(10)
  })

  test('divide por bytes antes do parser rejeitar a coleção, preservando todas as atividades', () => {
    const sourceLesson = snapshot.lessons.find((unit) => unit.id === 'fracoes-1')
    const sourceItem = sourceLesson?.items.find((item) => item.type === 'choice')
    const skill = snapshot.skills.find((value) => value.id === sourceLesson?.skillId)
    if (!sourceLesson || sourceItem?.type !== 'choice' || !skill)
      throw new Error('Amostra de frações ausente.')
    const lessons = Array.from({ length: 3 }, (_, lessonIndex) => ({
      ...sourceLesson,
      id: `limite-${lessonIndex + 1}`,
      prerequisites: [],
      items: Array.from({ length: 30 }, (_, itemIndex) => ({
        ...sourceItem,
        id: `limite-${lessonIndex + 1}-${itemIndex + 1}`,
        explanation: 'Explicação autoral. '.repeat(200),
        misconceptions: Object.fromEntries(
          sourceItem.options
            .filter((option) => option !== sourceItem.answer)
            .map((option) => [option, 'Devolutiva autoral. '.repeat(200)]),
        ),
      })),
    }))
    const large: MissaoSaberSnapshot = {
      ...snapshot,
      lessons,
      recoveryLessons: [],
      assessmentBanks: [],
      courses: [],
      skills: [{ ...skill, missionIds: lessons.map((unit) => unit.id), trackIds: [] }],
      sourceReview: {
        ...snapshot.sourceReview,
        itemDigests: Object.fromEntries(
          lessons.flatMap((unit) =>
            unit.items.map((item) => [item.id, missaoSaberSha256(JSON.stringify(item))]),
          ),
        ),
        audit: { reviewed: 90, missing: [], changed: [], orphaned: [] },
      },
    }
    const converted = createMissaoSaberConversionBundle(large, { includeCurated: false })
    expect(converted.activities.length).toBe(4)
    expect(converted.files.length > 1).toBe(true)
    const keys = []
    for (const file of converted.files) {
      const manifest = ActivityManifestSchema.parse(file.manifest)
      if (manifest.kind !== 'library') throw new Error('Parte precisa conter biblioteca.')
      expect(
        new TextEncoder().encode(JSON.stringify(manifest, null, 2)).length + 1,
      ).toBeLessThanOrEqual(ACTIVITY_MANIFEST_MAX_BYTES)
      keys.push(...manifest.activities.map((entry) => entry.key))
    }
    expect(keys).toEqual(converted.activities.map((activity) => activity.entry.key))
  })

  test('exporta uma atividade isolada e preserva o conteúdo após importar e editar', () => {
    const activity = bundle.activities.find((value) => value.sourceId === 'fracoes-formatos')
    if (!activity) throw new Error('Amostra ausente.')
    const manifest = missaoSaberIndividualManifest(activity)
    expect(manifest.kind).toBe('activity')
    const idKeys = new Map<string, string>()
    let next = 0
    const content = materializeActivityManifestContent(activity.entry.content, (node) => {
      const id = `00000000-0000-4000-8000-${String(++next).padStart(12, '0')}`
      idKeys.set(id, node.key)
      return id
    })
    const portable = exportActivityManifestContent(content, (node) => {
      const key = idKeys.get(node.id)
      if (!key) throw new Error('Identidade de teste perdida.')
      return key
    })
    expect(canonicalJson(portable)).toBe(canonicalJson(activity.entry.content))
    const edited = exportActivityManifestContent(
      { ...content, title: 'Frações da minha turma' },
      (node) => {
        const key = idKeys.get(node.id)
        if (!key) throw new Error('Identidade de teste perdida.')
        return key
      },
    )
    expect(edited.title).toBe('Frações da minha turma')
    expect(edited.learning).toEqual(activity.entry.content.learning)
    expect(edited.variants.map((variant) => variant.steps.map((step) => step.key))).toEqual(
      activity.entry.content.variants.map((variant) => variant.steps.map((step) => step.key)),
    )
    expect(() => missaoSaberManifestKey('bank.exam')).toThrow('Identidade')
  })

  test('preserva 14 trilhas referenciando missões únicas e avalia EM na faixa Visionário', () => {
    const tracks = missaoSaberTrackIndex(snapshot)
    expect(tracks.tracks.length).toBe(14)
    const known = new Set(bundle.activities.map((activity) => activity.entry.key))
    for (const track of tracks.tracks) {
      for (const key of [
        ...track.activityKeys,
        ...track.recoveryActivityKeys,
        ...track.deepChallengeKeys,
        track.diagnosticActivityKey,
        track.examActivityKey,
      ])
        expect(known.has(key)).toBe(true)
      if (Math.min(...track.grades) >= 10) expect(track.ageBand).toBe('visionario')
    }
    expect(tracks.tracks.reduce((total, track) => total + track.activityKeys.length, 0)).toBe(432)
    const highSchool = bundle.activities.filter(
      (activity) => (activity.entry.content.learning?.gradeRange?.from ?? 0) >= 10,
    )
    expect(highSchool.length > 0).toBe(true)
    expect(
      highSchool.every(
        (activity) =>
          activity.band === 'visionario' && (activity.entry.content.record?.levels.to ?? 0) > 9,
      ),
    ).toBe(true)
  })

  test('os arquivos gerados têm o mesmo conteúdo e hash do conversor', async () => {
    const index = missaoSaberConversionIndex(bundle)
    for (const file of bundle.files) {
      const text = await readFile(destinoDaMissaoSaber(manifestRoot, file.path), 'utf8')
      expect(new TextEncoder().encode(text).length <= ACTIVITY_MANIFEST_MAX_BYTES).toBe(true)
      const parsed = ActivityManifestSchema.parse(JSON.parse(text))
      const hash = index.files.find((entry) => entry.path === file.path)?.canonicalSha256
      if (!hash) throw new Error(`Arquivo fora do índice: ${file.path}`)
      expect(missaoSaberSha256(canonicalJson(parsed))).toBe(hash)
    }
    expect(
      canonicalJson(
        JSON.parse(await readFile(destinoDaMissaoSaber(manifestRoot, 'indice.json'), 'utf8')),
      ),
    ).toBe(canonicalJson(index))
  })
})
