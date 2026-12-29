import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import { type ActivityDraftContent, ActivityDraftContentSchema } from '../activity-library/drafts'
import type { ActivityAreaId } from '../activity-library/record'
import {
  missaoSaberPilotCurricularReferences,
  missaoSaberPilotPedagogicalClassifications,
} from '../missao-saber/pilot-pedagogical-review'
import type { SkillId } from '../skills'
import { findMissaoSaberPilotActivity } from './pilot'

type PilotMarkings = Readonly<{
  primaryArea: ActivityAreaId
  secondaryAreas: readonly ActivityAreaId[]
  skills: readonly SkillId[]
}>

const markings: Readonly<Record<string, PilotMarkings>> = {
  'missao-saber-explorador-explicar-caminho': {
    primaryArea: 'pc-algoritmos-sequencia',
    secondaryAreas: ['ma-localizacao-caminhos'],
    skills: ['planejar', 'passos'],
  },
  'missao-saber-explorador-de-as-instrucoes': {
    primaryArea: 'pc-algoritmos-sequencia',
    secondaryAreas: ['ma-localizacao-caminhos'],
    skills: ['passos', 'testar'],
  },
  'missao-saber-explorador-bloco-repete': {
    primaryArea: 'pc-repeticao',
    secondaryAreas: ['ma-padroes-igualdade'],
    skills: ['passos', 'testar'],
  },
  'missao-saber-construtor-conferir-regra': {
    primaryArea: 'pc-algoritmos-sequencia',
    secondaryAreas: ['ma-padroes-igualdade'],
    skills: ['planejar', 'testar'],
  },
  'missao-saber-construtor-tentar-voltar': {
    primaryArea: 'pc-programacao-depuracao',
    secondaryAreas: ['ma-localizacao-caminhos'],
    skills: ['passos', 'testar'],
  },
  'missao-saber-construtor-figuras-crescem': {
    primaryArea: 'ma-padroes-igualdade',
    secondaryAreas: ['ma-formas-transformacoes'],
    skills: ['dividir', 'testar'],
  },
  'missao-saber-inventor-passos-independentes': {
    primaryArea: 'pc-decomposicao-reuso',
    secondaryAreas: ['ma-localizacao-caminhos'],
    skills: ['dividir', 'planejar'],
  },
  'missao-saber-inventor-desvie-bloqueio': {
    primaryArea: 'pc-programacao-depuracao',
    secondaryAreas: ['ma-localizacao-caminhos'],
    skills: ['planejar', 'testar'],
  },
  'missao-saber-inventor-maquina-instrucoes': {
    primaryArea: 'pc-codigos-maquinas',
    secondaryAreas: ['ma-operacoes-calculo'],
    skills: ['passos', 'testar'],
  },
}

/**
 * Prepara conteúdo editável; não cria revisão, recibo de aprovação, acesso ou publicação.
 * O id vem do chamador para manter a função pura e tornar repetição de pedido controlável no BFF.
 * Dificuldade e referências BNCC vêm da curadoria privada; a política da biblioteca continua valendo.
 */
export function createMissaoSaberDraft(
  templateId: string,
  newId: () => string,
): ActivityDraftContent {
  const template = findMissaoSaberPilotActivity(templateId)
  const marking = markings[templateId]
  if (!template || !marking) throw new Error('Modelo do Missão Saber não encontrado.')
  const criterionId = newId()
  const classifications = missaoSaberPilotPedagogicalClassifications(templateId)
  return ActivityDraftContentSchema.parse({
    title: template.title,
    description: template.summary,
    objectives: [
      { id: newId(), observableResult: template.objective, criterionIds: [criterionId] },
    ],
    criteria: [
      {
        id: criterionId,
        statement: template.objective,
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: INTERACTIVE_CRITERION_RULE_REF,
      },
    ],
    skillsPracticed: marking.skills,
    curricularReferences: missaoSaberPilotCurricularReferences(templateId),
    startingInstructions: `${template.interaction.prompt} Use as dicas se precisar. Você pode salvar e continuar depois.`,
    playtestProcedure: [],
    homeGuide: null,
    professionalGuide: null,
    homeGuidance: [
      template.homeGuidance,
      `Conversa opcional: ${template.reflectionPrompt}`,
      `Para criar depois, se quiser: ${template.creativeExtension}`,
    ],
    professionalGuidance: [
      template.professionalGuidance,
      `Conversa opcional: ${template.reflectionPrompt}`,
      `Extensão de criação: ${template.creativeExtension}`,
    ],
    record: {
      levels: template.levels,
      suggestedAges: template.suggestedAges,
      ageBand: template.recommendedAgeBand,
      primaryArea: marking.primaryArea,
      secondaryAreas: marking.secondaryAreas,
      ...(classifications.length ? { pedagogicalClassifications: classifications } : {}),
    },
    variants: (['home', 'professional'] as const).map((audience) => ({
      id: newId(),
      title: audience === 'home' ? 'Explorar em família' : 'Explorar com mediação',
      modality: 'interactive',
      audience,
      devices: ['desktop', 'tablet', 'phone'],
      format: 'solve',
      authorialContribution: 'A criança constrói sua resposta, testa e revisa sua estratégia.',
      requiredChanges: [],
      baseline: null,
      solution: null,
      estimatedMinutes: template.estimatedMinutes,
      prerequisites: [],
      supports: ['Ler o enunciado em voz alta quando necessário.', ...template.interaction.hints],
      alternatives: [
        'Fazer uma pausa e continuar a mesma tentativa.',
        'Explicar o raciocínio em voz alta, sem exigir texto escrito.',
      ],
      steps: [
        {
          id: newId(),
          title: {
            ordering: 'Organize os passos',
            grid_path: 'Monte o caminho',
            pattern: 'Encontre a regra',
            choice: 'Escolha uma alternativa',
            numeric: 'Encontre o resultado',
            justification: 'Conte como pensou',
            lab: 'Investigue e compare',
            pieces: 'Monte a figura',
            faisca_game: 'Vamos brincar',
          }[template.interaction.kind],
          learnerDocument: null,
          workspace: { kind: 'interactive', interaction: template.interaction },
          criterionIds: [criterionId],
          assets: [],
        },
      ],
    })),
  })
}
