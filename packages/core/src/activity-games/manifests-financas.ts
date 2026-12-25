/**
 * Manifesto da biblioteca Educação financeira · Faísca · Básico (versão 3: nove jogos de dinheiro
 * com três rodadas cada, proposta do canvas de 16/12/2026). Privado: leva as soluções. Só o
 * gerador de docs, os testes e a prévia local importam este arquivo.
 */

import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import { libraryLearnerName } from '../activity-library/learner-names'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import {
  FAISCA_FINANCAS_BASICO_ACTIVITIES,
  type FaiscaFinCatalogActivity,
} from './catalog-financas'
import { faiscaPagina } from './paginas'

export const FAISCA_FINANCAS_NAMESPACE = 'informach.educacao-financeira'
export const FAISCA_FINANCAS_BASICO_LIBRARY_KEY = 'educacao-financeira-faisca-basico'
export const FAISCA_FINANCAS_BASICO_CONTENT_VERSION = 3
export const FAISCA_FINANCAS_TRACK_KEY = 'educacao-financeira-faisca'

/** A habilidade de cada ilha (a chave editorial da trilha de aprendizagem). */
const SKILL_OF_ISLAND: Partial<Record<FaiscaFinCatalogActivity['island'], string>> = {
  1: 'ef-pagar',
  2: 'ef-escolher',
  3: 'ef-guardar',
  4: 'ef-planejar',
  5: 'ef-desafio',
}

/** Orientação da equipe: o que o jogo faz, o objetivo (rumo à OLITEF) e o que observar. */
const TEAM: Record<number, readonly [string, string, string]> = {
  1: [
    'A criança arrasta (ou toca na moedinha e depois na fruta) uma moedinha por fruta e paga no botão Pagar. Rodadas: trocar quatro moedinhas e contar quantas frutas (4); a nota de dois reais vale quantas moedas de um real (2); pão, suco e duas maçãs com seis moedinhas, com o pirulito fora da lista (sobram 2).',
    'Objetivo: a troca e a correspondência um a um, primeira ideia de dinheiro como meio de troca. Base das questões de compra e troco da OLITEF e da OBMEP Mirim.',
    'Observe se a criança passa uma moedinha de cada vez e se para quando a lista acaba. Na rodada 3, veja se conta a sobra sem recontar tudo.',
  ],
  2: [
    'Prateleira com preços em bolinhas: a criança põe na sacola e paga. Rodadas: duas coisas diferentes que cabem em cinco moedinhas (o bolo de quatro só cabe com a maçã); suco e maçã com quatro moedinhas (sobra 1); quatro moedinhas, com a bola de quatro como armadilha (só bolo e pirulito cabem).',
    'Objetivo: comparar preço e dinheiro disponível (“dá ou não dá para pagar”), com soma de dois preços. Presente nas primeiras questões da OLITEF.',
    'Observe se a criança olha o preço antes de escolher e se troca uma coisa quando falta moedinha, em vez de desistir.',
  ],
  3: [
    'Uma cena (chuva, lanche) e uma mochila com poucos lugares. A criança escolhe o que precisa agora; o Zappy explica por que cada coisa que não serve fica para depois. Rodadas: chuva com três lugares (capa, guarda-chuva e bota); lanche com dois lugares (suco, maçã ou pão); lanche com três moedinhas (pão e maçã).',
    'Objetivo: necessidade e desejo, a base do consumo consciente da OLITEF. A rodada 3 junta a escolha ao preço.',
    'Querer não é errado: observe se a criança justifica pela situação. Pergunte por que deixou o brinquedo de fora.',
  ],
  4: [
    'O mesmo produto nas barracas do Sol e da Lua, com preços diferentes. Rodadas: um suco (Lua mais barata); o menor preço entre 21, 12 e 19 reais, com barras de dez (12); maçã, suco e pão com cinco moedinhas e a pergunta da sobra (1).',
    'Objetivo: comparar preços e escolher onde comprar, com o troco como verificação. Tema recorrente na OLITEF (pesquisa de preço).',
    'Observe se a criança compara os dois preços antes de tocar e se, na rodada 3, escolhe a barraca de cada coisa separadamente.',
  ],
  5: [
    'O cofrinho dia a dia: a cada dia chegam moedinhas e a criança guarda ou gasta numa tentação. Rodadas: bola de seis com duas por dia; carrinho de três com uma por dia e o sorvete no caminho; prever com cartas em quantos dias a bola cabe (3).',
    'Objetivo: poupar para um objetivo e contar o tempo da poupança (contar de dois em dois). Ideia central de planejamento da OLITEF.',
    'Observe se a criança lembra do objetivo enquanto passa os dias e se, na rodada 3, conta de dois em dois em vez de um em um.',
  ],
  6: [
    'Escolha entre agora e depois com o cofrinho: gastar hoje numa coisa pequena ou esperar um dia por uma maior. Rodadas: pirulito agora ou pipa amanhã; sorvete hoje ou o guarda-chuva da chuva de amanhã; pirulito hoje ou o bolo do aniversário.',
    'Objetivo: adiar a recompensa e pensar no amanhã antes de gastar. Semente do planejamento de gastos da OLITEF.',
    'Não há castigo na escolha de agora: observe se a criança antecipa o que vai precisar e conversa sobre o que valeu mais.',
  ],
  7: [
    'Três potes (lanche, brincar e cofrinho) e moedinhas para dividir, arrastando ou tocando; o botão Conferir mostra o que falta em cada pote. Rodadas: cinco moedinhas, lanche 2 e brincar 2 (1 guardada); seis moedinhas, lanche 2 e brincar 1 (3 guardadas); quatro moedinhas, lanche 2 e pipa de 3 (três divisões servem).',
    'Objetivo: orçamento simples, dividir um valor entre destinos com prioridade. Base das questões de orçamento da OLITEF.',
    'Observe se a criança enche primeiro o que tem preço e depois guarda o resto, e se aceita que a pipa espera na rodada 3.',
  ],
  8: [
    'A lista do lanche em desenhos ao lado da prateleira; o que não está na lista é a tentação. Rodadas: três coisas que cabem em cinco moedinhas; pão, suco e maçã com o sorvete na prateleira; banana e suco com cinco moedinhas e a pergunta da sobra (2).',
    'Objetivo: planejar a compra com uma lista e seguir o plano. Presente na OLITEF como planejamento de compras.',
    'Observe se a criança consulta a lista enquanto escolhe e como reage ao sorvete fora dela.',
  ],
  9: [
    'O baú junta as quatro ilhas: escolher dois presentes que cabem em seis moedinhas; duas bananas gastando o mínimo entre duas barracas (sobram 2); prever com cartas em quantos dias o carrinho de seis cabe no cofrinho (3).',
    'Objetivo: transferência das ideias de pagar, comparar e poupar num mesmo desafio, no formato de olimpíada (OLITEF e OBMEP Mirim).',
    'Observe se a criança usa sozinha as estratégias das ilhas e se explica a escolha com as moedinhas, não só pelo gosto.',
  ],
}

