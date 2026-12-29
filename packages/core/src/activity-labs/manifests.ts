/** Autoria privada: os manifestos incluem rubricas e nunca são importados pelo player. */

import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import { libraryLearnerName } from '../activity-library/learner-names'
import type { ActivityAreaId } from '../activity-library/record'
import {
  ACTIVITY_MANIFEST_ACTIVITIES_MAX,
  ACTIVITY_MANIFEST_MAX_BYTES,
  activityManifestJsonBytes,
} from '../activity-manifests/limits'
import {
  type ActivityManifest,
  type ActivityManifestEntry,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import { AGE_BAND_DEFINITIONS } from '../age-bands'
import { missaoSaberBandForGrades } from '../missao-saber/markings'
import {
  MISSAO_SABER_CLASSIFICATION_REVISION,
  missaoSaberCurricularReferences,
  missaoSaberPedagogicalClassifications,
} from '../missao-saber/pedagogical-review'
import { ACTIVITY_LAB_CATALOG } from './catalog'
import { createActivityLabInteraction } from './editorial'
import { individualGuidance } from './individual-guidance'
import { ACTIVITY_LAB_SOURCE_CONTEXTS, type ActivityLabSourceContexts } from './source-contexts'
import type { ToolFamilyId } from './types'

export const ACTIVITY_LAB_MANIFEST_NAMESPACE = 'informach.missao-saber.laboratorios'
const areas: Record<ToolFamilyId, ActivityAreaId> = {
  L01: 'ma-contagem-numeracao',
  L02: 'ma-fracoes-decimais',
  L03: 'ma-fracoes-decimais',
  L04: 'ma-medidas',
  L05: 'ma-formas-transformacoes',
  L06: 'ma-formas-transformacoes',
  L07: 'ma-localizacao-caminhos',
  L08: 'ma-padroes-igualdade',
  L09: 'ma-padroes-igualdade',
  L10: 'ma-operacoes-calculo',
  L11: 'ma-dados-graficos',
  L12: 'ma-contagem-numeracao',
  L13: 'ma-acaso-chances',
  L14: 'ma-dados-graficos',
  L15: 'pc-logica-decisoes',
  L16: 'ma-tempo-dinheiro',
  L17: 'ma-tempo-dinheiro',
  L18: 'ma-medidas',
  L19: 'ma-formas-transformacoes',
}
type Context = ActivityLabSourceContexts['modes'][number]

export function activityLabManifestSelection(context: Context) {
  const grade = context.grades[Math.floor(context.grades.length / 2)]
  if (grade === undefined) throw new Error('O laboratório precisa de anos de referência.')
  const primarySkill = context.skills.find((skill) => skill.grades.includes(grade))
  if (!primarySkill) throw new Error('O ano escolhido precisa pertencer a uma habilidade da fonte.')
  return { grade, primarySkill, band: missaoSaberBandForGrades(context.grades) }
}

export function createActivityLabManifestEntry(
  family: ToolFamilyId,
  mode: string,
): ActivityManifestEntry {
  const context = ACTIVITY_LAB_SOURCE_CONTEXTS.modes.find(
    (entry) => entry.family === family && entry.mode === mode,
  )
  if (!context) throw new Error(`Modo sem origem editorial: ${family}.${mode}`)
  const { grade, primarySkill, band } = activityLabManifestSelection(context)
  const interaction = createActivityLabInteraction({ family, mode, grade, variant: 0 })
  const catalogFamily = ACTIVITY_LAB_CATALOG.find((entry) => entry.family === family)
  if (!catalogFamily) throw new Error('Família de laboratório desconhecida.')
  const age = AGE_BAND_DEFINITIONS[band]
  const key = `laboratorio.${family.toLowerCase()}.${mode}`
  const extension = individualGuidance[key]
  const classifications = missaoSaberPedagogicalClassifications(
    ACTIVITY_LAB_MANIFEST_NAMESPACE,
    key,
  )
  const levels = { from: Math.min(...context.grades), to: Math.max(...context.grades) }
  return {
    sourceNamespace: ACTIVITY_LAB_MANIFEST_NAMESPACE,
    key,
    contentVersion: classifications.length ? 1 + MISSAO_SABER_CLASSIFICATION_REVISION : 1,
    content: PortableActivityContentSchema.parse({
      title: interaction.config.activity.title,
      description: `${catalogFamily.label}. ${interaction.config.activity.prompt}`,
      objectives: [
        {
          key: 'investigar',
          observableResult:
            'Prever um resultado, experimentar uma montagem, explicar o que observou e testar um novo caso.',
          criterionKeys: ['investigacao'],
        },
      ],
      criteria: [
        {
          key: 'investigacao',
          statement:
            'Registrar previsão, observação, explicação e as respostas dos dois casos da investigação.',
          verification: 'interactive_check',
          scope: 'creator_action',
          requiresAuthorialChange: false,
          ruleRef: INTERACTIVE_CRITERION_RULE_REF,
        },
      ],
      skillsPracticed: ['planejar', 'testar'],
      curricularReferences: missaoSaberCurricularReferences(ACTIVITY_LAB_MANIFEST_NAMESPACE, key),
      startingInstructions: `${interaction.config.activity.prompt}\n\nComece contando o que imagina que vai acontecer. Depois experimente, observe e explique suas escolhas. No novo caso, confira se a mesma ideia continua funcionando. Você pode salvar, fazer uma pausa e retomar.`,
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [
        'Ajude na leitura e nos controles quando necessário. Convide a criança a dizer o que pretende mudar antes de mexer na montagem.',
        ...(extension ? [extension] : primarySkill.homeSupport),
        'Uma previsão diferente do resultado é parte da investigação. Pergunte o que mudou e dê tempo para testar outra ideia; o registro de apoio não reduz o valor da participação.',
      ],
      professionalGuidance: [
        `Habilidade de referência: ${primarySkill.label}. O ano inicial é o ${grade <= 9 ? `${grade}º ano` : `${grade - 9}º ano do Ensino Médio`}, escolhido a partir dos vínculos curriculares reais da fonte. O editor permite adaptar o ano e as montagens.`,
        'A conclusão registra a investigação. Explicações abertas não recebem nota automática nem comprovação de domínio; use as rubricas dos dois casos para conversar sobre o raciocínio.',
        'Na prática, o aluno pode observar medidas produzidas pela ferramenta. Em avaliação, resultados derivados ficam ocultos até o encerramento; os dados e os controles de construção continuam disponíveis.',
        'Faixa, área e mediação são propostas editoriais, separadas das permissões. Revise os textos, as rubricas e a adequação à turma antes de publicar; nenhuma referência BNCC foi inferida.',
      ],
      record: {
        levels,
        suggestedAges: { from: age.minAge, to: age.maxAge ?? age.minAge },
        ageBand: band,
        primaryArea: areas[family],
        secondaryAreas: [],
        learningArea: 'matematica',
        ...(classifications.length ? { pedagogicalClassifications: classifications } : {}),
      },
      learning: {
        sourceNamespace: 'informach.missao-saber.acervo',
        sourceKey: `lab:${family}.${mode}`,
        sourceKind: 'lab',
        skillKeys: [primarySkill.id],
        prerequisiteKeys: [],
        trackKeys: primarySkill.trackIds,
        stage: 'practice',
        gradeRange: levels,
      },
      variants: (['home', 'professional'] as const).map((audience) => ({
        key: audience === 'home' ? 'familia' : 'profissional',
        title: audience === 'home' ? 'Investigar em família' : 'Investigar com mediação',
        modality: 'interactive',
        interactionPolicy: { mode: 'practice' },
        audience,
        devices: ['desktop', 'tablet', 'phone'],
        format: 'solve',
        authorialContribution:
          'Formular uma previsão, escolher mudanças na montagem e explicar a própria estratégia em dois casos.',
        requiredChanges: [],
        baseline: null,
        solution: null,
        estimatedMinutes: 20,
        prerequisites: [],
        supports: [
          'Ouvir a leitura das perguntas.',
          'Usar os botões e o teclado para alterar a montagem.',
          'Ditado a uma pessoa que registre fielmente as palavras do aluno.',
        ],
        alternatives: [
          'Salvar e continuar depois.',
          'Experimentar com materiais da casa quando houver uma representação equivalente.',
        ],
        steps: [
          {
            key: 'investigacao',
            title: 'Preveja, experimente e explique',
            learnerDocument: null,
            workspace: { kind: 'interactive', interaction },
            criterionKeys: ['investigacao'],
            assets: [],
            learning: {
              skillKey: primarySkill.id,
              problemFamilyKey: `lab:${family}.${mode}`,
              purpose: 'guided-practice',
              domain: 'common',
              sourceItemId: `lab:${family}.${mode}`,
            },
          },
        ],
      })),
    }),
  }
}

type ManifestFile = Readonly<{ path: string; manifest: ActivityManifest }>

export function createActivityLabManifestFiles(): readonly ManifestFile[] {
  const entries = ACTIVITY_LAB_SOURCE_CONTEXTS.modes.map((entry) =>
    createActivityLabManifestEntry(entry.family, entry.mode),
  )
  const files: ManifestFile[] = []
  for (const band of ['explorador', 'construtor', 'inventor', 'arquiteto', 'visionario'] as const) {
    const selected = entries.filter((entry) => entry.content.record?.ageBand === band)
    if (!selected.length) continue
    const libraryKey = `missao-saber-laboratorios-${band}`
    const header = {
      schemaVersion: 1,
      kind: 'library',
      sourceNamespace: ACTIVITY_LAB_MANIFEST_NAMESPACE,
      key: libraryKey,
      contentVersion: 1 + MISSAO_SABER_CLASSIFICATION_REVISION,
      library: {
        slug: libraryKey,
        title: `Missão Saber · Laboratórios · ${AGE_BAND_DEFINITIONS[band].defaultName}`,
        description:
          'Investigações de matemática com dois casos, previsão, montagens, observação e explicação. Anos e faixas seguem os vínculos da fonte e precisam de revisão editorial antes de publicar.',
        curriculumFramework: null,
        learner: libraryLearnerName(libraryKey),
      },
    }
    let part = 1
    let batch: ActivityManifestEntry[] = []
    const flush = () => {
      if (!batch.length) return
      files.push({
        path: `bibliotecas/${libraryKey}-${String(part++).padStart(2, '0')}.json`,
        manifest: ActivityManifestSchema.parse({ ...header, activities: batch }),
      })
      batch = []
    }
    for (const entry of selected) {
      const candidate = { ...header, activities: [...batch, entry] }
      if (
        batch.length &&
        (batch.length === ACTIVITY_MANIFEST_ACTIVITIES_MAX ||
          activityManifestJsonBytes(candidate) > ACTIVITY_MANIFEST_MAX_BYTES)
      )
        flush()
      batch.push(entry)
      if (activityManifestJsonBytes({ ...header, activities: batch }) > ACTIVITY_MANIFEST_MAX_BYTES)
        throw new Error(`Atividade de laboratório excede o limite do manifesto: ${entry.key}`)
    }
    flush()
  }
  return files
}

export function createSingleActivityLabManifest(
  family: ToolFamilyId,
  mode: string,
): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'activity',
    ...createActivityLabManifestEntry(family, mode),
  })
}
