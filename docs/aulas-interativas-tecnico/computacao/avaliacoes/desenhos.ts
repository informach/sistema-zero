/**
 * Os desenhos das provas de Computação, em 520 por 300: só formas simples e texto curto, com a
 * descrição que o Zappy lê. Nenhum desenho mostra a resposta.
 */
type Ponto = readonly [number, number]
type Cor = 'ink' | 'primary' | 'teal' | 'amber' | 'blue' | 'violet' | 'green' | 'red' | 'paper'
type Forma =
  | { shape: 'circle'; center: Ponto; radius: number; color: Cor; outline: boolean }
  | {
      shape: 'rect'
      origin: Ponto
      width: number
      height: number
      color: Cor
      outline: boolean
    }
  | { shape: 'polygon'; points: readonly Ponto[]; color: Cor; outline: boolean }
  | { shape: 'line'; points: readonly Ponto[]; color: Cor; dashed: boolean }
  | { shape: 'text'; origin: Ponto; text: string; size: number; color: Cor }
export type Desenho = Readonly<{
  kind: 'illustration'
  width: 520
  height: 300
  title: string
  description: string
  elements: readonly Forma[]
}>

const desenho = (
  title: string,
  description: string,
  ...elements: readonly (Forma | readonly Forma[])[]
): Desenho => ({
  kind: 'illustration',
  width: 520,
  height: 300,
  title,
  description,
  elements: elements.flat() as Forma[],
})

const caixa = (
  x: number,
  y: number,
  width: number,
  height: number,
  color: Cor = 'teal',
  outline = true,
): Forma => ({ shape: 'rect', origin: [x, y], width, height, color, outline })
const bola = (
  x: number,
  y: number,
  radius: number,
  color: Cor = 'blue',
  outline = true,
): Forma => ({
  shape: 'circle',
  center: [x, y],
  radius,
  color,
  outline,
})
const linha = (points: readonly Ponto[], color: Cor = 'ink', dashed = false): Forma => ({
  shape: 'line',
  points,
  color,
  dashed,
})
const forma = (points: readonly Ponto[], color: Cor, outline = false): Forma => ({
  shape: 'polygon',
  points,
  color,
  outline,
})
const texto = (x: number, y: number, text: string, size = 22, color: Cor = 'ink'): Forma => ({
  shape: 'text',
  origin: [Math.max(0, Math.round(x)), Math.round(y)],
  text,
  size,
  color,
})
/** O texto no meio de um ponto: a largura é estimada pelo tamanho da letra. */
const noMeio = (cx: number, cy: number, text: string, size = 22, color: Cor = 'ink') =>
  texto(cx - (text.length * size * 0.54) / 2, cy + size * 0.35, text, size, color)

const seta = (de: Ponto, ate: Ponto, color: Cor = 'ink'): Forma[] => {
  const angulo = Math.atan2(ate[1] - de[1], ate[0] - de[0])
  const ponta = (giro: number): Ponto => [
    Math.round(ate[0] - 13 * Math.cos(angulo + giro)),
    Math.round(ate[1] - 13 * Math.sin(angulo + giro)),
  ]
  return [linha([de, ate], color), forma([ate, ponta(0.45), ponta(-0.45)], color)]
}

const robo = (x: number, y: number): Forma[] => [
  linha([
    [x + 30, y],
    [x + 30, y - 14],
  ]),
  bola(x + 30, y - 18, 5, 'amber', false),
  caixa(x, y, 60, 46, 'blue', false),
  bola(x + 18, y + 20, 7, 'paper', false),
  bola(x + 42, y + 20, 7, 'paper', false),
  linha(
    [
      [x + 18, y + 36],
      [x + 42, y + 36],
    ],
    'paper',
  ),
  caixa(x + 6, y + 52, 48, 40, 'blue', false),
  bola(x + 16, y + 100, 8, 'ink', false),
  bola(x + 44, y + 100, 8, 'ink', false),
]

/** Um programa em linhas: o recuo mostra o que está dentro de quê. */
const programa = (y: number, linhas: readonly (readonly [number, string, Cor?])[]): Forma[] =>
  linhas.flatMap(([recuo, frase, cor = 'blue'], i) => [
    caixa(30 + recuo * 36, y + i * 50, 460 - recuo * 36, 42, cor),
    texto(46 + recuo * 36, y + 28 + i * 50, frase, 22),
  ])

/** As bolinhas com nome e as ligações, com o número de cada trecho quando houver. */
const ligacoes = (
  pontos: Readonly<Record<string, Ponto>>,
  trechos: readonly (readonly [string, string, string?])[],
): Forma[] => [
  ...trechos.flatMap(([a, b, numero]) => {
    const [x1, y1] = pontos[a] as Ponto
    const [x2, y2] = pontos[b] as Ponto
    const reta = linha([
      [x1, y1],
      [x2, y2],
    ])
    return numero
      ? [
          reta,
          bola((x1 + x2) / 2, (y1 + y2) / 2, 20, 'paper', false),
          noMeio((x1 + x2) / 2, (y1 + y2) / 2, numero, 24, 'red'),
        ]
      : [reta]
  }),
  ...Object.entries(pontos).flatMap(([nome, [x, y]]) => [
    bola(x, y, 28, 'blue', false),
    noMeio(x, y, nome, 28, 'paper'),
  ]),
]

const tabela = (
  x: number,
  y: number,
  larguras: readonly number[],
  altura: number,
  linhas: readonly (readonly string[])[],
): Forma[] =>
  linhas.flatMap((celulas, l) =>
    celulas.flatMap((celula, c) => {
      const inicio = x + larguras.slice(0, c).reduce((soma, n) => soma + n, 0)
      const largura = larguras[c] as number
      return [
        caixa(inicio, y + l * altura, largura, altura, l ? 'teal' : 'blue'),
        noMeio(inicio + largura / 2, y + (l + 0.5) * altura, celula, 22, l ? 'ink' : 'blue'),
      ]
    }),
  )

// ── Explorador ──
export const plantaDaEscola = desenho(
  'A planta da escola',
  'A entrada fica embaixo, à esquerda. Um corredor passa no meio. Em cima há três salas: o banheiro, a sala de arte e a sala de leitura.',
  caixa(20, 20, 480, 260, 'ink'),
  caixa(20, 20, 150, 110),
  noMeio(95, 75, 'Banheiro', 22),
  caixa(170, 20, 165, 110),
  noMeio(252, 75, 'Sala de arte', 22),
  caixa(335, 20, 165, 110, 'amber'),
  noMeio(417, 62, 'Sala de', 22),
  noMeio(417, 90, 'leitura', 22),
  noMeio(260, 160, 'Corredor', 22, 'teal'),
  caixa(170, 190, 330, 90),
  noMeio(335, 235, 'Pátio', 22),
  noMeio(95, 235, 'Entrada', 22, 'red'),
)
export const roboRepete = desenho(
  'O programa do robô',
  'O robô tem um bloco escrito: repetir 2 vezes. Dentro do bloco há dois passos: avance e vire.',
  robo(40, 90),
  caixa(150, 60, 340, 190, 'violet'),
  texto(170, 96, 'Repetir 2 vezes', 26, 'violet'),
  caixa(190, 116, 280, 50, 'teal'),
  texto(210, 149, 'avance', 24),
  caixa(190, 180, 280, 50, 'teal'),
  texto(210, 213, 'vire', 24),
)
const lapis = (x: number): Forma[] => [
  caixa(x, 60, 22, 90, 'amber', false),
  forma(
    [
      [x, 60],
      [x + 22, 60],
      [x + 11, 32],
    ],
    'ink',
  ),
]
const borracha = (x: number): Forma[] => [
  caixa(x, 200, 90, 46, 'red', false),
  caixa(x + 60, 200, 30, 46, 'blue', false),
]
export const mesaDaTurma = desenho(
  'A mesa',
  'Na mesa há 5 lápis em cima e 2 borrachas embaixo.',
  [60, 140, 220, 300, 380].flatMap(lapis),
  borracha(130),
  borracha(290),
  linha([
    [20, 275],
    [500, 275],
  ]),
)
export const roboEPorta = desenho(
  'O robô e a porta',
  'O robô está à esquerda e a porta, à direita. No meio, um ponto de interrogação: ninguém sabe quantos passos faltam.',
  robo(40, 110),
  linha(
    [
      [120, 210],
      [370, 210],
    ],
    'teal',
    true,
  ),
  noMeio(245, 165, '?', 60, 'amber'),
  caixa(390, 70, 90, 150, 'violet', false),
  bola(465, 150, 6, 'paper', false),
  linha([
    [20, 222],
    [500, 222],
  ]),
)
export const tabletAberto = desenho(
  'O tablet',
  'O tablet tem uma tela, um botão de ligar e uma caixinha de som. Na tela, está aberto um programa de pintar.',
  caixa(60, 40, 330, 210, 'ink', false),
  caixa(82, 60, 260, 170, 'paper', false),
  bola(366, 145, 11, 'red', false),
  linha(
    [
      [120, 262],
      [170, 262],
    ],
    'ink',
  ),
  linha(
    [
      [120, 270],
      [170, 270],
    ],
    'ink',
  ),
  noMeio(212, 88, 'Pintar', 24, 'violet'),
  bola(120, 130, 14, 'red', false),
  bola(120, 165, 14, 'amber', false),
  bola(120, 200, 14, 'green', false),
  linha(
    [
      [160, 190],
      [200, 130],
      [240, 180],
      [290, 125],
    ],
    'blue',
  ),
  texto(408, 100, 'tela', 22),
  linha(
    [
      [404, 94],
      [330, 100],
    ],
    'amber',
  ),
  texto(408, 152, 'botão', 22),
  linha([
    [404, 146],
    [380, 145],
  ]),
  texto(190, 284, 'caixinha de som', 22),
  linha([
    [184, 277],
    [174, 268],
  ]),
)
export const desenhoComEndereco = desenho(
  'O desenho para o mural',
  'Um desenho com uma casa, uma árvore e o sol. No canto de baixo está escrito: Rua das Flores, 12.',
  caixa(20, 15, 480, 270, 'ink'),
  bola(440, 65, 26, 'amber', false),
  caixa(120, 130, 120, 90, 'red', false),
  forma(
    [
      [105, 130],
      [255, 130],
      [180, 75],
    ],
    'violet',
  ),
  caixa(165, 165, 32, 55, 'paper', false),
  caixa(330, 160, 18, 60, 'amber', false),
  bola(339, 135, 36, 'green', false),
  linha([
    [40, 222],
    [480, 222],
  ]),
  texto(40, 262, 'Rua das Flores, 12', 24),
)