export function financasActivityEntry(
  activity: FaiscaFinCatalogActivity & { key?: string; objective?: string; lesson?: string },
) {
  const advanced = activity.rounds[0].config.mechanic === 'decisoes'
  const revised = Boolean(activity.key)
  const team = revised
    ? [
        activity.objective ?? activity.skill,
        'Preparação para a OLITEF. Observe como a criança revê uma escolha quando uma condição muda.',
        activity.home,
      ]
    : TEAM[activity.number]
  if (!team) throw new Error(`Atividade sem orientação: ${activity.number}`)
  const skill = activity.objective ?? SKILL_OF_ISLAND[activity.island]
  if (!skill) throw new Error(`Atividade sem habilidade na ilha ${activity.island}`)
  const key = activity.key ?? `ef.faisca.jogo.basic.${String(activity.number).padStart(2, '0')}`
  const criteria = activity.rounds.map((_, index) => `rodada-${index + 1}`)
  return {
    sourceNamespace: FAISCA_FINANCAS_NAMESPACE,
    key,
    contentVersion: revised ? 3 : 1,
    content: PortableActivityContentSchema.parse({
      title: activity.title,
      description:
        activity.objective ??
        `${activity.skill}: três rodadas com moedinhas para brincar, pensar e conferir.`,
      objectives: [
        {
          key: 'jogar',
          observableResult:
            activity.objective ??
            `Resolver as três rodadas de “${activity.title}”, pagando, escolhendo e conferindo com as moedinhas.`,
          criterionKeys: criteria,
        },
      ],
      criteria: criteria.map((criterion, index) => ({
        key: criterion,
        statement: `Resolver a rodada ${index + 1}.`,
        verification: 'interactive_check',
        scope: 'creator_action',
        requiresAuthorialChange: false,
        ruleRef: INTERACTIVE_CRITERION_RULE_REF,
      })),
      skillsPracticed: ['planejar', 'testar'],
      curricularReferences: [],
      startingInstructions:
        faiscaPagina(
          advanced ? 'financas-avancado' : revised ? 'financas-intermediario' : 'financas-basico',
          activity.number,
        )?.fala ?? 'Ouça o Zappy e brinque.',
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [
        activity.home,
        'Deixe a criança tocar e tentar de novo: o jogo mostra onde olhar. Se ela pedir, toque em Dica juntos; não conte a resposta.',
        advanced
          ? 'Usem tampinhas para representar as fichas da história.'
          : 'As moedinhas do jogo valem 1. Em casa, tampinhas ou botões servem de moedinha para brincar de feira.',
      ],
      professionalGuidance: [...team],
      record: {
        ageBand: 'faisca',
        levels: { from: 0, to: 1 },
        suggestedAges: { from: 5, to: 6 },
        primaryArea: 'ma-tempo-dinheiro',
        secondaryAreas: [],
        learningArea: 'matematica',
        pedagogicalClassifications: [
          {
            ageBand: 'faisca',
            topic: 'Educação financeira',
            difficulty: advanced
              ? { from: 'advanced', to: 'advanced' }
              : revised
                ? { from: 'intermediate', to: 'intermediate' }
                : { from: 'basic', to: 'basic' },
            status: 'reviewed',
            rationale: advanced
              ? 'A criança antecipa, testa e revê uma decisão combinando quantidades, prazos ou resultados possíveis.'
              : revised
                ? 'A criança articula duas condições, compara uma mudança e resolve um cartão com apoio opcional.'
                : 'Três rodadas crescentes de uma mesma situação de dinheiro, com moedinhas de valor 1 e quantidades até 8.',
            objective: `Resolver e conferir as rodadas de “${activity.title}”.`,
            prerequisites: [
              advanced
                ? 'Distribuir fichas e comparar duas opções com apoio visual.'
                : revised
                  ? 'Contar até seis e comparar quantidades com apoio visual.'
                  : activity.number === 1
                    ? 'Nenhum: a primeira rodada apresenta a moedinha.'
                    : 'Contar até 8 e a troca de uma moedinha por uma coisa (Troca-troca).',
            ],
            supports: [
              advanced
                ? 'Voz do Zappy, demonstração por etapas, fichas, linha do tempo, previsão opcional e alternativa por toque.'
                : 'Voz do Zappy, preços em bolinhas, figuras grandes e alternativa por toque para todo arraste.',
            ],
            rubricVersion: 1,
          },
        ],
      },
      learning: {
        sourceNamespace: FAISCA_FINANCAS_NAMESPACE,
        sourceKey: key,
        ...(activity.lesson
          ? { sourceKind: activity.slug.startsWith('experiencia-') ? 'lab' : 'mission' }
          : {}),
        skillKeys: [skill],
        prerequisiteKeys: activity.lesson ? [activity.lesson] : [],
        trackKeys: [FAISCA_FINANCAS_TRACK_KEY],
        stage: activity.desafio ? 'challenge' : 'practice',
        gradeRange: { from: 0, to: 1 },
      },
      variants: [
        {
          key: 'jogar',
          title: 'Brincar com moedinhas',
          modality: 'interactive',
          interactionPolicy: { mode: 'mastery' },
          audience: 'home',
          devices: ['desktop', 'tablet', 'phone'],
          format: 'solve',
          authorialContribution: 'Testar ideias no jogo, conferir e tentar de novo.',
          requiredChanges: [],
          baseline: null,
          solution: null,
          estimatedMinutes: 8,
          prerequisites: [],
          supports: ['Voz do Zappy em todas as falas.', 'Toque no lugar do arraste.'],
          alternatives: ['Jogar com um adulto lendo e apontando junto.'],
          steps: activity.rounds.map((round, index) => ({
            key: `rodada-${index + 1}`,
            title: `Rodada ${index + 1}`,
            learnerDocument: null,
            workspace: {
              kind: 'interactive',
              interaction: {
                version: 1,
                kind: 'faisca_game',
                prompt: round.prompt,
                hints: round.hints,
                config: round.config,
                solution: round.solution,
              },
            },
            criterionKeys: [criteria[index]],
            assets: [],
            learning: {
              skillKey: skill,
              problemFamilyKey: `ef:jogo:${activity.slug}`,
              purpose: 'independent-practice',
              domain: revised ? 'olitef' : 'common',
              sourceItemId: `${key}:${index + 1}`,
            },
          })),
        },
      ],
    }),
  }
}

/** A biblioteca inteira, versão 3. As atividades da versão 2 continuam (o importador não apaga). */
export function createFaiscaFinancasBasicoManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_FINANCAS_NAMESPACE,
    key: FAISCA_FINANCAS_BASICO_LIBRARY_KEY,
    contentVersion: FAISCA_FINANCAS_BASICO_CONTENT_VERSION,
    library: {
      slug: FAISCA_FINANCAS_BASICO_LIBRARY_KEY,
      title: 'Educação financeira • Faísca • Básico',
      description:
        '9 jogos de dinheiro para 5 e 6 anos, com três rodadas cada: pagar, escolher, guardar e planejar com moedinhas, e o baú do Desafio da Faísca. Situações do dia a dia, com a voz do Zappy e sem precisar ler.',
      curriculumFramework: null,
      learner: libraryLearnerName(FAISCA_FINANCAS_BASICO_LIBRARY_KEY),
    },
    activities: FAISCA_FINANCAS_BASICO_ACTIVITIES.map(financasActivityEntry),
  })
}
