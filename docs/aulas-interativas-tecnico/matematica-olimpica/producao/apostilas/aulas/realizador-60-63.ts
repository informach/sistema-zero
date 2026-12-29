import type { AulaDoAluno } from '../modelo'
import {
  type Cor,
  caminho,
  circ,
  desenho,
  linhas,
  malha,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, plano, quadro, solucao } from '../pecas-avancadas'

const divisoria = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

const MAGICO = [
  [2, 7, 6],
  [9, 5, 1],
  [4, 3, 8],
]
/** Grade 3 por 3 com números; casa vazia quando o valor é nulo. `cor` pinta por linha. */
const grade = (
  x: number,
  y: number,
  l: number,
  casas: (number | null)[][],
  cor: (linha: number) => Cor = () => 'papel',
  t = l * 0.48,
) =>
  casas
    .flatMap((fila, i) =>
      fila.map(
        (n, c) =>
          ret(x + c * l, y + i * l, l, l, { c: n === null ? 'papel' : cor(i), b: 'noite', e: 2 }) +
          (n === null ? '' : txt(x + (c + 0.5) * l, y + (i + 0.5) * l + t * 0.36, n, { t })),
      ),
    )
    .join('')
const mais = (k: number) => MAGICO.map((f) => f.map((n) => n + k))
const FILAS: Cor[] = ['azulClaro', 'amareloClaro', 'verdeClaro']

/** Saco de cimento e balde, com a letra do preço. */
const saco = (x: number, y: number, apagado = false) =>
  caminho(
    `M${x - 25} ${y - 24} Q${x} ${y - 32} ${x + 25} ${y - 24} L${x + 28} ${y + 24} Q${x} ${y + 30} ${x - 28} ${y + 24} Z`,
    {
      c: apagado ? 'fundo' : 'madeiraClara',
      b: apagado ? 'cinza' : 'noite',
      e: 2,
      tracejado: apagado,
    },
  ) + txt(x, y + 8, 's', { t: 22, c: apagado ? 'cinza' : 'noite' })
const balde = (x: number, y: number, apagado = false) =>
  caminho(`M${x - 24} ${y - 14} Q${x} ${y - 46} ${x + 24} ${y - 14}`, { b: 'cinza', e: 2.4 }) +
  caminho(`M${x - 26} ${y - 16} H${x + 26} L${x + 19} ${y + 26} H${x - 19} Z`, {
    c: apagado ? 'fundo' : 'azulClaro',
    b: apagado ? 'cinza' : 'noite',
    e: 2,
    tracejado: apagado,
  }) +
  txt(x, y + 13, 'b', { t: 22, c: apagado ? 'cinza' : 'noite' })