// ── Construtor ──
/** Um mapa de 4 por 4, com a linha 1 no alto, e a ficha do que está nele. */
const mapaComFicha = (
  title: string,
  coisa: string,
  ficha: readonly [nome: string, lugar: string, resto: string],
  [coluna, linhaDoMapa]: Ponto,
) =>
  desenho(
    title,
    'O mapa tem as colunas A, B, C e D e as linhas 1, 2, 3 e 4, com a linha 1 no alto. ' +
      coisa +
      ' está em ' +
      ficha[1] +
      '. A ficha diz: nome, ' +
      ficha[0] +
      '; lugar, ' +
      ficha[1] +
      '; ' +
      ficha[2].replace(':', ',') +
      '.',
    ['A', 'B', 'C', 'D'].map((letra, i) => noMeio(75 + i * 55, 28, letra, 24, 'blue')),
    ['1', '2', '3', '4'].map((numero, i) => noMeio(24, 75 + i * 55, numero, 24, 'blue')),
    [0, 1, 2, 3].flatMap((l) => [0, 1, 2, 3].map((c) => caixa(48 + c * 55, 48 + l * 55, 55, 55))),
    bola(75 + coluna * 55, 75 + linhaDoMapa * 55, 18, 'red', false),
    caixa(300, 70, 205, 160, 'violet'),
    texto(314, 104, 'Ficha', 22, 'violet'),
    texto(314, 142, 'nome: ' + ficha[0], 22),
    texto(314, 176, 'lugar: ' + ficha[1], 22),
    texto(314, 210, ficha[2], 22),
  )
export const mapaDaFeira = mapaComFicha(
  'O mapa e a ficha da banca',
  'A banca de frutas',
  ['Frutas', 'B3', 'aberta: sim'],
  [1, 2],
)
export const mapaDoZoologico = mapaComFicha(
  'O mapa e a ficha do macaco',
  'O macaco',
  ['Macaco', 'C2', 'filhotes: 2'],
  [2, 1],
)
export const voltasComSino = desenho(
  'O programa do robô',
  'Repetir 4 vezes. Dentro: repetir 3 vezes o pulo e, depois dos pulos, tocar o sino 1 vez.',
  programa(50, [
    [0, 'Repetir 4 vezes', 'violet'],
    [1, 'Repetir 3 vezes', 'blue'],
    [2, 'pular', 'teal'],
    [1, 'tocar o sino', 'amber'],
  ]),
)
export const pontesDoBairro = desenho(
  'As pontes',
  'Os lugares são A, B, C e D. Há pontes entre A e B, B e D, A e C, C e D. A ponte entre B e D está fechada.',
  ligacoes({ A: [70, 150], B: [260, 60], C: [260, 240], D: [450, 150] }, [
    ['A', 'B'],
    ['B', 'D'],
    ['A', 'C'],
    ['C', 'D'],
  ]),
  linha(
    [
      [338, 88],
      [372, 122],
    ],
    'red',
  ),
  linha(
    [
      [372, 88],
      [338, 122],
    ],
    'red',
  ),
  texto(384, 84, 'fechada', 22, 'red'),
)
const telaComSinais = (sinais: string) =>
  desenho(
    'A tela de 9 quadrados',
    'Uma tela vazia com 3 linhas de 3 quadrados, numerados de 1 a 9 da esquerda para a direita, de cima para baixo. Ao lado: 1 pinta e 0 deixa branco. Os sinais são ' +
      sinais.replaceAll(' ', ', ') +
      '.',
    [0, 1, 2].flatMap((l) =>
      [0, 1, 2].flatMap((c) => [
        caixa(40 + c * 75, 38 + l * 75, 75, 75),
        noMeio(77 + c * 75, 75 + l * 75, String(l * 3 + c + 1), 22, 'teal'),
      ]),
    ),
    texto(300, 80, '1 pinta', 24),
    texto(300, 114, '0 deixa branco', 24),
    texto(300, 176, 'Sinais:', 24, 'blue'),
    texto(300, 212, sinais, 28, 'blue'),
  )
export const telaDeNoveQuadrados = telaComSinais('010 111 010')
export const telaDoX = telaComSinais('101 010 101')
export const caixasDoRobo = desenho(
  'O programa do robô',
  'Para cada caixa da fila: se pesa mais de 5 quilos, vai para o carrinho; senão, vai para a prateleira.',
  programa(28, [
    [0, 'para cada caixa da fila', 'violet'],
    [1, 'se pesa mais de 5 kg', 'amber'],
    [2, 'vai para o carrinho', 'teal'],
    [1, 'senão', 'amber'],
    [2, 'vai para a prateleira', 'teal'],
  ]),
)
/** Quatro jeitos de guardar informação, cada um com o nome embaixo. */
export const jeitosDeGuardar = desenho(
  'Quatro jeitos de guardar',
  'Ficha: um campo para cada dado. Lista: um item depois do outro. Grade: linhas e colunas. Rede: pontos ligados por linhas.',
  caixa(20, 30, 110, 180, 'violet'),
  [0, 1, 2].flatMap((i) => [
    caixa(32, 48 + i * 52, 86, 40, 'violet'),
    linha(
      [
        [42, 68 + i * 52],
        [106, 68 + i * 52],
      ],
      'violet',
    ),
  ]),
  noMeio(75, 248, 'Ficha', 24),
  [0, 1, 2].flatMap((i) => [
    caixa(155, 30 + i * 66, 90, 44, 'teal'),
    noMeio(200, 52 + i * 66, String(i + 1), 24, 'teal'),
  ]),
  seta([200, 76], [200, 94]),
  seta([200, 142], [200, 160]),
  noMeio(200, 248, 'Lista', 24),
  [0, 1, 2, 3].flatMap((l) =>
    [0, 1, 2].map((c) => caixa(270 + c * 36, 40 + l * 40, 36, 40, 'blue')),
  ),
  noMeio(324, 248, 'Grade', 24),
  [
    [430, 60, 490, 90],
    [430, 60, 420, 150],
    [490, 90, 480, 190],
    [420, 150, 480, 190],
  ].map(([a, b, c, d]) =>
    linha([
      [a as number, b as number],
      [c as number, d as number],
    ]),
  ),
  (
    [
      [430, 60],
      [490, 90],
      [420, 150],
      [480, 190],
    ] as const
  ).map(([x, y]) => bola(x, y, 15, 'amber', false)),
  noMeio(455, 248, 'Rede', 24),
)
/** O que acontece, em ordem, e um lugar vazio para a peça que faz cada parte. */
const partesDaMaquina = (title: string, partes: readonly [string, string, string]) =>
  desenho(
    title,
    'São três partes, nesta ordem: ' +
      partes.join('; ') +
      '. Embaixo de cada uma há um ponto de interrogação: falta dizer que peça faz aquela parte.',
    partes.flatMap((parte, i) => {
      const [antes, depois] = parte.split(' / ') as [string, string]
      return [
        caixa(14 + i * 172, 50, 148, 90, 'blue'),
        noMeio(88 + i * 172, 80, antes, 22),
        noMeio(88 + i * 172, 110, depois, 22),
        caixa(38 + i * 172, 170, 100, 80, 'amber'),
        noMeio(88 + i * 172, 210, '?', 44, 'amber'),
      ]
    }),
    seta([164, 95], [184, 95]),
    seta([336, 95], [356, 95]),
  )
