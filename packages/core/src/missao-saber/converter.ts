/** Conversor editorial, puro e determinístico. Nunca importe este módulo no player infantil. */
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
} from '../activity-interactions'
import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import type { ActivityStepLearning } from '../activity-library/learning'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_MAX_BYTES,
} from '../activity-manifests/limits'
import { createMissaoSaberManifestEntries } from '../activity-manifests/pilot'
import {
  type ActivityManifest,
  type ActivityManifestEntry,
  ActivityManifestKeySchema,
  ActivityManifestSchema,
  type PortableActivityContent,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import { AGE_BAND_DEFINITIONS, type AgeBand } from '../age-bands'
import { canonicalJson } from '../creations/content-fingerprint'
import { missaoSaberBandForGrades, missaoSaberMarkings } from './markings'
import {
  MISSAO_SABER_CLASSIFICATION_REVISION,
  missaoSaberCurricularReferences,
  missaoSaberPedagogicalClassifications,
} from './pedagogical-review'
import {
  auditMissaoSaberSnapshot,
  MISSAO_SABER_ADAPTATION_VERSION,
  MISSAO_SABER_NAMESPACE,
  MISSAO_SABER_SOURCE,
  type MissaoSaberCourse,
  type MissaoSaberSkill,
  type MissaoSaberSnapshot,
  missaoSaberSha256,
} from './snapshot'
import type { Item, Lesson } from './source/types'

export type MissaoSaberManifestFile = Readonly<{
  path: string
  reserved: boolean
  manifest: ActivityManifest
}>
export type MissaoSaberConvertedActivity = Readonly<{
  sourceId: string
  sourceKind: 'mission' | 'recovery' | 'assessment-bank' | 'deep-challenge' | 'curated'
  band: AgeBand
  reserved: boolean
  itemIds: readonly string[]
  entry: ActivityManifestEntry
}>
export type MissaoSaberConversionBundle = Readonly<{
  source: typeof MISSAO_SABER_SOURCE
  activities: readonly MissaoSaberConvertedActivity[]
  files: readonly MissaoSaberManifestFile[]
  audit: ReturnType<typeof auditMissaoSaberSnapshot>
}>

/** ':' vira '.' de modo injetivo porque a identidade fonte nunca aceita '.'. */
export function missaoSaberManifestKey(sourceId: string): string {
  if (!/^[a-z][a-z0-9:-]*$/.test(sourceId))
    throw new Error(`Identidade da fonte não suportada: ${sourceId}`)
  return ActivityManifestKeySchema.parse(sourceId.replaceAll(':', '.'))
}

function provenance(itemId: string, version: number) {
  return {
    repository: MISSAO_SABER_SOURCE.repository,
    commit: MISSAO_SABER_SOURCE.commit,
    path: `${MISSAO_SABER_SOURCE.path}/catalog.ts`,
    sourceActivityId: itemId,
    sourceVersion: version,
    adaptationVersion: MISSAO_SABER_ADAPTATION_VERSION,
  }
}

export function convertMissaoSaberItem(item: Item, version: number): ActivityInteractionDefinition {
  const common = {
    version: 1,
    prompt:
      item.purpose === 'assessment' ? item.prompt.replace(/^Questão \d+\.\s*/, '') : item.prompt,
    hints: item.hints,
    ...(item.figure ? { figure: item.figure } : {}),
    provenance: provenance(item.id, item.source?.version ?? version),
  }
  switch (item.type) {
    case 'choice': {
      const choices = item.options.map((label) => ({
        id: `opcao-${missaoSaberSha256(label).slice(0, 24)}`,
        label,
      }))
      const answer = choices.find((choice) => choice.label === item.answer)
      if (!answer) throw new Error(`Alternativa correta ausente na fonte: ${item.id}`)
      return ActivityInteractionDefinitionSchema.parse({
        ...common,
        kind: 'choice',
        config: { choices },
        solution: {
          answerId: answer.id,
          feedbackByChoiceId: Object.fromEntries(
            choices
              .filter((choice) => choice.label !== item.answer)
              .map((choice) => [choice.id, item.misconceptions[choice.label]]),
          ),
          explanation: item.explanation,
        },
      })
    }
    case 'numeric':
      return ActivityInteractionDefinitionSchema.parse({
        ...common,
        kind: 'numeric',
        config: {
          answerLabel: item.grading.unit
            ? `Sua resposta em ${item.grading.unit.symbol}`
            : 'Sua resposta',
          acceptedForms: item.grading.acceptedForms,
          ...(item.grading.unit ? { unit: { symbol: item.grading.unit.symbol } } : {}),
        },
        solution: {
          value: item.grading.value,
          tolerance: item.grading.tolerance,
          ...(item.grading.unit ? { unitAliases: item.grading.unit.aliases } : {}),
          misreads: item.misreads,
          explanation: item.explanation,
        },
      })
    case 'ordering':
      return ActivityInteractionDefinitionSchema.parse({
        ...common,
        kind: 'ordering',
        config: { steps: item.steps },
        solution: { ...item.grading, explanation: item.explanation },
      })
    case 'justification':
      return ActivityInteractionDefinitionSchema.parse({
        ...common,
        kind: 'justification',
        config: { answerLabel: item.response.label, maxLength: item.response.maxLength },
        solution: {
          sampleResponse: item.sampleResponse,
          rubric: item.rubric,
          explanation: item.explanation,
        },
      })
  }
}

function itemLearning(item: Item): ActivityStepLearning {
  return {
    skillKey: item.skillId,
    problemFamilyKey: item.familyId,
    purpose: item.purpose,
    domain: item.domain,
    sourceItemId: item.id,
  }
}

const typeNames: Readonly<Record<Item['type'], string>> = {
  choice: 'Escolha e confira',
  numeric: 'Encontre o valor',
  ordering: 'Organize o raciocínio',
  justification: 'Conte como pensou',
}

function commonContent(
  title: string,
  objective: string,
  introduction: string,
  steps: PortableActivityContent['variants'][number]['steps'],
  sourceId: string,
  skill: MissaoSaberSkill,
  unit: Pick<Lesson, 'stage' | 'prerequisites' | 'estimatedMinutes'>,
  sourceKind: MissaoSaberConvertedActivity['sourceKind'],
  course?: MissaoSaberCourse,
): PortableActivityContent {
  const reserved = sourceKind === 'assessment-bank'
  const criteria = steps.map((step) => ({
    key: step.criterionKeys[0],
    statement:
      step.workspace.kind === 'interactive' && step.workspace.interaction.kind === 'justification'
        ? 'Registrar uma explicação própria e comparar com os critérios de revisão.'
        : reserved
          ? 'Registrar a resposta para a devolutiva ao encerrar o percurso.'
          : 'Registrar a resposta e observar a devolutiva para revisar a estratégia.',
    verification: 'interactive_check',
    scope: 'creator_action',
    requiresAuthorialChange: false,
    ruleRef: INTERACTIVE_CRITERION_RULE_REF,
  }))
  const grades = course?.grades ?? skill.grades
  const record = missaoSaberMarkings(skill)
  const classifications = missaoSaberPedagogicalClassifications(
    MISSAO_SABER_NAMESPACE,
    missaoSaberManifestKey(sourceId),
  )
  if (course) {
    const band = missaoSaberBandForGrades(grades)
    const definition = AGE_BAND_DEFINITIONS[band]
    record.ageBand = band
    record.levels = { from: Math.min(...grades), to: Math.max(...grades) }
    record.suggestedAges = { from: definition.minAge, to: definition.maxAge ?? definition.minAge }
  }
  const homeGuidance = reserved
    ? [
        'Combine um momento tranquilo e ajude apenas na leitura ou no acesso quando necessário. As dicas e as devolutivas aparecem depois de encerrar.',
        'Uma atividade já conhecida conta como prática; o resultado não é diagnóstico clínico nem mede o valor da criança.',
      ]
    : [
        'Ajude na leitura quando necessário e convide a pessoa a explicar a estratégia. O apoio pode ser registrado sem reduzir o valor da participação.',
        ...skill.homeSupport,
        'Depois de investigar, proponha uma variação do problema para criar, desenhar ou testar com materiais da casa.',
      ]
  return PortableActivityContentSchema.parse({
    title,
    description: objective,
    objectives: [
      {
        key: 'objetivo-principal',
        observableResult: objective,
        criterionKeys: criteria.map((criterion) => criterion.key),
      },
    ],
    criteria,
    skillsPracticed: ['planejar', 'testar'],
    curricularReferences: missaoSaberCurricularReferences(
      MISSAO_SABER_NAMESPACE,
      missaoSaberManifestKey(sourceId),
    ),
    startingInstructions: `${introduction}\n\n${reserved ? 'Responda no seu ritmo. A devolutiva ficará disponível depois de encerrar o percurso.' : 'Você pode salvar, fazer uma pausa e continuar depois. As explicações abertas ficam registradas para revisão; não recebem acerto automático.'}`,
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    homeGuidance,
    professionalGuidance: [
      `Habilidade de referência: ${skill.name}. ${objective}`,
      reserved
        ? 'Mantenha os itens reservados fora das sessões de prática. Leia o histórico de exposição antes de interpretar novidade e progresso.'
        : 'Observe a estratégia e a variedade de situações; concluir a missão não equivale a dominar automaticamente a habilidade.',
      'A classificação por faixa e área é uma proposta editorial inicial. Ajuste linguagem, mediação e referências curriculares antes de publicar.',
    ],
    record: {
      ...record,
      ...(classifications.length ? { pedagogicalClassifications: classifications } : {}),
    },
    learning: {
      sourceNamespace: MISSAO_SABER_NAMESPACE,
      sourceKey: sourceId,
      sourceKind,
      skillKeys: course?.skills ?? [skill.id],
      prerequisiteKeys: unit.prerequisites,
      trackKeys: course ? [course.id] : skill.trackIds,
      stage: unit.stage,
      gradeRange: { from: Math.min(...grades), to: Math.max(...grades) },
    },
    variants: (['home', 'professional'] as const).map((audience) => ({
      key: audience === 'home' ? 'familia' : 'profissional',
      title: audience === 'home' ? 'Explorar em família' : 'Explorar com mediação',
      modality: 'interactive',
      interactionPolicy: { mode: reserved ? 'assessment' : 'practice' },
      audience,
      devices: ['desktop', 'tablet', 'phone'],
      format: 'solve',
      authorialContribution:
        'Construir uma resposta, explicar decisões e revisar a própria estratégia.',
      requiredChanges: [],
      baseline: null,
      solution: null,
      estimatedMinutes: unit.estimatedMinutes,
      prerequisites: unit.prerequisites.map((id) => `Missão anterior: ${id}.`),
      supports: [
        'Ler o enunciado em voz alta quando necessário.',
        'Usar papel, desenhos ou materiais de apoio para organizar o raciocínio.',
      ],
      alternatives: [
        'Fazer uma pausa e continuar a mesma tentativa.',
        'Explicar oralmente com alguém registrando fielmente as próprias palavras.',
      ],
      steps,
    })),
  })
}

export function convertMissaoSaberLesson(
  snapshot: MissaoSaberSnapshot,
  unit: Lesson,
): MissaoSaberConvertedActivity {
  const reserved = unit.kind === 'assessment-bank'
  const course = reserved
    ? snapshot.courses.find((candidate) => unit.id.endsWith(`:${candidate.id}`))
    : undefined
  if (reserved && !course) throw new Error(`Banco sem trilha: ${unit.id}`)
  const skill = snapshot.skills.find(
    (candidate) => candidate.id === (course?.skills[0] ?? unit.skillId),
  )
  if (!skill) throw new Error(`Habilidade ausente: ${unit.skillId}`)
  const sourceKind = reserved
    ? 'assessment-bank'
    : unit.kind === 'recovery'
      ? 'recovery'
      : 'mission'
  const steps = unit.items.map((item, index) => {
    const key = missaoSaberManifestKey(item.id)
    return {
      key,
      title: `${index + 1}. ${typeNames[item.type]}`,
      learnerDocument: null,
      workspace: {
        kind: 'interactive' as const,
        interaction: convertMissaoSaberItem(item, unit.version),
      },
      criterionKeys: [`resposta.${key}`],
      assets: [],
      learning: itemLearning(item),
    }
  })
  const exploration = unit.items.flatMap((item) => (item.exploration ? [item.exploration] : []))
  const introduction = exploration.length
    ? `${unit.introduction}\n\n${exploration.map((item) => `${item.instruction} ${item.alternativeText}`).join('\n')}`
    : unit.introduction
  const content = commonContent(
    unit.title,
    unit.objective,
    introduction,
    steps,
    unit.id,
    skill,
    unit,
    sourceKind,
    course,
  )
  return {
    sourceId: unit.id,
    sourceKind,
    band: content.record?.ageBand ?? missaoSaberBandForGrades(skill.grades),
    reserved,
    itemIds: unit.items.map((item) => item.id),
    entry: {
      sourceNamespace: MISSAO_SABER_NAMESPACE,
      key: missaoSaberManifestKey(unit.id),
      contentVersion:
        unit.version * 100 +
        MISSAO_SABER_ADAPTATION_VERSION +
        (content.record?.pedagogicalClassifications?.length
          ? MISSAO_SABER_CLASSIFICATION_REVISION
          : 0),
      content,
    },
  }
}

export function convertMissaoSaberDeepChallenge(
  skill: MissaoSaberSkill,
): MissaoSaberConvertedActivity {
  const challenge = skill.deepChallenge
  const sourceId = `investigacao:${skill.id}`
  const steps = challenge.steps.map((prompt, index) => ({
    key: `investigacao-${index + 1}`,
    title:
      ['Encontre exemplos', 'Explique a estratégia', 'Explore outro caso'][index] ??
      'Continue a investigação',
    learnerDocument: null,
    workspace: {
      kind: 'interactive' as const,
      interaction: ActivityInteractionDefinitionSchema.parse({
        version: 1,
        kind: 'justification',
        prompt: `${challenge.prompt}\n\n${prompt}`,
        hints: [],
        config: { answerLabel: 'Conte o que você investigou', maxLength: 4000 },
        solution: {
          rubric: challenge.rubric,
          explanation:
            'Sua investigação foi registrada. Compare o que você produziu com os critérios e escolha o que deseja aprofundar. Esta atividade aberta não recebe acerto automático.',
        },
        provenance: {
          ...provenance(`${sourceId}:${index + 1}`, 1),
          path: `${MISSAO_SABER_SOURCE.path}/desafios-profundos.ts`,
        },
      }),
    },
    criterionKeys: [`investigar-${index + 1}`],
    assets: [],
    learning: {
      skillKey: skill.id,
      problemFamilyKey: sourceId,
      purpose: 'independent-practice' as const,
      domain: 'common' as const,
      sourceItemId: `${sourceId}:${index + 1}`,
    },
  }))
  const content = commonContent(
    challenge.title,
    challenge.prompt,
    'Investigue em três momentos: encontre exemplos, explique e procure outro caso.',
    steps,
    sourceId,
    skill,
    { stage: 'challenge', prerequisites: skill.missionIds.slice(-1), estimatedMinutes: 25 },
    'deep-challenge',
  )
  return {
    sourceId,
    sourceKind: 'deep-challenge',
    band: missaoSaberBandForGrades(skill.grades),
    reserved: false,
    itemIds: [],
    entry: {
      sourceNamespace: MISSAO_SABER_NAMESPACE,
      key: missaoSaberManifestKey(sourceId),
      contentVersion:
        100 +
        MISSAO_SABER_ADAPTATION_VERSION +
        (content.record?.pedagogicalClassifications?.length
          ? MISSAO_SABER_CLASSIFICATION_REVISION
          : 0),
      content,
    },
  }
}

function libraryManifest(
  band: AgeBand,
  reserved: boolean,
  activities: readonly ActivityManifestEntry[],
): Extract<ActivityManifest, { kind: 'library' }> {
  const key = `missao-saber-${reserved ? 'avaliacoes' : 'acervo'}-${band}`
  const name = AGE_BAND_DEFINITIONS[band].defaultName
  const includesCurated = !reserved && ['explorador', 'construtor', 'inventor'].includes(band)
  return {
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: MISSAO_SABER_NAMESPACE,
    key,
    contentVersion: MISSAO_SABER_ADAPTATION_VERSION + MISSAO_SABER_CLASSIFICATION_REVISION,
    library: {
      slug: key,
      title: `${reserved ? 'Percursos de avaliação' : 'Missão Saber'} · ${name}`,
      description: reserved
        ? `Diagnósticos pedagógicos e simulados autorais das trilhas olímpicas para a faixa ${name}. Itens reservados, com devolutiva após encerrar. Importação cria rascunhos para revisão; não publica nem amplia acesso.`
        : includesCurated
          ? `Missões, retomadas e investigações autorais de Matemática e Pensamento Computacional para a faixa ${name}, com orientação para a família e mediação profissional. Faixa, referências curriculares e dificuldade passam pela revisão editorial do Sistema Zero.`
          : `Missões, retomadas e investigações autorais de Matemática para a faixa ${name}, com orientação para a família e mediação profissional. Faixa e referências curriculares passam pela revisão editorial do Sistema Zero.`,
      curriculumFramework: null,
    },
    activities,
  }
}

function splitLibraries(
  activities: readonly MissaoSaberConvertedActivity[],
): MissaoSaberManifestFile[] {
  const files: MissaoSaberManifestFile[] = []
  for (const reserved of [false, true]) {
    for (const band of [
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
    ] as const) {
      const group = activities.filter(
        (activity) => activity.band === band && activity.reserved === reserved,
      )
      let entries: ActivityManifestEntry[] = []
      let part = 1
      const savePart = () => {
        if (!entries.length) return
        const manifest = ActivityManifestSchema.parse(libraryManifest(band, reserved, entries))
        files.push({
          path: `${reserved ? 'avaliacoes-reservadas' : 'bibliotecas'}/missao-saber-${reserved ? 'avaliacoes' : 'acervo'}-${band}-${String(part++).padStart(2, '0')}.json`,
          reserved,
          manifest,
        })
        entries = []
      }
      for (const activity of group) {
        const candidate = [...entries, activity.entry]
        // Meça antes do parser com teto: um candidato grande deve abrir outra parte,
        // não impedir a geração de atividades que cabem individualmente.
        // Usa o JSON indentado como teto conservador: o arquivo real também precisa caber.
        const fitsCount = candidate.length <= ACTIVITY_MANIFEST_ACTIVITIES_MAX
        const trial = fitsCount ? libraryManifest(band, reserved, candidate) : null
        const fitsBytes =
          trial !== null &&
          new TextEncoder().encode(JSON.stringify(trial, null, 2)).length + 1 <=
            ACTIVITY_MANIFEST_MAX_BYTES
        if ((!fitsCount || !fitsBytes) && entries.length) savePart()
        entries.push(activity.entry)
        if (
          entries.length === 1 &&
          new TextEncoder().encode(
            JSON.stringify(libraryManifest(band, reserved, entries), null, 2),
          ).length +
            1 >
            ACTIVITY_MANIFEST_MAX_BYTES
        )
          throw new Error(`A atividade ${activity.sourceId} excede o limite de arquivo.`)
      }
      savePart()
    }
  }
  return files
}

export function createMissaoSaberConversionBundle(
  snapshot: MissaoSaberSnapshot,
  options: { includeCurated?: boolean } = {},
): MissaoSaberConversionBundle {
  const audit = auditMissaoSaberSnapshot(snapshot)
  if (!audit.valid)
    throw new Error(
      `O acervo não passou na conferência de integridade: ${JSON.stringify(audit.errors)}`,
    )
  const activities: MissaoSaberConvertedActivity[] = [
    ...snapshot.lessons.map((unit) => convertMissaoSaberLesson(snapshot, unit)),
    ...snapshot.recoveryLessons.map((unit) => convertMissaoSaberLesson(snapshot, unit)),
    ...snapshot.skills.map(convertMissaoSaberDeepChallenge),
    ...snapshot.assessmentBanks.map((unit) => convertMissaoSaberLesson(snapshot, unit)),
  ]
  if (options.includeCurated !== false) {
    for (const entry of createMissaoSaberManifestEntries()) {
      const band = entry.content.record?.ageBand
      if (!band) throw new Error(`Atividade curada sem faixa de referência: ${entry.key}`)
      activities.push({
        sourceId: entry.key,
        sourceKind: 'curated',
        band,
        reserved: false,
        itemIds: [],
        entry,
      })
    }
  }
  if (
    new Set(activities.map(({ entry }) => `${entry.sourceNamespace}:${entry.key}`)).size !==
    activities.length
  )
    throw new Error('A conversão produziu chaves de atividade repetidas.')
  return { source: MISSAO_SABER_SOURCE, activities, files: splitLibraries(activities), audit }
}

export function missaoSaberIndividualManifest(
  activity: MissaoSaberConvertedActivity,
): ActivityManifest {
  return ActivityManifestSchema.parse({ schemaVersion: 1, kind: 'activity', ...activity.entry })
}

export function missaoSaberConversionIndex(bundle: MissaoSaberConversionBundle) {
  return {
    schemaVersion: 1,
    source: bundle.source,
    adaptationVersion: MISSAO_SABER_ADAPTATION_VERSION,
    editorialState: 'requires-system-zero-review',
    counts: {
      ...bundle.audit.counts,
      convertedActivities: bundle.activities.length,
      curatedActivities: bundle.activities.filter((activity) => activity.sourceKind === 'curated')
        .length,
      generatedLibraries: new Set(bundle.files.map((file) => file.manifest.key)).size,
      files: bundle.files.length,
    },
    integrity: bundle.audit.errors,
    files: bundle.files.map((file) => ({
      path: file.path,
      reserved: file.reserved,
      libraryKey: file.manifest.key,
      activities: file.manifest.kind === 'library' ? file.manifest.activities.length : 1,
      canonicalSha256: missaoSaberSha256(canonicalJson(file.manifest)),
    })),
    activities: bundle.activities.map((activity) => ({
      sourceId: activity.sourceId,
      sourceKind: activity.sourceKind,
      key: activity.entry.key,
      sourceNamespace: activity.entry.sourceNamespace,
      contentVersion: activity.entry.contentVersion,
      band: activity.band,
      reserved: activity.reserved,
      skillKeys: activity.entry.content.learning?.skillKeys ?? [],
      itemIds: activity.itemIds,
      file: bundle.files.find(
        (file) =>
          file.manifest.kind === 'library' &&
          file.manifest.activities.some(
            (entry) =>
              entry.key === activity.entry.key &&
              entry.sourceNamespace === activity.entry.sourceNamespace,
          ),
      )?.path,
    })),
    adaptations: [
      'Os nove recortes do antigo piloto pertencem às bibliotecas do acervo da mesma faixa; cada atividade conserva origem, chave e assunto. Arquivos avulsos são alternativas, não novas atividades.',
      'Faixa sugerida usa o ano central superior dos anos de referência da habilidade; não limita acesso nem certifica alinhamento BNCC.',
      'Missões e retomadas usam conclusão por participação válida; justificativas e investigações abertas registram a resposta sem declarar acerto.',
      'Bancos de diagnóstico e simulado ficam separados, em política de avaliação com devolutiva ao encerrar.',
      'A numeração interna Questão N dos bancos foi retirada da apresentação, como na projeção pública da fonte.',
      'O tamanho mínimo de justificativa da fonte não foi transformado em evidência de correção; o limite máximo e toda rubrica foram preservados.',
      'Os 58 desafios abertos preservam três passos e quatro critérios; não receberam solução-modelo inventada.',
      'A exploração original em barras permanece documentada no enunciado inicial e no snapshot; a integração do laboratório usa a biblioteca de ferramentas própria.',
    ],
  }
}

export function missaoSaberTrackIndex(snapshot: MissaoSaberSnapshot) {
  return {
    schemaVersion: 1,
    sourceNamespace: MISSAO_SABER_NAMESPACE,
    source: MISSAO_SABER_SOURCE,
    tracks: snapshot.courses.map((course) => ({
      ...course,
      ageBand: missaoSaberBandForGrades(course.grades),
      activityKeys: course.path.map(missaoSaberManifestKey),
      recoveryActivityKeys: snapshot.recoveryLessons
        .filter((unit) => course.skills.includes(unit.skillId))
        .map((unit) => missaoSaberManifestKey(unit.id)),
      deepChallengeKeys: course.skills.map((skill) =>
        missaoSaberManifestKey(`investigacao:${skill}`),
      ),
      diagnosticActivityKey: missaoSaberManifestKey(`bank:diagnostic:${course.id}`),
      examActivityKey: missaoSaberManifestKey(`bank:exam:${course.id}`),
    })),
  }
}