const precos = plano(44, 16, 4, [0, 0], [45, 42], { passo: 5, rotulos: 10 })

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Somar linhas, colunas e diagonais sem tentar às cegas',
    assunto: 'Quadrado mágico',
    ideia:
      'Se todas as linhas de uma grade somam igual, dá para achar essa soma antes de pôr qualquer número: some todos e **divida pelo número de linhas**.',
    partes: [
      {
        t: 'A grade da prova de raciocínio',
        antes: [
          'Num concurso, a grade 3 × 3 leva os números de 1 a 9, uma vez cada. Linhas, colunas e diagonais têm de somar igual. **Quanto soma cada linha?**',
        ],
        fig: desenho(
          640,
          186,
          'Os números de 1 a 9 ligados em pares que somam 10, com o 5 sozinho. Ao lado, a grade completa, com 15 em cada linha e em cada coluna',
          ...[0, 1, 2, 3].map((i) =>
            caminho(
              `M${26 + i * 36} ${106} Q${26 + 4 * 36} ${106 - 180 + i * 42} ${26 + (8 - i) * 36} ${106}`,
              { b: ['azul', 'coral', 'verde', 'roxo'][i]!, e: 2.6 },
            ),
          ),
          ...Array.from(
            { length: 9 },
            (_, i) =>
              circ(26 + i * 36, 122, 15, { c: i === 4 ? 'amarelo' : 'papel', b: 'noite', e: 2 }) +
              txt(26 + i * 36, 128.5, i + 1, { t: 18 }),
          ),
          txt(170, 172, '4 pares de 10, mais o 5: 45', { t: 18 }),
          grade(392, 10, 46, MAGICO, (i) => FILAS[i]!),
          ...[0, 1, 2].map((i) => txt(542, 40 + i * 46, '= 15', { t: 19, a: 'start', c: 'verde' })),
          ...[0, 1, 2].map((i) => txt(415 + i * 46, 172, '15', { t: 19, c: 'verde' })),
        ),
        depois: [
          'As três linhas usam os nove números uma vez cada, sem deixar nenhum de fora. Juntas, elas somam 45. Com S para a soma de cada linha, 3 × S = 45 e **S = 15**. Divide-se por 3 porque são 3 linhas, e não por 9, que é o número de casas.',
        ],
      },
      {
        t: 'Somar de novo ou ver o que cresceu',
        antes: [
          'Outra versão da questão troca os números de 1 a 9 pelos de 6 a 14. Débora olha o que cresceu; André soma tudo de novo. **Quanto soma cada linha agora?**',
        ],
        fig: desenho(
          640,
          194,
          'Débora soma 5 em cada casa da grade de 1 a 9 e chega a linhas de soma 30. André soma de 6 a 14, acha 90 e divide por 3',
          rosto('debora', 26, 26, 22),
          txt(58, 32, 'cada casa subiu 5', { t: 17, a: 'start', c: 'azul' }),
          grade(8, 60, 33, MAGICO, (i) => (i ? 'papel' : 'azulClaro'), 17),
          txt(150, 98, '+ 5', { t: 19, c: 'coral' }),
          seta(118, 110, 182, 110, { b: 'coral' }),
          grade(192, 60, 33, mais(5), (i) => (i ? 'papel' : 'azulClaro'), 17),
          txt(300, 82, '= 30', { t: 18, a: 'start', c: 'verde' }),
          txt(170, 188, '15 + 5 + 5 + 5 = 30', { t: 18 }),
          divisoria(370, 6, 174),
          rosto('andre', 404, 26, 22),
          txt(436, 32, 'somar de novo', { t: 17, a: 'start', c: 'azul' }),
          linhas(508, 78, ['6 + 14, 7 + 13, 8 + 12, 9 + 11:', '4 × 20 = 80'], { t: 16, p: 700 }),
          txt(508, 134, '80 + 10 = 90', { t: 18 }),
          txt(508, 164, '90 ÷ 3 = 30', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Os dois acham **30**. Cada linha tem três números; se cada um sobe 5, a linha sobe 3 × 5 = 15. O atalho pede uma soma já conhecida e os nove números subindo igual. Somar todos e dividir por 3 vale sempre que as três linhas somam igual.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a grade de 10 a 18',
      quem: 'debora',
      diz: 'Cada número subiu 9. Então a soma da linha também sobe 9.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Débora em três linhas, com a terceira marcada como errada, e a linha 3 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Com os números de 1 a 9, cada linha soma 15.',
            'De 10 a 18, cada número subiu 9.',
            'A linha sobe 9: 15 + 9 = 24.',
          ],
          { t: 16, errada: 3, nova: 'A linha tem três números: 15 + 3 × 9 = 42.' },
        ),
      ),
      p: [
        'Cada linha tem três casas, e cada casa trouxe 9 a mais. Dá para desconfiar sem refazer a conta: os três menores números já somam 10 + 11 + 12 = 33, e 33 passa de 24.',
        'O outro caminho confirma. A soma de 10 a 18 é 126, porque são quatro pares de 28, mais o 14. E 126 ÷ 3 = **42**.',
      ],
    },
    lembre: 'Soma de cada linha = total ÷ número de linhas. Só depois teste os números.',
    vez: [
      {
        p: 'Uma grade 3 × 3 usa os números de 3 a 11, uma vez cada, e as três linhas somam igual. Quanto soma cada linha?',
        r: 'Quatro pares de 14, mais o 7: 63. Cada linha soma 63 ÷ 3 = **21**.',
      },
      {
        p: 'Nesta grade, todas as linhas, colunas e diagonais somam 45. Complete as casas vazias.',
        linhas: 0,
        fig: desenho(
          600,
          120,
          'Grade três por três. Primeira linha: 12, 17 e vazia. Segunda: vazia, 15 e vazia. Terceira: 14, vazia e vazia',
          grade(
            243,
            4,
            38,
            [
              [12, 17, null],
              [null, 15, null],
              [14, null, null],
            ],
            () => 'amareloClaro',
            19,
          ),
        ),
        r: '1ª linha: 12, 17, **16**. 1ª coluna: 45 − 12 − 14 = **19**. 2ª linha: 19, 15, **11**. Diagonal do 12: 45 − 12 − 15 = **18**. 3ª linha: 14, **13**, 18.',
      },
      {
        p: 'Numa grade 4 × 4 com os números de 1 a 16, o total é 136, e as linhas somam igual. Júlio faz 136 ÷ 16 = 8,5 para cada linha. Confira e corrija.',
        linhas: 2,
        r: 'Ele dividiu pelas 16 casas. As linhas são 4: 136 ÷ 4 = **34**. E 8,5 nem poderia ser: só a linha do 16 já passa disso.',
      },
    ],
    jogo: ['intermediario', 'Três linhas, a mesma soma'],
  },
  {
    titulo: 'Seguir, desfazer e explicar um procedimento',
    assunto: 'Desfazer passos',
    ideia:
      'Um procedimento é uma lista de passos em ordem. Para voltar do resultado ao começo, desfaça **do último passo para o primeiro**, cada um com a operação contrária.',
    partes: [
      {
        t: 'A planilha que calcula ao contrário',
        antes: [
          'A planilha de Débora cobra R$ 35 por hora e, no fim, soma R$ 22 de taxa. Um cliente pagou R$ 232. **Quantas horas foram? Que passo se desfaz primeiro?**',
        ],
        fig: desenho(
          640,
          176,
          'Em cima, a ida: x horas, vezes 35, mais 22. Embaixo, a volta: de 232 tira 22, sobram 210; divide por 35 e chega a 6 horas',
          txt(10, 18, 'ida', { t: 17, a: 'start', c: 'azul' }),
          ...['x horas', '35x', '35x + 22'].map((s, i) =>
            quadro(8 + i * 254, 28, 116, [s], { t: 19, h: 44, p: 800, fundo: 'azulClaro' }),
          ),
          ...['× 35', '+ 22'].map(
            (s, i) =>
              seta(128 + i * 254, 50, 256 + i * 254, 50) +
              txt(192 + i * 254, 40, s, { t: 20, c: 'azul' }),
          ),
          txt(192, 72, '1º passo', { t: 15, p: 700 }),
          txt(446, 72, '2º passo', { t: 15, p: 700 }),
          txt(10, 108, 'volta', { t: 17, a: 'start', c: 'coral' }),
          ...['6 horas', '210', '232'].map((s, i) =>
            quadro(8 + i * 254, 118, 116, [s], {
              t: 19,
              h: 44,
              p: 800,
              fundo: i ? 'coralClaro' : 'verdeClaro',
            }),
          ),
          ...['÷ 35', '− 22'].map(
            (s, i) =>
              seta(256 + i * 254, 140, 128 + i * 254, 140, { b: 'coral' }) +
              txt(192 + i * 254, 130, s, { t: 20, c: 'coral' }),
          ),
          txt(192, 162, 'sai depois', { t: 15, p: 700 }),
          txt(446, 162, 'sai primeiro', { t: 15, p: 700 }),
        ),
        depois: [
          'A taxa entrou por último e sai primeiro: 232 − 22 = 210. Depois, 210 ÷ 35 = **6 horas**. Se f(x) é o total de x horas, f(x) = 35x + 22, e a volta é (total − 22) ÷ 35. Ela existe porque todo passo tem volta; multiplicar por zero não teria.',
        ],
      },
      {
        t: 'Testar notas ou desfazer',
        antes: [
          'No simulado, a nota da prova ganha 3 pontos de bônus e depois é multiplicada por 4. André ficou com 56. Ele testa notas; Débora desfaz os passos. **Qual foi a nota da prova?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, a tabela de testes: 10 dá 52, 12 dá 60 e 11 dá 56. À direita, 56 dividido por 4 é 14, e 14 menos 3 é 11',
          rosto('andre', 28, 34, 24),
          tabela(
            64,
            16,
            [76, 76, 76],
            [['prova', '+ 3', '× 4'], ...[10, 12, 11].map((n) => [n, n + 3, (n + 3) * 4])],
            { h: 36, t: 18, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          divisoria(332, 6, 170),
          rosto('debora', 370, 34, 24),
          ...[
            ['56', 'coralClaro'],
            ['14', 'papel'],
            ['11', 'verdeClaro'],
          ].map(([n, c], i) =>
            quadro(424, 6 + i * 62, 84, [n!], { t: 22, h: 40, p: 800, fundo: c! }),
          ),
          seta(466, 48, 466, 64, { b: 'coral' }),
          seta(466, 110, 466, 126, { b: 'coral' }),
          txt(522, 62, '÷ 4 desfaz × 4', { t: 17, a: 'start', c: 'coral' }),
          txt(522, 124, '− 3 desfaz + 3', { t: 17, a: 'start', c: 'coral' }),
        ),
        depois: [
          'Os dois acham **11**. A tabela acerta por tentativa. Desfazer serve para qualquer total: a multiplicação foi o último passo, então sai primeiro. Depois, rode para a frente e confira: (11 + 3) × 4 = 56.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o termômetro ao contrário',
      quem: 'debora',
      diz: 'Para voltar, troco cada operação pela contrária e sigo a mesma ordem.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de Débora em três linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'De °F para °C: tiro 32 e depois multiplico por 5/9.',
            'De °C para °F: somo 32 e depois multiplico por 9/5.',
            '100 °C: (100 + 32) × 9/5 = 237,6 °F.',
          ],
          { t: 16, errada: 2, nova: 'De °C para °F: multiplico por 9/5 e depois somo 32.' },
        ),
      ),
      p: [
        'As operações contrárias estão certas; a ordem, não. O último passo da ida foi multiplicar, e ele tem de sair primeiro.',
        'Rodar para a frente mostra o erro: (237,6 − 32) × 5/9 dá cerca de 114, e não 100. Na ordem certa, 100 × 9/5 = 180, e 180 + 32 = **212 °F**. De volta: (212 − 32) × 5/9 = 100.',
      ],
    },
    lembre: 'O **último** passo sai primeiro. Depois de desfazer, rode para a frente e confira.',
    vez: [
      {
        p: 'Uma corrida custa R$ 3 por quilômetro e, no fim, soma R$ 8 de taxa. A conta deu R$ 44. Quantos quilômetros foram?',
        linhas: 2,
        r: '44 − 8 = 36, e 36 ÷ 3 = **12 km**. Para a frente: 12 × 3 + 8 = 44.',
      },
      {
        p: 'Um programa soma 5 ao número que entra e depois multiplica por 6. Saiu 84. Que número entrou?',
        linhas: 2,
        r: '84 ÷ 6 = 14, e 14 − 5 = **9**. Para a frente: (9 + 5) × 6 = 84.',
      },
      {
        p: 'Uma loja dobra o custo e depois tira R$ 15 para achar o preço. O preço é R$ 105. Júlio fez 105 ÷ 2 + 15 = 67,50. Rode para a frente, confira e corrija.',
        linhas: 2,
        r: '67,50 × 2 − 15 = 120, e não 105. O último passo foi tirar 15, então ele sai primeiro: 105 + 15 = 120, e 120 ÷ 2 = **R$ 60**.',
      },
    ],
    jogo: ['basico', 'O que entrou na máquina?'],
  },
  {
    titulo: 'Reais, raízes e potências sem regras inventadas',
    assunto: 'Raiz quadrada',
    ideia:
      'A **raiz quadrada** de um número é o lado do quadrado que tem aquela área. Ela é uma só e nunca é negativa. Uma regra com raízes só vale quando dá para mostrar por quê.',
    partes: [
      {
        t: 'O lado do quadrado e a raiz principal',
        antes: [
          'Uma cliente quer um painel quadrado com 121 azulejos iguais, sem cortar nenhum. **Quantos vão em cada lado? Seria a metade, uns 60?**',
        ],
        fig: desenho(
          640,
          200,
          'Painel de 11 por 11 azulejos. Ao lado, os números 11 e menos 11 levam ao quadrado 121, e só o 11 é a raiz',
          malha(30, 26, 11, 11, 15, (c, r) => ((c + r) % 2 ? 'papel' : 'azulClaro')),
          txt(112, 19, '11', { t: 19, c: 'azul' }),
          txt(24, 115, '11', { t: 19, c: 'azul', a: 'end' }),
          quadro(352, 8, 160, ['x^{2} = 121'], { t: 21, h: 42, p: 800, fundo: 'amareloClaro' }),
          seta(300, 104, 372, 56, { b: 'cinza' }),
          seta(564, 104, 492, 56, { b: 'verde' }),
          txt(276, 72, '(−11)^{2} = 121', { t: 17 }),
          txt(588, 72, '11^{2} = 121', { t: 17 }),
          quadro(236, 108, 116, ['−11'], { t: 24, h: 42, p: 800, fundo: 'papel' }),
          quadro(512, 108, 116, ['11'], { t: 24, h: 42, p: 800, fundo: 'verdeClaro' }),
          txt(294, 182, 'também é solução', { t: 16, p: 700 }),
          txt(570, 184, '√{121} = 11', { t: 21, c: 'verde' }),
        ),
        depois: [
          'Um lado de 60 daria 60 × 60 = 3 600 azulejos. O lado é **11**, porque 11 × 11 = 121. A equação x^{2} = 121 tem duas soluções, 11 e −11. A raiz é uma só, √{121} = 11, porque é um lado. Por isso √{x^{2}} é o **módulo** de x: o valor de x sem o sinal de menos.',
        ],
      },
      {
        t: 'Tentar na calculadora ou partir em quadrados',
        antes: [
          'A quadra do condomínio é um quadrado de 576 m^{2}. André tenta na calculadora: 23^{2} = 529, pouco; 24^{2} = 576. Débora parte 576 em 16 × 36. **Por que isso ajuda?**',
        ],
        fig: desenho(
          640,
          194,
          'A quadra dividida em 16 blocos quadrados de 36 metros quadrados, quatro por lado, cada um com 6 metros. Ao lado, a conta da raiz',
          malha(66, 26, 4, 4, 41, (c, r) => ((c + r) % 2 ? 'papel' : 'verdeClaro')),
          ...Array.from({ length: 16 }, (_, i) =>
            txt(66 + ((i % 4) + 0.5) * 41, 26 + (Math.floor(i / 4) + 0.5) * 41 + 6, 36, { t: 17 }),
          ),
          ...[0, 1, 2, 3].map((i) => txt(66 + (i + 0.5) * 41, 19, '6 m', { t: 16, c: 'azul' })),
          txt(58, 114, '24 m', { t: 17, c: 'azul', a: 'end' }),
          txt(310, 34, '16 blocos de 36 m^{2}', { t: 18, a: 'start', p: 700 }),
          txt(310, 76, '√{576} = √{16 × 36}', { t: 21, a: 'start' }),
          txt(382, 112, '= √{16} × √{36}', { t: 21, a: 'start' }),
          txt(382, 148, '= 4 × 6 = 24', { t: 21, a: 'start', c: 'verde' }),
          txt(310, 186, '4 blocos por lado, 6 m em cada bloco', { t: 16, a: 'start', p: 700 }),
        ),
        depois: [
          'O lado mede 4 × 6 = **24 m**. A regra √{a × b} = √{a} × √{b} vale para a e b maiores ou iguais a zero, e o desenho mostra o motivo: blocos por lado vezes a medida de cada bloco. A tentativa confere na hora, mas depende do chute.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: dois cômodos que viram um',
      quem: 'andre',
      diz: 'Um cômodo tem lado 3, e o outro, lado 4. O novo tem lado 7.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 6,
        'A solução de André em três linhas, com a terceira marcada como errada e corrigida. Ao lado, o quadrado de 25 dentro do quadrado de 49',
        solucao(
          6,
          2,
          440,
          [
            'Os cômodos são quadrados de 9 m^{2} e de 16 m^{2}.',
            'O novo é um quadrado só, com a área dos dois.',
            'Lado: √{9 + 16} = √{9} + √{16} = 3 + 4 = 7 m.',
          ],
          { t: 16, errada: 3, nova: 'Lado: √{9 + 16} = √{25} = 5 m.' },
        ),
        ret(484, 4, 126, 126, { c: 'papel', b: 'coral', e: 2.4, tracejado: true }),
        ret(484, 40, 90, 90, { c: 'verdeClaro', b: 'noite', e: 2.4 }),
        txt(529, 92, '25 m^{2}', { t: 18 }),
        txt(547, 28, '7 × 7 = 49', { t: 16, c: 'coral' }),
      ),
      p: [
        'Um lado de 7 m daria 49 m^{2}, quase o dobro dos 25 m^{2} que existem. A raiz se separa numa **multiplicação**, não numa soma.',
        'Primeiro some as áreas; depois tire a raiz: √{25} = **5 m**. Um só exemplo que falha já derruba a regra inventada: √{9 + 16} é 5, e √{9} + √{16} é 7.',
      ],
    },
    lembre:
      'A raiz se separa na multiplicação. **Na soma, não**: some primeiro, tire a raiz depois.',
    vez: [
      {
        p: 'Um terreno quadrado tem 196 m^{2}. Quanto mede o lado? E quais são as soluções da equação x^{2} = 196?',
        linhas: 2,
        r: 'O lado mede √{196} = **14 m**. A equação tem duas soluções: **14 e −14**.',
      },
      {
        p: 'Sem calculadora, ache √{1 225}, sabendo que 1 225 = 25 × 49.',
        r: '√{25} × √{49} = 5 × 7 = **35**. Conferindo: 35 × 35 = 1 225.',
      },
      {
        p: 'Júlio escreveu √{100 − 36} = √{100} − √{36} = 10 − 6 = 4. Calcule √{100 − 36} do jeito certo e diga: a raiz se separa na subtração?',
        linhas: 2,
        r: '√{100 − 36} = √{64} = **8**, e não 4. Esse exemplo basta: a raiz **não** se separa na subtração.',
      },
    ],
    jogo: ['basico', 'Lado de uma sala quadrada'],
  },
  {
    titulo: 'Duas condições precisam valer ao mesmo tempo',
    assunto: 'Sistemas',
    ideia:
      'Num **sistema**, a resposta cumpre duas condições ao mesmo tempo. Se uma parte é igual nas duas, tire uma condição da outra: essa parte some.',
    partes: [
      {
        t: 'A parte igual some na diferença',
        antes: [
          'Uma nota da loja tem 2 sacos de cimento e 1 balde de argamassa: R$ 97. A outra tem 1 saco e 1 balde: R$ 59. **O que sobra quando a segunda nota sai da primeira?**',
        ],
        fig: desenho(
          640,
          190,
          'As duas notas em linhas: saco, saco e balde por 97; saco e balde por 59. O trecho igual está cercado, e sobra um saco por 38',
          ret(108, 4, 180, 144, { c: 'papel', b: 'coral', e: 2.2, r: 10, tracejado: true }),
          saco(56, 42),
          saco(156, 42),
          balde(240, 44),
          txt(330, 50, '= 97', { t: 22 }),
          saco(156, 112),
          balde(240, 114),
          txt(330, 120, '= 59', { t: 22 }),
          txt(198, 170, 'igual nas duas notas', { t: 16, c: 'coral' }),
          txt(56, 118, 'sobra', { t: 16, c: 'verde' }),
          txt(56, 142, '1 saco', { t: 18, c: 'verde' }),
          divisoria(390, 6, 184),
          txt(516, 36, '2s + b = 97', { t: 21 }),
          txt(516, 66, 's + b = 59', { t: 21 }),
          traco(
            [
              [430, 80],
              [602, 80],
            ],
            { e: 2.4 },
          ),
          txt(516, 110, 's = 97 − 59 = 38', { t: 21, c: 'verde' }),
          txt(516, 152, 'b = 59 − 38 = 21', { t: 21, c: 'azul' }),
        ),
        depois: [
          'Sobra um saco: **R$ 38**. O balde custa 59 − 38 = **R$ 21**. As letras s e b guardam os preços. Tirar o mesmo valor dos dois lados mantém a igualdade, e os preços são iguais nas duas notas. Confira: 76 + 21 = 97 e 38 + 21 = 59.',
        ],
      },
      {
        t: 'Testar preços ou tirar uma da outra',
        antes: [
          'Débora comprou 3 apostilas e 1 simulado por R$ 95; André, 1 apostila e 1 simulado por R$ 41. Ela testa preços; ele subtrai as compras. **Quanto custa cada item?**',
        ],
        fig: desenho(
          640,
          218,
          'Gráfico com o preço da apostila e o do simulado. As duas compras são retas que se cruzam em 27 e 14. Ao lado, a subtração',
          precos.svg,
          precos.curva((a) => 41 - a, 0, 41, { b: 'azul' }),
          precos.curva((a) => 95 - 3 * a, 0, 45, { b: 'coral' }),
          precos.ponto(27, 14, '(27, 14)', 'verde', 12, -6),
          txt(precos.em(45, 0)[0] + 24, precos.em(0, 0)[1] + 5, 'apostila', { t: 16, a: 'start' }),
          txt(54, 14, 'simulado', { t: 16, a: 'start' }),
          txt(136, 34, '3a + s = 95', { t: 16, c: 'coral', a: 'start' }),
          txt(94, 154, 'a + s = 41', { t: 16, c: 'azul' }),
          rosto('debora', 356, 34, 22),
          linhas(508, 28, ['apostila a 20, simulado a 21:', '3 × 20 + 21 = 81, longe de 95'], {
            t: 16,
            p: 700,
          }),
          rosto('andre', 356, 104, 22),
          linhas(508, 92, ['3a + s = 95', 'a + s = 41'], { t: 19 }),
          traco(
            [
              [446, 124],
              [570, 124],
            ],
            { e: 2.4 },
          ),
          linhas(508, 148, ['2a = 54, e a = 27', 's = 41 − 27 = 14'], { t: 19, c: 'verde' }),
        ),
        depois: [
          'As duas apostilas a mais custam 95 − 41 = 54: cada uma, **R$ 27**, e o simulado, **R$ 14**. No gráfico, cada compra é uma reta, e o par certo está no cruzamento. Testar ajuda a conferir; subtrair serve para quaisquer números.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a tinta e o rolo',
      quem: 'andre',
      diz: 'A tinta custa 70 a mais. Então a tinta é 70, e o rolo é 40.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de André em três linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Tinta e rolo custam juntos R$ 110, e a tinta custa 70 a mais.',
            'Se custa 70 a mais, a tinta custa 70.',
            'Rolo: 110 − 70 = 40. A soma fecha.',
          ],
          { t: 16, errada: 2, nova: 'Tinta = rolo + 70. Dois rolos + 70 = 110: rolo = 20.' },
        ),
      ),
      p: [
        '“70 a mais” compara dois preços; não é o preço da tinta. O par 70 e 40 cumpre a primeira condição, porque soma 110, mas falha na segunda: a diferença é 30.',
        'Com o rolo a **R$ 20** e a tinta a **R$ 90**, a soma é 110 e a diferença é 70. Só esse par cumpre as duas.',
      ],
    },
    lembre: 'O par só serve se cumprir **as duas** condições. Confira nas duas, sempre.',
    vez: [
      {
        p: 'Duas camisas e uma calça custam R$ 190. Uma camisa e uma calça custam R$ 135. Quanto custa cada peça?',
        linhas: 2,
        r: 'Camisa: 190 − 135 = **R$ 55**. Calça: 135 − 55 = **R$ 80**. Conferindo: 110 + 80 = 190.',
      },
      {
        p: 'Quatro cafés e um pão de queijo custam R$ 26. Dois cafés e um pão de queijo custam R$ 16. Quanto custa cada item?',
        linhas: 2,
        r: 'Dois cafés: 26 − 16 = 10. Café: **R$ 5**. Pão de queijo: 16 − 10 = **R$ 6**.',
      },
      {
        p: 'Dois cabos e um adaptador custam R$ 64; um cabo e um adaptador, R$ 44. Júlio diz: “cada item custa R$ 22”. Confira nas duas compras e corrija.',
        linhas: 2,
        r: '22 + 22 = 44 serve, mas 2 × 22 + 22 = 66, e não 64. O cabo custa 64 − 44 = **R$ 20**, e o adaptador, 44 − 20 = **R$ 24**.',
      },
    ],
    jogo: ['basico', 'Dois cafés e um pão'],
  },
]
