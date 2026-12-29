/**
 * Manifestos das bibliotecas de jogos da Faísca (Básico, Intermediário e Avançado, versão 2: 13 jogos com
 * 3 rodadas cada). Privado: leva as soluções. Só o gerador de docs, os testes e a prévia local
 * importam este arquivo.
 */
import { INTERACTIVE_CRITERION_RULE_REF } from '../activity-library/criteria'
import { libraryLearnerName } from '../activity-library/learner-names'
import {
  type ActivityManifest,
  ActivityManifestSchema,
  PortableActivityContentSchema,
} from '../activity-manifests/schemas'
import { FAISCA_BASICO_ACTIVITIES, type FaiscaCatalogActivity } from './catalog'
import { FAISCA_AVANCADO_ACTIVITIES } from './catalog-avancado'
import { EXPLORADOR_BASICO_ACTIVITIES } from './catalog-explorador'
import { AREAS_DO_ANO, equipeDoAno } from './catalog-explorador-ano'
import { EXPLORADOR_ANO_AVANCADO_ACTIVITIES } from './catalog-explorador-ano-avancado'
import { EXPLORADOR_ANO_BASICO_ACTIVITIES } from './catalog-explorador-ano-basico'
import { EXPLORADOR_ANO_INTERMEDIARIO_ACTIVITIES } from './catalog-explorador-ano-intermediario'
import { EXPLORADOR_AVANCADO_ACTIVITIES } from './catalog-explorador-avancado'
import { EXPLORADOR_INTERMEDIARIO_ACTIVITIES } from './catalog-explorador-intermediario'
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
    'A criança escolhe uma peça, toca numa casa do quadro e gira quando precisa (também pode arrastar ou usar as setas do teclado). Rodadas, sempre com duas peças: 2 dominós num quadrado 2×2; L e quadradinho no mesmo quadrado; e um quadrado 3×3, em que a peça de 3 casas precisa girar para entrar no buraco da outra.',
    'Objetivo olímpico: “qual peça completa a figura”, frequente no Canguru Pré-Ecolier.',
    'Observe os giros antes do primeiro encaixe e o tipo de erro que a conferência marca: buraco, peça em cima de peça ou pedaço para fora.',
  ],
  8: [
    'Botões levam cada cobrinha até a parede; com as duas encostadas, os blocos aparecem numerados. Rodadas: qual cobrinha é maior; onde cabe mais água, contando copos (a jarra enche 4 e o balde enche 6); e a pegadinha da cobrinha que “vai mais longe” mas é menor, com quantos blocos a mais.',
    'Objetivo olímpico: comparar medidas a partir da mesma origem e diferença como “blocos que sobram”, base da subtração por comparação (OBMEP Mirim, Canguru nível P).',
    'Observe se a criança escolhe a maior antes ou depois de alinhar, e o que diz quando o alinhamento contraria o que parecia.',
  ],
  9: [
    'A criança toca numa figura e depois numa casinha (ou arrasta) e pode trocar de lugar à vontade; a conferência marca só as que estão fora. Rodadas: o dia do Zappy (manhã, meio-dia, tarde e noite); a borboleta com um intruso (o pintinho); e o relógio que mostra três horas, com os ponteiros trocados como armadilha.',
    'Objetivo olímpico: separar o que é relevante do que distrai, habilidade cobrada desde o nível mais baixo das olimpíadas.',
    'Observe se a criança conta a história em voz alta para ordenar e se deixa o intruso de fora sem precisar de dica.',
  ],
  10: [
    'Pistas 100% visuais (selo verde = é, selo vermelho = não é); tocar numa pista faz o Zappy dizê-la e tocar num monstrinho o risca. Rodadas com 2, 3 e 4 pistas; na terceira, a criança também aponta a pista que não ajudou.',
    'Objetivo olímpico: lógica por eliminação e informação inútil, um truque frequente no Canguru e na OBMEP.',
    'Observe se a criança usa uma pista de cada vez e se consegue explicar por que cada riscado saiu.',
  ],
  11: [
    'A criança responde “com certeza”, “pode ser” ou “não tem como” olhando o saquinho e depois testa tirando de verdade. Rodadas: só estrelas, estrelas e luas, e arrumar o saquinho para ter certeza de tirar estrela.',
    'Objetivo olímpico: primeiras ideias de probabilidade sem números e o raciocínio inverso de “o que mudar para ter certeza”, ligado ao princípio da casa dos pombos (OBMEP).',
    'Observe se a resposta muda depois das tiradas: a criança precisa entender que um resultado não muda o que é possível.',
  ],
  12: [
    'A criança explica desenhando: rodinhas em volta das figuras ou linhas ligando os pares (também pode tocar nas figuras e no botão de rodinha). O jogo lê o desenho: quantas figuras em cada rodinha e quais bichinhos foram ligados. A rodada 2 é a leitura de um gráfico de votos (gato 4, cachorro 3, coelho 5).',
    'Objetivo olímpico: grupos iguais, leitura de gráfico e correspondência um a um, base de muitas questões de Canguru; na terceira rodada os peixinhos estão espalhados para parecer que são mais.',
    'Observe se a criança faz as rodinhas do tamanho pedido e se confia no pareamento mais do que na impressão do espaço ocupado.',
  ],
  13: [
    'Cubos em 3D leve (CSS, sem biblioteca). A torre só gira quando a criança arrasta ou toca nos botões; Separar afasta e numera os cubinhos para a contagem um a um. Rodadas: torre de 4; a barra de dez com três soltos (13, contra 31 e 4); e cubo 2×2×2 com um faltando atrás.',
    'Objetivo olímpico: contagem de blocos escondidos, muito comum no Canguru.',
    'Observe se a criança conta só o que vê ou procura os cubinhos de baixo e de trás antes de responder.',
  ],
}

/** Faixa, idades, anos e chaves: Faísca (5–6 anos), Explorador (7–8) ou Construtor (9–10). */
type Perfil = Readonly<{
  id: 'faisca' | 'explorador' | 'construtor'
  levels: Readonly<{ from: number; to: number }>
  suggestedAges: Readonly<{ from: number; to: number }>
  gradeRange: Readonly<{ from: number; to: number }>
  areas: Record<number, Area>
}>

const FAISCA: Perfil = {
  id: 'faisca',
  levels: { from: 0, to: 1 },
  suggestedAges: { from: 5, to: 6 },
  gradeRange: { from: 0, to: 1 },
  areas: AREAS,
}