export const vozNoComputador = partesDaMaquina('A voz no computador', [
  'a voz / entra',
  'a voz / muda',
  'a voz / sai',
])
export const fotoNoComputador = partesDaMaquina('A foto no computador', [
  'a imagem / entra',
  'a foto / fica cinza',
  'a foto / aparece',
])
export const semSistema = desenho(
  'O computador sem o sistema',
  'Três andares. Em cima, o jogo. No meio, o sistema operacional, com a palavra estragado. Embaixo, as peças: tela, teclado e disco, com a palavra boas.',
  caixa(90, 24, 340, 64, 'violet'),
  noMeio(260, 56, 'Jogo', 26, 'violet'),
  caixa(90, 116, 340, 64, 'red'),
  noMeio(260, 138, 'Sistema operacional', 24, 'red'),
  noMeio(260, 164, 'estragado', 20, 'red'),
  caixa(90, 208, 340, 64, 'teal'),
  noMeio(260, 230, 'Tela, teclado e disco', 24, 'teal'),
  noMeio(260, 256, 'boas', 20, 'teal'),
)
export const tarefasDoTeatro = desenho(
  'As tarefas do teatro',
  'Uma tabela com as tarefas e o tempo. Pintar o cenário: 2 dias. Fazer os bonecos: 3 dias. Ensaiar com tudo pronto: 1 dia.',
  tabela(40, 40, [320, 120], 54, [
    ['Tarefa', 'Tempo'],
    ['Pintar o cenário', '2 dias'],
    ['Fazer os bonecos', '3 dias'],
    ['Ensaiar', '1 dia'],
  ]),
)
export const tarefasDoJornal = desenho(
  'As tarefas do jornal',
  'Uma tabela com as tarefas e o tempo. Escrever os textos: 3 dias. Fazer os desenhos: 4 dias. Montar o jornal com tudo pronto: 1 dia.',
  tabela(40, 40, [320, 120], 54, [
    ['Tarefa', 'Tempo'],
    ['Escrever os textos', '3 dias'],
    ['Fazer os desenhos', '4 dias'],
    ['Montar o jornal', '1 dia'],
  ]),
)
export const doisCombinados = desenho(
  'Dois combinados',
  'Dedé envia os sinais 1, 0, 1. No celular dele, 1 acende e 0 apaga. No celular de Debinha é o contrário: 1 apaga e 0 acende. Na tela dela há três luzes ainda sem cor.',
  caixa(20, 40, 180, 200, 'blue'),
  noMeio(110, 70, 'Dedé', 26, 'blue'),
  noMeio(110, 120, '1 acende', 24),
  noMeio(110, 154, '0 apaga', 24),
  caixa(320, 40, 180, 200, 'violet'),
  noMeio(410, 70, 'Debinha', 26, 'violet'),
  noMeio(410, 120, '1 apaga', 24),
  noMeio(410, 154, '0 acende', 24),
  [0, 1, 2].map((i) => bola(365 + i * 45, 205, 16, 'ink')),
  noMeio(260, 96, '1 0 1', 28, 'amber'),
  seta([210, 130], [310, 130]),
)
export const voltasComPalmas = desenho(
  'O programa da dança',
  'Repetir 3 vezes. Dentro: repetir 5 vezes a palma e, depois das palmas, girar 1 vez.',
  programa(50, [
    [0, 'Repetir 3 vezes', 'violet'],
    [1, 'Repetir 5 vezes', 'blue'],
    [2, 'bater palma', 'teal'],
    [1, 'girar', 'amber'],
  ]),
)
export const trilhasDoParque = desenho(
  'As trilhas do parque',
  'Os lugares são A, B, C, D e E. Há trilhas entre A e B, B e C, C e E, A e D, D e E. A trilha entre C e E está fechada.',
  ligacoes({ A: [60, 150], B: [180, 60], C: [330, 60], D: [255, 245], E: [460, 150] }, [
    ['A', 'B'],
    ['B', 'C'],
    ['C', 'E'],
    ['A', 'D'],
    ['D', 'E'],
  ]),
  linha(
    [
      [380, 90],
      [410, 120],
    ],
    'red',
  ),
  linha(
    [
      [410, 90],
      [380, 120],
    ],
    'red',
  ),
  texto(420, 90, 'fechada', 22, 'red'),
)
export const fichasDoRobo = desenho(
  'O programa das luzes',
  'Para cada ficha da lista: se o número é menor que 10, acende a luz verde; senão, acende a luz azul.',
  programa(28, [
    [0, 'para cada ficha da lista', 'violet'],
    [1, 'se o número é menor que 10', 'amber'],
    [2, 'acende a luz verde', 'teal'],
    [1, 'senão', 'amber'],
    [2, 'acende a luz azul', 'teal'],
  ]),
)
export const duasTabelas = desenho(
  'Duas tabelas de letras',
  'Na tabela de Dedé, A é 1, B é 2 e C é 3. Na tabela de Debinha, A é 3, B é 2 e C é 1. Dedé enviou os números 3, 1, 2, 1.',
  noMeio(120, 34, 'Dedé', 24, 'blue'),
  tabela(40, 54, [80, 80], 46, [
    ['letra', 'nº'],
    ['A', '1'],
    ['B', '2'],
    ['C', '3'],
  ]),
  noMeio(400, 34, 'Debinha', 24, 'violet'),
  tabela(320, 54, [80, 80], 46, [
    ['letra', 'nº'],
    ['A', '3'],
    ['B', '2'],
    ['C', '1'],
  ]),
  seta([210, 146], [310, 146]),
  noMeio(260, 272, 'Enviado: 3 1 2 1', 26, 'amber'),
)

// ── Inventor ──
export const contaPontos = desenho(
  'O programa',
  'Conta começa em 0. Para cada ponto da lista 2, 7, 4, 9: se o ponto for maior que 5, soma 1 na conta. No fim, mostra a conta.',
  programa(28, [
    [0, 'conta começa em 0', 'violet'],
    [0, 'para cada ponto de 2, 7, 4, 9', 'blue'],
    [1, 'se o ponto for maior que 5', 'amber'],
    [2, 'conta aumenta 1', 'teal'],
    [0, 'mostrar conta', 'violet'],
  ]),
)
export const mostraAteCinco = desenho(
  'O programa',
  'Número começa em 1. Repetir enquanto o número for menor que 5. Dentro da repetição: mostrar o número e somar 1 no número.',
  programa(50, [
    [0, 'número começa em 1', 'violet'],
    [0, 'repetir enquanto número menor que 5', 'blue'],
    [1, 'mostrar número', 'teal'],
    [1, 'número aumenta 1', 'teal'],
  ]),
)
export const mapaDeLigacoes = desenho(
  'O mapa de ligações',
  'Os pontos são A, B, C, D e E. Há ligações entre A e B, B e C, A e D, D e E, E e C.',
  ligacoes({ D: [70, 220], A: [130, 70], B: [390, 70], E: [260, 240], C: [450, 220] }, [
    ['A', 'B'],
    ['B', 'C'],
    ['A', 'D'],
    ['D', 'E'],
    ['E', 'C'],
  ]),
)
export const pacotesDaFoto = desenho(
  'Os pacotes que chegaram',
  'A foto foi dividida em 5 pacotes. Chegaram, nesta ordem, os pacotes 4, 1, 5 e 2.',
  texto(40, 60, 'Foto em 5 pacotes. Chegaram:', 24),
  ['4', '1', '5', '2'].flatMap((n, i) => [
    caixa(50 + i * 110, 100, 84, 84, 'blue', false),
    noMeio(92 + i * 110, 142, n, 40, 'paper'),
  ]),
  seta([50, 230], [460, 230], 'teal'),
  texto(50, 266, 'primeiro', 20, 'teal'),
  texto(395, 266, 'último', 20, 'teal'),
)

export const doisPisos = desenho(
  'Os dois pisos',
  'À esquerda, um piso com 3 fileiras de 4 peças. À direita, um piso com 5 fileiras de 6 peças.',
  [0, 1, 2].flatMap((l) => [0, 1, 2, 3].map((c) => caixa(40 + c * 34, 90 + l * 34, 34, 34))),
  [0, 1, 2, 3, 4].flatMap((l) =>
    [0, 1, 2, 3, 4, 5].map((c) => caixa(280 + c * 34, 56 + l * 34, 34, 34, 'blue')),
  ),
  noMeio(108, 260, '3 fileiras de 4', 22, 'teal'),
  noMeio(382, 260, '5 fileiras de 6', 22, 'blue'),
)
export const fichaDoJogador = desenho(
  'A ficha do jogador',
  'Código, 0042. Pontos, 120. Vidas, 3. Passou de fase, sim.',
  tabela(60, 30, [230, 170], 48, [
    ['dado', 'valor'],
    ['código', '0042'],
    ['pontos', '120'],
    ['vidas', '3'],
    ['passou de fase', 'sim'],
  ]),
)
export const duasCopias = desenho(
  'As duas cópias de mapa.txt',
  'Cópia do tablet: alterada em 8 de maio, com 2 KB. Cópia da nuvem: alterada em 3 de maio, com 5 KB.',
  noMeio(260, 50, 'mapa.txt', 28, 'violet'),
  tabela(30, 90, [150, 170, 140], 54, [
    ['onde está', 'alterado em', 'tamanho'],
    ['tablet', '8 de maio', '2 KB'],
    ['nuvem', '3 de maio', '5 KB'],
  ]),
)
export const fichasDeLivros = desenho(
  'A lista de fichas',
  'Posição 1: código L07, O Mapa, estante 2. Posição 2: código L19, O Mapa, estante 5. Posição 3: código L12, Marés, estante 4.',
  tabela(20, 50, [110, 110, 140, 120], 50, [
    ['posição', 'código', 'título', 'estante'],
    ['1', 'L07', 'O Mapa', '2'],
    ['2', 'L19', 'O Mapa', '5'],
    ['3', 'L12', 'Marés', '4'],
  ]),
)
export const redeDaCasa = desenho(
  'A rede da casa',
  'Dentro da casa, o tablet e o computador se ligam ao roteador. O roteador se liga ao provedor, e o provedor se liga aos sites.',
  caixa(4, 30, 300, 232, 'violet'),
  texto(16, 60, 'Casa', 22, 'violet'),
  linha([
    [150, 110],
    [180, 150],
  ]),
  linha([
    [150, 210],
    [180, 170],
  ]),
  linha([
    [296, 160],
    [318, 160],
  ]),
  linha([
    [434, 160],
    [452, 160],
  ]),
  caixa(12, 82, 138, 56, 'blue', false),
  noMeio(81, 110, 'Tablet', 20, 'paper'),
  caixa(12, 182, 138, 56, 'blue', false),
  noMeio(76, 210, 'Computador', 20, 'paper'),
  caixa(180, 132, 116, 56, 'teal', false),
  noMeio(238, 160, 'Roteador', 20, 'paper'),
  caixa(318, 132, 116, 56, 'amber', false),
  noMeio(376, 160, 'Provedor', 20, 'paper'),
  caixa(452, 132, 66, 56, 'ink', false),
  noMeio(485, 160, 'Sites', 20, 'paper'),
)
/** Várias máquinas com trabalhos iguais e, no fim, um trabalho de uma máquina só. */
const maquinasJuntas = (
  title: string,
  description: string,
  nomes: readonly string[],
  cada: readonly [quantos: number, tempo: string],
  fim: readonly [nome: string, tempo: string],
) => {
  const alto = 200 / nomes.length
  const largura = 210 / cada[0]
  return desenho(
    title,
    description,
    nomes.flatMap((nome, m) => [
      noMeio(66, 50 + (m + 0.5) * alto, nome, 20, 'blue'),
      ...Array.from({ length: cada[0] }, (_, i) => [
        caixa(136 + i * largura, 54 + m * alto, largura - 4, alto - 8, 'blue'),
        noMeio(134 + (i + 0.5) * largura, 50 + (m + 0.5) * alto, cada[1], 20),
      ]).flat(),
    ]),
    seta([352, 150], [378, 150]),
    caixa(384, 100, 124, 100, 'violet'),
    noMeio(446, 132, fim[0], 20, 'violet'),
    noMeio(446, 168, fim[1], 20),
  )
}
export const duasMaquinas = maquinasJuntas(
  'As duas máquinas',
  'A máquina A faz 4 fotos e a máquina B faz 4 fotos, ao mesmo tempo. Cada foto leva 3 segundos. Depois, uma máquina junta as fotos em 2 segundos.',
  ['Máquina A', 'Máquina B'],
  [4, '3 s'],
  ['juntar', '2 s'],
)
/** Uma coluna por semana, com o valor em cima. */
const semanas = (
  title: string,
  description: string,
  valores: readonly number[],
  porUnidade: number,
  color: Cor,
) =>
  desenho(
    title,
    description,
    noMeio(260, 24, title, 22, color),
    valores.flatMap((valor, i) => [
      caixa(45 + i * 118, 250 - valor * porUnidade, 76, valor * porUnidade, color, false),
      noMeio(83 + i * 118, 232 - valor * porUnidade, String(valor), 24),
      noMeio(83 + i * 118, 270, 'semana ' + (i + 1), 20),
    ]),
    linha([
      [20, 250],
      [500, 250],
    ]),
  )
