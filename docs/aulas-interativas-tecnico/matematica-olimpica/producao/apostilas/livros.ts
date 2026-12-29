/**
 * As apostilas: título, cores, módulos, capa e a página "Como usar esta apostila". As aulas ficam em
 * `aulas/<livro>-<de>-<até>.ts` e o gerador junta os arquivos.
 */

import { type Modulo, type Nivel, PROTOTIPO, t } from './modelo'
import { circ, desenho, malha, type Pessoa, poli, ret, traco, txt } from './pecas'
import { angulo, plano, setores } from './pecas-avancadas'

export type Nome =
  | 'faisca'
  | 'explorador'
  | 'construtor'
  | 'inventor'
  | 'arquiteto'
  | 'visionario'
  | 'realizador'
  | 'familia'
  | 'professores'
export type Livro = {
  titulo: string
  rodape: string
  pasta: string
  cor: [string, string]
  modulos: (Modulo & { cor: [string, string] })[]
  /** Quantas aulas o curso tem. */
  total: number
  /** O nome das bibliotecas da faixa, para o "Quer mais?". */
  bibliotecas?: Record<Nivel, string>
  /** Um jogo da biblioteca básica por aula, na ordem (Explorador). Nas outras faixas, cada aula diz o seu. */
  jogos?: string[]
  /** A frase que abre as respostas, quando não é a de sempre. */
  antesDasRespostas?: string
  capa: string
  /** Quem fala na página "Como usar". */
  quem: Pessoa
  /** O índice dos adultos é também o quadro de acompanhamento. */
  diario?: { lead: string; coluna: string }
  /** As palavras da página "Como usar", que o Word também leva. */
  palavras: (respostas: number) => { lead: string; passos: [string, string][]; fala: string }
}

const AZUL: [string, string] = ['#1d5be8', '#e6eeff']
const VERDE: [string, string] = ['#0b7a4b', '#e0f4ea']
const ROXO: [string, string] = ['#7238c9', '#efe6fc']
const MAR: [string, string] = ['#0b6e86', '#dff2f6']
const CORAL: [string, string] = ['#c8452f', '#ffe9e4']
const ANIL: [string, string] = ['#3141a0', '#e8ebfa']
const GRAFITE: [string, string] = ['#2b4560', '#e7edf4']

const foto = (quem: Pessoa, left: number, h: number, bottom = -3) =>
  `<img class="pessoa" src="${PROTOTIPO(quem)}" style="left:${left}mm;height:${h}mm;bottom:${bottom}mm" alt="">`
const quadro = (left: number, top: number, w: number, h: number, fig: string) =>
  `<div class="quadro" style="left:${left}mm;top:${top}mm;width:${w}mm;height:${h}mm">${fig}</div>`
const capa = (sobre: string, titulo: string, frase: string, resto: string) =>
  `<div class="ceu"></div><div class="ceu"></div><div class="texto"><small>${t(sobre)}</small><h1>${t(titulo)}</h1><p class="frase">${t(frase)}</p></div>${resto}`