export type Level = Readonly<{
  /** Sem perfil, é a Faísca. */
  perfil?: Perfil
  difficulty: 'basic' | 'intermediate' | 'advanced'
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

const PAGINA_LEVEL = {
  basic: 'basico',
  intermediate: 'intermediario',
  advanced: 'avancado',
} as const

/** Uma atividade da biblioteca, com as três rodadas (as soluções vão junto). */
export function faiscaActivityEntry(activity: FaiscaCatalogActivity, level: Level) {
  const perfil = level.perfil ?? FAISCA
  const area = perfil.areas[activity.number]
  const team = level.team[activity.number]
  if (!area || !team) throw new Error(`Atividade sem área ou orientação: ${activity.number}`)
  const key = `mo.${perfil.id}.jogo.${level.difficulty}.${String(activity.number).padStart(2, '0')}`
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
        faiscaPagina(PAGINA_LEVEL[level.difficulty], activity.number, perfil.id)?.fala ??
        'Ouça o Zappy e brinque.',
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
        ageBand: perfil.id,
        levels: perfil.levels,
        suggestedAges: perfil.suggestedAges,
        primaryArea: area.primaryArea,
        secondaryAreas: [],
        learningArea: 'matematica',
        pedagogicalClassifications: [
          {
            ageBand: perfil.id,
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
        gradeRange: perfil.gradeRange,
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
          alternatives: [
            perfil.id === 'construtor'
              ? 'Rever a pergunta e usar as pistas do jogo antes de tentar de novo.'
              : 'Jogar com um adulto lendo e apontando junto.',
          ],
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
      learner: libraryLearnerName(FAISCA_BASICO_LIBRARY_KEY),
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
    'A criança prevê com uma carta e depois vê a viagem; em cada parada gente entra e sai. Rodadas: 3 com +2 e −1; o ônibus número 5, com duas pessoas dentro (o número como nome, contra o ônibus 3 com cinco pessoas); cartão “no fim 6, entraram 2: quantas antes?”, com o botão Voltar o filme.',
    'Objetivo olímpico: estado, transformação e estado inicial (trabalhar de trás para frente), presente na OBMEP Mirim e no Canguru.',
    'Observe se a criança separa o número do ônibus de quantas pessoas há dentro e se, no cartão, desfaz a mudança em vez de somar de novo.',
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
    'Roda com os sete dias: a criança anda com o Zappy (botões ou arrastar) e toca no dia. Rodadas: sexta e daqui a 3 dias (segunda, a roda dá a volta); o calendário do mês, do dia 5 para daqui a 3 dias (dia 8); cartão “ontem foi domingo: que dia vai ser amanhã?”.',
    'Objetivo olímpico: contagem cíclica e referências de tempo (ontem, hoje, amanhã), frequentes na OBMEP Mirim.',
    'Observe se a criança volta ao domingo depois do sábado e se, no cartão, descobre o “hoje” antes de contar.',
  ],
  10: [
    'Três casas (azul, amarela, verde) e três bichos; as pistas acendem verde ou vermelho conforme a arrumação. Rodadas: o gato na casa amarela e o coelho à direita dele; o presente que não tem ponta e fica em pé sem rolar (a lata, contra o chapéu de festa e a bola); cartão “Debinha > Dedé > Zappy: quem é o mais baixo?”, com a fila das alturas no brinquedo.',
    'Objetivo olímpico: posição (direita e esquerda), sólidos pelas características, negação e transitividade, presente no Canguru e na OBMEP Mirim.',
    'Observe se a criança usa a pista com NÃO para eliminar um objeto e se junta as duas comparações no cartão.',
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
    'Construção de cubinhos em CSS 3D que gira; os buracos da caixa aparecem tracejados e a criança pode pôr cubinhos neles. Rodadas: a parede de 10 cubinhos com 6 (faltam 4 para dez); bloco 3×2×2 com 8 (faltam 4, um atrás); cartão com 5 cubinhos (faltam 3).',
    'Objetivo olímpico: visualização espacial e contagem do que falta, inclusive o escondido, frequente no Canguru.',
    'Observe se a criança gira para procurar buracos atrás e se usa “o cubão tem 8” para calcular o que falta.',
  ],
}

const INTERMEDIARIO: Level = {
  difficulty: 'intermediate',
  team: TEAM_INTERMEDIARIO,
  rationale:
    'Duas condições combinadas em rodadas crescentes; a terceira é um cartão de desafio com três alternativas, no formato das olimpíadas.',
  prerequisites: (activity) => {
    const basico = FAISCA_BASICO_ACTIVITIES.find((item) => item.number === activity.number)
    return basico
      ? [`O jogo do Básico da mesma aula: “${basico.title}”.`]
      : ['Nenhum: a primeira rodada apresenta a ideia.']
  },
  supports:
    'Voz do Zappy, figuras grandes, cartas de bolinhas, cartão com três alternativas lidas em voz alta, brinquedo para testar e alternativa por toque para todo arraste.',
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
        '13 jogos para 5 e 6 anos que juntam duas condições: contar de dois em dois, trocas, padrões longe da vista, espelho, caminhos com paradas, medidas, dias da semana, pistas, chance e combinações. A terceira rodada é um cartão de desafio com três alternativas, lidas pelo Zappy.',
      curriculumFramework: null,
      learner: libraryLearnerName(FAISCA_INTERMEDIARIO_LIBRARY_KEY),
    },
    activities: FAISCA_INTERMEDIARIO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, INTERMEDIARIO),
    ),
  })
}

/** Orientação da equipe no Avançado: o que o jogo faz, o objetivo olímpico e o que observar. */
const TEAM_AVANCADO: Record<number, readonly [string, string, string]> = {
  1: [
    'Crianças nos carrinhos da montanha-russa e duas filas ligadas por pares. Rodadas: 7 crianças, 2 por carrinho, com o MENOR número de carrinhos (4); o Zappy diz que a fila espalhada tem mais e a criança liga os pares para mostrar que ele errou (5 contra 6); cartão “10 crianças, 3 por carro: no mínimo quantos carros?” (4).',
    'Objetivo olímpico: divisão com resto arredondada para cima (“no mínimo”) e correspondência um a um contra a impressão do espaço, frequentes na OBMEP Mirim e no Canguru.',
    'Observe se a criança enche um carrinho antes de usar outro e se usa os pares, e não o tamanho da fila, para dizer quem tem mais.',
  ],
  2: [
    'Elevador que para em andares; a criança escolhe quantos entram (+) ou saem (−) em cada andar. Rodadas: inventar dois jeitos de sair com 2 e chegar com 5; voltar o filme para achar quantos havia no começo (5); cartão “desceram 3, subiram 5, agora há 9: quantos havia?” (7).',
    'Objetivo olímpico: problemas com mais de uma solução e o raciocínio de trás para a frente (operação inversa), comuns no Canguru e na OBMEP Mirim.',
    'Observe se, no segundo jeito, a criança muda de verdade a estratégia e se, ao voltar o filme, inverte cada passo (quem saiu volta) em vez de repetir a conta.',
  ],
  3: [
    'Balança com três pesos e balancinhas-dica (melancia = 2 abacaxis, abacaxi = 2 maçãs; caixas grande, média e pequena). Rodadas: equilibrar a melancia com maçãs (4); melancia e maçã com o MENOR número de frutas (2 abacaxis e 1 maçã); cartão “a grande vale quantas pequenas?” (6).',
    'Objetivo olímpico: trocas em cadeia (equivalências transitivas) e o menor número de peças, clássicos de balança do Canguru e da OBMEP Mirim.',
    'Observe se a criança encadeia as duas trocas ou para na primeira (o “dois” em abacaxis) e se lembra da fruta leve que está junto da melancia.',
  ],
  4: [
    'Malha para pintar e colar para inventar. Rodadas: as figuras 1, 2 e 3 crescem em L; pintar a figura 4 (7 casas); inventar dois colares de 9 contas com bloco de 3, duas cores e a 7ª conta vermelha; cartão “quantos quadradinhos na figura 5?” (9).',
    'Objetivo olímpico: padrões que crescem (sequência aritmética) e a posição de um termo pelo bloco que se repete, presentes na OBMEP Mirim e no Canguru.',
    'Observe se a criança descobre a regra (ganha um em cima e um do lado) em vez de copiar a última figura, e se conta 1, 2, 3, 1, 2, 3, 1 para achar a 7ª conta.',
  ],
  5: [
    'Molduras transparentes sobre a figura: cada quadrado achado é guardado e repetido não conta; Achei todos confere. Rodadas: quadrado 2×2 (5 quadrados); fileira de 3 (6 fileiras); cartão “quantos quadrados no 3×2?” (8).',
    'Objetivo olímpico: contagem exaustiva e organizada (por tamanho), um clássico do Canguru.',
    'Observe se a criança organiza a busca (primeiro os pequenos, depois os grandes) e como sabe que achou todos.',
  ],
  6: [
    'Setas na malha e o botão Voar. Rodadas: o programa do Zappy bate numa pedra; trocar SÓ UMA seta para ele chegar (a 3ª); achar todos os caminhos de exatamente 3 setas (3); cartão “só para a direita e para cima: quantos caminhos?” (6).',
    'Objetivo olímpico: depurar um algoritmo e contar caminhos em malha, ligados ao pensamento computacional e frequentes na OBMEP Mirim e no Canguru.',
    'Observe se a criança segue o programa com o dedo para achar onde ele bate e se varia de forma organizada o lugar da seta diferente.',
  ],
  7: [
    'Dominós sobre uma figura (tocar em duas casas vizinhas) e o botão Não dá! Rodadas: cobrir a mesma figura de dois jeitos; o Zappy diz que dá para cobrir o 3×3 e a criança mostra que sempre sobra uma; cartão “qual figura NÃO dá para cobrir?” (a cruz de cinco).',
    'Objetivo olímpico: mostrar que algo é impossível usando paridade (de dois em dois sobra um), uma ideia central da OBMEP.',
    'Observe se a criança passa de tentar ao acaso para o argumento “nove é ímpar” e se usa a contagem das casas no cartão.',
  ],
  8: [
    'Régua quebrada (começa no 3 ou no 4) com pulinhos para tocar, e a volta da formiga em duas figuras. Rodadas: medir a fita do 3 ao 7 (4); o Zappy diz que figuras de mesma área têm a mesma volta e a criança conta os lados (8 contra 10); cartão do lápis do 4 ao 9 (5).',
    'Objetivo olímpico: medir como distância (e não ler o número da ponta) e diferenciar área de perímetro, recorrentes no Canguru e na OBMEP Mirim.',
    'Observe se a criança conta as marcas ou os pulinhos e se separa “quantos quadradinhos” de “quanto mede a volta”.',
  ],
  9: [
    'Faixa de dias com luas entre eles (as noites). Rodadas: de quinta até segunda, quantas noites (4); dois meses depois de março (maio); cartão “ontem foi sexta: que dia é depois de amanhã?” (segunda).',
    'Objetivo olímpico: contar intervalos e não pontos, em dias e em meses, frequente na OBMEP Mirim.',
    'Observe se a criança conta as luas (noites) e não os dias, e se diz os meses em ordem.',
  ],
  10: [
    'Perguntas aos monstrinhos e casas com pistas. Rodadas: achar o monstrinho do Zappy com no máximo 2 perguntas (uma delas não tira ninguém); o Zappy diz que uma pista basta e a criança mostra dois jeitos que cumprem a pista; cartão das cadeiras “Debinha no meio, Dedé longe da janela: quem fica perto da janela?” (Zappy).',
    'Objetivo olímpico: escolher boas perguntas, perceber quando falta informação e eliminar com negação, presentes no Canguru e na OBMEP Mirim.',
    'Observe se a criança escolhe perguntas que tiram vários de uma vez e se aceita que “dois jeitos” quer dizer que falta pista.',
  ],
  11: [
    'Caixa para montar e gaveta para tirar sem olhar, com o botão “E se der azar?”. Rodadas: montar duas caixas diferentes em que a estrela talvez saia e a lua nunca sai; meias 3 azuis e 3 vermelhas, quantas para ter certeza de um par (3); cartão “2 vermelhas e 3 azuis: quantas para ter as duas cores?” (4).',
    'Objetivo olímpico: possível, certo e impossível e o pior caso (princípio da casa dos pombos), clássicos da OBMEP.',
    'Observe se a criança diferencia “pode” de “com certeza” e se pensa no maior azar antes de escolher a carta.',
  ],
  12: [
    'Bandeiras de duas listras numa tabela, fotos de três bichos em fila e toca-aqui entre amigos. Rodadas: todas as bandeiras de 3 cores com listras diferentes (6); o álbum do Zappy tem 4 fotos e a criança acha as 2 que faltam; cartão “4 amigos, cada um bate com cada outro uma vez” (6).',
    'Objetivo olímpico: listar todas as possibilidades sem repetir (combinações e permutações), frequentes no Canguru e na OBMEP Mirim.',
    'Observe se a criança fixa uma escolha e varia a outra, e se percebe que bandeira de cor repetida ou toca-aqui consigo mesmo não vale.',
  ],
  13: [
    'Construções de cubinhos em 3D que giram, malha para pintar a vista de cima e moldes de papel que dobram. Rodadas: pintar a vista de cima de 5 cubinhos com uma torre (4 casas); marcar todos os moldes que viram caixa (2 de 3); cartão “qual é a vista de cima?” com a vista espelhada e a de frente como armadilhas.',
    'Objetivo olímpico: vistas de sólidos e planificações do cubo, desafios espaciais típicos do Canguru.',
    'Observe se a criança gira a construção para ver lá atrás e se percebe que a torre, de cima, ocupa uma casa só.',
  ],
}

