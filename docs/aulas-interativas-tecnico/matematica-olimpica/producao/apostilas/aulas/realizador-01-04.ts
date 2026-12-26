import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  cartao,
  chave,
  circ,
  desenho,
  linhas,
  malha,
  moeda,
  nota,
  repetir,
  ret,
  reta,
  seta,
  tabela,
  torres,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, solucao } from '../pecas-avancadas'

const CASAS = ['centena', 'dezena', 'unidade']
/** Um número de três algarismos nos cartões, com o nome da casa e quanto cada algarismo vale nela. */
const nasCasas = (x: number, y: number, n: number, cor: (i: number) => Cor) =>
  [...String(n)]
    .map((a, i) => {
      const m = x + i * 92
      return (
        cartao(m - 27, y, a, { w: 54, h: 54, t: 32, c: cor(i) }) +
        txt(m, y + 74, CASAS[i]!, { t: 16, c: 'cinza' }) +
        txt(m, y + 100, Number(a) * 10 ** (2 - i), { t: 22 }) +
        (i ? txt(m - 46, y + 100, '+', { t: 20, c: 'cinza' }) : '')
      )
    })
    .join('')
/** Notas empilhadas, com o valor só na de cima. */
const pilhaDeNotas = (x: number, y: number, n: number, valor: number, c: Cor) =>
  repetir(
    n - 1,
    1,
    0,
    5,
    (a, b) => ret(a, b, 66, 33, { c, b: 'noite', e: 1.6, r: 5 }),
    x - 33,
    y - (n - 1) * 5,
  ) + nota(x - 33, y, valor, c, 66)
/** Três cartões pequenos em fila. */
const numero = (x: number, y: number, n: number, novo: (i: number) => boolean) =>
  [...String(n)]
    .map((a, i) =>
      cartao(x + i * 52, y, a, { w: 46, h: 52, t: 28, c: novo(i) ? 'amarelo' : 'azulClaro' }),
    )
    .join('')

/** Pilha de latas (retângulo com a tampa) ou de caixas, vista de frente. O chão fica em `y`. */
const pilha = (x: number, y: number, n: number, w: number, h: number, c: Cor, lata = false) =>
  repetir(
    n,
    1,
    0,
    -h,
    (a, b) =>
      ret(a, b, w, h, { c, b: 'noite', e: 2, r: lata ? 3 : 0 }) +
      (lata
        ? traco(
            [
              [a + 3, b + 6],
              [a + w - 3, b + 6],
            ],
            { e: 1.6 },
          )
        : ''),
    x - w / 2,
    y - h,
  )
const chao = (x1: number, x2: number, y: number) =>
  traco(
    [
      [x1, y],
      [x2, y],
    ],
    { e: 4, b: 'cinza' },
  )