export const chuvaDeQuatroSemanas = semanas(
  'Chuva, em milímetros',
  'Semana 1, 10 milímetros. Semana 2, 30 milímetros. Semana 3, 12 milímetros. Semana 4, 20 milímetros.',
  [10, 30, 12, 20],
  5.5,
  'blue',
)

// A segunda prova do Inventor.
export const contaTemperaturas = desenho(
  'O programa',
  'Conta começa em 0. Para cada temperatura da lista 18, 25, 21, 31, 22: se a temperatura for menor que 24, soma 1 na conta. No fim, mostra a conta.',
  programa(28, [
    [0, 'conta começa em 0', 'violet'],
    [0, 'para cada uma de 18, 25, 21, 31, 22', 'blue'],
    [1, 'se for menor que 24', 'amber'],
    [2, 'conta aumenta 1', 'teal'],
    [0, 'mostrar conta', 'violet'],
  ]),
)
export const contagemDoFoguete = desenho(
  'O programa',
  'Número começa em 10. Repetir enquanto o número for maior que 1. Dentro da repetição: mostrar o número e tirar 1 do número.',
  programa(50, [
    [0, 'número começa em 10', 'violet'],
    [0, 'repetir enquanto número maior que 1', 'blue'],
    [1, 'mostrar número', 'teal'],
    [1, 'número diminui 1', 'teal'],
  ]),
)
export const mapaDeCinco = desenho(
  'O mapa de ligações',
  'Os pontos são A, B, C, D e E. Há ligações entre A e B, B e C, C e D, D e E, E e A, B e E.',
  ligacoes({ A: [70, 150], B: [220, 60], C: [440, 70], D: [440, 235], E: [220, 240] }, [
    ['A', 'B'],
    ['B', 'C'],
    ['C', 'D'],
    ['D', 'E'],
    ['E', 'A'],
    ['B', 'E'],
  ]),
)
export const pacotesDoAudio = desenho(
  'Os pacotes que chegaram',
  'O áudio foi dividido em 6 pacotes. Chegaram, nesta ordem, os pacotes 2, 6, 1, 3, 3 e 5.',
  texto(24, 60, 'Áudio em 6 pacotes. Chegaram:', 24),
  ['2', '6', '1', '3', '3', '5'].flatMap((n, i) => [
    caixa(24 + i * 80, 104, 70, 76, 'blue', false),
    noMeio(59 + i * 80, 142, n, 38, 'paper'),
  ]),
  seta([30, 230], [480, 230], 'teal'),
  texto(30, 266, 'primeiro', 20, 'teal'),
  texto(415, 266, 'último', 20, 'teal'),
)
export const duasEscadas = desenho(
  'As duas escadas',
  'À esquerda, uma escada de 5 degraus. À direita, uma escada de 8 degraus.',
  [0, 1, 2, 3, 4].map((i) => caixa(40 + i * 32, 206 - i * 22, 32, 22 + i * 22, 'teal')),
  [0, 1, 2, 3, 4, 5, 6, 7].map((i) => caixa(260 + i * 28, 206 - i * 22, 28, 22 + i * 22, 'blue')),
  noMeio(120, 260, '5 degraus', 22, 'teal'),
  noMeio(372, 260, '8 degraus', 22, 'blue'),
)
export const versoesDaMusica = desenho(
  'As versões da música',
  'Versão 1: alterada em 10 de junho, com 40 MB. Versão 2: alterada em 14 de junho, com 42 MB.',
  tabela(30, 70, [140, 180, 140], 54, [
    ['versão', 'alterada em', 'tamanho'],
    ['1', '10 de junho', '40 MB'],
    ['2', '14 de junho', '42 MB'],
  ]),
)
export const fichasDoCampeonato = desenho(
  'As fichas do campeonato',
  'Código C2, Debinha, 14 pontos. Código C5, Dedé, 0 pontos. Código C7, Zappy, 9 pontos.',
  tabela(40, 50, [130, 180, 130], 50, [
    ['código', 'nome', 'pontos'],
    ['C2', 'Debinha', '14'],
    ['C5', 'Dedé', '0'],
    ['C7', 'Zappy', '9'],
  ]),
)
export const tresMaquinas = maquinasJuntas(
  'As três máquinas',
  'As máquinas A, B e C corrigem 3 provas cada uma, ao mesmo tempo. Cada prova leva 2 minutos. Depois, uma máquina soma as notas em 1 minuto.',
  ['Máquina A', 'Máquina B', 'Máquina C'],
  [3, '2 min'],
  ['somar', '1 min'],
)
export const alturasDaPlanta = semanas(
  'Altura da planta, em centímetros',
  'Semana 1, 4 centímetros. Semana 2, 7 centímetros. Semana 3, 9 centímetros. Semana 4, 15 centímetros.',
  [4, 7, 9, 15],
  12,
  'green',
)

// ── Arquiteto ──
export const escadaDeSomas = desenho(
  'A função soma',
  'soma de 0 vale 0. Para os outros números, soma de n vale n mais soma de n menos 1.',
  caixa(40, 50, 440, 80, 'violet'),
  texto(64, 100, 'soma(0) = 0', 28),
  caixa(40, 160, 440, 80, 'blue'),
  texto(64, 210, 'soma(n) = n + soma(n − 1)', 28),
)
export const quinzeCodigos = desenho(
  'Os 15 códigos em ordem',
  'Quinze caixas em ordem, do menor código para o maior. A do meio está marcada: é a primeira que o programa abre.',
  Array.from({ length: 15 }, (_, i) =>
    caixa(20 + i * 32, 110, 32, 60, i === 7 ? 'amber' : 'teal', i !== 7),
  ),
  texto(20, 86, 'menor', 22),
  texto(434, 86, 'maior', 22),
  seta([260, 230], [260, 178], 'amber'),
  noMeio(260, 252, 'primeira que abre', 22),
)
export const portaoComTempo = desenho(
  'Os estados do portão',
  'Dois estados: fechado e aberto. No fechado, o botão leva para aberto e começa a contar 10 segundos. No aberto, o botão recomeça a contagem. No fim dos 10 segundos, o portão volta para fechado.',
  caixa(30, 110, 140, 70, 'ink'),
  noMeio(100, 145, 'fechado', 26),
  caixa(350, 110, 140, 70, 'green'),
  noMeio(420, 145, 'aberto', 26),
  seta([176, 128], [344, 128], 'blue'),
  noMeio(260, 108, 'botão', 22, 'blue'),
  seta([344, 164], [176, 164], 'red'),
  noMeio(260, 192, 'fim dos 10 s', 22, 'red'),
  linha(
    [
      [390, 110],
      [390, 66],
      [450, 66],
    ],
    'blue',
  ),
  seta([450, 66], [450, 106], 'blue'),
  texto(236, 46, 'botão: recomeça a contagem', 18, 'blue'),
)
export const redeComTempos = desenho(
  'A rede e os tempos',
  'O tempo de cada trecho, em milissegundos: de A até B, 4; de B até D, 5; de A até C, 2; de C até D, 9.',
  ligacoes({ A: [70, 150], B: [260, 60], C: [260, 240], D: [450, 150] }, [
    ['A', 'B', '4'],
    ['B', 'D', '5'],
    ['A', 'C', '2'],
    ['C', 'D', '9'],
  ]),
)
/** O que entrou e o que saiu em cada teste de um programa. */
const testes = (
  title: string,
  description: string,
  linhas: readonly (readonly [string, string])[],
) => desenho(title, description, tabela(90, 26, [170, 170], 48, [['entrou', 'saiu'], ...linhas]))
/** Um recado cifrado, com o número de cada pacote em cima das letras, na ordem de chegada. */
const recadoCifrado = (chave: number, pacotes: readonly (readonly [string, string])[]) =>
  desenho(
    'O recado que chegou',
    'Chave ' +
      chave +
      '. Chegaram, nesta ordem: ' +
      pacotes.map(([n, letras]) => 'pacote ' + n + ', com ' + [...letras].join(' ')).join('; ') +
      '.',
    noMeio(260, 34, 'Chave ' + chave, 26, 'violet'),
    pacotes.flatMap(([n, letras], i) => [
      caixa(40 + i * 154, 64, 132, 134, 'blue'),
      noMeio(106 + i * 154, 94, 'pacote ' + n, 22, 'blue'),
      noMeio(106 + i * 154, 150, letras, 46),
    ]),
    seta([50, 232], [460, 232], 'teal'),
    texto(50, 268, 'primeiro', 20, 'teal'),
    texto(395, 268, 'último', 20, 'teal'),
  )
