/**
 * Manifestos das bibliotecas de jogos da Faísca (Básico e Intermediário, versão 2: 13 jogos com
 * 3 rodadas cada). Privado: leva as soluções. Só o gerador de docs, os testes e a prévia local
 * importam este arquivo.
 */
import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import { FAISCA_BASICO_ACTIVITIES, type FaiscaCatalogActivity } from './catalog'
import { FAISCA_INTERMEDIARIO_ACTIVITIES } from './catalog-intermediario'
import { faiscaPagina } from './paginas'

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

type Level = Readonly<{
  difficulty: 'basic' | 'intermediate'
  team: Record<number, readonly [string, string, string]>
  rationale: string
  prerequisites: (activity: FaiscaCatalogActivity) => string[]
  supports: string
}>

const BASICO: Level = {
  difficulty: 'basic',
  team: TEAM,
  rationale: 'Três rodadas crescentes de uma mesma ideia, com a terceira no formato de olimpíada.',
  prerequisites: () => ['Nenhum: a primeira rodada apresenta a ideia.'],
  supports:
    'Voz do Zappy, figuras grandes, cartas de bolinhas e alternativa por toque para todo arraste.',
}

const activityEntry = (activity: FaiscaCatalogActivity) => faiscaActivityEntry(activity, BASICO)

