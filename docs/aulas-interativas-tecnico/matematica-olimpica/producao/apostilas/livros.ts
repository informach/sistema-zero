/** As três apostilas: título, cores, módulos, capa e a página "Como usar esta apostila". */

import { aulas as e1 } from './aulas/explorador-1'
import { aulas as e2 } from './aulas/explorador-2'
import { aulas as e3 } from './aulas/explorador-3'
import { aulas as e4 } from './aulas/explorador-4'
import { aulas as familia } from './aulas/familia'
import { aulas as professores } from './aulas/professores'
import { type AulaDeAdulto, type AulaDoExplorador, type Modulo, PROTOTIPO, t } from './modelo'
import { circ, desenho, malha, type Pessoa, poli, ret, traco, txt } from './pecas'

export type Nome = 'explorador' | 'familia' | 'professores'
export type Livro = {
  titulo: string
  rodape: string
  pasta: string
  cor: [string, string]
  modulos: (Modulo & { cor: [string, string] })[]
  aulas: (AulaDoExplorador | AulaDeAdulto)[]
  jogos?: string[]
  /** Que aulas vão em cada página de respostas. */
  respostas?: [number, number][]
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

const foto = (quem: Pessoa, left: number, h: number, bottom = -3) =>
  `<img class="pessoa" src="${PROTOTIPO(quem)}" style="left:${left}mm;height:${h}mm;bottom:${bottom}mm" alt="">`
const quadro = (left: number, top: number, w: number, h: number, fig: string) =>
  `<div class="quadro" style="left:${left}mm;top:${top}mm;width:${w}mm;height:${h}mm">${fig}</div>`
const capa = (sobre: string, titulo: string, frase: string, resto: string) =>
  `<div class="ceu"></div><div class="ceu"></div><div class="texto"><small>${t(sobre)}</small><h1>${t(titulo)}</h1><p class="frase">${t(frase)}</p></div>${resto}`

const palavrasDoExplorador = (r: number) => ({
  lead: 'Cada aula do curso tem duas páginas aqui. Você lê, olha os desenhos e resolve.',
  passos: [
    [
      '1. Primeiro, a aula',
      'Assista ao vídeo e faça a atividade. Depois abra aqui a página com o mesmo número.',
    ],
    [
      '2. Leia com o desenho',
      'Os desenhos mostram os números do texto. Leia uma frase, olhe o desenho e siga.',
    ],
    [
      '3. Olho no engano',
      'Alguém se enganou! Antes de ler a explicação, tente achar o que aconteceu.',
    ],
    ['4. Sua vez', 'São três perguntas. Pode desenhar, riscar e contar nos dedos.'],
    ['5. Confira', `As respostas começam na página ${r}. Olhe só depois de tentar.`],
    ['Não imprimiu?', 'Tudo bem. Leia na tela, pense, diga a resposta em voz alta e confira.'],
  ] as [string, string][],
  fala: '**Travou?** Volte ao desenho da aula e leia de novo, bem devagar. Errar faz parte: quem acha onde se enganou aprende mais.',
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

export const livros: Record<Nome, Livro> = {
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
    aulas: [...e1, ...e2, ...e3, ...e4],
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
    respostas: [
      [1, 11],
      [12, 22],
      [23, 32],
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
    palavras: palavrasDoExplorador,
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
    aulas: familia,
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
    aulas: professores,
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