const ENGANO = {
  faisca: ['', ''],
  explorador: [
    'Olho no engano',
    'Alguém se enganou! Antes de ler a explicação, tente achar o que aconteceu.',
  ],
  construtor: [
    'Olho no engano',
    'Alguém se enganou! Antes de ler a explicação, tente achar o que aconteceu.',
  ],
  inventor: [
    'Olho no raciocínio',
    'Uma ideia parece boa e não é. Ache onde ela falha antes de ler a explicação.',
  ],
  arquiteto: [
    'Revisão com critério',
    'Uma solução em linhas tem uma falha. Ache a linha antes de ler a conversa.',
  ],
  visionario: [
    'Prova ou contraexemplo',
    'A solução em linhas convence? Procure o passo que falha ou um caso que a derruba.',
  ],
  realizador: [
    'Conferir a solução',
    'A solução em linhas tem um passo que não se sustenta. Ache qual antes de ler.',
  ],
} as const
/** A página "Como usar" de quem estuda com a própria apostila (do Explorador em diante). */
const palavrasDoAluno = (faixa: Exclude<keyof typeof ENGANO, 'faisca'>) => (r: number) => {
  const novo = faixa === 'explorador' || faixa === 'construtor'
  return {
    lead: novo
      ? 'Cada aula do curso tem duas páginas aqui. Você lê, olha os desenhos e resolve.'
      : 'Cada aula do curso tem duas páginas: uma para retomar a ideia, outra para testar e resolver.',
    passos: [
      [
        '1. Primeiro, a aula',
        'Assista ao vídeo e faça a atividade. Depois abra aqui a página com o mesmo número.',
      ],
      [
        '2. Leia com o desenho',
        'Os desenhos mostram os números do texto. Leia uma frase, olhe o desenho e siga.',
      ],
      [`3. ${ENGANO[faixa][0]}`, ENGANO[faixa][1]],
      [
        '4. Sua vez',
        novo
          ? 'São três perguntas. Pode desenhar, riscar e contar nos dedos.'
          : 'São três questões, da mais direta à que pede mais. Escreva o caminho, não só o resultado.',
      ],
      ['5. Confira', `As respostas começam na página ${r}. Olhe só depois de tentar.`],
      ['Não imprimiu?', 'Tudo bem. Leia na tela, pense, diga a resposta em voz alta e confira.'],
    ] as [string, string][],
    fala: novo
      ? '**Travou?** Volte ao desenho da aula e leia de novo, bem devagar. Errar faz parte: quem acha onde se enganou aprende mais.'
      : '**Travou?** Teste um caso pequeno, volte ao desenho da aula e escreva o que já sabe. Achar o próprio erro ensina mais que acertar de primeira.',
  }
}
const palavrasDoFaisca = (r: number) => ({
  lead: 'A criança olha, aponta e pensa. Um adulto lê em voz alta, sem contar a resposta.',
  passos: [
    [
      '1. Primeiro, a aula',
      'Assistam ao vídeo e deixe a criança brincar. Depois abra aqui a aula com o mesmo número.',
    ],
    [
      '2. Olhem o desenho',
      'Leia a pergunta e espere. Contar com o dedo e falar sozinha faz parte.',
    ],
    ['3. Será?', 'Alguém diz uma coisa que não é bem assim. Pergunte o que a criança acha.'],
    ['4. Sua vez', 'São duas perguntas. Ela pode apontar, falar, contar nos dedos ou desenhar.'],
    [
      '5. Confira',
      `As respostas estão na página ${r}. Se der diferente, voltem ao desenho juntos.`,
    ],
    [
      'Não imprimiu?',
      'Tudo bem. Abra na tela: a criança aponta no desenho e responde em voz alta.',
    ],
  ] as [string, string][],
  fala: '**Poucos minutos bastam.** Se a criança cansar, pare e continue em outro dia. O que vale é ela pensar e se divertir.',
})

const palavrasDaFamilia = () => ({
  lead: 'Cada aula do curso tem duas páginas aqui: uma para lembrar e outra para fazer.',
  passos: [
    [
      '1. A história da aula',
      'O que aconteceu com Helena, Júlio, Dedé e Debinha, e o problema que eles resolveram, com o desenho.',
    ],
    ['2. Guarde isto', 'As três ideias da aula, curtas, para reler antes de sentar com a criança.'],
    ['3. Dois casos', 'Leia o caso, decida o que você faria e só depois leia a resposta.'],
    ['4. Nesta semana', 'Uma ação que cabe na semana, com um quadro para anotar.'],
    [
      'Uma aula por semana',
      'Sem pressa. O curso rende mais quando a ação da semana acontece em casa.',
    ],
    ['Não imprimiu?', 'Leia na tela e copie o quadro da semana numa folha ou num caderno.'],
  ] as [string, string][],
  fala: '**Você não precisa saber toda a matemática.** O curso ensina a perguntar, a esperar e a escolher a próxima ajuda.',
})