const LATAS = [5, 2, 4]
const ARQUIVO = [6, 4, 5]
const soma = (l: number[]) => l.reduce((a, b) => a + b, 0)

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Contar, comparar e transformar quantidades',
    assunto: 'O valor das casas',
    ideia:
      'Um número se escreve com algarismos, de 0 a 9. Cada casa vale dez vezes a casa à direita dela. Por isso, o que um algarismo vale depende da **casa** em que ele está.',
    partes: [
      {
        t: 'O valor de cada casa',
        antes: [
          'No fim do turno, André fecha o caixa: 3 notas de R$ 100, 8 notas de R$ 10 e 4 moedas de R$ 1. Depois, faz uma etiqueta: **qual é o maior número de três algarismos com 1, 4 e 8?**',
        ],
        fig: desenho(
          640,
          196,
          'À esquerda, o dinheiro do caixa e o número 384 nas casas: 300 mais 80 mais 4. À direita, o número 841: 800 mais 40 mais 1',
          pilhaDeNotas(60, 40, 3, 100, 'azulClaro'),
          pilhaDeNotas(152, 40, 8, 10, 'verdeClaro'),
          ...[
            [-15, 24],
            [15, 24],
            [-15, 54],
            [15, 54],
          ].map(([a, b]) => moeda(244 + a!, b!, '1', 14)),
          nasCasas(60, 88, 384, () => 'papel'),
          traco(
            [
              [318, 6],
              [318, 192],
            ],
            { e: 1.6, b: 'linha' },
          ),
          linhas(484, 26, ['o maior algarismo vai para', 'a casa que vale mais'], {
            t: 17,
            p: 700,
          }),
          seta(400, 60, 394, 82, { b: 'coral' }),
          nasCasas(392, 88, 841, (i) => (i ? 'papel' : 'amarelo')),
        ),
        depois: [
          'O 8 vale 800 na centena e só 80 na dezena. Ele vai na frente, e o menor fica na unidade: **841**. Em letras, com **a** na centena, **b** na dezena e **c** na unidade, o número vale 100a + 10b + c.',
        ],
      },
      {
        t: 'Quanto muda quando um algarismo sobe',
        antes: [
          'Chegou um 5 no lugar do 4. André remonta a etiqueta: de 841 para 851, dez a mais. Débora chegou aos dez sem remontar. **Como ela fez?**',
        ],
        fig: desenho(
          640,
          176,
          'Na primeira linha, 841 vira 851, com 10 a mais. Na segunda, o 1 vira 9 e as três plaquinhas mudam de casa: 984',
          numero(14, 10, 841, (i) => i === 1),
          seta(186, 36, 330, 36),
          txt(256, 24, 'o 4 vira 5', { t: 17, c: 'azul' }),
          txt(256, 60, '1 dezena a mais', { t: 16, p: 700 }),
          numero(346, 10, 851, (i) => i === 1),
          txt(574, 32, '+ 10', { t: 24, c: 'verde' }),
          txt(574, 56, 'mesmas casas', { t: 15, p: 700 }),
          traco(
            [
              [10, 86],
              [630, 86],
            ],
            { e: 1.4, b: 'linha' },
          ),
          numero(14, 112, 841, (i) => i === 2),
          seta(186, 138, 330, 138),
          txt(256, 126, 'o 1 vira 9', { t: 17, c: 'azul' }),
          txt(256, 162, 'o 9 é o maior', { t: 16, p: 700 }),
          numero(346, 112, 984, (i) => i === 0),
          txt(574, 134, 'remontar', { t: 20, c: 'coral' }),
          txt(574, 158, 'as três mudam', { t: 15, p: 700 }),
        ),
        depois: [
          'Débora olhou a casa: um a mais na dezena vale 10. A conta serve enquanto cada plaquinha fica na casa dela. Se o 1 vira 9, o 9 passa para a frente, as três mudam de casa e o maior número é **984**. Aí é preciso remontar.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o menor código',
      quem: 'andre',
      diz: 'Para o menor código, é só pôr os cartões em ordem crescente.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André em quatro linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'O menor algarismo vale menos na casa que vale mais.',
            'Então a ordem crescente dá o menor: 0, 3, 8.',
            'O código é 038.',
            'O menor código é 38.',
          ],
          { t: 16, errada: 2, nova: 'Ordem crescente, sem o 0 na frente: 3, 0, 8.' },
        ),
      ),
      p: [
        'A loja pede três algarismos diferentes: aqui, 0, 3 e 8. A linha 2 usou, sem dizer, que o menor deles não é zero. Com o 0 na frente, o código vira 38, que tem só dois.',
        'Na frente vai o menor algarismo **diferente de zero**. Depois entra o 0 e, por fim, o que sobrou: **308**.',
      ],
    },
    lembre:
      'O algarismo vale pela casa em que está. Número de três algarismos não começa com zero.',
    vez: [
      {
        p: 'No caixa há 5 notas de R$ 100, 2 notas de R$ 10 e 9 moedas de R$ 1. Quanto há ao todo? Nesse total, quanto vale o algarismo 2?',
        onde: 'Total e valor do 2:',
        r: '500 + 20 + 9 = **R$ 529**. O 2 está na dezena e vale **20**.',
      },
      {
        p: 'Com os algarismos 0, 2 e 9, sem repetir, escreva o maior e o menor número de três algarismos.',
        onde: 'Maior e menor:',
        r: 'Maior: **920**. Menor: **209**. O 0 não pode ir na frente, então entra o 2, depois o 0 e o 9.',
      },
      {
        p: 'O código 367 virou 562. Júlio diz: “o 3 subiu 2 e o 7 desceu 5; então o código diminuiu 3”. Ele está certo? Explique pelas casas.',
        linhas: 3,
        r: 'Não. O 3 está na centena: subir 2 ali vale 200. O 7 está na unidade: descer 5 ali vale 5. O código **aumentou 195** (200 − 5), e 562 − 367 confirma.',
      },
    ],
    jogo: ['basico', 'Quanto vale o cinco ali?'],
  },
  {
    titulo: 'Blocos repetidos e sequências que crescem',
    assunto: 'Divisão com resto',
    ideia:
      'O que se repete em blocos iguais tem posição certa. Divida a posição pelo tamanho do bloco: o quociente conta os blocos inteiros, e o **resto** diz o lugar dentro do bloco seguinte.',
    partes: [
      {
        t: 'A posição pelo resto',
        antes: [
          'Débora revisa as notas de quatro clientes em rodízio, um por dia útil: padaria, oficina, farmácia e mercado. A padaria ficou no dia 1. **Quem cai no dia 27?**',
        ],
        fig: desenho(
          640,
          184,
          'Tabela dos dias em blocos de quatro: seis blocos inteiros até o dia 24 e, no sétimo, o dia 27 na coluna da farmácia',
          tabela(
            8,
            4,
            [86, 98, 98, 98, 98],
            [
              ['', 'padaria', 'oficina', 'farmácia', 'mercado'],
              ...[1, 2, 0, 6, 7].map((b) =>
                b
                  ? [`${b}º bloco`, ...[1, 2, 3, 4].map((i) => (b - 1) * 4 + i)]
                  : ['…', '…', '…', '…', '…'],
              ),
            ],
            {
              h: 29,
              t: 16,
              marca: (l, c) =>
                l === 5 && c === 3
                  ? 'amarelo'
                  : l && !c
                    ? 'fundo'
                    : l === 5 && c && c < 3
                      ? 'amareloClaro'
                      : null,
            },
          ),
          linhas(560, 74, ['6 blocos inteiros', '6 × 4 = 24 dias'], { t: 16 }),
          txt(560, 169, 'sobram 3', { t: 18, c: 'coral' }),
        ),
        depois: [
          'Na divisão, 27 = 4 × 6 + 3: cabem 6 blocos e **sobram 3**. É o terceiro cliente, a farmácia. Em letras, n = 4q + r, com r de 0 a 3. Um bloco a mais muda q e não muda r. Vale porque o rodízio começa no dia 1.',
        ],
      },
      {
        t: 'Quando a sobra é zero',
        antes: [
          'No cursinho, as revisões passam por cinco matérias, uma por noite, começando por matemática na noite 1. **Qual é a matéria da noite 35?**',
        ],
        fig: desenho(
          640,
          178,
          'Reta com sete saltos de cinco até a noite 35. Embaixo, o sétimo bloco: matemática, física, química, biologia e, na noite 35, redação',
          reta(
            24,
            62,
            592,
            Array.from({ length: 8 }, (_, i) => [i / 7, String(i * 5)] as [number, string]),
            Array.from({ length: 7 }, (_, i) => ({ de: i / 7, ate: (i + 1) / 7, rotulo: '+ 5' })),
            16,
          ),
          traco(
            [
              [24 + (592 * 6) / 7, 98],
              [14, 122],
            ],
            { e: 1.6, b: 'cinza', tracejado: true },
          ),
          traco(
            [
              [616, 98],
              [624, 122],
            ],
            { e: 1.6, b: 'cinza', tracejado: true },
          ),
          ...['matemática', 'física', 'química', 'biologia', 'redação'].map(
            (m, i) =>
              ret(14 + i * 122, 124, 122, 50, {
                c: i === 4 ? 'amarelo' : 'papel',
                b: 'noite',
                e: 2,
              }) +
              txt(75 + i * 122, 145, 31 + i, { t: 18 }) +
              txt(75 + i * 122, 165, m, { t: 16, p: 700 }),
          ),
        ),
        depois: [
          '**Débora** pula de 5 em 5: são 7 saltos. **André** divide: 35 = 5 × 7 + 0. Sobra zero quer dizer que a noite **fecha um bloco**: é a última matéria, redação. Para a noite 120, seriam 24 saltos; a conta vai direto: 120 = 5 × 24 + 0, redação de novo.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o dia do aluguel',
      quem: 'debora',
      diz: 'De 10 de março a 10 de maio são dois meses. Conto sessenta dias.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Hoje, 10 de março, é terça-feira.',
            'Dois meses são 60 dias.',
            '60 = 7 × 8 + 4.',
            'Terça mais 4 dias: sábado. Pago o aluguel na sexta.',
          ],
          { t: 16, errada: 2, nova: 'Março tem 31 dias: 31 + 30 = 61 dias.' },
        ),
      ),
      p: [
        'Dividir por 7 está certo, porque a semana é um bloco de 7 dias. O que falhou foi o total: de 10 de março a 10 de abril são 31 dias; de 10 de abril a 10 de maio, 30.',
        'Com 61 = 7 × 8 + 5, terça mais 5 dias dá **domingo**. Débora paga na sexta do mesmo jeito, agora com a conta certa. O resto só acerta o dia se o total de dias estiver certo.',
      ],
    },
    lembre:
      'Divida pelo tamanho do bloco. O resto diz o lugar; **resto zero** é o último do bloco.',
    vez: [
      {
        p: 'André, Débora e Júlio lavam a louça em rodízio, um por noite, nessa ordem. André lava na noite 1. Quem lava na noite 50?',
        r: '50 = 3 × 16 + 2. Resto 2 é o segundo da lista: **Débora**.',
      },
      {
        p: 'Hoje é quarta-feira. Uma encomenda chega daqui a 40 dias. Em que dia da semana?',
        r: '40 = 7 × 5 + 5. Quarta mais 5 dias: **segunda-feira**.',
      },
      {
        p: 'Um curso repete 6 temas, um por dia, e o tema 1 é no dia 1. André divide 48 por 6, acha resto 0 e escreve: “dia 48, tema 1”. Confira e explique.',
        linhas: 3,
        r: 'Está errado. 48 = 6 × 8 + 0: o dia 48 fecha o oitavo bloco, então é o **tema 6**, o último. O tema 1 volta no dia 49.',
      },
    ],
    jogo: ['basico', 'Vence daqui a 37 dias'],
  },
  {
    titulo: 'Reconhecer formas em qualquer posição',
    assunto: 'Vistas',
    ideia:
      '**Vista** é o que se enxerga olhando de um lado só. Cada vista mostra uma parte do objeto e esconde outra. Para contar tudo, descubra o que ficou escondido.',
    partes: [
      {
        t: 'O que a vista de cima esconde',
        antes: [
          'No estoque, as latas de tinta estão em três pilhas, encostadas na parede. Vista de cima, a lata é um círculo; de frente, um retângulo. **Quantas latas há ao todo?**',
        ],
        fig: desenho(
          640,
          196,
          'As três pilhas vistas de cima, com três tampas, e de frente, com 5, 2 e 4 latas',
          txt(150, 18, 'de cima', { t: 18, c: 'azul' }),
          ret(40, 62, 220, 12, { c: 'cinza' }),
          txt(150, 54, 'parede', { t: 15, c: 'cinza' }),
          ...LATAS.map(
            (_, i) =>
              circ(84 + i * 66, 106, 30, { c: 'azulClaro', b: 'noite', e: 2 }) +
              circ(84 + i * 66, 106, 23, { b: 'azul', e: 1.6 }),
          ),
          txt(150, 172, '3 tampas', { t: 18 }),
          txt(470, 18, 'de frente', { t: 18, c: 'azul' }),
          chao(350, 590, 166),
          ...LATAS.map(
            (n, i) =>
              pilha(394 + i * 76, 164, n, 58, 27, 'azulClaro', true) +
              txt(394 + i * 76, 190, n, { t: 20 }),
          ),
          txt(432, 190, '+', { t: 20, c: 'cinza' }),
          txt(508, 190, '+', { t: 20, c: 'cinza' }),
        ),
        depois: [
          'De cima aparecem só 3 tampas. De frente aparece a altura de cada pilha: 5 + 2 + 4 = **11 latas**. Somar as alturas conta cada lata uma vez, porque ela está numa pilha só. A condição: nada escondido atrás nem buraco no meio.',
        ],
      },
      {
        t: 'Tocar uma a uma ou somar as alturas',
        antes: [
          'Débora precisa contar as caixas de arquivo. **André** toca uma por uma. **Débora** olha de frente e soma: 6 + 4 + 5 = 15. **E se houver outra caixa atrás de cada caixa da frente?**',
        ],
        fig: desenho(
          640,
          196,
          'De frente, três pilhas de 6, 4 e 5 caixas. Ao lado, a mesma vista pode ser de uma fileira, com 15 caixas, ou de duas fileiras, com 30',
          txt(110, 18, 'de frente', { t: 18, c: 'azul' }),
          chao(36, 184, 170),
          ...ARQUIVO.map(
            (n, i) =>
              pilha(68 + i * 42, 168, n, 42, 22, 'madeiraClara') +
              txt(68 + i * 42, 192, n, { t: 18 }),
          ),
          txt(330, 18, 'uma fileira', { t: 18 }),
          torres(315, 154, [ARQUIVO], 18),
          txt(330, 198, `${soma(ARQUIVO)} caixas`, { t: 18 }),
          txt(530, 18, 'duas fileiras', { t: 18 }),
          torres(522, 152, [ARQUIVO, ARQUIVO], 18),
          txt(530, 198, `${2 * soma(ARQUIVO)} caixas`, { t: 18 }),
        ),
        depois: [
          'De frente, os dois casos são iguais: essa vista esconde a **profundidade**. Tocar uma a uma acha todas, mas demora. Somar as alturas é rápido, desde que não haja nada atrás.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: as caixas do fundo da prateleira',
      quem: 'andre',
      diz: 'Pela frente já deu para contar tudo; vou pedir mais ao fornecedor.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André, com a linha 1 marcada como errada e corrigida. Ao lado, a prateleira com três colunas de três caixas e duas fileiras',
        solucao(
          6,
          2,
          456,
          [
            'De frente, vejo todas as caixas.',
            'São 3 colunas de 3 caixas.',
            '3 × 3 = 9 caixas.',
            '9 é menos que 15: peço mais ao fornecedor.',
          ],
          { t: 16, errada: 1, nova: 'De frente, vejo só a primeira fileira.' },
        ),
        torres(
          548,
          94,
          [
            [3, 3, 3],
            [3, 3, 3],
          ],
          24,
        ),
        txt(552, 156, '2 fileiras de 9', { t: 17 }),
      ),
      p: [
        'O cliente quer 15 caixas de porcelanato. A linha 1 usou, sem dizer, que a prateleira tem uma caixa de fundo. Ela tem duas: 2 × 9 = **18 caixas**.',
        'Dá para atender o cliente, e ainda sobram 3. O fundo se confere de lado ou de cima.',
      ],
    },
    lembre: 'Antes de contar por uma vista, pergunte o que ela esconde: a altura ou o fundo.',
    vez: [
      {
        p: 'De frente, quatro pilhas têm 2, 5, 3 e 6 caixas, sem nada atrás. Quantas caixas são? Quantas tampas a vista de cima mostra?',
        onde: 'Caixas e tampas:',
        r: '2 + 5 + 3 + 6 = **16 caixas**. De cima aparece só a de cima de cada pilha: **4 tampas**.',
      },
      {
        p: 'Um palete tem camadas iguais de sacos. De cima, aparecem 8 sacos; de lado, dá para contar 7 camadas. Quantos sacos há?',
        r: 'Embaixo de cada um dos 8 sacos há uma coluna de 7: 8 × 7 = **56 sacos**.',
      },
      {
        p: 'As duas vistas são do mesmo estoque, com pilhas da mesma altura. André olhou só de frente e anotou 8 caixas. Dá para atender um pedido de 20?',
        fig: desenho(
          600,
          94,
          'De frente, quatro colunas de duas caixas. De cima, quatro colunas e três fileiras',
          txt(20, 52, 'de frente', { t: 17, a: 'start', c: 'azul' }),
          malha(112, 16, 4, 2, 30, () => 'madeiraClara'),
          txt(330, 52, 'de cima', { t: 17, a: 'start', c: 'azul' }),
          malha(414, 2, 4, 3, 30, () => 'madeiraClara'),
        ),
        linhas: 2,
        r: 'Dá. De cima se contam 4 × 3 = 12 pilhas, e de frente se vê que cada uma tem 2 caixas: 12 × 2 = **24 caixas**, mais que 20. A vista de frente escondia duas fileiras.',
      },
    ],
    jogo: ['basico', 'Bloco cheio de cubinhos'],
  },
  {
    titulo: 'Desenhar a relação que importa',
    assunto: 'Barras e equações',
    ideia:
      'Um bom desenho guarda a relação do problema: o total, as partes iguais e a parte diferente. E ele mostra que **a parte diferente sai primeiro**.',
    partes: [
      {
        t: 'A barra que guarda a relação',
        antes: [
          'Débora pagou duas mensalidades iguais da internet, atrasadas, e mais R$ 18 de multa. O total deu R$ 198. **Quanto custa cada mensalidade?**',
        ],
        fig: desenho(
          640,
          184,
          'Barra do total, 198, e embaixo duas partes iguais de valor x e o bloco da multa, 18. Depois, as contas 198 menos 18 e 180 dividido por 2',
          barra(23, 4, 44, [[594, 'total: 198', 'papel']], { t: 20 }),
          barra(
            23,
            52,
            48,
            [
              [270, 'x', 'azulClaro'],
              [270, 'x', 'azulClaro'],
              [54, '18', 'coralClaro'],
            ],
            { t: 22 },
          ),
          txt(590, 120, 'multa', { t: 16, c: 'coral' }),
          chave(23, 563, 106, '198 − 18 = 180', { t: 19 }),
          txt(293, 178, '180 ÷ 2 = 90', { t: 22, c: 'verde' }),
        ),
        depois: [
          'Em letras, 2x + 18 = 198, e x é o valor de uma mensalidade. Tirada a multa, sobram 180 para duas partes iguais: **R$ 90** cada. O próprio desenho confere: 90 + 90 + 18 = 198. Isso vale porque as duas partes são mesmo iguais.',
        ],
      },
      {
        t: 'Tentar valores ou desenhar a barra',
        antes: [
          'Dois pacotes iguais de parafusos e uma caixa de buchas de R$ 7 custaram R$ 63. Débora tenta valores; André desenha a barra. **Quanto custou cada pacote?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, a tabela de tentativas 30, 27 e 28. À direita, a barra de 63 com buchas de 7 e com buchas de 11',
          tabela(
            6,
            22,
            [76, 76, 86],
            [
              ['pacote', 'total', ''],
              ...[30, 27, 28].map((v) => {
                const total = 2 * v + 7
                return [v, total, total > 63 ? 'passou' : total < 63 ? 'faltou' : 'fechou']
              }),
            ],
            { h: 34, t: 17, marca: (l) => (l === 3 ? 'verdeClaro' : null) },
          ),
          ...[7, 11].flatMap((b, i) => {
            const y = 34 + i * 84
            const p = (63 - b) / 2
            return [
              txt(276, y - 8, `buchas de R$ ${b}`, { t: 16, a: 'start', c: 'coral' }),
              barra(
                276,
                y,
                40,
                [
                  [p * 5.6, String(p), 'azulClaro'],
                  [p * 5.6, String(p), 'azulClaro'],
                  [b * 5.6, String(b), 'coralClaro'],
                ],
                { t: 19 },
              ),
              txt(629, y - 8, `(63 − ${b}) ÷ 2 = ${p}`, { t: 17, a: 'end', p: 700 }),
            ]
          }),
        ),
        depois: [
          'Os dois chegam a **R$ 28**. Se as buchas custassem R$ 11, a tabela recomeçaria; na barra, só o bloco muda. **Bloco maior, peça menor.** Tentar serve para números pequenos. A barra serve para qualquer número, se as partes são iguais.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o aluguel dividido',
      quem: 'debora',
      diz: 'Divido o aluguel por dois. Meu quarto tem banheiro: pago 120 a mais.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 50,
        'A solução de Débora com a linha 2 marcada como errada e, embaixo, a barra do aluguel: 720, 720 e 120',
        solucao(
          10,
          2,
          620,
          [
            'O aluguel é R$ 1 560.',
            '1 560 ÷ 2 = 780 para cada uma.',
            'Eu pago 120 a mais: 900.',
            'A colega paga 780.',
          ],
          { t: 16, errada: 2 },
        ),
        barra(
          10,
          alturaDaSolucao(4, 16) + 8,
          38,
          [
            [(620 * 720) / 1560, 'colega: 720', 'azulClaro'],
            [(620 * 720) / 1560, 'Débora: 720', 'verdeClaro'],
            [(620 * 120) / 1560, '120', 'coralClaro'],
          ],
          { t: 17 },
        ),
      ),
      p: [
        'Some o que as duas pagariam: 900 + 780 = 1 680, mais que o aluguel. A linha 2 dividiu **antes** de tirar a diferença e repartiu os 120 como se as partes fossem iguais.',
        'Primeiro tire: 1 560 − 120 = 1 440. Depois reparta: R$ 720 para a colega e 720 + 120 = R$ 840 para Débora. Agora 720 + 840 fecha o aluguel.',
      ],
    },
    lembre: 'Tire primeiro a parte diferente. Só depois divida o que ficou em partes iguais.',
    vez: [
      {
        p: 'Três passagens iguais e uma taxa de R$ 15 custaram R$ 114. Quanto custou cada passagem?',
        r: '114 − 15 = 99, e 99 ÷ 3 = **R$ 33**. Conferindo: 3 × 33 + 15 = 114.',
      },
      {
        p: 'André e Júlio dividiram um frete de R$ 250. André pagou R$ 40 a mais que Júlio. Quanto cada um pagou? Desenhe a barra.',
        linhas: 2,
        onde: 'André e Júlio:',
        r: '250 − 40 = 210, e 210 ÷ 2 = 105. **Júlio pagou R$ 105, e André, R$ 145.** A soma dá 250.',
      },
      {
        p: 'Três colegas dividem um aluguel de R$ 1 500. Um deles paga R$ 90 a mais que cada um dos outros dois. Júlio propõe 500, 500 e 590. Confira e corrija.',
        linhas: 3,
        r: '500 + 500 + 590 = 1 590, e passa do aluguel. Tire antes a diferença: 1 500 − 90 = 1 410, e 1 410 ÷ 3 = 470. Ficam **R$ 470, R$ 470 e R$ 560**, que somam 1 500.',
      },
    ],
    jogo: ['basico', 'Três prestações e uma taxa'],
  },
]