const AVANCADO: Level = {
  difficulty: 'advanced',
  team: TEAM_AVANCADO,
  rationale:
    'Inventar mais de um jeito, achar todos, achar o mínimo e mostrar quando o Zappy erra, sem escrever: o que a criança monta é a explicação. A terceira rodada é um cartão de desafio com cinco alternativas, no formato das olimpíadas.',
  prerequisites: (activity) => {
    const inter = FAISCA_INTERMEDIARIO_ACTIVITIES.find((item) => item.number === activity.number)
    return inter
      ? [`O jogo do Intermediário da mesma aula: “${inter.title}”.`]
      : ['Nenhum: a primeira rodada apresenta a ideia.']
  },
  supports:
    'Voz do Zappy, figuras grandes, botões Guardar e Achei todos, a placa “O Zappy diz” com Certo e Errado, cartão com cinco alternativas lidas em voz alta, brinquedo para testar e alternativa por toque para todo arraste.',
}

export const FAISCA_AVANCADO_LIBRARY_KEY = 'matematica-faisca-avancado'
export const FAISCA_AVANCADO_CONTENT_VERSION = 2

export function createFaiscaAvancadoManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: FAISCA_AVANCADO_LIBRARY_KEY,
    contentVersion: FAISCA_AVANCADO_CONTENT_VERSION,
    library: {
      slug: FAISCA_AVANCADO_LIBRARY_KEY,
      title: 'Matemática · Faísca · Avançado',
      description:
        '13 jogos para 5 e 6 anos que pedem inventar outro jeito, achar todos, achar o mínimo e mostrar quando o Zappy erra: carrinhos, elevador, balanças, figuras que crescem, quadrados escondidos, programas com defeito, dominós, régua quebrada, noites, pistas, meias no escuro, bandeiras e vistas de cima. A terceira rodada é um cartão de desafio com cinco alternativas, lidas pelo Zappy.',
      curriculumFramework: null,
      learner: libraryLearnerName(FAISCA_AVANCADO_LIBRARY_KEY),
    },
    activities: FAISCA_AVANCADO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, AVANCADO),
    ),
  })
}

const AREAS_EXPLORADOR: Record<number, Area> = {
  1: {
    primaryArea: 'ma-contagem-numeracao',
    skill: 'decimal',
    topic: 'Sistema de numeração decimal',
  },
  2: { primaryArea: 'ma-padroes-igualdade', skill: 'ciclo', topic: 'Sequências que se repetem' },
  3: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'transformacoes',
    topic: 'Formas e sólidos',
  },
  4: {
    primaryArea: 'ma-contagem-numeracao',
    skill: 'problemas-com-desenho',
    topic: 'Problemas com barras',
  },
  5: { primaryArea: 'ma-medidas', skill: 'regua', topic: 'Régua' },
  6: { primaryArea: 'ma-localizacao-caminhos', skill: 'caminhos', topic: 'Direções e giros' },
  7: { primaryArea: 'ma-contagem-numeracao', skill: 'contagem', topic: 'Combinações com tabela' },
  8: { primaryArea: 'ma-dados-graficos', skill: 'dados', topic: 'Gráficos e tabelas' },
  9: { primaryArea: 'ma-padroes-igualdade', skill: 'igualdade', topic: 'Igualdade' },
  10: { primaryArea: 'ma-localizacao-caminhos', skill: 'caminhos', topic: 'Caminhos' },
  11: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'formas-e-posicoes',
    topic: 'Composição e área',
  },
  12: {
    primaryArea: 'ma-padroes-igualdade',
    skill: 'sequencias-iniciais',
    topic: 'Padrões que crescem',
  },
  13: { primaryArea: 'pc-logica-decisoes', skill: 'logica', topic: 'Pior caso' },
  14: { primaryArea: 'ma-padroes-igualdade', skill: 'igualdade', topic: 'Símbolos com valor' },
  15: { primaryArea: 'ma-operacoes-calculo', skill: 'operacoes', topic: 'Grupos iguais e resto' },
  16: { primaryArea: 'ma-medidas', skill: 'medidas-unidades', topic: 'Unidades de medida' },
  17: { primaryArea: 'ma-tempo-dinheiro', skill: 'calendario', topic: 'Calendário e relógio' },
  18: { primaryArea: 'pc-logica-decisoes', skill: 'extremos', topic: 'Extremos' },
  ...AREAS_DO_ANO,
}

