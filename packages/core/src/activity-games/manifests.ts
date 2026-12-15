/**
 * Manifesto da biblioteca Matemática · Faísca · Básico, versão 2 (13 jogos, 3 rodadas cada).
 * Privado: leva as soluções. Só o gerador de docs, os testes e a prévia local importam este arquivo.
 */
import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import { FAISCA_BASICO_ACTIVITIES, type FaiscaCatalogActivity } from './catalog'

export const FAISCA_BASICO_NAMESPACE = 'sistemazero.matematica.olimpica'
export const FAISCA_BASICO_LIBRARY_KEY = 'matematica-faisca-basico'
export const FAISCA_BASICO_CONTENT_VERSION = 2

type Area = Readonly<{ primaryArea: string; skill: string; topic: string }>

const AREAS: Record<number, Area> = {
  1: { primaryArea: 'ma-contagem-numeracao', skill: 'f-contar', topic: 'Contar' },
  2: { primaryArea: 'ma-operacoes-calculo', skill: 'f-operar', topic: 'Operar' },
  3: { primaryArea: 'ma-padroes-igualdade', skill: 'f-operar', topic: 'Igualdade' },
  4: { primaryArea: 'ma-padroes-igualdade', skill: 'f-padrao', topic: 'Padrao' },
  5: { primaryArea: 'ma-formas-transformacoes', skill: 'f-forma', topic: 'Forma' },
  6: { primaryArea: 'ma-localizacao-caminhos', skill: 'f-caminho', topic: 'Caminho' },
  7: { primaryArea: 'ma-formas-transformacoes', skill: 'f-montagem', topic: 'Montagem' },
  8: { primaryArea: 'ma-medidas', skill: 'f-medida', topic: 'Medida' },
  9: { primaryArea: 'ma-tempo-dinheiro', skill: 'f-tempo', topic: 'Tempo' },
  10: { primaryArea: 'pc-logica-decisoes', skill: 'f-pistas', topic: 'Pistas' },
  11: { primaryArea: 'ma-acaso-chances', skill: 'f-chance', topic: 'Chance' },
  12: { primaryArea: 'ma-contagem-numeracao', skill: 'f-contar', topic: 'Contar' },
  13: { primaryArea: 'ma-formas-transformacoes', skill: 'f-forma', topic: 'Forma' },
}