const palavrasDeQuemEnsina = () => ({
  lead: 'Cada aula do curso tem duas páginas aqui: uma para lembrar e outra para planejar.',
  passos: [
    [
      '1. A cena da sala',
      'O que aconteceu com a turma de Júlio e o problema que ela resolveu, com o desenho.',
    ],
    ['2. Guarde isto', 'As três ideias da aula, curtas, para reler antes de planejar.'],
    ['3. Dois casos', 'Leia o caso, decida o que você faria e só depois leia a resposta.'],
    ['4. Nesta semana', 'Uma ação para a sua turma, com um quadro para preencher.'],
    [
      'Cada aula, uma turma',
      'Dedé e Debinha aparecem da educação infantil ao ensino médio. A idade muda para mostrar cada etapa.',
    ],
    ['Não imprimiu?', 'Leia na tela e copie o quadro da semana no seu planejamento.'],
  ] as [string, string][],
  fala: '**Nunca preparou uma turma para olimpíada?** Comece pela aula 1: três problemas curtos já mostram por onde a sua turma começa.',
})

const ferramentas = {
  numero: desenho(
    200,
    200,
    'Um número embaixo de uma lupa',
    circ(88, 84, 62, { c: 'azulClaro', b: 'noite', e: 9 }),
    traco(
      [
        [134, 130],
        [178, 176],
      ],
      { e: 18 },
    ),
    txt(88, 112, '24', { t: 76, f: 'titulo', c: 'azul' }),
  ),
  mapa: desenho(
    200,
    200,
    'Um mapa quadriculado com um caminho até o xis',
    malha(10, 10, 6, 6, 30, () => 'verdeClaro'),
    circ(25, 175, 9, { c: 'azul' }),
    traco(
      [
        [25, 175],
        [115, 175],
        [115, 55],
        [160, 55],
      ],
      { e: 6, b: 'azul', tracejado: true },
    ),
    traco(
      [
        [150, 30],
        [174, 54],
      ],
      { e: 8, b: 'coral' },
    ),
    traco(
      [
        [174, 30],
        [150, 54],
      ],
      { e: 8, b: 'coral' },
    ),
  ),
  formas: desenho(
    200,
    200,
    'Quatro formas diferentes',
    ret(14, 14, 74, 74, { c: 'amarelo', b: 'noite', e: 5, r: 6 }),
    circ(148, 51, 38, { c: 'coral', b: 'noite', e: 5 }),
    poli(
      [
        [51, 112],
        [92, 184],
        [10, 184],
      ],
      { c: 'verde', b: 'noite', e: 5 },
    ),
    poli(
      [
        [148, 110],
        [186, 148],
        [148, 186],
        [110, 148],
      ],
      { c: 'roxo', b: 'noite', e: 5 },
    ),
  ),
}