/** Orientação da equipe do Explorador · Básico: as rodadas, o objetivo olímpico e o que observar. */
const TEAM_EXPLORADOR: Record<number, readonly [string, string, string]> = {
  1: [
    'R1 objeto: dar um palpite (perto de 10, de 30 ou de 100; todo palpite vale) e contar: 34 figurinhas soltas viram 3 envelopes de 10 + 4; escolher 34 (43 = trocou; 7 = contou grupos). R2 desenho: dar barras e bolinhas até Debinha ter tanto quanto Dedé (42). R3 cartão: 4 dezenas e 13 unidades → 53 (413 = juntou os números).',
    'Objetivo olímpico: valor posicional com troca (Mirim 1).',
    'Observe: contou de 10 em 10 ou de 1 em 1?',
  ],
  2: [
    'R1 objeto: completar os vagões 7–12 com o bloco estrela, bola, bola. R2 desenho: o sapo volta na reta de 5 em 5, do 40 até o 0 (30 e 15; 31 e 14 = voltou só um). R3 cartão: estrela, bola, quadrado → vagão 12 é quadrado.',
    'Objetivo olímpico: posição numa sequência que se repete.',
    'Observe: usou “Marcar blocos”?',
  ],
  3: [
    'R1 objeto: levar os 3 quadrados (um girado) para a caixa; retângulo e losango ficam. R2 desenho: qual sólido deixou cada marca (cubo, cilindro, cone). R3 cartão: a mesma peça L, só girada (espelhada não vale).',
    'Objetivo olímpico: rotação não é reflexão (Canguru P).',
    'Observe: deixou o quadrado girado de fora?',
  ],
  4: [
    'R1 objeto: Debinha 8, Dedé 3 a mais → 11 (3 = só a parte a mais). R2 desenho: juntos 12, Dedé 2 a mais → Debinha 5, Dedé 7. R3 cartão: duas caixas iguais + 4 = 12 → 4.',
    'Objetivo olímpico: problemas com barras, base da álgebra sem letras.',
    'Observe: alinhou as barras no mesmo começo?',
  ],
  5: [
    'R1 objeto: a fita que começa antes parece maior; encostar na parede e medir com clipes. R2 desenho: fita do 3 ao 8 → 5 (8 = leu a ponta). R3 cartão: lápis do 2 ao 9 → 7.',
    'Objetivo olímpico: medir fora do zero (régua quebrada).',
    'Observe: contou marcas ou espaços?',
  ],
  6: [
    'R1 objeto: programar o robô até a padaria com Frente e viradas. R2 desenho: o robô vem de frente para a criança; a direita dele é a esquerda dela. R3 cartão: 3 quartos de volta para a direita → aponta para a esquerda.',
    'Objetivo olímpico: referência do corpo que anda e giros.',
    'Observe: errou a direita na R2?',
  ],
  7: [
    'R1 objeto: 2 bichos × 3 chapéus = 6 fotos no álbum; repetida treme. R2 desenho: tabela de sorvetes com uma casa proibida → 5 (6 = esqueceu a proibição). R3 cartão: 4 bichos e 3 chapéus → 12 (7 = somou).',
    'Objetivo olímpico: contagem com tabela e casa proibida.',
    'Observe: usou “Organizar”?',
  ],
  8: [
    'R1 objeto: montar o gráfico das frutas; maçã ganhou da banana por 1. R2 desenho: cada figurinha vale 2; 8 crianças → 4 figurinhas (8 = ignorou a legenda). R3 cartão: tabela de dupla entrada, bola = 5 + 6 = 11.',
    'Objetivo olímpico: gráfico com escala e dupla entrada.',
    'Observe: olhou a legenda antes de completar?',
  ],
  9: [
    'R1 objeto: 2 sacos + 3 = 11; tirar dos dois lados e repartir → 4 em cada saco. R2 desenho: 1 melancia = 3 laranjas; 2 melancias → 6 laranjas. R3 cartão: 3 bolas = 12 cubos → 4.',
    'Objetivo olímpico: igualdade e balança.',
    'Observe: tirou de um lado só?',
  ],
  10: [
    'R1 objeto: dois caminhos diferentes só com → e ↑ (5 quarteirões). R2 desenho: desviar das obras pelo caminho mais curto (o jogo calcula o mínimo). R3 cartão: malha 2×1, só → e ↑ → 3 caminhos.',
    'Objetivo olímpico: contar caminhos e menor caminho com obstáculo.',
    'Observe: o segundo caminho foi mesmo diferente?',
  ],
  11: [
    'R1 objeto: cobrir o retângulo 4×2 com 3 peças, girando. R2 desenho: a alta e fina (6) contra o T (7); contar casas. R3 cartão: 4×3 perdeu 2 → 10.',
    'Objetivo olímpico: área por contagem e recorte.',
    'Observe: escolheu a figura mais alta sem contar?',
  ],
  12: [
    'R1 objeto: torres 2, 4, 6 → figura 4 com 8 cubos, com tabela ao lado. R2 desenho: casinhas de palitos 4, 7, 10 → 13 (16 = não dividiu o palito). R3 cartão: 3, 5, 7 bolinhas → figura 5 = 11.',
    'Objetivo olímpico: padrão que cresce e tabela posição × quantidade.',
    'Observe: usou a tabela?',
  ],
  13: [
    'R1 objeto: 3 vermelhas e 4 azuis; certeza de uma azul → 4 (o Zappy tira “com azar”). R2 desenho: meias de 2 cores → 3 para um par. R3 cartão: 5 verdes e 2 amarelas → 6.',
    'Objetivo olímpico: princípio das gavetas e pior caso.',
    'Observe: confundiu “pode vir” com “é certo”?',
  ],
  14: [
    'R1 objeto (2 etapas): roleta com 1 = A, 2 = B, 3 = L, 4 = O; o código 2, 4, 3, 1 → BOLA; e LOBO → 3, 4, 2, 4. R2 desenho: o cofre com 3 pistas (■ 3, ▲ 4, ● 2). R3 cartão: ♥ + ♥ = 10, ♥ + ★ = 8 → 3.',
    'Objetivo olímpico: lógica de símbolos, cada um com um valor só.',
    'Observe: começou pela pista certa?',
  ],
  15: [
    'R1 objeto: 4 bandejas de 6 → 24. R2 desenho: 23 biscoitos em caixas de 4 → 6 caixas (5 = esqueceu os 3 que sobram). R3 cartão: 17 em caixas de 5 → 4.',
    'Objetivo olímpico: divisão com resto e “no mínimo”.',
    'Observe: o que fez com os que sobraram?',
  ],
  16: [
    'R1 objeto: jarra alta (5 copos) contra baixa e larga (7). R2 desenho: mesa de 6 palitos = 12 borrachas (3 = repartiu). R3 cartão: fita de 4 palitos, palito = 2 clipes → 8.',
    'Objetivo olímpico: unidade de medida menor dá número maior.',
    'Observe: escolheu a jarra alta sem medir?',
  ],
  17: [
    'R1 objeto (2 etapas): “Ontem foi terça”: a fita anteontem, ontem, hoje, amanhã e depois de amanhã; e do dia 3 ao dia 10 → 7 dias (8 = contou o dia de hoje). R2 desenho: 9h30 + meia hora = 10h, com o arco do tempo. R3 cartão: quarta + 9 dias → sexta.',
    'Objetivo olímpico: calendário e duração.',
    'Observe: contou o dia de hoje?',
  ],
  18: [
    'R1 objeto: cartas 3, 8, 5 → 85; depois aparece a lista de todos, a prova de que não há maior. R2 desenho: 0, 6, 2 → menor de dois algarismos 20 (02 não vale). R3 cartão: 4, 0, 7 → 74.',
    'Objetivo olímpico: maior e menor, e saber que não existe melhor.',
    'Observe: pôs a maior carta nas dezenas de primeira?',
  ],
  ...equipeDoAno('basico', EXPLORADOR_ANO_BASICO_ACTIVITIES),
}

const EXPLORADOR_BASICO: Level = {
  perfil: {
    id: 'explorador',
    levels: { from: 2, to: 3 },
    suggestedAges: { from: 7, to: 8 },
    gradeRange: { from: 2, to: 3 },
    areas: AREAS_EXPLORADOR,
  },
  difficulty: 'basic',
  team: TEAM_EXPLORADOR,
  rationale:
    'Do objeto ao desenho e ao número: a rodada 1 mexe nas peças, a 2 mostra o mesmo problema desenhado e a 3 é um cartão de desafio com cinco alternativas, no formato das olimpíadas.',
  prerequisites: () => ['Nenhum: a primeira rodada apresenta a ideia com objetos.'],
  supports:
    'Voz do Zappy, frases curtas, números em algarismos (sem teclado), cartão com cinco alternativas lidas em voz alta, brinquedo para testar e alternativa por toque para todo arraste.',
}

export const EXPLORADOR_BASICO_LIBRARY_KEY = 'matematica-explorador-basico'
export const EXPLORADOR_BASICO_CONTENT_VERSION = 3

