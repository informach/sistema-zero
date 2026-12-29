/**
 * Catálogo EDITORIAL PRIVADO. Importar somente na autoria/servidor; contém as soluções.
 * Nada é publicado por importar este módulo. A publicação continua usando o fluxo de revisão.
 */
import {
  type ActivityInteractionDefinition,
  ActivityInteractionDefinitionSchema,
  type ActivityInteractionProvenance,
} from './schemas'

export const MISSAO_SABER_SOURCE_COMMIT = '452dc1c4644c39fc21a70f7d888966c7e4bc1b79'
export const MISSAO_SABER_EDITORIAL_NOTICE =
  'Faixa e níveis iniciais para revisão pedagógica. As referências da BNCC ainda precisam de curadoria.'
export type MissaoSaberPilotActivity = Readonly<{
  id: string
  title: string
  summary: string
  recommendedAgeBand: 'explorador' | 'construtor' | 'inventor'
  suggestedAges: Readonly<{ from: number; to: number }>
  levels: Readonly<{ from: number; to: number }>
  estimatedMinutes: number
  objective: string
  reflectionPrompt: string
  creativeExtension: string
  homeGuidance: string
  professionalGuidance: string
  interaction: ActivityInteractionDefinition
}>

function origin(
  path: string,
  sourceActivityId: string,
  sourceVersion = 1,
): ActivityInteractionProvenance {
  return {
    repository: 'informach/informach-apps',
    commit: MISSAO_SABER_SOURCE_COMMIT,
    path: `apps/missao-saber/src/features/${path}`,
    sourceActivityId,
    sourceVersion,
    adaptationVersion: 1,
  }
}

const ages = {
  explorador: { suggestedAges: { from: 7, to: 8 } },
  construtor: { suggestedAges: { from: 9, to: 10 } },
  inventor: { suggestedAges: { from: 11, to: 12 } },
} as const

/**
 * Recortes editoriais provisórios por conceito, NÃO derivados da idade nem uma validação BNCC.
 * Um padrão de duas figuras pode ser retomado por uma criança mais velha. A revisão pedagógica
 * do rascunho confirma o repertório necessário e as referências antes de publicar.
 */
const levelsByActivity: Readonly<Record<string, Readonly<{ from: number; to: number }>>> = {
  'missao-saber-explorador-explicar-caminho': { from: 2, to: 3 },
  'missao-saber-explorador-de-as-instrucoes': { from: 1, to: 3 },
  'missao-saber-explorador-bloco-repete': { from: 1, to: 2 },
  'missao-saber-construtor-conferir-regra': { from: 3, to: 5 },
  'missao-saber-construtor-tentar-voltar': { from: 3, to: 5 },
  'missao-saber-construtor-figuras-crescem': { from: 4, to: 5 },
  'missao-saber-inventor-passos-independentes': { from: 4, to: 6 },
  'missao-saber-inventor-desvie-bloqueio': { from: 4, to: 6 },
  'missao-saber-inventor-maquina-instrucoes': { from: 5, to: 6 },
}

function pilot(
  data: Omit<MissaoSaberPilotActivity, 'suggestedAges' | 'levels'>,
): MissaoSaberPilotActivity {
  const levels = levelsByActivity[data.id]
  if (!levels) throw new Error('O modelo precisa de um recorte de nível revisável por conceito.')
  return Object.freeze({
    ...data,
    ...ages[data.recommendedAgeBand],
    levels,
    interaction: ActivityInteractionDefinitionSchema.parse(data.interaction),
  })
}