/** Orientação da equipe: o que o jogo faz, o objetivo olímpico e o que observar. */
const TEAM: Record<number, readonly [string, string, string]> = {
  1: [
    'A criança leva cada passarinho a um ninho (arrastando ou tocando no passarinho e depois no ninho) e responde com cartas de bolinhas. Rodadas: 4 e 4 (quantos nos ninhos), 5 e 4 (quantos sem ninho), 6 e 4 (quantos ninhos faltam).',
    'Objetivo olímpico: correspondência um a um e “quantos faltam”, presentes desde a OBMEP Mirim 1.',
    'Observe se a criança conta cada passarinho uma única vez e se usa os pares para responder sem recontar tudo.',
  ],
  2: [
    'A criança prevê com uma carta antes de ver os sapos pularem; depois confere vendo o barco. Rodadas: 3 + 2, 5 − 2 e 4 com 3 entrando e 3 saindo (a carta 7 é a armadilha de somar tudo).',
    'Objetivo olímpico: problemas de estado, transformação e estado final, comuns no Canguru e na OBMEP Mirim.',
    'Observe a primeira previsão: ela mostra se a criança pensa na mudança ou só junta os números que vê.',
  ],
  3: [
    'A balança inclina conforme a diferença; cada maçã passada de um prato ao outro conta uma passada. Rodadas: 5 e 3, 6 e 2, e 7 e 3 com no máximo 2 passadas.',
    'Objetivo olímpico: “quantos passar para ficarem iguais” é metade da diferença, um clássico da OBMEP Mirim e do Canguru.',
    'Observe as idas e voltas: quem planeja antes de passar costuma acertar a terceira rodada na primeira tentativa.',
  ],
  4: [
    'Tocar numa conta de baixo põe a próxima no colar; tocar numa conta posta a tira. Rodadas: bloco de 2 cores, bloco de 3 com o corte onde o colar recomeça, e bloco de 3 com uma folha cobrindo duas contas.',
    'Objetivo olímpico: sequências com termo escondido e “qual o bloco que se repete”, frequentes na OBMEP Mirim e no Canguru.',
    'Observe se a criança encontra o bloco (e não só a próxima conta) e se volta ao início para descobrir o que está sob a folha.',
  ],
  5: [
    'Tocar na peça ou em Girar gira 90°; arrastar ou tocar num buraco põe a peça nele. Rodadas: peça em L que precisa de 3 giros, peça em T de cabeça para baixo, e uma peça com dois buracos parecidos, um deles espelhado.',
    'Objetivo olímpico: rotação mental e figura espelhada, presença constante no Canguru Pré-Ecolier.',
    'Observe se a criança antecipa quantos giros precisa e se percebe que o buraco espelhado nunca serve, por mais que gire.',
  ],
  6: [
    'Setas grandes montam o caminho (até 10); Voar! mostra o Zappy andando e marca o passo que bate na pedra. Rodadas: 3 para a direita, desvio de 2 pedras, e dois caminhos em que só o mais curto (6 setas) vale.',
    'Objetivo olímpico: caminhos em malha e menor percurso (OBMEP Mirim e Canguru), base para o pensamento computacional.',
    'Observe quantas vezes a criança executa antes de conferir e se ela compara os dois caminhos contando as setas.',
  ],
  7: [
    'A criança escolhe uma peça, toca numa casa do quadro e gira quando precisa (também pode arrastar ou usar as setas do teclado). Rodadas: 2 dominós num quadrado 2×2, L e quadradinho, e L, dominó que precisa girar e quadradinho num retângulo 3×2.',
    'Objetivo olímpico: “qual peça completa a figura”, frequente no Canguru Pré-Ecolier.',
    'Observe os giros antes do primeiro encaixe e o tipo de erro que a conferência marca: buraco, peça em cima de peça ou pedaço para fora.',
  ],
  8: [
    'Botões levam cada cobrinha até a parede; com as duas encostadas, os blocos aparecem numerados. Rodadas: qual é maior, quantos blocos a mais, e a pegadinha da cobrinha que “vai mais longe” mas é menor.',
    'Objetivo olímpico: comparar medidas a partir da mesma origem e diferença como “blocos que sobram”, base da subtração por comparação (OBMEP Mirim, Canguru nível P).',
    'Observe se a criança escolhe a maior antes ou depois de alinhar, e o que diz quando o alinhamento contraria o que parecia.',
  ],
  9: [
    'A criança toca numa figura e depois numa casinha (ou arrasta) e pode trocar de lugar à vontade; a conferência marca só as que estão fora. Rodadas: a plantinha, o dia do Zappy e a borboleta com um intruso (o pintinho).',
    'Objetivo olímpico: separar o que é relevante do que distrai, habilidade cobrada desde o nível mais baixo das olimpíadas.',
    'Observe se a criança conta a história em voz alta para ordenar e se deixa o intruso de fora sem precisar de dica.',
  ],
  10: [
    'Pistas 100% visuais (selo verde = é, selo vermelho = não é); tocar numa pista faz o Zappy dizê-la e tocar num monstrinho o risca. Rodadas com 2, 3 e 4 pistas; na terceira, a criança também aponta a pista que não ajudou.',
    'Objetivo olímpico: lógica por eliminação e informação inútil, um truque frequente no Canguru e na OBMEP.',
    'Observe se a criança usa uma pista de cada vez e se consegue explicar por que cada riscado saiu.',
  ],
  11: [
    'A criança responde “com certeza”, “pode ser” ou “impossível” olhando o saquinho e depois testa tirando de verdade. Rodadas: só estrelas, estrelas e luas, e arrumar o saquinho para ter certeza de tirar estrela.',
    'Objetivo olímpico: primeiras ideias de probabilidade sem números e o raciocínio inverso de “o que mudar para ter certeza”, ligado ao princípio da casa dos pombos (OBMEP).',
    'Observe se a resposta muda depois das tiradas: a criança precisa entender que um resultado não muda o que é possível.',
  ],
  12: [
    'A criança explica desenhando: rodinhas em volta das figuras ou linhas ligando os pares (também pode tocar nas figuras e no botão de rodinha). O jogo lê o desenho: quantas figuras em cada rodinha e quais bichinhos foram ligados.',
    'Objetivo olímpico: divisão com resto e correspondência um a um, base de muitas questões de Canguru; na terceira rodada os peixinhos estão espalhados para parecer que são mais.',
    'Observe se a criança faz as rodinhas do tamanho pedido e se confia no pareamento mais do que na impressão do espaço ocupado.',
  ],
  13: [
    'Cubos em 3D leve (CSS, sem biblioteca). A torre só gira quando a criança arrasta ou toca nos botões; Separar afasta e numera os cubinhos para a contagem um a um. Rodadas: torre de 4, escada de 6 e cubo 2×2×2 com um faltando atrás.',
    'Objetivo olímpico: contagem de blocos escondidos, muito comum no Canguru.',
    'Observe se a criança conta só o que vê ou procura os cubinhos de baixo e de trás antes de responder.',
  ],
}