export const doisComputadores = maquinasJuntas(
  'Os dois computadores',
  'Cada computador soma metade da planilha, ao mesmo tempo. Depois, juntar os resultados leva 1 minuto.',
  ['PC 1', 'PC 2'],
  [1, 'soma metade'],
  ['juntar', '1 min'],
)
export const contaCalor = desenho(
  'O programa',
  'CONTA começa em 0. Repita para cada medida. Dentro da repetição: se passou de 30, some 1 em CONTA; mostre CONTA.',
  programa(50, [
    [0, 'CONTA começa em 0', 'violet'],
    [0, 'Repita para cada medida:', 'blue'],
    [1, 'Se passou de 30, some 1 em CONTA', 'amber'],
    [1, 'Mostre CONTA', 'violet'],
  ]),
)
export const testesDaIdade = testes(
  'Os testes do programa',
  'Entrou 12, saiu sim. Entrou 15, saiu sim. Entrou 16, saiu não. Entrou 40, saiu não.',
  [
    ['12', 'sim'],
    ['15', 'sim'],
    ['16', 'não'],
    ['40', 'não'],
  ],
)
export const lugaresDasSalas = desenho(
  'As salas da mostra',
  'Sala azul, 30 lugares. Sala verde, 20 lugares.',
  tabela(90, 60, [170, 170], 56, [
    ['sala', 'lugares'],
    ['azul', '30'],
    ['verde', '20'],
  ]),
)
export const recadoComChaveDois = recadoCifrado(2, [
  ['2', 'EQ'],
  ['1', 'GU'],
  ['3', 'NC'],
])
export const arquivosDaEquipe = desenho(
  'Os arquivos da equipe',
  'Arquivo A: Helena, dia 8, 14 MB, ou 9 MB compactado sem perda. Arquivo B: Júlio, dia 9, 8 MB, ou 6 MB compactado. Arquivo C: Helena, dia 3, 6 MB, ou 4 MB compactado.',
  tabela(2, 50, [98, 98, 58, 114, 148], 52, [
    ['arquivo', 'quem', 'dia', 'tamanho', 'compactado'],
    ['A', 'Helena', '8', '14 MB', '9 MB'],
    ['B', 'Júlio', '9', '8 MB', '6 MB'],
    ['C', 'Helena', '3', '6 MB', '4 MB'],
  ]),
)
export const modelosDeTablet = desenho(
  'Os modelos de tablet',
  'Modelo A: dura 2 anos e gasta 40 kg de material. Modelo B: dura 3 anos e gasta 55 kg. Modelo C: dura 6 anos e gasta 90 kg.',
  tabela(50, 36, [130, 130, 160], 50, [
    ['modelo', 'dura', 'material'],
    ['A', '2 anos', '40 kg'],
    ['B', '3 anos', '55 kg'],
    ['C', '6 anos', '90 kg'],
  ]),
)
export const alagamentos = desenho(
  'Chuva e avisos de alagamento',
  'Janeiro: 200 milímetros de chuva e 12 avisos. Fevereiro: 210 milímetros e 11 avisos. Março, com os bueiros limpos: 205 milímetros e 3 avisos.',
  tabela(50, 40, [150, 140, 130], 52, [
    ['mês', 'chuva', 'avisos'],
    ['janeiro', '200 mm', '12'],
    ['fevereiro', '210 mm', '11'],
    ['março', '205 mm', '3'],
  ]),
)
export const termoDoJogo = desenho(
  'O termo de uso do jogo',
  'Parte 1: guardamos seu apelido e seus pontos enquanto a conta existir. Parte 2: guardamos sua localização, mesmo com o jogo fechado, e passamos a outras empresas. Parte 3: usamos seu e-mail só para recuperar a conta.',
  (
    [
      ['Guardamos seu apelido e seus pontos', 'enquanto a conta existir.'],
      ['Guardamos sua localização com o jogo', 'fechado e passamos a outras empresas.'],
      ['Usamos seu e-mail só para recuperar', 'a conta.'],
    ] as const
  ).flatMap(([um, dois], i) => [
    caixa(14, 14 + i * 92, 492, 82, 'blue'),
    bola(46, 55 + i * 92, 19, 'violet', false),
    noMeio(46, 55 + i * 92, String(i + 1), 24, 'paper'),
    texto(78, 48 + i * 92, um, 21),
    texto(78, 78 + i * 92, dois, 21),
  ]),
)

// A segunda prova do Arquiteto.
export const escadaDeDobras = desenho(
  'A função dobra',
  'dobra de 0 vale 1. Para os outros números, dobra de n vale 2 vezes dobra de n menos 1.',
  caixa(40, 50, 440, 80, 'violet'),
  texto(64, 100, 'dobra(0) = 1', 28),
  caixa(40, 160, 440, 80, 'blue'),
  texto(64, 210, 'dobra(n) = 2 × dobra(n − 1)', 28),
)
export const reservasDaOficina = desenho(
  'A lista de reservas',
  'Primeira ficha: código K12, Debinha. Segunda: código K15, Dedé. Terceira: código K31, Debinha.',
  tabela(90, 40, [150, 190], 54, [
    ['código', 'nome'],
    ['K12', 'Debinha'],
    ['K15', 'Dedé'],
    ['K31', 'Debinha'],
  ]),
)
export const catraca = desenho(
  'Os estados da catraca',
  'Dois estados: travada e livre. Na travada, o cartão leva para livre, e empurrar não muda nada. Na livre, empurrar deixa passar uma pessoa e leva para travada, e o cartão não muda nada.',
  caixa(30, 110, 140, 70, 'ink'),
  noMeio(100, 145, 'travada', 26),
  caixa(350, 110, 140, 70, 'green'),
  noMeio(420, 145, 'livre', 26),
  seta([176, 128], [344, 128], 'blue'),
  noMeio(260, 108, 'cartão', 22, 'blue'),
  seta([344, 164], [176, 164], 'red'),
  noMeio(260, 192, 'empurrar:', 22, 'red'),
  noMeio(260, 218, 'passa uma', 22, 'red'),
  noMeio(100, 78, 'empurrar:', 20, 'red'),
  noMeio(100, 212, 'nada muda', 20, 'red'),
  noMeio(420, 78, 'cartão:', 20, 'blue'),
  noMeio(420, 212, 'nada muda', 20, 'blue'),
)
export const tresConversores = maquinasJuntas(
  'Os três computadores',
  'Três computadores convertem 3 vídeos cada um, ao mesmo tempo. Cada vídeo leva 2 minutos. Depois, os três gravam no mesmo disco, um de cada vez, 1 minuto cada um.',
  ['PC 1', 'PC 2', 'PC 3'],
  [3, '2 min'],
  ['gravar', '1 min cada'],
)
export const redeComDesvio = desenho(
  'A rede e os tempos',
  'O tempo de cada trecho, em milissegundos: de A até B, 3; de B até D, 6; de A até C, 4; de C até D, 4; de B até C, 2.',
  ligacoes({ A: [70, 150], B: [260, 50], C: [260, 250], D: [450, 150] }, [
    ['A', 'B', '3'],
    ['B', 'D', '6'],
    ['A', 'C', '4'],
    ['C', 'D', '4'],
    ['B', 'C', '2'],
  ]),
)
export const licencaDaMusica = desenho(
  'A licença da música',
  'A licença diz três coisas: pode usar em trabalhos da escola; escreva o nome da autora; não pode vender.',
  caixa(40, 40, 440, 220, 'violet'),
  noMeio(260, 78, 'Licença da música', 26, 'violet'),
  texto(66, 130, 'Pode usar em trabalhos da escola.', 24),
  texto(66, 178, 'Escreva o nome da autora.', 24),
  texto(66, 226, 'Não pode vender.', 24),
)
export const contaMalas = desenho(
  'O programa',
  'PESADAS começa em 0. Repita para cada mala. Dentro da repetição: se passa de 23, avise; some 1 em PESADAS. No fim, mostre PESADAS.',
  programa(28, [
    [0, 'PESADAS começa em 0', 'violet'],
    [0, 'Repita para cada mala:', 'blue'],
    [1, 'Se passa de 23, avise', 'amber'],
    [1, 'Some 1 em PESADAS', 'teal'],
    [0, 'Mostre PESADAS', 'violet'],
  ]),
)
export const testesDaPalavra = testes(
  'Os testes do outro programa',
  'Entrou mar, saiu 3. Entrou praia, saiu 5. Entrou sol, saiu 3. Entrou ilha, saiu 4.',
  [
    ['mar', '3'],
    ['praia', '5'],
    ['sol', '3'],
    ['ilha', '4'],
  ],
)
export const precosComDesconto = desenho(
  'As três telas',
  'Livro: 40 reais, com 10% de desconto. Jogo: 50 reais, com 20%. Lanche: 20 reais, com 5%.',
  tabela(50, 40, [130, 140, 150], 52, [
    ['tela', 'preço', 'desconto'],
    ['livro', 'R$ 40', '10%'],
    ['jogo', 'R$ 50', '20%'],
    ['lanche', 'R$ 20', '5%'],
  ]),
)
export const trechosAteAEscola = desenho(
  'Os trechos até a escola',
  'Trecho 1: 120 centímetros de largura e nenhum degrau. Trecho 2: 150 centímetros e 3 degraus. Trecho 3: 80 centímetros e nenhum degrau.',
  tabela(50, 40, [130, 140, 150], 52, [
    ['trecho', 'largura', 'degraus'],
    ['1', '120 cm', '0'],
    ['2', '150 cm', '3'],
    ['3', '80 cm', '0'],
  ]),
)
export const recadoComChaveTres = recadoCifrado(3, [
  ['3', 'PD'],
  ['1', 'FL'],
  ['2', 'QH'],
])
export const versoesDoCenario = desenho(
  'As versões do cenário',
  'Versão 1, de Helena: fez o céu. Versão 2, de Júlio: fez a casa. Versão 3, de Dedé: apagou o céu sem querer.',
  tabela(20, 40, [110, 120, 250], 52, [
    ['versão', 'quem', 'o que mudou'],
    ['1', 'Helena', 'fez o céu'],
    ['2', 'Júlio', 'fez a casa'],
    ['3', 'Dedé', 'apagou o céu'],
  ]),
)
export const horasDosCasos = desenho(
  'Atropelamentos perto da escola',
  'Às 7 horas, 6 casos. Às 12 horas, 5 casos. Às 18 horas, 1 caso.',
  tabela(90, 40, [170, 170], 54, [
    ['hora', 'casos'],
    ['7h', '6'],
    ['12h', '5'],
    ['18h', '1'],
  ]),
)
export const corridasDaSemana = desenho(
  'Três corridas da mesma pessoa',
  'Segunda, às 6 horas, saindo da Rua das Flores. Quarta, às 6 horas, da Rua das Flores. Sexta, às 6 horas, da Rua das Flores.',
  tabela(20, 40, [120, 110, 250], 54, [
    ['dia', 'hora', 'saiu de'],
    ['segunda', '6h', 'Rua das Flores'],
    ['quarta', '6h', 'Rua das Flores'],
    ['sexta', '6h', 'Rua das Flores'],
  ]),
)