function faiscaActivityEntry(activity: FaiscaCatalogActivity, level: Level) {
  const area = AREAS[activity.number]
  const team = level.team[activity.number]
  if (!area || !team) throw new Error(`Atividade sem área ou orientação: ${activity.number}`)
  const key = `mo.faisca.jogo.${level.difficulty}.${String(activity.number).padStart(2, '0')}`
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
      startingInstructions:
        faiscaPagina(level.difficulty === 'basic' ? 'basico' : 'intermediario', activity.number)
          ?.fala ?? 'Ouça o Zappy e brinque.',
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
            difficulty: { from: level.difficulty, to: level.difficulty },
            status: 'reviewed',
            rationale: level.rationale,
            objective: `Resolver e conferir as rodadas de “${activity.title}”.`,
            prerequisites: level.prerequisites(activity),
            supports: [level.supports],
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

/** Orientação da equipe do Intermediário: o jogo, o objetivo olímpico e o que observar. */
const TEAM_INTERMEDIARIO: Record<number, readonly [string, string, string]> = {
  1: [
    'Cada filhote come duas minhocas: a criança arrasta (ou toca e toca) as minhocas até os ninhos. Rodadas: 3 filhotes e 6 minhocas; 4 filhotes e 6 minhocas (quantas faltam: 2); cartão com 5 filhotes (10 minhocas). O brinquedo do cartão é o mesmo ninho.',
    'Objetivo olímpico: contagem em grupos e “quantos faltam” com duas condições (cada um ganha dois e são tantos), comum na OBMEP Mirim 1 e no Canguru Pré-Ecolier.',
    'Observe se a criança passa a contar de dois em dois e se responde “quantos faltam” pelos lugares vazios, sem recontar tudo.',
  ],
  2: [
    'A criança prevê com uma carta e depois vê a viagem; em cada parada gente entra e sai. Rodadas: 3 com +2 e −1; 4 com +3 e −3 na mesma parada e depois +1 (a carta 8 é a armadilha de somar tudo); cartão “no fim 6, entraram 2: quantas antes?”, com o botão Voltar o filme.',
    'Objetivo olímpico: estado, transformação e estado inicial (trabalhar de trás para frente), presente na OBMEP Mirim e no Canguru.',
    'Observe se a criança ignora a parada que entra e sai o mesmo e se, no cartão, desfaz a mudança em vez de somar de novo.',
  ],
  3: [
    'Uma balancinha travada mostra que uma melancia pesa como três maçãs. A criança põe e tira maçãs da cesta no prato direito até a balança ficar reta. Rodadas: 1 melancia (3); melancia e 2 maçãs (5); cartão com 2 melancias (6).',
    'Objetivo olímpico: substituição e equivalência (trocar um objeto pelo seu valor), base das balanças do Canguru e da OBMEP Mirim.',
    'Observe se a criança soma as maçãs que já estão do lado da melancia e se conta de três em três no cartão.',
  ],
  4: [
    'O trem repete figuras e o fim entra no túnel. A criança toca a figura do vagão da bandeira. Rodadas: bloco sol-lua e bandeira no vagão 6; bloco sol-lua-lua e bandeira no 7; cartão “quantas luas nos 9 primeiros vagões?”, com o túnel que abre.',
    'Objetivo olímpico: termo distante de uma sequência e contagem por blocos, frequentes na OBMEP Mirim e no Canguru.',
    'Observe se a criança acha o bloco que se repete e usa o bloco (duas luas por pedaço) em vez de desenhar vagão por vagão.',
  ],
  5: [
    'Malha com uma linha de espelho no meio: a criança pinta a outra asa (tocando nos quadradinhos; na rodada 2 escolhe a cor). Rodadas: 3 quadradinhos de uma cor; 5 de duas cores; cartão do papel dobrado e furado, com o botão Abrir o papel.',
    'Objetivo olímpico: simetria por reflexão e dobradura com furos, clássicos do Canguru Pré-Ecolier.',
    'Observe se a criança copia igual (translação) em vez de espelhar; o jogo avisa “você copiou igual” e a pergunta é a distância até a linha.',
  ],
  6: [
    'A criança monta a fila de setas e aperta Voar. Rodadas: chegar em casa passando pela maçã (ir direto não vale); passar pela maçã e pela flor com o menor número de setas (10); cartão “onde ele para com estas setas?”, com as setas já prontas no brinquedo.',
    'Objetivo olímpico: seguir e planejar instruções com condição obrigatória e caminho mínimo, comuns na OBMEP Mirim e na OLITEF.',
    'Observe se a criança planeja o caminho inteiro antes de montar as setas e se confere a direção de cada seta no cartão.',
  ],
  7: [
    'Peças a mais na bandeja: a criança escolhe as que servem, arrasta e gira (tocar gira). Rodadas: retângulo 2×3 com duas peças em L e um dominó que sobra; forma de 8 casas com um cantinho ocupado (o quadrado 2×2 sobra); cartão “qual peça completa o quadrado?”, com a peça espelhada como armadilha.',
    'Objetivo olímpico: composição de figuras, área por contagem e rotação contra reflexão, presentes no Canguru e na OBMEP Mirim.',
    'Observe se a criança conta os quadradinhos para escolher as peças antes de testar e se percebe que a espelhada nunca encaixa girando.',
  ],
  8: [
    'Blocos pequenos (1) e grandes (2). Rodadas: cobrir a fita de cima com pequenos e a de baixo com grandes (3 grandes); a verde mede 4 grandes e a laranja 6 pequenos: qual é mais comprida (a verde); cartão dos caminhos da formiga na malha de pontos, tocando para contar os pedacinhos.',
    'Objetivo olímpico: medir com unidades diferentes e comparar comprimentos de caminhos em malha, recorrente no Canguru.',
    'Observe se a criança cai na pegadinha de comparar só os números (6 > 4) e se conta os pedacinhos do caminho torto sem pular nenhum.',
  ],
  9: [
    'Roda com os sete dias: a criança anda com o Zappy (botões ou arrastar) e toca no dia. Rodadas: segunda e daqui a 2 dias (quarta); sexta e daqui a 3 (segunda, a roda dá a volta); cartão “ontem foi domingo: que dia vai ser amanhã?”.',
    'Objetivo olímpico: contagem cíclica e referências de tempo (ontem, hoje, amanhã), frequentes na OBMEP Mirim.',
    'Observe se a criança volta ao domingo depois do sábado e se, no cartão, descobre o “hoje” antes de contar.',
  ],
  10: [
    'Três casas (azul, amarela, verde) e três bichos; as pistas acendem verde ou vermelho conforme a arrumação. Rodadas: uma pista afirmativa e uma com NÃO; duas pistas com NÃO (“não mora nas pontas”); cartão “Ana > Bia > Caio: quem é o mais baixo?”, com a fila das alturas no brinquedo.',
    'Objetivo olímpico: lógica de atribuição com negação e transitividade, presente no Canguru e na OBMEP Mirim.',
    'Observe se a criança usa as pistas com NÃO para eliminar lugares e se junta as duas comparações no cartão.',
  ],
  11: [
    'Saquinhos transparentes de estrelas e luas. Rodadas: em qual de dois saquinhos é mais fácil tirar estrela (pode sortear para ver); arrumar o saquinho para estrela e lua terem a mesma chance; cartão “quantas tirar para ter certeza da estrela?”, com o brinquedo de tirar e “E se der azar?”.',
    'Objetivo olímpico: comparar chances e o pior caso (princípio da garantia), clássico da OBMEP Mirim e do Canguru.',
    'Observe se a criança diferencia “mais chance” de “certeza” e se pensa no azar (todas as luas saindo primeiro).',
  ],
  12: [
    'A criança veste o Zappy (um chapéu e uma camiseta) e tira fotos; o álbum vira uma tabela e foto repetida treme. Rodadas: 2 chapéus × 2 camisetas (4); 2 × 3 (6); cartão “3 sabores e 2 coberturas: quantos sorvetes?” (6).',
    'Objetivo olímpico: contagem de combinações organizada em tabela, comum no Canguru e na OBMEP Mirim.',
    'Observe se a criança fixa um chapéu e troca as camisetas e se percebe na tabela onde falta foto; a armadilha do cartão é somar 3 + 2.',
  ],
  13: [
    'Construção de cubinhos em CSS 3D que gira; os buracos da caixa aparecem tracejados e a criança pode pôr cubinhos neles. Rodadas: cubo 2×2×2 com 6 (faltam 2); bloco 3×2×2 com 8 (faltam 4, um atrás); cartão com 5 cubinhos (faltam 3).',
    'Objetivo olímpico: visualização espacial e contagem do que falta, inclusive o escondido, frequente no Canguru.',
    'Observe se a criança gira para procurar buracos atrás e se usa “o cubão tem 8” para calcular o que falta.',
  ],
}

const INTERMEDIARIO: Level = {
  difficulty: 'intermediate',
  team: TEAM_INTERMEDIARIO,
  rationale:
    'Duas condições combinadas em rodadas crescentes; a terceira é um cartão de desafio com cinco alternativas, no formato das olimpíadas.',
  prerequisites: (activity) => {
    const basico = FAISCA_BASICO_ACTIVITIES.find((item) => item.number === activity.number)
    return basico
      ? [`O jogo do Básico da mesma aula: “${basico.title}”.`]
      : ['Nenhum: a primeira rodada apresenta a ideia.']
  },
  supports:
    'Voz do Zappy, figuras grandes, cartas de bolinhas, cartão com cinco alternativas lidas em voz alta, brinquedo para testar e alternativa por toque para todo arraste.',
}

export const FAISCA_INTERMEDIARIO_LIBRARY_KEY = 'matematica-faisca-intermediario'
export const FAISCA_INTERMEDIARIO_CONTENT_VERSION = 2

export function createFaiscaIntermediarioManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: FAISCA_INTERMEDIARIO_LIBRARY_KEY,
    contentVersion: FAISCA_INTERMEDIARIO_CONTENT_VERSION,
    library: {
      slug: FAISCA_INTERMEDIARIO_LIBRARY_KEY,
      title: 'Matemática · Faísca · Intermediário',
      description:
        '13 jogos para 5 e 6 anos que juntam duas condições: contar de dois em dois, trocas, padrões longe da vista, espelho, caminhos com paradas, medidas, dias da semana, pistas, chance e combinações. A terceira rodada é um cartão de desafio com cinco alternativas, lidas pelo Zappy.',
      curriculumFramework: null,
    },
    activities: FAISCA_INTERMEDIARIO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, INTERMEDIARIO),
    ),
  })
}