export function createExploradorBasicoManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: EXPLORADOR_BASICO_LIBRARY_KEY,
    contentVersion: EXPLORADOR_BASICO_CONTENT_VERSION,
    library: {
      slug: EXPLORADOR_BASICO_LIBRARY_KEY,
      title: 'Matemática · Explorador · Básico',
      description:
        '32 jogos para 7 e 8 anos, um por aula do curso “Detetives dos números e das formas”, com três rodadas cada: o objeto, o desenho e o número. Dezenas, padrões, formas, barras, medidas, direções, tabelas, balança, caminhos, área, certeza, códigos, grupos, unidades, calendário e o maior número. E o que a BNCC do 2º e do 3º ano e as provas pedem: contas com troca, tabuada, divisão, partes do inteiro, sólidos, figuras planas, simetria, horas e minutos, litro, quilo e metro, chance, pesquisa e lógica. O jogo confere sozinho, com a voz do Zappy e sem teclado.',
      curriculumFramework: null,
      learner: libraryLearnerName(EXPLORADOR_BASICO_LIBRARY_KEY),
    },
    activities: EXPLORADOR_BASICO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, EXPLORADOR_BASICO),
    ),
  })
}

/**
 * Orientação da equipe do Explorador · Intermediário (canvas “Matemática · Explorador ·
 * Intermediário”): as rodadas com o passo a mais de cada uma, o objetivo olímpico e o que observar.
 */
const TEAM_EXPLORADOR_INTERMEDIARIO: Record<number, readonly [string, string, string]> = {
  1: [
    'Duas ideias: troca de 10 por 1, em dois níveis + valor posicional com centenas. R1 objeto (2 etapas): Guarda 1 caixa, 12 envelopes e 23 soltas do jeito da fábrica: duas trocas em cascata, depois escolhe 243. R2 desenho (conferir): O Dedé diz que 245 + 38 = 273. Ela junta no quadro C D U, troca 13 pontos por 1 barra e 3, e acha 283. R3 cartão (2 etapas): Com 0, 5 e 6, o maior número de três algarismos → 650.',
    'Objetivo olímpico: Valor posicional com troca escondida (Mirim 1); maior número com zero.',
    'Observe: Fecha os envelopes antes da caixa? Concorda com o Dedé sem conferir? Onde põe o zero no cartão?',
  ],
  2: [
    'Duas ideias: bloco que se repete + contar de 3 em 3. R1 objeto (2 etapas): Engata blocos de 3 até a bandeira do vagão 20 e conta as estrelas → 7. R2 desenho (conferir): O Dedé diz que o sapo (vai 10, volta 2) chega ao 40 em 4 jogadas. Ela joga e vê 32. R3 cartão (2 etapas): Estrela, bola, quadrado: em qual vagão há um quadrado? 22, 23, 21, 20, 25 → 21.',
    'Objetivo olímpico: Posição numa sequência que se repete (resto zero = último do bloco).',
    'Observe: Engata blocos inteiros ou vagão por vagão? Lembra do vagão que sobra depois do último bloco?',
  ],
  3: [
    'Duas ideias: vista de frente e de cima + contar cubos por colunas. R1 objeto (2 jeitos): Monta pela planta duas construções diferentes com a mesma vista de frente (2, 3, 1). R2 desenho (conferir): A Debinha contou 15 cubos nas torres de 5, 6 e 7. Ela separa as torres e acha 18. R3 cartão (2 etapas): Da planta com números para a vista de frente: a mais alta de cada coluna.',
    'Objetivo olímpico: Vistas de construções com cubos (Canguru P).',
    'Observe: Entende que a fileira de trás pode se esconder? Conta os cubos que não aparecem?',
  ],
  4: [
    'Duas ideias: posição pelos dois lados + o que fica entre; a mais + juntos; partes iguais + resto. R1 objeto (2 etapas): Fila de 15: Dedé é o 3º da esquerda, Debinha a 4ª da direita. Quantos entre eles? → 8. R2 desenho (2 etapas): Debinha tem 35, Dedé tem 12 a mais. Monta a barra do Dedé (47) e depois junta → 82. R3 cartão (2 etapas): Três caixas iguais e mais 5 balas somam 26 → 7 em cada.',
    'Objetivo olímpico: Fila contada pelos dois lados; barras com partes iguais.',
    'Observe: Resolve a primeira etapa e para? Conta o Dedé ou a Debinha como “entre”?',
  ],
  5: [
    'Duas ideias: pagar com notas, moedas e centavos; troco = completar até a nota. R1 objeto (2 etapas): Paga 7 reais e 50 centavos e diz quantas moedas de 50 centavos formam 1 real → 2. R2 desenho (conferir): Lanche de 37 pago com 50; o Dedé deu 13 de troco. Ela completa com moedas na reta e confirma. R3 cartão (2 etapas): 3 metros e 335 centímetros: quanto uma tem a mais? → 35.',
    'Objetivo olímpico: Comparar medidas em unidades diferentes; troco por complemento.',
    'Observe: Troca 3 metros por 300 centímetros antes de comparar? Completa o troco pelo 40?',
  ],
  6: [
    'Duas ideias: a direita de quem anda + repetição contada (ciclo de 4 quartos). R1 objeto (conferir): Conserta o programa da Debinha: a virada estava para a esquerda do robô. R2 desenho (2 etapas): Quantas vezes repetir o degrau para chegar à bandeira? → 4. R3 cartão (2 etapas): A seta gira um quarto de volta a cada passo. Depois de 15 passos? → esquerda.',
    'Objetivo olímpico: Rotação repetida (resto na divisão por 4); direita de quem anda.',
    'Observe: Segue o robô com o dedo? Tira as voltas inteiras (4, 8, 12) antes de contar o resto?',
  ],
  7: [
    'Duas ideias: combinar + a ordem importa; três escolhas em árvore; par proibido. R1 objeto (todos): Com as cartas 1, 4 e 7, forma todos os números de dois algarismos → 6. R2 desenho (todos): Árvore de pão, recheio e suco: completa os galhos → 12 lanches. R3 cartão (2 etapas): 5 adesivos e 3 molduras, um par proibido → 14.',
    'Objetivo olímpico: Contagem com tabela ou árvore, com uma restrição.',
    'Observe: Organiza pela carta da frente? Soma (2 + 3 + 2) em vez de combinar?',
  ],
  8: [
    'Duas ideias: classificar por dois critérios + comparar totais; ordenar + achar o do meio. R1 objeto (2 etapas): Põe 14 fichas na tabela turma × fruta; soma as duas turmas: banana ganha por 2. R2 desenho (2 etapas): Põe as plantas de 12, 5 e 7 cm em ordem; a do meio mede 7. R3 cartão (2 etapas): Turma de 30: quantas meninas escolheram jogo? 30 − 25 → 5.',
    'Objetivo olímpico: Tabela de dupla entrada com casa escondida; valor central.',
    'Observe: Compara só uma turma? Pega “a do meio” antes de pôr em ordem?',
  ],
  9: [
    'Duas ideias: troca em cadeia + tirar o mesmo dos dois lados. R1 objeto (2 etapas): Abacaxi = 2 maçãs, maçã = 3 morangos: equilibra abacaxi e maçã com 9 morangos. R2 desenho (2 etapas): 2 sacos + 5 = 1 saco + 12: tira um saco e 5 cubos de cada lado → 7. R3 cartão (2 etapas): Bola = 2 cubos, estrela = bola + cubo: 2 estrelas → 6 cubos.',
    'Objetivo olímpico: Balança com troca encadeada; igualdade com incógnita dos dois lados.',
    'Observe: Tira de um lado só? Faz a segunda troca (maçã → morangos)?',
  ],
  10: [
    'Duas ideias: caminhos mais curtos + somar os que chegam em cada esquina. R1 objeto (todos): Acha todos os 6 caminhos curtos numa malha 2 × 2, sem repetir. R2 desenho (2 etapas): Escreve em cada esquina a soma das duas que chegam → 10 na malha 3 × 2. R3 cartão (2 etapas): 4 para a direita e 2 para cima → 15 caminhos.',
    'Objetivo olímpico: Contagem de caminhos na malha (somas nas esquinas).',
    'Observe: Organiza os caminhos (os que sobem primeiro)? Soma as duas esquinas que chegam?',
  ],
  11: [
    'Duas ideias: dobra (espelho) + duas dobras; retângulo + o pedaço que saiu. R1 objeto (2 etapas): Fura o papel dobrado em quatro para chegar ao modelo aberto (o furo na dobra vira um só). R2 desenho (conferir): A Debinha diz que 8 × 5 sem um pedaço 3 × 2 deixa 40. Ela conta as fileiras e tira → 34. R3 cartão (2 etapas): Folha dobrada duas vezes com um triângulo: como fica aberta?',
    'Objetivo olímpico: Papel dobrado e furado (Canguru P); área por recorte.',
    'Observe: Lembra que cada furo atravessa todas as camadas? Conta fileiras de 8 ou de 1 em 1?',
  ],
  12: [
    'Duas ideias: figura que cresce + posição longe pela regra; duas sequências; o caminho de volta. R1 objeto (2 etapas): Casinhas de palitos (4, 7, 10…): quantos palitos para 10 casinhas? → 31. R2 desenho (2 etapas): Trem azul (10, +2 por dia) e verde (4, +5): no dia 2 ficam iguais. R3 cartão (2 etapas): 1, 3, 5 quadradinhos: qual figura tem 19? → a 10.',
    'Objetivo olímpico: Padrão de palitos compartilhados; posição × quantidade.',
    'Observe: Usa a tabela ou constrói tudo? Confunde o número da figura com a quantidade?',
  ],
  13: [
    'Duas ideias: pior caso + pedir mais de uma (duas azuis; quatro numa caixa). R1 objeto (2 etapas): 4 vermelhas, 3 azuis, 2 verdes: certeza de DUAS azuis → 8. R2 desenho (2 etapas): Espalha bolas em 3 caixas sem nenhuma chegar a 4; a 10ª garante. R3 cartão (2 etapas): 5 caixas: quantas bolas garantem uma com pelo menos 4? → 16.',
    'Objetivo olímpico: Princípio das gavetas generalizado.',
    'Observe: Confunde “pode vir” com “é certo”? Espalha igual nas caixas?',
  ],
  14: [
    'Duas ideias: símbolo com valor fixo + soma e diferença juntas; a regra “todo” e o que ela não garante. R1 objeto (2 etapas): Estrela + lua = 12 e a estrela tem 4 a mais: reparte os cubos → 8 e 4. R2 desenho (conferir): “Todo triangular é listrado.” Separa os cartões e confere a Debinha: listrado pode ser círculo. R3 cartão (2 etapas): ▲ + ▲ + ▲ = 300 e ▲ + ● = 140 → ● vale 40.',
    'Objetivo olímpico: Sistemas de símbolos; recíproca de uma regra.',
    'Observe: Testa as duas pistas ao mesmo tempo? Acha que “todo triângulo é listrado” quer dizer “todo listrado é triângulo”?',
  ],
  15: [
    'Duas ideias: grupos iguais + repartir com resto; arranjo + comparar. R1 objeto (2 etapas): 3 caixas de 8 e mais 5: 29 biscoitos em pratos de 6 → 4 pratos cheios. R2 desenho (2 etapas): 6 fileiras de 8 cadeiras para 50 crianças: faltam 2. R3 cartão (2 etapas): 3 turmas de 25, vans de 10 → 8 vans.',
    'Objetivo olímpico: Divisão com resto em duas etapas (“no mínimo”).',
    'Observe: Conta tudo antes de repartir? Esquece a última van, com 5?',
  ],
  16: [
    'Duas ideias: unidade padrão (1 kg = 1000 g; 1 L = 1000 mL) + compor e completar. R1 objeto (2 jeitos): Equilibra o pacote de 1 kg com pesos de dois jeitos diferentes. R2 desenho (2 etapas): A sacola aguenta 1 kg e tem 650 g: empilha pesinhos até 1000 → 350. R3 cartão (2 etapas): Garrafa de 1 litro, copos de 250 mL → 4 copos.',
    'Objetivo olímpico: Mudança de unidade com complemento.',
    'Observe: Sabe que 1 kg são 1000 g? Completa até 700 antes de ir a 1000?',
  ],
  17: [
    'Duas ideias: calendário + o mês que vira; relógio + atravessar a hora. R1 objeto (2 etapas): Do dia 26 de abril, 10 dias depois: abril acaba no 30 → 6 de maio. R2 desenho (2 etapas): Começa às 9h45 e dura 85 minutos: 15 até as 10h, mais 70 → 11h10. R3 cartão (2 etapas): Das 8h35 às 10h10: quantos minutos? → 95.',
    'Objetivo olímpico: Intervalo de tempo que atravessa a hora; calendário com virada de mês.',
    'Observe: Faz conta de número comum com horas (1010 − 835 = 175)? Para na hora cheia?',
  ],
  18: [
    'Duas ideias: maior número + uma condição; área fixa + menor contorno; maior e menor + a diferença. R1 objeto (2 etapas): Com 3, 8 e 5, o maior número PAR → 538 (e a lista mostra que não há outro). R2 desenho (todos): Acha todos os retângulos de 12 quadradinhos e o de menor contorno → 3 × 4 (14). R3 cartão (2 etapas): Cartas 5, 0, 2, 7: maior menos menor → 752 − 205 = 547.',
    'Objetivo olímpico: Extremos com condição; achar todos para garantir o melhor.',
    'Observe: Lembra da condição “par” depois de achar o maior? Põe zero na frente do menor?',
  ],
  ...equipeDoAno('intermediario', EXPLORADOR_ANO_INTERMEDIARIO_ACTIVITIES),
}