// ── Visionário ──
export const filaPorTurno = desenho(
  'A fila por turno',
  'Tabela com o turno e quantas pessoas chegam. Turno 1: chegam 5. Turno 2: chegam 2. No começo há 3 pessoas na fila, e a equipe atende até 4 por turno.',
  texto(40, 50, 'Fila no começo: 3 pessoas', 24),
  texto(40, 84, 'Atende até 4 por turno', 24),
  tabela(40, 112, [180, 220], 52, [
    ['Turno', 'Chegam'],
    ['1', '5'],
    ['2', '2'],
  ]),
)
export const graficoCortado = desenho(
  'O gráfico da postagem',
  'Um gráfico com duas barras. A escala da esquerda vai de 97 até 100. A primeira barra marca 98 e a segunda, 99. A segunda barra parece ter o dobro da altura da primeira. Embaixo está escrito: fonte não informada.',
  linha([
    [90, 30],
    [90, 230],
    [470, 230],
  ]),
  ['97', '98', '99', '100'].flatMap((n, i) => [
    texto(n === '100' ? 40 : 52, 238 - i * 60, n, 22),
    linha(
      [
        [90, 230 - i * 60],
        [470, 230 - i * 60],
      ],
      'teal',
      true,
    ),
  ]),
  caixa(150, 170, 90, 60, 'blue', false),
  caixa(310, 110, 90, 120, 'red', false),
  noMeio(195, 254, 'mês 1', 22),
  noMeio(355, 254, 'mês 2', 22),
  texto(150, 288, 'Fonte: não informada', 20, 'red'),
)
export const esperaNoPosto = desenho(
  'A espera no posto de saúde',
  'Senha 1, manhã, 4 minutos. Senha 2, manhã, 6 minutos. Senha 3, tarde, 20 minutos. Senha 4, manhã, sem registro. Senha 5, manhã, 8 minutos.',
  tabela(40, 18, [110, 140, 190], 44, [
    ['senha', 'turno', 'espera'],
    ['1', 'manhã', '4 min'],
    ['2', 'manhã', '6 min'],
    ['3', 'tarde', '20 min'],
    ['4', 'manhã', 'sem registro'],
    ['5', 'manhã', '8 min'],
  ]),
)
export const geradorDeFormularios = desenho(
  'O gerador de formulários',
  'A ficha diz: idade mínima, 12 anos. O gerador lê a ficha e escreve 30 formulários.',
  noMeio(90, 78, 'Ficha', 24, 'blue'),
  caixa(16, 100, 148, 100, 'blue'),
  noMeio(90, 134, 'idade mínima', 20),
  noMeio(90, 168, '12 anos', 22),
  seta([172, 150], [206, 150]),
  caixa(214, 116, 112, 68, 'violet', false),
  noMeio(270, 150, 'Gerador', 22, 'paper'),
  seta([334, 150], [368, 150]),
  [0, 1, 2].map((i) => caixa(380 + i * 12, 96 + i * 12, 100, 84, 'teal')),
  noMeio(454, 158, '30', 28),
  noMeio(430, 232, 'formulários', 22),
)
export const leiturasDaEstufa = desenho(
  'O ventilador da estufa',
  'O ventilador começa desligado. Ele liga acima de 28 graus e desliga abaixo de 24. Minuto 1: 26 graus. Minuto 2: 29 graus. Minuto 3: 26 graus. Minuto 4: 23 graus.',
  texto(30, 42, 'Começa desligado', 22),
  texto(30, 76, 'Liga: acima de 28 graus', 22),
  texto(30, 110, 'Desliga: abaixo de 24 graus', 22),
  tabela(20, 150, [120, 90, 90, 90, 90], 56, [
    ['minuto', '1', '2', '3', '4'],
    ['graus', '26', '29', '26', '23'],
  ]),
)
export const tarefasDaPagina = desenho(
  'As tarefas da página',
  'Medir leva 2 dias. Fazer o gráfico leva 1 dia e precisa das medidas. Revisar leva 1 dia e precisa do gráfico. Publicar leva 1 dia e precisa da revisão.',
  tabela(20, 24, [170, 100, 210], 50, [
    ['tarefa', 'dias', 'precisa de'],
    ['medir', '2', 'nada'],
    ['gráfico', '1', 'medidas'],
    ['revisar', '1', 'gráfico'],
    ['publicar', '1', 'revisão'],
  ]),
)
export const gastoDaSala = desenho(
  'O gasto de energia de uma sala',
  'Com as lâmpadas antigas, em 7 dias: 42 quilowatts-hora. Com as lâmpadas novas, em 7 dias: 28 quilowatts-hora. É a medida de uma sala. O quilowatt-hora é a medida da conta de luz.',
  texto(30, 50, 'Medida de uma sala', 24),
  tabela(30, 80, [180, 100, 170], 56, [
    ['lâmpadas', 'dias', 'gasto'],
    ['antigas', '7', '42 kWh'],
    ['novas', '7', '28 kWh'],
  ]),
  texto(30, 284, 'kWh é a medida da conta de luz', 20),
)
export const noitesDeDede = desenho(
  'As noites de Dedé',
  'Segunda: largou o celular às 21 horas e acordou às 6 e meia. Terça: às 23 horas e às 6 e meia. Quarta: às 21 e meia e às 6 e meia. Quinta: às 23 e meia e às 6 e meia.',
  tabela(10, 24, [130, 230, 140], 50, [
    ['noite', 'largou o celular', 'acordou'],
    ['segunda', '21h', '6h30'],
    ['terça', '23h', '6h30'],
    ['quarta', '21h30', '6h30'],
    ['quinta', '23h30', '6h30'],
  ]),
)
export const temposDaLista = desenho(
  'Os tempos da lista',
  'Pôr a lista em ordem, uma vez só: 40 segundos. Cada busca na lista em ordem: 4 segundos. Cada busca na lista sem ordem: 12 segundos.',
  tabela(10, 40, [370, 130], 54, [
    ['tarefa', 'tempo'],
    ['pôr em ordem (uma vez só)', '40 s'],
    ['cada busca, em ordem', '4 s'],
    ['cada busca, sem ordem', '12 s'],
  ]),
)
export const doisFormularios = desenho(
  'O teste dos dois formulários',
  'Formulário A: 40 segundos para terminar, e 3 de 10 pessoas desistiram. Formulário B: 55 segundos para terminar, e 1 de 10 pessoas desistiu.',
  tabela(10, 56, [280, 110, 110], 56, [
    ['formulário', 'A', 'B'],
    ['tempo de quem terminou', '40 s', '55 s'],
    ['quantos desistiram', '3 de 10', '1 de 10'],
  ]),
)
export const caminhoDosPedidos = desenho(
  'O caminho dos pedidos',
  'Chegam 120 pedidos por segundo. Primeiro passam pelo roteador, que aguenta 200 por segundo. Depois pelo servidor, que aguenta 80. Por último, pelo banco de dados, que aguenta 100.',
  texto(20, 48, 'Chegam 120 pedidos por segundo', 24),
  [
    ['roteador', '200'],
    ['servidor', '80'],
    ['banco', '100'],
  ].flatMap(([nome = '', quantos = ''], i) => [
    caixa(16 + i * 174, 100, 140, 110, 'blue'),
    noMeio(86 + i * 174, 134, nome, 24),
    noMeio(86 + i * 174, 178, quantos, 30, 'blue'),
    ...(i < 2 ? seta([160 + i * 174, 155], [186 + i * 174, 155]) : []),
  ]),
  texto(20, 256, 'O número diz quantos pedidos por', 20),
  texto(20, 282, 'segundo cada parte aguenta', 20),
)
export const vozPorGrupo = desenho(
  'O teste por grupo',
  'Adultos: 200 falas testadas e 190 certas. Adolescentes: 40 falas testadas e 32 certas.',
  tabela(20, 60, [200, 140, 140], 56, [
    ['grupo', 'falas', 'certas'],
    ['adultos', '200', '190'],
    ['adolescentes', '40', '32'],
  ]),
)
export const caixaDagua = desenho(
  'A água da caixa',
  'No começo há 100 litros. Entram 30 litros na 1ª hora, 30 na 2ª, 0 na 3ª e 0 na 4ª. Saem 45 litros em cada hora.',
  texto(20, 46, 'Começo: 100 litros', 24),
  texto(20, 84, 'Saem: 45 litros por hora', 24),
  tabela(20, 124, [120, 90, 90, 90, 90], 56, [
    ['hora', '1ª', '2ª', '3ª', '4ª'],
    ['entram', '30', '30', '0', '0'],
  ]),
)
export const partesDoVideo = desenho(
  'O que cada parte permite',
  'A foto pode ser usada com crédito e sem venda. A voz de Dedé pode ser usada só na escola.',
  tabela(10, 60, [180, 320], 58, [
    ['parte', 'pode usar'],
    ['foto', 'com crédito, sem venda'],
    ['voz de Dedé', 'só na escola'],
  ]),
)
export const chuvaNosBairros = desenho(
  'A chuva em dois bairros',
  'Segunda: Norte 12, Sul 20. Terça: Norte sem medida, Sul 30. Quarta: Norte 18, Sul 22. Quinta: Norte 6, Sul 12. Tudo em milímetros.',
  tabela(30, 24, [140, 190, 120], 50, [
    ['dia', 'Norte', 'Sul'],
    ['segunda', '12', '20'],
    ['terça', 'sem medida', '30'],
    ['quarta', '18', '22'],
    ['quinta', '6', '12'],
  ]),
)
export const programaDoPortao = desenho(
  'O programa do portão',
  'Quando alguém passar o cartão: se o cartão está na lista, abra o portão. Senão, acenda a luz vermelha.',
  programa(26, [
    [0, 'Quando alguém passar o cartão', 'violet'],
    [1, 'Se o cartão está na lista', 'amber'],
    [2, 'Abra o portão'],
    [1, 'Senão', 'amber'],
    [2, 'Acenda a luz vermelha'],
  ]),
)
export const geradorDeTela = desenho(
  'O gerador de tela',
  'Leia a lista. Apague a tela. Para cada campo da lista: escreva uma linha com o nome do campo.',
  programa(50, [
    [0, 'Leia a LISTA'],
    [0, 'Apague a tela'],
    [0, 'Para cada CAMPO da LISTA', 'violet'],
    [1, 'Escreva uma linha com o CAMPO'],
  ]),
)
export const roboDaDistancia = desenho(
  'O programa do robô',
  'Repita sempre: leia a distância. Se a distância for menor que 20, pare. Senão, ande.',
  programa(26, [
    [0, 'Repita sempre', 'violet'],
    [1, 'Leia DISTÂNCIA'],
    [1, 'Se DISTÂNCIA for menor que 20', 'amber'],
    [2, 'Pare'],
    [1, 'Senão, ande', 'amber'],
  ]),
)