const P = plano(26, 14, 15.5, [-1, -1], [9, 10], { rotulos: 99, grade: true })
const desenhos = {
  ...ferramentas,
  grupos: desenho(
    200,
    200,
    'Três ursinhos e três cadeiras',
    ...[0, 1, 2].map(
      (i) =>
        circ(36 + i * 64, 66, 26, { c: ['amarelo', 'coral', 'azul'][i]!, b: 'noite', e: 5 }) +
        traco(
          [
            [36 + i * 64, 100],
            [36 + i * 64, 132],
          ],
          { e: 6, tracejado: true },
        ) +
        ret(12 + i * 64, 142, 48, 40, { c: 'papel', b: 'noite', e: 5, r: 6 }),
    ),
  ),
  fracao: desenho(
    200,
    200,
    'Uma pizza em quatro partes, com três pintadas',
    setores(100, 100, 88, [
      [1, 'amarelo'],
      [1, 'amarelo'],
      [1, 'amarelo'],
      [1, 'papel'],
    ]),
  ),
  grafico: desenho(
    200,
    200,
    'Um plano com uma parábola',
    P.svg,
    P.curva((x) => 0.5 * (x - 4) ** 2 + 1, 0, 8, { e: 6, b: 'azul' }),
    P.ponto(4, 1, '', 'coral'),
  ),
  triangulo: desenho(
    200,
    200,
    'Um triângulo retângulo',
    poli(
      [
        [20, 178],
        [182, 178],
        [20, 56],
      ],
      { c: 'verdeClaro', b: 'noite', e: 7 },
    ),
    angulo([20, 178], [182, 178], [20, 56], '', { reto: true, r: 44, c: 'noite' }),
  ),
  arvore: desenho(
    200,
    200,
    'Uma árvore de possibilidades',
    ...[40, 100, 160].map(
      (y, i) =>
        traco(
          [
            [28, 100],
            [100, y],
          ],
          { e: 6 },
        ) +
        [-18, 18]
          .map(
            (d) =>
              traco(
                [
                  [100, y],
                  [172, y + d],
                ],
                { e: 5 },
              ) + circ(172, y + d, 11, { c: ['amarelo', 'coral', 'roxo'][i]!, b: 'noite', e: 4 }),
          )
          .join('') +
        circ(100, y, 13, { c: 'azulClaro', b: 'noite', e: 4 }),
    ),
    circ(28, 100, 16, { c: 'azul', b: 'noite', e: 4 }),
  ),
}
const tres = (a: string, b: string, c: string) =>
  [quadro(22, 118, 46, 46, a), quadro(82, 112, 46, 46, b), quadro(142, 118, 46, 46, c)].join('')
const modulos = (cores: [string, string][], lista: [string, number][]) => {
  let de = 1
  return lista.map(([titulo, ate], i) => {
    const m = { t: titulo, de, ate, cor: cores[i % cores.length]! }
    de = ate + 1
    return m
  })
}
const pastaDa = (faixa: string) => `docs/aulas-interativas/${faixa}/matematica-olimpica/materiais`