const EXPLORADOR_INTERMEDIARIO: Level = {
  perfil: EXPLORADOR_BASICO.perfil,
  difficulty: 'intermediate',
  team: TEAM_EXPLORADOR_INTERMEDIARIO,
  rationale:
    'Cada jogo junta duas ideias numa mesma situação e pede um passo a mais: resolver em duas etapas, achar todos ou dois jeitos, ou conferir a resposta do Dedé ou da Debinha. Números até 999 e cada etapa visível no material. A rodada 1 mexe nas peças, a 2 mostra o mesmo problema desenhado e a 3 é o cartão de desafio com cinco alternativas, no formato das olimpíadas.',
  prerequisites: (activity) => {
    const basico = EXPLORADOR_BASICO_ACTIVITIES.find((item) => item.number === activity.number)
    return basico
      ? [`O jogo do Básico da mesma aula: “${basico.title}”.`]
      : ['A aula do curso “Detetives dos números e das formas”.']
  },
  supports:
    'Voz do Zappy, frases curtas, números em algarismos (sem teclado), cartão com cinco alternativas lidas em voz alta, brinquedo para testar, alternativa por toque para todo arraste e telas próprias para o celular em pé.',
}

export const EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY = 'matematica-explorador-intermediario'
export const EXPLORADOR_INTERMEDIARIO_CONTENT_VERSION = 3

export function createExploradorIntermediarioManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY,
    contentVersion: EXPLORADOR_INTERMEDIARIO_CONTENT_VERSION,
    library: {
      slug: EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY,
      title: 'Matemática · Explorador · Intermediário',
      description:
        '32 jogos para 7 e 8 anos, um por aula do curso “Detetives dos números e das formas”, com três rodadas cada. Cada jogo junta duas ideias e pede um passo a mais: duas etapas, achar todos, dois jeitos ou conferir a resposta do Dedé. Centenas, sequências, vistas, problemas de dois passos, metro e troco, giros, combinações, tabelas, balança, caminhos, dobras, padrões, certeza, pistas, grupos, quilo, calendário e relógio, e o melhor possível. E o que a BNCC do 2º e do 3º ano e as provas pedem: contas com troca, tabuada, divisão, partes do inteiro, sólidos, figuras planas, simetria, horas e minutos, litro, quilo e metro, chance, pesquisa e lógica. O jogo confere sozinho, com a voz do Zappy e sem teclado.',
      curriculumFramework: null,
      learner: libraryLearnerName(EXPLORADOR_INTERMEDIARIO_LIBRARY_KEY),
    },
    activities: EXPLORADOR_INTERMEDIARIO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, EXPLORADOR_INTERMEDIARIO),
    ),
  })
}

/**
 * Orientação da equipe do Explorador · Avançado (canvas “Matemática · Explorador · Avançado”): as
 * rodadas com o passo de cada uma (prova, contraexemplo, vale sempre ou inventar), o objetivo
 * olímpico e o que observar.
 */