// ── Realizador ──
export const chegadasNoEvento = desenho(
  'As chegadas em um dia de evento',
  'Tabela com a hora e quantas pessoas chegaram. Às 9 horas, 10 pessoas. Às 10 horas, 85. Às 11 horas, 25. A previsão era de 40 por hora.',
  texto(60, 44, 'Previsão: 40 pessoas por hora', 24),
  tabela(60, 66, [160, 240], 52, [
    ['Hora', 'Chegaram'],
    ['9h', '10'],
    ['10h', '85'],
    ['11h', '25'],
  ]),
)
export const duasRotinas = desenho(
  'As duas rotinas',
  'Rotina A: para cada ficha, comparar com todas as outras. Rotina B: ler a lista inteira duas vezes.',
  texto(30, 48, 'Rotina A', 24, 'violet'),
  programa(62, [
    [0, 'para cada ficha', 'violet'],
    [1, 'comparar com todas as outras', 'violet'],
  ]),
  texto(30, 206, 'Rotina B', 24, 'blue'),
  programa(220, [[0, 'ler a lista inteira 2 vezes', 'blue']]),
)
export const tresAgendas = desenho(
  'O teste dos três sistemas',
  'Sistema X: 2 minutos, 4 erros, funciona com leitor de tela. Sistema Y: 1 minuto, 1 erro, não funciona com leitor de tela. Sistema Z: 3 minutos, 2 erros, funciona com leitor de tela.',
  tabela(10, 40, [110, 110, 90, 190], 54, [
    ['sistema', 'tempo', 'erros', 'leitor de tela'],
    ['X', '2 min', '4', 'funciona'],
    ['Y', '1 min', '1', 'não funciona'],
    ['Z', '3 min', '2', 'funciona'],
  ]),
)
export const redeDaClinica = desenho(
  'A rede da clínica',
  'O computador da recepção e o computador do consultório estão ligados ao roteador. O roteador está ligado ao servidor 1 e ao servidor 2.',
  linha([
    [160, 85],
    [205, 150],
  ]),
  linha([
    [160, 215],
    [205, 150],
  ]),
  linha([
    [325, 150],
    [370, 85],
  ]),
  linha([
    [325, 150],
    [370, 215],
  ]),
  caixa(16, 55, 144, 60, 'teal'),
  noMeio(88, 85, 'recepção', 22),
  caixa(16, 185, 144, 60, 'teal'),
  noMeio(88, 215, 'consultório', 22),
  caixa(205, 120, 120, 60, 'violet'),
  noMeio(270, 150, 'roteador', 22),
  caixa(370, 55, 136, 60, 'blue'),
  noMeio(438, 85, 'servidor 1', 22),
  caixa(370, 185, 136, 60, 'blue'),
  noMeio(438, 215, 'servidor 2', 22),
)
export const pedidosDeConserto = desenho(
  'Os pedidos de conserto',
  'Apartamento 12, água. Apartamento 15, luz. Apartamento 12, água. Apartamento 31, água. Apartamento 15, água. Apartamento 20, luz. Apartamento 12, luz.',
  tabela(90, 14, [180, 160], 34, [
    ['apartamento', 'problema'],
    ['12', 'água'],
    ['15', 'luz'],
    ['12', 'água'],
    ['31', 'água'],
    ['15', 'água'],
    ['20', 'luz'],
    ['12', 'luz'],
  ]),
)
export const pecasProntas = desenho(
  'As quatro peças',
  'Peça A: recebe um arquivo e entrega uma lista. Peça B: recebe uma lista e entrega um total. Peça C: recebe um texto e entrega o aviso enviado. Peça D: recebe um total e entrega um texto.',
  tabela(30, 24, [100, 160, 200], 50, [
    ['peça', 'recebe', 'entrega'],
    ['A', 'arquivo', 'lista'],
    ['B', 'lista', 'total'],
    ['C', 'texto', 'aviso enviado'],
    ['D', 'total', 'texto'],
  ]),
)
export const entraESai = desenho(
  'O que entra e o que sai',
  'Programa 1: entram as vendas do mês e sai um gráfico. Programa 2: entra a tabela de preços e sai um programa que calcula o frete. Programa 3: entra um programa e sai uma lista de erros. Programa 4: entra uma foto e sai uma foto menor.',
  tabela(6, 24, [40, 210, 258], 50, [
    ['nº', 'entra', 'sai'],
    ['1', 'vendas do mês', 'gráfico'],
    ['2', 'tabela de preços', 'programa do frete'],
    ['3', 'programa', 'lista de erros'],
    ['4', 'foto', 'foto menor'],
  ]),
)
export const embalarPecas = desenho(
  'O programa das peças',
  'Leia PEÇAS. Repita até PEÇAS valer 0: embale 3 peças e tire 3 de PEÇAS. Mostre a palavra fim.',
  programa(26, [
    [0, 'Leia PEÇAS'],
    [0, 'Repita até PEÇAS valer 0', 'violet'],
    [1, 'Embale 3 peças'],
    [1, 'Tire 3 de PEÇAS'],
    [0, 'Mostre “fim”'],
  ]),
)
export const esteiraDoDeposito = desenho(
  'O programa da esteira',
  'Leia o PESO e se a caixa é FRÁGIL. Se o PESO passar de 10 quilos, mande para a esquerda. Senão, se for FRÁGIL, mande para a direita. Senão, siga em frente.',
  programa(50, [
    [0, 'Leia PESO e FRÁGIL'],
    [0, 'Se PESO passar de 10: esquerda', 'amber'],
    [0, 'Senão, se for FRÁGIL: direita', 'amber'],
    [0, 'Senão: em frente', 'amber'],
  ]),
)
export const tarefasDoSite = desenho(
  'As tarefas do site',
  'Textos: 4 dias, não precisam de nada. Fotos: 2 dias, não precisam de nada. Montar: 3 dias, precisa dos textos e das fotos. Revisar: 1 dia, precisa do site montado.',
  tabela(20, 24, [140, 90, 250], 50, [
    ['tarefa', 'dias', 'precisa de'],
    ['textos', '4', 'nada'],
    ['fotos', '2', 'nada'],
    ['montar', '3', 'textos e fotos'],
    ['revisar', '1', 'site montado'],
  ]),
)
export const testeDaAgenda = desenho(
  'O teste no posto',
  'Espera ao telefone: 40 minutos. Espera pela internet: 15 minutos. Pessoas no teste: 60. Pediram ajuda: 9.',
  tabela(30, 40, [320, 130], 54, [
    ['teste', 'resultado'],
    ['espera ao telefone', '40 min'],
    ['espera pela internet', '15 min'],
    ['pediram ajuda', '9 de 60'],
  ]),
)
export const avisoDoCondominio = desenho(
  'O aviso do condomínio',
  'A imagem do aviso diz: vai faltar água na quinta, dia 9. Guarde um pouco. Não há hora nem o nome de quem informou.',
  caixa(40, 40, 440, 200, 'blue'),
  noMeio(282, 90, 'Vai faltar água', 34, 'blue'),
  noMeio(280, 145, 'na quinta, dia 9', 28),
  noMeio(263, 200, 'Guarde um pouco!', 24),
)
export const tempoDaMarcenaria = desenho(
  'O tempo por móvel',
  'Cortar: antes, 3 horas; depois, 20 minutos. Desenhar: antes, nada; depois, 1 hora. Conferir: antes, 10 minutos; depois, 20 minutos.',
  tabela(35, 40, [170, 140, 140], 54, [
    ['tarefa', 'antes', 'depois'],
    ['desenhar', 'nada', '1 h'],
    ['cortar', '3 h', '20 min'],
    ['conferir', '10 min', '20 min'],
  ]),
)
export const paradasDeHelena = desenho(
  'Os quatro dias de Helena',
  'Dia 1: 12 paradas, cansaço 8. Dia 2: 11 paradas, cansaço 8. Dia 3: 3 paradas, cansaço 4. Dia 4: 2 paradas, cansaço 3.',
  tabela(35, 24, [110, 160, 180], 50, [
    ['dia', 'paradas', 'cansaço'],
    ['1', '12', '8'],
    ['2', '11', '8'],
    ['3', '3', '4'],
    ['4', '2', '3'],
  ]),
)
export const mensagensDaEquipe = desenho(
  'As mensagens da semana',
  'Conversa e piadas: 90 mensagens. Avisos de trabalho: 12. Urgências: 3.',
  tabela(40, 40, [280, 150], 54, [
    ['tipo', 'mensagens'],
    ['conversa e piadas', '90'],
    ['avisos de trabalho', '12'],
    ['urgências', '3'],
  ]),
)
export const programaDoEstacionamento = desenho(
  'O programa do estacionamento',
  'HORAS vale só as horas completas. Se HORAS for 1 ou menos, cobre 10 reais. Senão, cobre 10 reais mais 4 para cada hora depois da primeira.',
  programa(50, [
    [0, 'HORAS vale só as horas completas'],
    [0, 'Se HORAS for 1 ou menos', 'amber'],
    [1, 'Cobre 10'],
    [0, 'Senão: 10 + 4 × (HORAS − 1)', 'amber'],
  ]),
)
export const testeDoLeitor = desenho(
  'O teste do leitor de etiquetas',
  'Sem luva: 90 leituras e 9 erros. Com luva: 16 leituras e 4 erros.',
  tabela(50, 60, [140, 150, 130], 56, [
    ['grupo', 'leituras', 'erros'],
    ['sem luva', '90', '9'],
    ['com luva', '16', '4'],
  ]),
)
export const cadastrosDaManha = desenho(
  'Os cadastros da manhã',
  'Das 8 às 9 horas: 5 cadastros. Das 9 às 10 horas: 12. Das 10 às 11 horas: 9. Das 11 horas às 11 e 50: 7.',
  tabela(50, 24, [250, 170], 50, [
    ['período', 'cadastros'],
    ['8h às 9h', '5'],
    ['9h às 10h', '12'],
    ['10h às 11h', '9'],
    ['11h às 11h50', '7'],
  ]),
)
export const entradasDaConta = desenho(
  'As entradas na conta',
  'Computador, em Recife, às 9 horas. Celular, em Recife, ao meio-dia. Computador, em Curitiba, ao meio-dia e 5.',
  tabela(20, 44, [190, 150, 140], 54, [
    ['aparelho', 'cidade', 'hora'],
    ['computador', 'Recife', '9h'],
    ['celular', 'Recife', '12h'],
    ['computador', 'Curitiba', '12h05'],
  ]),
)
export const programaDaDivida = desenho(
  'O programa da dívida',
  'DÍVIDA vale 1.000. Repita 2 vezes: some 10 por cento à DÍVIDA e tire 300 da DÍVIDA. Mostre a DÍVIDA.',
  programa(26, [
    [0, 'DÍVIDA vale 1.000'],
    [0, 'Repita 2 vezes', 'violet'],
    [1, 'Some 10% à DÍVIDA'],
    [1, 'Tire 300 da DÍVIDA'],
    [0, 'Mostre DÍVIDA'],
  ]),
)
export const resumoDoContrato = desenho(
  'O resumo e o contrato',
  'Resumo da IA: para sair antes, a multa é de 2 aluguéis. Contrato, cláusula 8: para sair antes, a multa é de 3 aluguéis.',
  texto(30, 44, 'Resumo da IA', 24, 'violet'),
  caixa(30, 58, 460, 66, 'violet'),
  texto(50, 99, 'Sair antes: multa de 2 aluguéis', 24),
  texto(30, 176, 'Contrato, cláusula 8', 24, 'blue'),
  caixa(30, 190, 460, 66, 'blue'),
  texto(50, 231, 'Sair antes: multa de 3 aluguéis', 24),
)
export const comprasDaPapelaria = desenho(
  'As compras da papelaria',
  'Cliente 12, maio. Cliente 15, maio. Cliente 12, maio. Cliente 31, maio. Cliente 15, maio. Cliente 20, junho. Cliente 12, junho.',
  tabela(110, 14, [150, 150], 34, [
    ['cliente', 'mês'],
    ['12', 'maio'],
    ['15', 'maio'],
    ['12', 'maio'],
    ['31', 'maio'],
    ['15', 'maio'],
    ['20', 'junho'],
    ['12', 'junho'],
  ]),
)
export const programaDoRecibo = desenho(
  'O programa do recibo',
  'Leia CLIENTE e VALOR. Escreva: Loja Centro. Escreva CLIENTE e VALOR. Imprima.',
  programa(50, [
    [0, 'Leia CLIENTE e VALOR'],
    [0, 'Escreva “Loja Centro”'],
    [0, 'Escreva CLIENTE e VALOR'],
    [0, 'Imprima'],
  ]),
)
export const moldeDoDesconto = desenho(
  'O molde do desconto',
  'Leia PREÇO. Se PREÇO for MÍNIMO ou mais, tire TAXA por cento de PREÇO. Mostre PREÇO.',
  programa(50, [
    [0, 'Leia PREÇO'],
    [0, 'Se PREÇO for MÍNIMO ou mais', 'amber'],
    [1, 'Tire TAXA% de PREÇO'],
    [0, 'Mostre PREÇO'],
  ]),
)
export const tempoDasOrdens = desenho(
  'O tempo do programa',
  'Com 8 pedidos: 1 minuto. Com 9: 9 minutos. Com 10: 90 minutos. Com 11: a pergunta.',
  tabela(70, 24, [180, 200], 50, [
    ['pedidos', 'tempo'],
    ['8', '1 min'],
    ['9', '9 min'],
    ['10', '90 min'],
    ['11', '?'],
  ]),
)
export const roboDeLimpeza = desenho(
  'O programa do robô de limpeza',
  'Repita sempre: leia a DISTÂNCIA até a parede. Se DISTÂNCIA for 30 ou menos, pare. Senão, ande 40 centímetros.',
  programa(26, [
    [0, 'Repita sempre', 'violet'],
    [1, 'Leia DISTÂNCIA'],
    [1, 'Se DISTÂNCIA for 30 ou menos', 'amber'],
    [2, 'Pare'],
    [1, 'Senão, ande 40 centímetros', 'amber'],
  ]),
)
export const tempoDaEquipe = desenho(
  'O tempo da equipe',
  'Helena faz os textos e tem 1 dia livre. O monitor faz a montagem e tem 4 dias livres. Júlio fazia as fotos e saiu do projeto.',
  tabela(20, 44, [150, 160, 170], 54, [
    ['pessoa', 'tarefa', 'dias livres'],
    ['Helena', 'textos', '1'],
    ['monitor', 'montagem', '4'],
    ['Júlio', 'fotos', 'saiu'],
  ]),
)
export const partesDoSite = desenho(
  'As partes do site',
  'Textos: 2 dias. Montagem do site: 3 dias. Loja dentro do site: 3 dias.',
  tabela(60, 44, [270, 130], 54, [
    ['parte', 'dias'],
    ['textos', '2'],
    ['montagem do site', '3'],
    ['loja dentro do site', '3'],
  ]),
)
export const cartazDaFeira = desenho(
  'O cartaz e o aviso',
  'Cartaz na rua: feira do bairro, dia 12, às 9 horas. Aviso da prefeitura, de hoje: a feira passou para o dia 14, na mesma hora.',
  texto(30, 44, 'Cartaz na rua', 24, 'violet'),
  caixa(30, 58, 460, 66, 'violet'),
  texto(50, 99, 'Feira do bairro: dia 12, às 9h', 24),
  texto(30, 176, 'Prefeitura, hoje', 24, 'blue'),
  caixa(30, 190, 460, 66, 'blue'),
  texto(50, 231, 'Feira: agora dia 14, mesma hora', 24),
)
export const diaDeConserto = desenho(
  'Um dia de conserto',
  'Consertar: 4 horas. Ir de um cliente a outro: 1 hora e meia. Procurar peças: 40 minutos. Anotar: 20 minutos.',
  tabela(40, 24, [310, 130], 50, [
    ['tarefa', 'tempo'],
    ['consertar', '4 h'],
    ['ir de um cliente a outro', '1h30'],
    ['procurar peças', '40 min'],
    ['anotar', '20 min'],
  ]),
)
export const grupoDeVendas = desenho(
  'O grupo antes e depois',
  'Antes da mediação: 120 anúncios e 9 golpes. Depois: 80 anúncios e 1 golpe.',
  tabela(40, 60, [160, 140, 140], 56, [
    ['um mês', 'antes', 'depois'],
    ['anúncios', '120', '80'],
    ['golpes', '9', '1'],
  ]),
)