export const livros: Record<Nome, Livro> = {
  faisca: {
    titulo: 'Um mundo de descobertas matemáticas: apostila do Faísca',
    rodape: 'Apostila · Matemática · Faísca',
    pasta: pastaDa('faisca'),
    cor: CORAL,
    total: 12,
    modulos: modulos(
      [CORAL, AZUL, VERDE],
      [
        ['Contar e deixar igual', 3],
        ['Repetir, girar e caminhar', 6],
        ['Montar, medir e olhar o relógio', 9],
        ['Pistas e descobertas', 12],
      ],
    ),
    bibliotecas: {
      basico: 'A Ilha dos Bichinhos',
      intermediario: 'A Ilha das Surpresas',
      avancado: 'A Ilha dos Mistérios',
    },
    antesDasRespostas:
      'Para quem lê junto. Primeiro a criança tenta; depois vocês conferem no desenho.',
    capa: capa(
      'Apostila do Faísca',
      'Um mundo de descobertas matemáticas',
      '12 aulas para olhar, apontar e descobrir, com um adulto lendo junto',
      [
        tres(desenhos.grupos, desenhos.mapa, desenhos.formas),
        foto('debinha-crianca', 26, 122),
        foto('dede-crianca', 104, 126),
        foto('zappy', 84, 62, 88),
      ].join(''),
    ),
    palavras: palavrasDoFaisca,
    quem: 'zappy',
  },
  construtor: {
    titulo: 'Construindo soluções matemáticas: apostila do Construtor',
    rodape: 'Apostila · Matemática · Construtor',
    pasta: pastaDa('construtor'),
    cor: VERDE,
    total: 45,
    modulos: modulos(
      [VERDE, AZUL, ROXO, MAR],
      [
        ['Números e as primeiras contas', 5],
        ['Multiplicar e dividir', 10],
        ['Padrões e números escondidos', 15],
        ['Frações, números com vírgula e chance', 20],
        ['Preços, por cento e proporção', 25],
        ['Mapas, caminhos e tamanhos', 30],
        ['Figuras e movimentos', 35],
        ['Medir e ter certeza', 40],
        ['Tempo, tabelas e pesquisas', 45],
      ],
    ),
    bibliotecas: {
      basico: 'Oficina dos Quebra-Cabeças',
      intermediario: 'Fábrica de Estratégias',
      avancado: 'Torre dos Desafios',
    },
    capa: capa(
      'Apostila do Construtor',
      'Construindo soluções matemáticas',
      '45 aulas para ler, desenhar e resolver',
      [
        tres(desenhos.fracao, desenhos.mapa, desenhos.formas),
        foto('dede-crianca', 26, 128),
        foto('debinha-crianca', 104, 124),
      ].join(''),
    ),
    palavras: palavrasDoAluno('construtor'),
    quem: 'debinha-crianca',
  },
  inventor: {
    titulo: 'Estratégias para problemas novos: apostila do Inventor',
    rodape: 'Apostila · Matemática · Inventor',
    pasta: pastaDa('inventor'),
    cor: ROXO,
    total: 32,
    modulos: modulos(
      [ROXO, AZUL, VERDE, MAR],
      [
        ['Quantidades e partes', 4],
        ['Por dentro dos números', 7],
        ['Equações, padrões e coordenadas', 10],
        ['Geometria', 13],
        ['Contar, garantir e arriscar', 16],
        ['Lógica, códigos e dados', 20],
        ['Operações com sentido', 25],
        ['Polígonos, quadrados e procedimentos', 28],
        ['Escolher, medir e planejar', 32],
      ],
    ),
    bibliotecas: {
      basico: 'Arquivo de Enigmas',
      intermediario: 'Código Quebrado',
      avancado: 'Casos Impossíveis',
    },
    capa: capa(
      'Apostila do Inventor',
      'Estratégias para problemas novos',
      '32 aulas para testar ideias, achar falhas e resolver',
      [
        tres(desenhos.arvore, desenhos.triangulo, desenhos.fracao),
        foto('debinha-inventor', 24, 136),
        foto('dede-inventor', 100, 140),
      ].join(''),
    ),
    palavras: palavrasDoAluno('inventor'),
    quem: 'dede-inventor',
  },
  arquiteto: {
    titulo: 'A arquitetura de uma boa solução: apostila do Arquiteto',
    rodape: 'Apostila · Matemática · Arquiteto',
    pasta: pastaDa('arquiteto'),
    cor: MAR,
    total: 38,
    modulos: modulos(
      [MAR, ANIL],
      [
        ['Quantidades, padrões e contagem', 5],
        ['Por dentro dos números', 8],
        ['Equações e proporção', 13],
        ['Geometria', 18],
        ['Contagem, chance e dedução', 22],
        ['Números reais, códigos e dados', 27],
        ['Condições, procedimentos e quadrados', 31],
        ['Fundamentos para retomar', 38],
      ],
    ),
    bibliotecas: {
      basico: 'Atalhos e Armadilhas',
      intermediario: 'Por Trás das Fórmulas',
      avancado: 'Prove se For Capaz',
    },
    capa: capa(
      'Apostila do Arquiteto',
      'A arquitetura de uma boa solução',
      '38 aulas para ligar álgebra, geometria e contagem',
      [
        tres(desenhos.triangulo, desenhos.grafico, desenhos.arvore),
        foto('dede-arquiteto', 24, 142),
        foto('debinha-arquiteto', 100, 138),
      ].join(''),
    ),
    palavras: palavrasDoAluno('arquiteto'),
    quem: 'debinha-arquiteto',
  },
  visionario: {
    titulo: 'Matemática para pensar longe: apostila do Visionário',
    rodape: 'Apostila · Matemática · Visionário',
    pasta: pastaDa('visionario'),
    cor: ANIL,
    total: 42,
    modulos: modulos(
      [ANIL, MAR],
      [
        ['Quantidades, padrões e proporção', 5],
        ['Álgebra, funções e provas', 10],
        ['Contagem e garantia', 13],
        ['Geometria e coordenadas', 19],
        ['Chance, lógica e escrita', 24],
        ['Espaço, códigos e dados', 28],
        ['Ferramentas de cálculo e contagem', 34],
        ['Fundamentos para retomar', 42],
      ],
    ),
    bibliotecas: {
      basico: 'Padrões Invisíveis',
      intermediario: 'O Truque por Trás',
      avancado: 'Sem Saída Óbvia',
    },
    capa: capa(
      'Apostila do Visionário',
      'Matemática para pensar longe',
      '42 aulas para argumentar, provar e testar limites',
      [
        tres(desenhos.grafico, desenhos.triangulo, desenhos.numero),
        foto('debinha-visionario', 24, 140),
        foto('dede-visionario', 100, 144),
      ].join(''),
    ),
    palavras: palavrasDoAluno('visionario'),
    quem: 'dede-visionario',
  },
  realizador: {
    titulo: 'Matemática olímpica para retomar e avançar: apostila do Realizador',
    rodape: 'Apostila · Matemática · Realizador',
    pasta: pastaDa('realizador'),
    cor: GRAFITE,
    total: 68,
    modulos: modulos(
      [GRAFITE, MAR],
      [
        ['Retomada: contar, medir e localizar', 6],
        ['Organizar, ler dados e equilibrar', 10],
        ['Figuras, padrões e garantia', 14],
        ['Frações, medidas e contagem', 18],
        ['Lógica, porcentagem e proporção', 21],
        ['Por dentro dos números', 24],
        ['Equações, padrões e plano', 27],
        ['Geometria e espaço', 29],
        ['Contagem, chance e invariantes', 32],
        ['Álgebra e funções', 35],
        ['Semelhança, distâncias e contagem', 39],
        ['Provas, sequências e coordenadas', 43],
        ['Trigonometria, chance e argumento', 47],
        ['Códigos, escolhas e medidas do dia a dia', 52],
        ['Conjuntos e operações', 57],
        ['Dados, sinais, quadrados e procedimentos', 61],
        ['Para ir além', 68],
      ],
    ),
    bibliotecas: {
      basico: 'De Volta aos Números',
      intermediario: 'Pensar Diferente',
      avancado: 'Problemas de Respeito',
    },
    capa: capa(
      'Apostila do Realizador',
      'Matemática olímpica para retomar e avançar',
      '68 aulas, dos fundamentos às provas, com situações da vida adulta',
      [
        tres(desenhos.numero, desenhos.grafico, desenhos.arvore),
        foto('andre', 24, 146),
        foto('debora', 100, 142),
      ].join(''),
    ),
    palavras: palavrasDoAluno('realizador'),
    quem: 'debora',
  },
  explorador: {
    titulo: 'Detetives dos números e das formas: apostila do Explorador',
    rodape: 'Apostila · Matemática · Explorador',
    pasta: 'docs/aulas-interativas/explorador/matematica-olimpica/materiais',
    cor: AZUL,
    modulos: (
      [
        ['Contar e comparar', 1, 4],
        ['Medir e ler dados', 5, 8],
        ['Equilíbrio, caminhos e encaixes', 9, 12],
        ['Ter certeza', 13, 16],
        ['Semanas, blocos e retas', 17, 20],
        ['Contas e partes', 21, 24],
        ['Formas, espelhos e relógios', 25, 28],
        ['Medidas, chance e pistas', 29, 32],
      ] as [string, number, number][]
    ).map(([s, de, ate], i) => ({ t: s, de, ate, cor: [AZUL, VERDE, ROXO, MAR][i % 4]! })),
    total: 32,
    bibliotecas: {
      basico: 'A Floresta dos Números',
      intermediario: 'O Rio das Trocas',
      avancado: 'A Montanha dos Enigmas',
    },
    jogos: [
      'A loja de figurinhas',
      'O trem que se repete',
      'Gira, olha e reconhece',
      'Desenhe a história',
      'A fita e a régua',
      'Para onde o robô vai?',
      'Sem esquecer, sem repetir',
      'A tabela da turma',
      'A balança dos pesos escondidos',
      'Caminhos na cidade',
      'Cobrir sem buraco',
      'Padrões que crescem',
      'Tirar sem olhar',
      'O código dos símbolos',
      'As caixas da fábrica',
      'A unidade importa',
      'Semanas e relógios',
      'O maior número possível',
      'O depósito de blocos',
      'O pino na reta',
      'A máquina de trocar',
      'A horta em fileiras',
      'O lanche repartido',
      'Pizza em partes iguais',
      'O museu das formas',
      'O ateliê das figuras',
      'A sala dos espelhos',
      'A oficina de relógios',
      'A cozinha das medidas',
      'O saco das surpresas',
      'O jornal da turma',
      'O caso das pistas',
    ],
    capa: capa(
      'Apostila do Explorador',
      'Detetives dos números e das formas',
      '32 aulas para ler, desenhar e resolver',
      [
        quadro(22, 118, 46, 46, ferramentas.numero),
        quadro(82, 112, 46, 46, ferramentas.mapa),
        quadro(142, 118, 46, 46, ferramentas.formas),
        foto('dede-crianca', 26, 126),
        foto('debinha-crianca', 104, 122),
        foto('zappy', 84, 62, 88),
      ].join(''),
    ),
    palavras: palavrasDoAluno('explorador'),
    quem: 'zappy',
  },
  familia: {
    titulo: 'Como acompanhar a preparação matemática: apostila da família',
    rodape: 'Apostila da família · Matemática',
    pasta: 'docs/aulas-interativas/pais/apoiar-a-preparacao-matematica/materiais',
    cor: VERDE,
    modulos: [{ t: 'As aulas', de: 1, ate: 8, cor: VERDE }],
    diario: {
      lead: 'Anote o dia em que você fez cada aula e o que funcionou em casa. Uma frase basta.',
      coluna: 'O que funcionou em casa',
    },
    total: 8,
    capa: capa(
      'Apostila da família',
      'Como acompanhar a preparação matemática',
      '8 aulas, com casos para decidir e um quadro para usar em cada semana',
      [
        foto('julio', 34, 142),
        foto('helena', 92, 138),
        foto('dede-inventor', 8, 112),
        foto('debinha-crianca', 136, 98),
      ].join(''),
    ),
    palavras: palavrasDaFamilia,
    quem: 'helena',
  },
  professores: {
    titulo: 'Como ensinar matemática para olimpíadas: apostila de quem ensina',
    rodape: 'Apostila de quem ensina · Matemática',
    pasta: 'docs/aulas-interativas/professores/ensinar-matematica-olimpica/materiais',
    cor: ROXO,
    modulos: [{ t: 'As aulas', de: 1, ate: 10, cor: ROXO }],
    diario: {
      lead: 'Anote o dia em que você fez cada aula e o que vale repetir. Uma frase basta.',
      coluna: 'O que vale repetir',
    },
    total: 10,
    capa: capa(
      'Apostila de quem ensina',
      'Como ensinar matemática para olimpíadas',
      '10 aulas, com casos para decidir e um quadro para planejar a semana',
      [
        quadro(18, 120, 42, 42, ferramentas.numero),
        quadro(150, 120, 42, 42, ferramentas.formas),
        foto('julio', 58, 150),
      ].join(''),
    ),
    palavras: palavrasDeQuemEnsina,
    quem: 'julio',
  },
}