const TEAM_EXPLORADOR_AVANCADO: Record<number, readonly [string, string, string]> = {
  1: [
    'A ideia vale sempre: contar com organização prova que não falta nenhum; a troca de 10 por 1 vale em qualquer casa. R1 objeto (prova): Com 0, 5 e 6, forma os 4 números de três algarismos na árvore e escolhe por que não falta nenhum. R2 desenho (contraexemplo): O Dedé diz que somar 1 só muda a unidade. Em 1 099 + 1 ela faz as trocas em cascata e chega a 1 100. R3 cartão (prova): Com 0, 3 e 4, quantos números de três algarismos? → 4.',
    'Objetivo olímpico: Contagem organizada com o zero; valor posicional com troca até o milhar.',
    'Observe: Organiza pela carta da frente ou tenta ao acaso? Escolhe o porquê da árvore ou "tentei muito"? Faz as trocas em cascata sozinha?',
  ],
  2: [
    'A ideia vale sempre: num bloco que se repete, a posição longe sai dos blocos inteiros e do que sobra, para qualquer colar. R1 objeto (inventar): Inventa o próprio bloco de 3 contas e descobre a 20ª sem montar: 6 blocos e sobram 2. R2 desenho (vale sempre): A posição 21 é quadrado: marca o 24 e prevê o 60, porque de 3 em 3 o bloco volta. R3 cartão (vale sempre): A 22 é estrela: qual destas também é? 23, 24, 25, 26, 27 → 25.',
    'Objetivo olímpico: Posição numa sequência periódica; resto zero é o último do bloco.',
    'Observe: Inventa um bloco que se vê (cores diferentes)? Conta de 3 em 3 ou monta tudo? Prevê o 60 sem montar?',
  ],
  3: [
    'A ideia vale sempre: a vista não conta os cubos escondidos; o mínimo é a soma das torres que aparecem. R1 objeto (contraexemplo): O Dedé diz que as vistas 2 e 2 precisam de 8 cubos. Ela monta com 4, duas torres em cantos opostos. R2 desenho (inventar): Inventa uma construção com a vista de frente 1, 3, 2 usando o menor número de cubos: 6. R3 cartão (inventar): As peças de 3, 2, 2 e 1 cubinhos enchem qual caixa? → a de 8 (2 × 2 × 2).',
    'Objetivo olímpico: Vistas de construções com cubos; mínimo e máximo de cubos (Canguru P).',
    'Observe: Aceita a frase do Dedé sem testar? Entende que uma torre esconde a casa vazia atrás? Tira os cubos que não aparecem?',
  ],
  4: [
    'A ideia vale sempre: quem está nas duas contagens entra uma vez só; uma história inventada precisa dar a resposta pedida. R1 objeto (contraexemplo): A Debinha é a 5ª da esquerda e a 7ª da direita. O Dedé diz 12; ela monta a fila e acha 11. R2 desenho (inventar): Inventa dois problemas diferentes (pratos, carro ou caixa) cuja resposta seja 8. R3 cartão (vale sempre): O Dedé é o 6º da esquerda e o 4º da direita: quantos na fila? → 9.',
    'Objetivo olímpico: Fila contada pelos dois lados (a pessoa contada duas vezes).',
    'Observe: Soma as duas posições? Escolhe "contada duas vezes"? No problema inventado, ajusta o número até dar 8?',
  ],
  5: [
    'A ideia vale sempre: a mesma coisa medida com unidades diferentes dá números diferentes, e os dois podem estar certos. R1 objeto (contraexemplo): Mesa de 120 cm: 12 peças de 10 e 8 peças de 15. O Dedé diz que alguém errou; ela mede e mostra que não. R2 desenho (inventar): Inventa duas peças que medem a mesa sem sobrar (20 e 30, ou 40) e vê por que 25 e 35 não dão. R3 cartão (vale sempre): A porta tem 8 palmos do Dedé; o palmo do pai é o dobro. Quantos palmos do pai? → 4.',
    'Objetivo olímpico: Unidades não padronizadas; relação inversa entre unidade e medida.',
    'Observe: Acha que número diferente é erro? Encosta as peças sem espaço? Testa as peças contando de 20 em 20?',
  ],
  6: [
    'A ideia vale sempre: girar e espelhar: a ordem pode mudar o resultado (um caso mostra); 4 quartos de volta fecham um ciclo. R1 objeto (contraexemplo): A Debinha diz que a ordem não importa. Ela gira e espelha a bota nos dois caminhos: bico para baixo e para cima. R2 desenho (vale sempre): O robô repete "anda 2, vira à direita": 4 repetições fecham o quadrado, então 100 voltam ao começo. R3 cartão (contraexemplo): Bota para a direita: gira e espelha. Como fica? → bico para baixo, espelhada.',
    'Objetivo olímpico: Giros e espelhamentos de uma figura; posição depois de muitas repetições.',
    'Observe: Faz os dois caminhos antes de decidir? Entende que um caso basta? Usa o ciclo de 4 para o 100?',
  ],
  7: [
    'A ideia vale sempre: para cada letra na frente há as outras atrás (4 × 3); sem ordem, cada dupla aparece duas vezes. R1 objeto (prova): Com A, B, C e D, enche a tabela dos 12 códigos (a diagonal é proibida) e escolhe por que são 12. R2 desenho (vale sempre): Liga AB com BA: 12 códigos são 6 duplas. Com 5 letras, 20 códigos → 10 duplas. R3 cartão (prova): Com 5 letras, quantos códigos de duas letras diferentes? → 20.',
    'Objetivo olímpico: Contagem de pares ordenados e não ordenados.',
    'Observe: Organiza pela primeira letra? Diz "4 vezes 4" esquecendo que não repete? Vê que sem ordem é a metade?',
  ],
  8: [
    'A ideia vale sempre: uma medida muito grande puxa a nivelada e quase não mexe na do meio. R1 objeto (contraexemplo): Nivela as torres 5, 7 e 12 (8). A de 12 vira 36: a nivelada vai a 16 e a do meio fica 7. R2 desenho (2 etapas): Termômetro com 18 graus de manhã e 26 à tarde: o número bem no meio é 22, e a temperatura subiu 8. R3 cartão: 9, 2 e 7 reais juntos e repartidos igual → 6 para cada um (7 = o do meio).',
    'Objetivo olímpico: Medidas de centro (para a equipe: média e mediana).',
    'Observe: Nivela passando um cubo de cada vez? Confunde a nivelada com a do meio? No termômetro, conta os graus dos dois lados?',
  ],
  9: [
    'A ideia vale sempre: se a maior tem o triplo e passar algumas deixa iguais, a menor tem exatamente as que passaram. R1 objeto (contraexemplo): A Debinha diz que passar 5 sempre iguala. Ela acha um caso que não dá (4 e 12) e o único que dá (5 e 15). R2 desenho (vale sempre): Nas barras, passar uma barra iguala: a barra vale o que passou. Passando 6: Debinha 6, Dedé 18. R3 cartão (vale sempre): Passando 2, ficam iguais: quantas no maior? → 6.',
    'Objetivo olímpico: Problemas de transferência com razão (sem álgebra: barras).',
    'Observe: Testa um caso antes de aceitar a frase? Vê que a barra vale o que passou? Usa a regra para o 6?',
  ],
  10: [
    'A ideia vale sempre: os caminhos por um ponto combinam os jeitos de chegar com os de sair; os que evitam são o total menos esses. R1 objeto (prova): Malha 2 × 2: acha os 4 caminhos pela praça no álbum (2 chegadas × 2 saídas). R2 desenho (vale sempre): Malha 4 × 2: soma as esquinas até 15; passam 4 × 2 = 8; evitam 7. R3 cartão (prova): Malha 3 × 2: quantos passam pela praça? → 6.',
    'Objetivo olímpico: Caminhos em malha (Canguru P), princípio multiplicativo.',
    'Observe: Soma as chegadas e as saídas em vez de combinar? Preenche as esquinas na ordem? Tira os que passam do total?',
  ],
  11: [
    'A ideia vale sempre: um retângulo cortado ao meio dá duas metades do mesmo tamanho, com qualquer forma (EF03MA21). R1 objeto (prova): Corta o retângulo 4 × 3 na diagonal e encaixa um triângulo no outro: cada um tem 6. R2 desenho (2 etapas): Põe uma metade em cima da outra: sobra 1 quadradinho de cada uma, então as duas ocupam o mesmo lugar. R3 cartão: Qual pedaço é a metade do retângulo de 4 por 3? → o de 6 quadradinhos.',
    'Objetivo olímpico: Área por decomposição e composição.',
    'Observe: Conta só quadradinhos inteiros? Encaixa as duas metades? Acha que mudar a forma muda o tamanho?',
  ],
  12: [
    'A ideia vale sempre: entre N toques há N − 1 intervalos, com 7, com 8 ou com 100. R1 objeto (contraexemplo): O Dedé diz 7 × 3 = 21 segundos. Ela toca o sino 7 vezes, conta 6 intervalos e acha 18. R2 desenho (vale sempre): Na tabela, os intervalos são sempre um a menos: 100 toques → 99; 8 toques de 4 em 4 → 28. R3 cartão (vale sempre): 5 toques, 6 segundos entre eles: quanto tempo? → 24.',
    'Objetivo olímpico: Problema da cerca e dos postes (intervalos e pontos).',
    'Observe: Conta toques ou espaços? Usa a tabela para o 100? Multiplica direto?',
  ],
  13: [
    'A ideia vale sempre: para garantir N numa mesma caixa, encha todas com N − 1 e ponha mais uma. R1 objeto (contraexemplo): O Dedé diz que 10 bolinhas garantem 3 numa de 5 caixas. Ela espalha 10 com 2 em cada; a 11ª garante. R2 desenho (vale sempre): Enche o pior caso: 6 caixas com 3 → 19 para garantir 4; 3 caixas com 5 → 16 para garantir 6. R3 cartão (prova): 2 caixas, garantir 5 numa delas: quantas bolinhas? → 9.',
    'Objetivo olímpico: Princípio das gavetas.',
    'Observe: Faz o papel do Azar espalhando? Entende que uma a menos não garante? Generaliza "pior caso mais um"?',
  ],
  14: [
    'A ideia vale sempre: tentar com organização mostra que só uma resposta serve; para derrubar um "todo", basta um caso. R1 objeto (prova): 5 animais e 14 patas: acha 2 cachorros e a tabela mostra que só esse dá (de 2 em 2 patas). R2 desenho (contraexemplo): A Debinha diz "todo triângulo é listrado". Ela vira os cartões e acha um triângulo liso. R3 cartão (vale sempre): Soma de dois números ímpares → sempre par.',
    'Objetivo olímpico: Problemas de tentativa organizada; lógica com "todo" e "algum".',
    'Observe: Testa ao acaso ou de um em um? Procura entre os círculos? Acha que precisa que todos sejam lisos?',
  ],
  15: [
    'A ideia vale sempre: repartindo em grupos de N, sobra sempre menos que N; se sobram N, dá mais um grupo. R1 objeto (contraexemplo): O Dedé diz "4 pratos de 3 e sobram 3, terminei". Ela faz o 5º prato com as soltas. R2 desenho (prova): Grupos de 5: guarda os restos 0, 1, 2, 3 e 4 e vê que o 5 nunca sobra. R3 cartão (vale sempre): Em grupos de 6, qual resto pode sobrar? 6, 7, 5, 8, 12 → 5.',
    'Objetivo olímpico: Divisão com resto (interpretar o resto).',
    'Observe: Aceita o resto igual ao grupo? Muda o total de um em um? Explica por que o 5 vira grupo?',
  ],
  16: [
    'A ideia vale sempre: se 1 grande vale 2 pequenos, qualquer medida em grandes dobra em pequenos; mais medidas não quer dizer maior. R1 objeto (vale sempre): A fita mede 12 pequenos e 6 grandes: 1 grande = 2 pequenos; uma fita de 10 grandes mede 20 pequenos. R2 desenho (contraexemplo): A Debinha diz que a jarra com mais medidas é a maior. 8 copinhos contra 5 canecas (15 copinhos). R3 cartão (vale sempre): 6 pesos de 100 g equilibram o pacote. Quantos de 200 g? → 3.',
    'Objetivo olímpico: Mudança de unidade; comparar com a mesma unidade.',
    'Observe: Acha que 8 medidas é mais que 5 medidas sem olhar o tamanho? Usa a troca para o 10?',
  ],
  17: [
    'A ideia vale sempre: os dias que passam são os pulos entre as datas; virando o mês, complete o mês primeiro. R1 objeto (contraexemplo): O Dedé diz 6 dias de 28 de abril a 3 de maio. Ela pula no calendário: 5 pulos. R2 desenho (vale sempre): De 27 de maio a 4 de junho: 4 até o fim de maio e mais 4 → 8 dias. R3 cartão (vale sempre): De 29 de abril a 2 de maio: quantos dias? → 3.',
    'Objetivo olímpico: Duração entre datas com virada de mês.',
    'Observe: Conta as datas ou os pulos? Lembra que abril tem 30? Para no fim do mês antes de seguir?',
  ],
  18: [
    'A ideia vale sempre: para saber que é o menor, é preciso olhar todos; tirar um pedaço nem sempre diminui o contorno. R1 objeto (prova): Com 18 quadradinhos, guarda 1 × 18, 2 × 9 e 3 × 6 e prova que o 3 × 6 (contorno 18) é o menor. R2 desenho (contraexemplo): O Dedé diz que tirar um quadradinho sempre diminui o contorno. Ela tira um do canto: continua 14. R3 cartão (prova): Com 24 quadradinhos, quantos retângulos diferentes? → 4.',
    'Objetivo olímpico: Otimização com verificação de todos os casos.',
    'Observe: Para no primeiro que acha? Testa larguras em ordem? Acredita que tirar sempre diminui?',
  ],
  ...equipeDoAno('avancado', EXPLORADOR_ANO_AVANCADO_ACTIVITIES),
}