function activityEntry(activity: FaiscaCatalogActivity) {
  const area = AREAS[activity.number]
  const team = TEAM[activity.number]
  if (!area || !team) throw new Error(`Atividade sem área ou orientação: ${activity.number}`)
  const key = `mo.faisca.jogo.basic.${String(activity.number).padStart(2, '0')}`
  const criteria = activity.rounds.map((_, index) => `rodada-${index + 1}`)
  return {
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key,
    contentVersion: 1,
    content: PortableActivityContentSchema.parse({
      title: activity.title,
      description: `${activity.skill}: três rodadas para brincar, pensar e conferir.`,
      objectives: [
        {
          key: 'jogar',
          observableResult: `Resolver as três rodadas de “${activity.title}”, testando e conferindo cada ideia.`,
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
      skillsPracticed: ['raciocinar', 'testar'],
      curricularReferences: [],
      startingInstructions: 'Ouça o Zappy, brinque e toque em Conferir.',
      playtestProcedure: [],
      homeGuide: null,
      professionalGuide: null,
      homeGuidance: [
        activity.home,
        'Deixe a criança tocar e errar: o jogo mostra onde olhar de novo. Se ela pedir, toque em Dica juntos; não conte a resposta.',
        'Lógica, raciocínio e resolver problemas: pergunte como ela pensou depois de cada rodada.',
      ],
      professionalGuidance: [...team],
      record: {
        ageBand: 'faisca',
        levels: { from: 0, to: 1 },
        suggestedAges: { from: 5, to: 6 },
        primaryArea: area.primaryArea,
        secondaryAreas: [],
        learningArea: 'matematica',
        pedagogicalClassifications: [
          {
            ageBand: 'faisca',
            topic: area.topic,
            difficulty: { from: 'basic', to: 'basic' },
            status: 'reviewed',
            rationale:
              'Três rodadas crescentes de uma mesma ideia, com a terceira no formato de olimpíada.',
            objective: `Resolver e conferir as rodadas de “${activity.title}”.`,
            prerequisites: ['Nenhum: a primeira rodada apresenta a ideia.'],
            supports: [
              'Voz do Zappy, figuras grandes, cartas de bolinhas e alternativa por toque para todo arraste.',
            ],
            rubricVersion: 1,
          },
        ],
      },
      learning: {
        sourceNamespace: FAISCA_BASICO_NAMESPACE,
        sourceKey: key,
        skillKeys: [area.skill],
        prerequisiteKeys: [],
        trackKeys: [],
        stage: 'practice',
        gradeRange: { from: 0, to: 1 },
      },
      variants: [
        {
          key: 'jogar',
          title: 'Brincar e pensar',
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
              skillKey: area.skill,
              problemFamilyKey: `mo:jogo:${activity.slug}`,
              purpose: 'independent-practice',
              domain: 'common',
              sourceItemId: `${key}:${index + 1}`,
            },
          })),
        },
      ],
    }),
  }
}

export function createFaiscaBasicoManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: FAISCA_BASICO_LIBRARY_KEY,
    contentVersion: FAISCA_BASICO_CONTENT_VERSION,
    library: {
      slug: FAISCA_BASICO_LIBRARY_KEY,
      title: 'Matemática · Faísca · Básico',
      description:
        '13 jogos para 5 e 6 anos, com três rodadas cada: contar, padrões, formas, caminhos, medidas, tempo, pistas e chance. Lógica, raciocínio e resolver problemas, com a voz do Zappy e sem precisar ler.',
      curriculumFramework: null,
    },
    activities: FAISCA_BASICO_ACTIVITIES.map(activityEntry),
  })
}