export const MISSAO_SABER_PILOT_ACTIVITIES: readonly MissaoSaberPilotActivity[] = Object.freeze([
  pilot({
    id: 'missao-saber-explorador-explicar-caminho',
    title: 'Como explicar um caminho',
    summary: 'Organize quatro cartões para ensinar alguém a chegar a um lugar.',
    recommendedAgeBand: 'explorador',
    estimatedMinutes: 6,
    objective: 'Organizar instruções com começo, direção, percurso e reconhecimento da chegada.',
    reflectionPrompt: 'Qual informação você precisa saber antes de começar a andar?',
    creativeExtension:
      'Invente um caminho curto em casa e dê as instruções para outra pessoa seguir.',
    homeGuidance:
      'Leia os cartões se a criança quiser. Peça que conte o caminho com suas palavras e espere que ela teste a ordem antes de ajudar.',
    professionalGuidance:
      'Observe se a criança considera a posição inicial. O resultado desta atividade não avalia fluência de leitura; ofereça leitura oral quando necessário.',
    interaction: {
      kind: 'ordering',
      version: 1,
      prompt: 'Como você ensinaria alguém a chegar a um lugar? Coloque os cartões na ordem.',
      hints: [
        'Antes de andar, precisamos saber onde estamos.',
        'Pense no que muda quando aparece uma esquina.',
        'A última informação ajuda a perceber que o caminho terminou.',
      ],
      config: {
        steps: [
          { id: 'trecho', label: 'Dizer quanto andar no primeiro trecho' },
          { id: 'chegada', label: 'Dizer como reconhecer que chegou' },
          { id: 'comeco', label: 'Dizer onde começa e para onde está olhando' },
          { id: 'viradas', label: 'Dizer para que lado virar e quanto andar depois' },
        ],
      },
      solution: {
        mode: 'exact',
        order: ['comeco', 'trecho', 'viradas', 'chegada'],
        explanation:
          'O começo e a direção dão sentido às instruções. Os trechos e as viradas levam até a chegada.',
      },
      provenance: origin('content/skills/orientacao-espacial.ts', 'orientacao-espacial-3-9'),
    },
  }),
  pilot({
    id: 'missao-saber-explorador-de-as-instrucoes',
    title: 'Dê as instruções',
    summary: 'Monte uma sequência de setas para levar o personagem até o destino.',
    recommendedAgeBand: 'explorador',
    estimatedMinutes: 6,
    objective: 'Criar, executar e alterar uma sequência curta de movimentos na malha.',
    reflectionPrompt: 'Você consegue chegar ao mesmo lugar mudando a ordem de algumas setas?',
    creativeExtension:
      'Desenhe outro destino em papel e convide alguém a montar uma sequência de setas.',
    homeGuidance:
      'Combine o significado das setas e deixe a criança experimentar. Desfazer um comando faz parte da atividade.',
    professionalGuidance:
      'Observe a relação entre comando e movimento. Registre a estratégia explicada pela criança, sem usar velocidade como medida de aprendizagem.',
    interaction: {
      kind: 'grid_path',
      version: 1,
      prompt:
        'Leve o personagem de A até B. Cada seta anda uma casa. Você pode desfazer e experimentar outro caminho.',
      hints: [
        'Olhe onde está o começo e onde está o destino.',
        'Use uma seta para mudar de linha ou de coluna.',
        'Você pode desfazer o último passo sem apagar tudo.',
      ],
      config: {
        bounds: { minX: 0, maxX: 3, minY: 0, maxY: 3 },
        start: { x: 0, y: 0 },
        target: { x: 2, y: 2 },
        obstacles: [],
        allowedCommands: ['N', 'E', 'S', 'W'],
        maxCommands: 16,
      },
      solution: {
        goal: 'reach',
        explanation:
          'Sua sequência levou o personagem ao destino. Outras ordens de movimentos também podem chegar lá.',
      },
      provenance: origin('labs/runtime/elementary/routes.ts', 'L07.instrucoes-malha'),
    },
  }),
  pilot({
    id: 'missao-saber-explorador-bloco-repete',
    title: 'O bloco que se repete',
    summary: 'Observe um bloco de figuras e descubra a figura de uma nova posição.',
    recommendedAgeBand: 'explorador',
    estimatedMinutes: 5,
    objective: 'Identificar e continuar um padrão visual com um bloco de repetição declarado.',
    reflectionPrompt: 'Qual é o pedaço que você repete para continuar a sequência?',
    creativeExtension:
      'Crie um padrão com duas figuras no Pinta ou em papel e peça que alguém o continue.',
    homeGuidance:
      'Fale os nomes das figuras junto com a criança se ela pedir. Ajude a apontar o bloco, sem indicar a resposta.',
    professionalGuidance:
      'Separe reconhecimento do bloco e contagem da posição. O padrão é declarado; não conclua que exemplos finitos determinam uma única regra.',
    interaction: {
      kind: 'pattern',
      version: 1,
      prompt: 'Repita sempre o bloco círculo, quadrado. Qual figura ocupa a posição 5?',
      hints: [
        'O bloco tem duas figuras.',
        'Depois da última figura do bloco, ele recomeça.',
        'Você pode falar o bloco enquanto aponta as posições.',
      ],
      config: {
        representation: 'cycle',
        ruleDescription: 'O bloco círculo, quadrado se repete sempre na mesma ordem.',
        terms: [
          { input: 1, value: 'circulo' },
          { input: 2, value: 'quadrado' },
          { input: 3, value: 'circulo' },
          { input: 4, value: 'quadrado' },
        ],
        targetInput: 5,
        answerLabel: 'Figura da posição 5',
        answerKind: 'choice',
        choices: [
          { id: 'circulo', label: 'Círculo', symbol: '●' },
          { id: 'quadrado', label: 'Quadrado', symbol: '■' },
          { id: 'triangulo', label: 'Triângulo', symbol: '▲' },
        ],
      },
      solution: {
        mode: 'cycle',
        symbolIds: ['circulo', 'quadrado'],
        explanation:
          'Na posição 5 começa um novo bloco. Repetir o bloco ajuda a continuar sem inventar uma regra diferente.',
      },
      provenance: origin('labs/runtime/algebra/sequences.ts', 'L09.padrao-repetido'),
    },
  }),
  pilot({
    id: 'missao-saber-construtor-conferir-regra',
    title: 'Descobrir e conferir a regra',
    summary: 'Organize um método para investigar uma sequência e verificar sua previsão.',
    recommendedAgeBand: 'construtor',
    estimatedMinutes: 7,
    objective: 'Organizar observação, representação de regra, previsão e conferência.',
    reflectionPrompt: 'Por que vale conferir a regra com um exemplo que você já conhece?',
    creativeExtension:
      'Crie uma sequência com uma regra escrita e convide alguém a investigar um novo caso.',
    homeGuidance:
      'Peça que a criança explique por que colocou um cartão antes do outro. Uma dica pode apoiar a revisão, sem apagar a tentativa.',
    professionalGuidance:
      'Use a ordem como apoio para discutir o método. Uma ordenação correta não prova que a criança aplica a estratégia em todos os problemas.',
    interaction: {
      kind: 'ordering',
      version: 1,
      prompt: 'Organize os passos de um método para descobrir um termo distante de uma sequência.',
      hints: [
        'Observe os exemplos antes de escrever uma regra.',
        'Para calcular uma posição distante, você precisa saber a regra e a quantidade de passos.',
        'Uma conferência com um exemplo conhecido ajuda a encontrar erros.',
      ],
      config: {
        steps: [
          { id: 'aplicar', label: 'Aplicar a regra e conferir com um termo conhecido' },
          { id: 'regra', label: 'Escrever a regra da sequência' },
          { id: 'observar', label: 'Olhar os primeiros termos e ver o que muda' },
          { id: 'passos', label: 'Contar quantos passos faltam até a posição pedida' },
        ],
      },
      solution: {
        mode: 'exact',
        order: ['observar', 'regra', 'passos', 'aplicar'],
        explanation:
          'Neste método, a observação ajuda a propor uma regra. Depois você calcula a posição e confere com um termo conhecido.',
      },
      provenance: origin('content/skills/padroes-iniciais.ts', 'padroes-iniciais-3-9'),
    },
  }),
  pilot({
    id: 'missao-saber-construtor-tentar-voltar',
    title: 'Tentar, voltar e encontrar',
    summary: 'Encontre uma rota com bloqueios e revise só a parte que precisa mudar.',
    recommendedAgeBand: 'construtor',
    estimatedMinutes: 8,
    objective:
      'Testar uma sequência, localizar um bloqueio e revisar comandos para alcançar o destino.',
    reflectionPrompt: 'Qual parte você mudou depois de encontrar um bloqueio?',
    creativeExtension:
      'Desenhe um pequeno labirinto e explique uma pista que ajude alguém sem entregar o caminho.',
    homeGuidance:
      'Quando houver um bloqueio, pergunte qual comando encontrou o problema. Incentive a criança a desfazer só o trecho necessário.',
    professionalGuidance:
      'Observe se a revisão se apoia no resultado da tentativa. Não penalize o uso de desfazer; ele é parte do processo de depuração.',
    interaction: {
      kind: 'grid_path',
      version: 1,
      prompt:
        'Encontre uma passagem de A até B sem atravessar os bloqueios. Teste, desfaça e tente outra direção.',
      hints: [
        'As casas bloqueadas não podem fazer parte da rota.',
        'Observe o ponto em que a sequência encontrou o problema.',
        'Você pode manter a parte que funcionou e refazer só o restante.',
      ],
      config: {
        bounds: { minX: 0, maxX: 4, minY: 0, maxY: 4 },
        start: { x: 0, y: 0 },
        target: { x: 3, y: 2 },
        obstacles: [
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 2, y: 3 },
        ],
        allowedCommands: ['N', 'E', 'S', 'W'],
        maxCommands: 24,
      },
      solution: {
        goal: 'reach',
        explanation:
          'Você encontrou uma passagem válida. Guardar o trecho que funciona ajuda a revisar uma sequência sem começar tudo de novo.',
      },
      provenance: origin('labs/runtime/elementary/routes.ts', 'L07.labirinto-e-retrocesso'),
    },
  }),
  pilot({
    id: 'missao-saber-construtor-figuras-crescem',
    title: 'Figuras que crescem',
    summary: 'Relacione a posição da figura ao número de quadradinhos que a formam.',
    recommendedAgeBand: 'construtor',
    estimatedMinutes: 7,
    objective: 'Aplicar uma regra visual de crescimento a uma figura que ainda não foi mostrada.',
    reflectionPrompt: 'Como você contou sem precisar apontar um quadradinho de cada vez?',
    creativeExtension:
      'Desenhe duas figuras novas dessa família no Pinta ou em papel e mostre como cresce cada lado.',
    homeGuidance:
      'Convide a criança a desenhar ou agrupar os quadradinhos, se isso ajudar. A resposta pode ser construída com apoio visual.',
    professionalGuidance:
      'A regra n por n está explícita. Observe como a criança relaciona lados e quantidade de quadradinhos, em vez de apenas memorizar os valores.',
    interaction: {
      kind: 'pattern',
      version: 1,
      prompt:
        'Na posição n, a figura tem n linhas com n quadradinhos em cada linha. Quantos quadradinhos há na posição 4?',
      hints: [
        'Compare a quantidade de linhas e de quadradinhos em cada linha.',
        'Você pode desenhar a próxima figura antes de responder.',
        'Conte por linhas, mantendo a mesma quantidade em cada uma.',
      ],
      config: {
        representation: 'squares',
        ruleDescription: 'Cada figura é um quadrado com o número da posição em cada lado.',
        terms: [
          { input: 1, value: '1' },
          { input: 2, value: '4' },
          { input: 3, value: '9' },
        ],
        targetInput: 4,
        answerLabel: 'Quantidade de quadradinhos na posição 4',
        answerKind: 'integer',
        choices: [],
      },
      solution: {
        mode: 'squares',
        fixedPieces: 0,
        explanation:
          'Quatro linhas com quatro quadradinhos em cada linha formam 16. A posição determina o tamanho de cada lado.',
      },
      provenance: origin('labs/runtime/algebra/sequences.ts', 'L09.figuras-crescentes'),
    },
  }),
  pilot({
    id: 'missao-saber-inventor-passos-independentes',
    title: 'Contar caminhos com passos independentes',
    summary: 'Organize uma solução respeitando as dependências entre os passos.',
    recommendedAgeBand: 'inventor',
    estimatedMinutes: 8,
    objective: 'Distinguir passos independentes de passos que dependem de resultados anteriores.',
    reflectionPrompt: 'Quais dois passos podem trocar de lugar sem mudar o método? Por quê?',
    creativeExtension:
      'Planeje uma pequena criação e encontre duas partes que podem ser preparadas em qualquer ordem.',
    homeGuidance:
      'Mais de uma ordem está correta. Peça uma justificativa para as dependências, sem impor uma sequência única.',
    professionalGuidance:
      'As contagens dos dois trechos são independentes. A multiplicação depende das duas, e a conferência vem depois. Preserve essa flexibilidade na discussão.',
    interaction: {
      kind: 'ordering',
      version: 1,
      prompt:
        'Você vai contar caminhos que passam por um ponto do meio. Organize os passos. Alguns podem trocar de lugar.',
      hints: [
        'Para multiplicar as contagens, as duas precisam estar prontas.',
        'Contar o primeiro trecho não depende de contar o segundo.',
        'A conferência compara exemplos com o total calculado.',
      ],
      config: {
        steps: [
          { id: 'multiplicar', label: 'Multiplicar as duas contagens' },
          { id: 'fim', label: 'Contar os caminhos do ponto do meio até o fim' },
          { id: 'conferir', label: 'Conferir listando alguns caminhos' },
          { id: 'comeco', label: 'Contar os caminhos do começo até o ponto do meio' },
        ],
      },
      solution: {
        mode: 'precedence',
        constraints: [
          ['comeco', 'multiplicar'],
          ['fim', 'multiplicar'],
          ['multiplicar', 'conferir'],
        ],
        explanation:
          'As duas contagens podem trocar de lugar. A multiplicação precisa de ambas, e a lista de conferência ajuda a encontrar caminhos esquecidos ou repetidos.',
      },
      provenance: origin('content/skills/caminhos.ts', 'caminhos-3-9', 2),
    },
  }),
  pilot({
    id: 'missao-saber-inventor-desvie-bloqueio',
    title: 'Desvie do bloqueio',
    summary: 'Compare rotas e procure uma solução que chegue ao destino com menos passos.',
    recommendedAgeBand: 'inventor',
    estimatedMinutes: 10,
    objective: 'Comparar soluções válidas usando o número de movimentos como critério da tarefa.',
    reflectionPrompt: 'Como você percebeu que não havia um caminho mais curto?',
    creativeExtension:
      'Crie duas rotas para um personagem e explique qual critério usaria para escolher entre elas.',
    homeGuidance:
      'Valorize primeiro uma rota que chega. Depois compare os desvios. Não use o tempo que a criança leva como critério de sucesso.',
    professionalGuidance:
      'O número de passos é uma propriedade da solução, não uma medida de rapidez da criança. Diferencie chegar ao destino de otimizar a rota.',
    interaction: {
      kind: 'grid_path',
      version: 1,
      prompt:
        'Chegue de A até B sem atravessar os bloqueios. Procure uma rota com o menor número de passos.',
      hints: [
        'Primeiro encontre uma rota que chega ao destino.',
        'Compare os trechos que vão e voltam sem ajudar no desvio.',
        'Alguns bloqueios obrigam a sair da linha direta antes de voltar ao destino.',
      ],
      config: {
        bounds: { minX: 0, maxX: 5, minY: 0, maxY: 5 },
        start: { x: 0, y: 0 },
        target: { x: 4, y: 3 },
        obstacles: [
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 1, y: 2 },
          { x: 3, y: 3 },
        ],
        allowedCommands: ['N', 'E', 'S', 'W'],
        maxCommands: 40,
      },
      solution: {
        goal: 'shortest',
        explanation:
          'Sua rota chega ao destino com o menor número de movimentos neste mapa. Outra rota pode empatar usando a mesma quantidade de passos.',
      },
      provenance: origin('labs/runtime/elementary/routes.ts', 'L07.restricoes'),
    },
  }),
  pilot({
    id: 'missao-saber-inventor-maquina-instrucoes',
    title: 'Máquina de instruções',
    summary: 'Acompanhe uma entrada passando por duas operações e preveja uma nova saída.',
    recommendedAgeBand: 'inventor',
    estimatedMinutes: 8,
    objective: 'Aplicar uma sequência de operações e discutir o efeito de trocar sua ordem.',
    reflectionPrompt: 'O que mudaria se a máquina multiplicasse por 2 antes de somar 3?',
    creativeExtension:
      'Represente uma máquina com duas operações usando blocos, um desenho ou cartões.',
    homeGuidance:
      'Peça que a criança mostre a saída de cada etapa. Um rascunho ajuda a separar a entrada original do resultado intermediário.',
    professionalGuidance:
      'Compare a execução das duas ordens depois da resposta. Use a conversa opcional para conhecer a explicação da criança, sem correção automática por tamanho ou palavras-chave.',
    interaction: {
      kind: 'pattern',
      version: 1,
      prompt:
        'A máquina soma 3 à entrada e depois multiplica o resultado por 2. Qual é a saída quando entra o número 4?',
      hints: [
        'A segunda operação recebe o resultado da primeira.',
        'Escreva o valor intermediário antes de multiplicar.',
        'Confira a ordem das operações usando um dos exemplos mostrados.',
      ],
      config: {
        representation: 'machine',
        ruleDescription: 'Primeiro some 3. Depois multiplique o resultado por 2.',
        terms: [
          { input: 1, value: '8' },
          { input: 2, value: '10' },
          { input: 3, value: '12' },
        ],
        targetInput: 4,
        answerLabel: 'Saída da máquina para a entrada 4',
        answerKind: 'integer',
        choices: [],
      },
      solution: {
        mode: 'machine',
        multiplier: 2,
        addition: 3,
        multiplyFirst: false,
        explanation:
          'A entrada 4 vira 7 depois de somar 3. Multiplicar esse resultado por 2 produz 14. Trocar a ordem muda o cálculo.',
      },
      provenance: origin('labs/runtime/algebra/sequences.ts', 'L09.maquina-de-instrucoes'),
    },
  }),
])

export function findMissaoSaberPilotActivity(id: string): MissaoSaberPilotActivity | null {
  return MISSAO_SABER_PILOT_ACTIVITIES.find((activity) => activity.id === id) ?? null
}

export { createMissaoSaberDraft } from './pilot-drafts'