const EXPLORADOR_AVANCADO: Level = {
  perfil: EXPLORADOR_BASICO.perfil,
  difficulty: 'advanced',
  team: TEAM_EXPLORADOR_AVANCADO,
  rationale:
    'A ideia vale sempre: a criança prova que não falta nenhum (ou que não existe menor), derruba com um caso uma frase geral do Dedé ou da Debinha, prevê um caso longe sem montar tudo ou inventa um caso que cumpre a regra, e escolhe o porquê entre três cartões, que o material confirma. A rodada 1 mexe nas peças, a 2 mostra o mesmo problema desenhado e a 3 é o cartão de desafio com cinco alternativas, no formato das olimpíadas.',
  prerequisites: (activity) => {
    const intermediario = EXPLORADOR_INTERMEDIARIO_ACTIVITIES.find(
      (item) => item.number === activity.number,
    )
    return intermediario
      ? [`O jogo do Intermediário da mesma aula: “${intermediario.title}”.`]
      : ['A aula do curso “Detetives dos números e das formas”.']
  },
  supports:
    'Voz do Zappy, frases curtas, números em algarismos (sem teclado), o porquê em três cartões lidos em voz alta (no lugar da explicação escrita), cartão com cinco alternativas, brinquedo para testar, alternativa por toque para todo arraste e telas próprias para o celular em pé.',
}

export const EXPLORADOR_AVANCADO_LIBRARY_KEY = 'matematica-explorador-avancado'
export const EXPLORADOR_AVANCADO_CONTENT_VERSION = 3

export function createExploradorAvancadoManifest(): ActivityManifest {
  return ActivityManifestSchema.parse({
    schemaVersion: 1,
    kind: 'library',
    sourceNamespace: FAISCA_BASICO_NAMESPACE,
    key: EXPLORADOR_AVANCADO_LIBRARY_KEY,
    contentVersion: EXPLORADOR_AVANCADO_CONTENT_VERSION,
    library: {
      slug: EXPLORADOR_AVANCADO_LIBRARY_KEY,
      title: 'Matemática · Explorador · Avançado',
      description:
        '32 jogos para 7 e 8 anos, um por aula do curso “Detetives dos números e das formas”, com três rodadas cada. A ideia vale sempre: provar que não falta nenhum, derrubar com um caso a frase do Dedé, prever o caso longe e inventar o seu, escolhendo o porquê entre três cartões. Números com o zero e até o milhar, padrões, vistas com menos cubos, filas, medidas, giros e espelhos, códigos, a do meio e a nivelada, o triplo, caminhos pela praça, a metade do retângulo, toques e intervalos, o pior caso, pistas, o resto, unidades, dias e datas e o menor contorno. E o que a BNCC do 2º e do 3º ano e as provas pedem: contas com troca, tabuada, divisão, partes do inteiro, sólidos, figuras planas, simetria, horas e minutos, litro, quilo e metro, chance, pesquisa e lógica. O jogo confere sozinho, com a voz do Zappy e sem teclado.',
      curriculumFramework: null,
      learner: libraryLearnerName(EXPLORADOR_AVANCADO_LIBRARY_KEY),
    },
    activities: EXPLORADOR_AVANCADO_ACTIVITIES.map((activity) =>
      faiscaActivityEntry(activity, EXPLORADOR_AVANCADO),
    ),
  })
}
