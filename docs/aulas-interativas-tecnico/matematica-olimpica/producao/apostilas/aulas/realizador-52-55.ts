import type { AulaDoAluno } from '../modelo'
import {
  barra,
  type Cor,
  certo,
  chave,
  circ,
  desenho,
  errado,
  linhas,
  malha,
  ret,
  rosto,
  seta,
  tabela,
  traco,
  txt,
} from '../pecas'
import { alturaDaSolucao, armada, conjuntos, quadro, solucao } from '../pecas-avancadas'

/** Retângulo de quadradinhos com as medidas embaixo: lado menor, lado maior e a volta calculada. */
const horta = (x: number, y: number, a: number, b: number, l: number, c: Cor, nome: string) =>
  malha(x, y, b, a, l, () => c) +
  txt(x + (b * l) / 2, y + a * l + 20, `${a} × ${b}: ${nome} ${2 * (a + b)}`, { t: 17 })
/** Um divisor testado: verde quando serve, vermelho quando não divide. */
const teste = (x: number, y: number, n: number, serve: boolean) =>
  circ(x, y, 14, { c: serve ? 'verdeClaro' : 'coralClaro', b: 'noite', e: 1.8 }) +
  txt(x, y + 6, n, { t: 17 }) +
  (serve ? certo(x, y + 28, 8) : errado(x, y + 28, 8))
const divisoria = (x: number, y1: number, y2: number) =>
  traco(
    [
      [x, y1],
      [x, y2],
    ],
    { e: 1.6, b: 'linha' },
  )

const L = 7 // tamanho da lajota no salão de 37 por 24
const AREAS: [string, number, Cor][] = [
  ['30 × 20', 600, 'azulClaro'],
  ['7 × 20', 140, 'coralClaro'],
  ['30 × 4', 120, 'coralClaro'],
  ['7 × 4', 28, 'azulClaro'],
]

export const aulas: AulaDoAluno[] = [
  {
    titulo: 'Como saber que não existe uma escolha melhor',
    assunto: 'Menor e maior',
    ideia:
      'Achar uma opção boa não prova que ela é a melhor. O que prova é a **lista completa**: todas as opções permitidas, em ordem, e um motivo claro para a lista acabar ali.',
    partes: [
      {
        t: 'A horta de quarenta metros quadrados',
        antes: [
          'André vai cercar uma horta retangular de 40 m^{2}, com lados inteiros em metros, e quer gastar o mínimo de tela. **Como ter certeza de que nenhum retângulo ficou de fora?**',
        ],
        fig: desenho(
          640,
          227,
          'Os quatro retângulos de 40 quadradinhos com a volta de cada um e, embaixo, os lados menores testados de 1 a 6',
          horta(40, 8, 1, 40, 14, 'azulClaro', 'volta'),
          horta(40, 62, 2, 20, 14, 'azulClaro', 'volta'),
          horta(346, 62, 4, 10, 14, 'azulClaro', 'volta'),
          horta(512, 62, 5, 8, 14, 'verdeClaro', 'volta'),
          txt(40, 191, 'lado menor:', { t: 16, a: 'start', p: 700 }),
          ...[1, 2, 3, 4, 5, 6].map((n, i) => teste(154 + i * 42, 185, n, 40 % n === 0)),
          txt(396, 191, 'do 7 em diante, o par se repete', { t: 16, a: 'start', p: 700 }),
        ),
        depois: [
          'Ande pelo lado menor. O 3 e o 6 não dividem 40. A partir do 7, o lado menor passaria do maior, e os pares só se repetiriam: a lista acaba. A menor volta (o perímetro) é **26 m**, no 5 × 8. Isso vale para lados inteiros.',
        ],
      },
      {
        t: 'O tapete de placas da sala',
        antes: [
          'Débora quer um tapete retangular de 34 placas com a menor borda. André usa a regra de quem monta piso: o formato mais parecido com um quadrado tem a menor borda. **A regra basta?**',
        ],
        fig: desenho(
          640,
          166,
          'O quadrado de 6 por 6, em que faltam 2 placas, e os dois tapetes que existem: 1 por 34, com borda 70, e 2 por 17, com borda 38',
          malha(24, 12, 6, 6, 16, (c, r) => (r === 5 && c > 3 ? 'coralClaro' : 'madeiraClara')),
          txt(72, 130, '6 × 6 = 36', { t: 17 }),
          txt(72, 152, 'faltam 2 placas', { t: 16, c: 'coral' }),
          divisoria(144, 6, 158),
          horta(160, 14, 1, 34, 14, 'madeiraClara', 'borda'),
          horta(160, 84, 2, 17, 14, 'verdeClaro', 'borda'),
          linhas(
            520,
            92,
            ['3, 4 e 5 não dividem 34.', 'Com 6, o outro lado', 'seria menor que 6.'],
            {
              t: 16,
              p: 700,
            },
          ),
        ),
        depois: [
          'Só há dois tapetes de 34 placas. A regra acertou: o 2 × 17 é o mais parecido com um quadrado, com borda de **38** lados de placa. Ela diz onde olhar e poupa tempo. A lista prova que não existe outro par.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a lista que parou cedo',
      quem: 'andre',
      diz: 'A volta da horta só vem caindo. Cheguei a 28 metros: é a menor.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de André em quatro linhas, com a terceira marcada como errada, e a linha 3 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Lado menor 1: volta 82. Lado menor 2: volta 44.',
            'O 3 não divide 40. Lado menor 4: 4 × 10, volta 28.',
            'A volta veio caindo: 28 é a menor.',
            'Compro 28 m de tela.',
          ],
          { t: 16, errada: 3, nova: 'Falta testar o 5 e o 6: o 5 × 8 tem volta 26.' },
        ),
      ),
      p: [
        'As contas estão certas. O que falta é um motivo para parar. Ver a volta cair mostra que vale a pena continuar; não mostra que ela chegou ao fim.',
        'O lado menor pode ir até 6, porque 7 × 7 = 49 já passa de 40. Restam o 5, que dá **26 m**, e o 6, que não divide 40. Agora a lista está completa, e André compra 2 m a menos.',
      ],
    },
    lembre: 'Para provar que é a melhor, liste todas as opções e diga **por que a lista acabou**.',
    vez: [
      {
        p: 'Um canteiro retangular de 28 m^{2} tem lados inteiros em metros. Liste os pares de lados e ache a menor volta.',
        linhas: 2,
        r: '1 × 28 dá volta 58; 2 × 14 dá 32; 4 × 7 dá 22. O 3 e o 5 não dividem 28, e 6 × 6 = 36 já passa. A menor volta é **22 m**.',
      },
      {
        p: 'Agora a tela é fixa: 18 m para cercar um retângulo com lados inteiros. Qual é a maior área possível? Liste os pares de lados.',
        linhas: 2,
        r: 'Os dois lados somam 18 ÷ 2 = 9. As áreas são 1 × 8 = 8, 2 × 7 = 14, 3 × 6 = 18 e 4 × 5 = 20. A maior é **20 m^{2}**.',
      },
      {
        p: 'Para um tapete de 45 placas, Júlio listou 1 × 45 e 3 × 15 e concluiu: “a menor borda é 36”. A lista está completa? Confira e corrija.',
        linhas: 2,
        r: 'Não está. O lado menor pode ir até 6, porque 7 × 7 = 49 passa de 45. Falta o 5: o 5 × 9 tem borda **28**. O 2, o 4 e o 6 não dividem 45.',
      },
    ],
    jogo: ['intermediario', 'Um muro no lugar da cerca'],
  },
  {
    titulo: 'Conjuntos que se sobrepõem',
    assunto: 'Conjuntos',
    ideia:
      'Quem está em dois grupos aparece nas duas listas. Para contar todas as pessoas, some os dois grupos e **tire uma vez** quem está nos dois: essas pessoas foram contadas em dobro.',
    partes: [
      {
        t: 'As duas listas de clientes',
        antes: [
          'No escritório de Débora, 41 clientes mandam as notas pelo aplicativo e 26, por e-mail. Esses números incluem 9 que usam os dois. **Quantos usam pelo menos um caminho?**',
        ],
        fig: desenho(
          640,
          170,
          'A barra de 41 do aplicativo e a barra de 26 do e-mail, com um trecho de 9 em comum. Juntas, elas cobrem 58',
          ret(348, 2, 94, 118, { c: 'coralClaro', r: 6 }),
          barra(30, 24, 38, [
            [320, 'só aplicativo: 32', 'azulClaro'],
            [90, '9', 'coral'],
          ]),
          txt(454, 49, 'aplicativo: 41', { t: 18, a: 'start', c: 'azul' }),
          txt(395, 17, 'nos dois', { t: 16, c: 'coral' }),
          barra(350, 74, 38, [
            [90, '9', 'coral'],
            [170, 'só e-mail: 17', 'amareloClaro'],
          ]),
          txt(338, 99, 'e-mail: 26', { t: 18, a: 'end', c: '#8a6500' }),
          chave(30, 610, 126, '41 + 26 − 9 = 58 clientes', { t: 19 }),
        ),
        depois: [
          '41 + 26 = 67 conta duas vezes os 9 do meio. Tirando 9, são **58**. Em símbolos, n(A ∪ B) = n(A) + n(B) − n(A ∩ B): n é “quantos há”; a **união**, A ∪ B, é quem está em pelo menos um grupo; a **interseção**, A ∩ B, é quem está nos dois.',
        ],
      },
      {
        t: 'O desenho e a conta das vendas',
        antes: [
          'No mês, 82 clientes compraram tinta, 65 compraram pincel, e 40 deles compraram os dois. **Quantos clientes foram? E quantos levaram só pincel?**',
        ],
        fig: desenho(
          640,
          184,
          'Dois círculos que se cruzam: 42 só tinta, 40 nos dois e 25 só pincel. Ao lado, as contas de Débora e de André, que dão 107',
          conjuntos(140, 104, 62, ['tinta: 82', 'pincel: 65'], [42, 40, 25]),
          rosto('debora', 314, 50, 25),
          quadro(352, 22, 270, ['por regiões', '42 + 40 + 25 = 107'], {
            t: 18,
            fundo: 'azulClaro',
          }),
          rosto('andre', 314, 136, 25),
          quadro(352, 108, 270, ['de uma vez', '82 + 65 − 40 = 107'], {
            t: 18,
            fundo: 'amareloClaro',
          }),
        ),
        depois: [
          '**Débora** começa pelo meio: 40 nos dois. Daí vêm 82 − 40 = 42 só tinta e 65 − 40 = 25 só pincel. **André** soma os grupos e tira os 40 repetidos. Os dois acham **107**. O desenho já responde quantos levaram só pincel, **25**. A conta vai direto ao total.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: a pesquisa do condomínio',
      quem: 'debora',
      diz: 'Se 31 querem o bicicletário, então 31 querem só o bicicletário.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora em quatro linhas, com a terceira marcada como errada, e a linha 3 corrigida',
        solucao(
          10,
          2,
          620,
          [
            '45 moradores responderam: 31 querem bicicletário e 24, academia.',
            '31 + 24 = 55, que são 10 a mais que 45: 10 querem os dois.',
            'Só bicicletário: 31. Só academia: 24. Os dois: 10.',
            '31 + 24 + 10 = 65 moradores para chamar.',
          ],
          { t: 16, errada: 3, nova: 'Só bicicletário: 31 − 10 = 21. Só academia: 24 − 10 = 14.' },
        ),
      ),
      p: [
        'Cada morador que respondeu quer pelo menos uma das obras, então a linha 2 está certa. O erro vem depois: os 10 que querem os dois já estão **dentro** dos 31 e dentro dos 24.',
        'O total mostra o problema: 65 é mais gente do que as 45 pessoas que responderam. Com as regiões certas, 21 + 10 + 14 = **45**, e a conta fecha.',
      ],
    },
    lembre: 'Some os grupos e tire **uma vez** quem está nos dois. Para “só A”, tire os dois de A.',
    vez: [
      {
        p: 'Num cursinho, 34 alunos fazem inglês, 23 fazem espanhol, e 11 deles fazem os dois. Quantos fazem pelo menos um dos dois idiomas?',
        linhas: 1,
        r: '34 + 23 − 11 = **46 alunos**. Os 11 estavam nas duas listas e saem uma vez.',
      },
      {
        p: 'Num prédio, 48 moradores têm carro, 30 têm bicicleta, e 19 deles têm os dois. Quantos têm só carro? E só bicicleta?',
        linhas: 2,
        onde: 'Só carro e só bicicleta:',
        r: 'Só carro: 48 − 19 = **29**. Só bicicleta: 30 − 19 = **11**.',
      },
      {
        p: 'De 60 funcionários, 38 usam ônibus, 27 usam metrô e 5 não usam nenhum dos dois. Júlio diz: “38 + 27 = 65, então 5 usam os dois”. Confira e corrija.',
        linhas: 2,
        r: 'Está errado. Só 60 − 5 = 55 pessoas usam pelo menos um dos dois, e a soma 65 passa disso em 10. São **10 pessoas** que usam os dois.',
      },
    ],
    jogo: ['basico', 'Ônibus, bicicleta ou nenhum dos dois'],
  },
  {
    titulo: 'Somar e subtrair entendendo as trocas',
    assunto: 'Trocas',
    ideia:
      'Cada algarismo vale pela casa em que está. Quando falta para tirar, **troque 1 da casa maior por 10 da casa seguinte**. A troca muda a escrita do número, não o valor dele.',
    partes: [
      {
        t: 'O fio que saiu do estoque',
        antes: [
          'Havia 7 004 m de fio no estoque, e saíram 2 836 m. Nas unidades, 4 não dá para tirar 6. As dezenas e as centenas estão em zero. **De onde vem a troca?**',
        ],
        fig: desenho(
          640,
          178,
          'Tabela com milhar, centena, dezena e unidade: 7004 vira 6, 9, 9 e 14; tirando 2836, sobra 4168. Ao lado, as três trocas em cadeia',
          tabela(
            8,
            6,
            [92, 73, 73, 73, 73],
            [
              ['', 'milhar', 'centena', 'dezena', 'unidade'],
              ['7 004', 7, 0, 0, 4],
              ['com trocas', 6, 9, 9, 14],
              ['saíram', 2, 8, 3, 6],
              ['sobram', 4, 1, 6, 8],
            ],
            {
              h: 33,
              t: 16,
              marca: (l, c) =>
                l === 2 ? 'amareloClaro' : l === 4 ? 'verdeClaro' : l && !c ? 'fundo' : null,
            },
          ),
          ...[
            ['1 milhar = 10 centenas', 'ficam 9 centenas'],
            ['1 centena = 10 dezenas', 'ficam 9 dezenas'],
            ['1 dezena = 10 unidades', '10 + 4 = 14 unidades'],
          ].map(
            (ls, i) =>
              quadro(408, 4 + i * 60, 224, ls, { t: 16, h: 46, fundo: 'papel' }) +
              (i < 2 ? seta(520, 51 + i * 60, 520, 62 + i * 60, { b: 'coral', e: 2.6 }) : ''),
          ),
        ),
        depois: [
          'Do milhar: ele vira 9 centenas, 9 dezenas e 10 unidades, que juntas ainda valem 1 000. O número continua 7 004. Agora dá para tirar em cada casa, e sobram **4 168 m**. Some de volta para conferir: 4 168 + 2 836 = 7 004.',
        ],
      },
      {
        t: 'Arredondar ou trocar',
        antes: [
          'André juntou R$ 7 002 para uma moto e paga R$ 2 549 de entrada. Ele arredonda para 2 550 e acerta no fim. Débora arma a conta com trocas. **Quanto sobra?**',
        ],
        fig: desenho(
          640,
          176,
          'À esquerda, André tira 2550 de 7002, chega a 4452 e devolve 1: 4453. À direita, a conta armada de Débora com as trocas, que também dá 4453',
          rosto('andre', 32, 34, 24),
          txt(66, 40, 'arredondar e acertar', { t: 17, a: 'start', c: 'azul' }),
          ...['7 002', '4 452', '4 453'].map((n, i) =>
            quadro(8 + i * 138, 92, 82, [n], {
              t: 21,
              h: 44,
              p: 800,
              fundo: i === 2 ? 'verdeClaro' : 'papel',
            }),
          ),
          seta(94, 114, 140, 114),
          txt(118, 84, '− 2 550', { t: 17, c: 'azul' }),
          txt(118, 158, 'tirou 1 a mais', { t: 15, p: 700 }),
          seta(232, 114, 278, 114, { b: 'verde' }),
          txt(256, 84, '+ 1', { t: 17, c: 'verde' }),
          txt(256, 158, 'devolve 1', { t: 15, p: 700 }),
          divisoria(394, 6, 170),
          rosto('debora', 428, 34, 24),
          txt(436, 78, 'trocar', { t: 17, c: 'azul' }),
          ...['6', '9', '9', '12'].map((n, i) =>
            txt(593 - (3 - i) * 23.8, 32, n, { t: 18, c: 'coral' }),
          ),
          armada(593, 68, '−', ['7002', '2549', '4453'], { t: 33 }),
        ),
        depois: [
          'Tirar 2 550 é tirar 1 a mais; por isso André devolve 1. Os dois acham **R$ 4 453**. Arredondar ajuda quando o número está perto de um redondo: com 2 537, seria preciso devolver 13. As trocas servem para quaisquer números.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: os quilômetros do carro',
      quem: 'debora',
      diz: 'De 0 não dá para tirar 2. Então eu faço 2 menos 0.',
      fig: desenho(
        640,
        alturaDaSolucao(5, 16) + 4,
        'A solução de Débora em quatro linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'O painel foi de 40 120 a 41 003. Unidades: 3 − 0 = 3.',
            'Dezenas: 0 − 2 não dá; faço 2 − 0 = 2.',
            'Centenas: 0 − 1 não dá; faço 1 − 0 = 1. Milhares: 1 − 0 = 1.',
            'O carro rodou 1 123 km.',
          ],
          { t: 16, errada: 2, nova: 'Troco 1 milhar por 9 centenas e 10 dezenas: 10 − 2 = 8.' },
        ),
      ),
      p: [
        'Tirar 2 de 0 e tirar 0 de 2 são contas diferentes. A linha 2 inverteu a ordem em vez de trocar, e a linha 3 repetiu a inversão. Somar de volta denuncia: 40 120 + 1 123 = 41 243, e o painel marca 41 003.',
        'Com a troca, ficam 8 dezenas, 9 − 1 = 8 centenas e nenhum milhar: **883 km**. E 40 120 + 883 = 41 003.',
      ],
    },
    lembre: 'Faltou numa casa? Troque 1 da casa maior por 10. No fim, **some de volta**.',
    vez: [
      {
        p: 'Uma bobina tinha 5 003 m de cabo, e saíram 1 647 m. Quantos metros sobraram? Confira somando.',
        linhas: 1,
        r: '5 003 vira 4 milhares, 9 centenas, 9 dezenas e 13 unidades. Sobram **3 356 m**, e 3 356 + 1 647 = 5 003.',
      },
      {
        p: 'Calcule 6 001 − 1 998 de cabeça: arredonde o 1 998, tire e acerte no fim. Escreva os passos.',
        linhas: 2,
        r: '6 001 − 2 000 = 4 001. Tirou 2 a mais, então devolve 2: **4 003**.',
      },
      {
        p: 'Júlio escreveu 8 020 − 3 654 = 5 634. Some de volta para conferir. Se estiver errado, diga o que ele fez e corrija.',
        linhas: 2,
        r: '5 634 + 3 654 = 9 288, e não 8 020. Onde faltava, ele tirou o menor do maior: 4 − 0, 5 − 2 e 6 − 0. Com as trocas, o resultado é **4 366**, e 4 366 + 3 654 = 8 020.',
      },
    ],
    jogo: ['intermediario', 'Subtração com zeros no meio'],
  },
  {
    titulo: 'Multiplicação pela decomposição dos fatores',
    assunto: 'Multiplicação',
    ideia:
      'Fatores são os números que se multiplicam. Corte cada um em dezenas e unidades: o retângulo da conta vira **quatro áreas**. Some as quatro, e nenhum pedaço fica de fora.',
    partes: [
      {
        t: 'O salão que o atalho não cobria',
        antes: [
          'Um salão leva 37 fileiras de 24 lajotas. Um atalho junta dezena com dezena e unidade com unidade: 30 × 20 + 7 × 4 = 628. **Que parte do chão ficou sem lajota?**',
        ],
        fig: desenho(
          640,
          212,
          'O salão de 37 por 24 cortado em quatro retângulos: 600, 140, 120 e 28. O 140 e o 120 estão marcados como esquecidos pelo atalho',
          ...[
            [0, 0, 30, 20],
            [30, 0, 7, 20],
            [0, 20, 30, 4],
            [30, 20, 7, 4],
          ].map(
            ([a, b, w, h], i) =>
              ret(64 + a! * L, 30 + b! * L, w! * L, h! * L, {
                c: AREAS[i]![2],
                b: 'noite',
                e: 2,
              }) +
              txt(64 + (a! + w! / 2) * L, 30 + (b! + h! / 2) * L + 6, AREAS[i]![1], {
                t: i ? 17 : 24,
              }),
          ),
          txt(64 + 15 * L, 22, '30', { t: 18, c: 'azul' }),
          txt(64 + 33.5 * L, 22, '7', { t: 18, c: 'azul' }),
          txt(54, 30 + 10 * L + 6, '20', { t: 18, c: 'azul', a: 'end' }),
          txt(54, 30 + 22 * L + 6, '4', { t: 18, c: 'azul', a: 'end' }),
          ...AREAS.map(
            ([conta, v, c], i) =>
              ret(372, 18 + i * 34, 22, 22, { c, b: 'noite', e: 1.8 }) +
              txt(404, 35 + i * 34, `${conta} = ${v}`, { t: 19, a: 'start' }) +
              (c === 'coralClaro'
                ? txt(622, 35 + i * 34, 'faltou', { t: 17, a: 'end', c: 'coral' })
                : ''),
          ),
          traco(
            [
              [372, 160],
              [622, 160],
            ],
            { e: 2.4 },
          ),
          txt(404, 188, 'o chão todo = 888', { t: 21, a: 'start', c: 'verde' }),
        ),
        depois: [
          'Faltaram as duas faixas: 7 × 20 = 140 e 30 × 4 = 120. O chão todo leva **888 lajotas**. Vale para quaisquer números: (a + b)(c + d) = ac + ad + bc + bd. Cada pedaço de um lado encontra cada pedaço do outro uma vez.',
        ],
      },
      {
        t: 'A conta armada e as quatro áreas',
        antes: [
          'Débora fecha o vale-transporte de uma funcionária: 26 dias a R$ 35 por dia. André arma a conta. Débora soma as quatro áreas. **Onde estão as quatro áreas na conta armada?**',
        ],
        fig: desenho(
          640,
          196,
          'A conta armada de 35 vezes 26, com as linhas 210 e 700. A linha 210 junta 6 vezes 30 e 6 vezes 5; a linha 700 junta 20 vezes 30 e 20 vezes 5. Total 910',
          ret(74, 76, 92, 38, { c: 'amareloClaro', r: 6 }),
          ret(74, 118, 92, 38, { c: 'verdeClaro', r: 6 }),
          ...(
            [
              ['35', 28],
              ['26', 60],
              ['210', 105],
              ['700', 147],
              ['910', 188],
            ] as [string, number][]
          ).flatMap(([n, y], i) =>
            [...n].map((a, k) =>
              txt(150 - (n.length - 1 - k) * 22, y, a, { t: 29, c: i === 4 ? 'azul' : 'noite' }),
            ),
          ),
          txt(92, 60, '×', { t: 28 }),
          ...[70, 160].map((y) =>
            traco(
              [
                [70, y],
                [170, y],
              ],
              { e: 2.6 },
            ),
          ),
          seta(228, 95, 180, 95, { b: 'cinza', e: 2.4 }),
          seta(228, 137, 180, 137, { b: 'cinza', e: 2.4 }),
          txt(326, 64, '30', { t: 18, c: 'azul' }),
          txt(516, 64, '5', { t: 18, c: 'azul' }),
          barra(
            236,
            76,
            38,
            [
              [180, '6 × 30 = 180', 'amareloClaro'],
              [160, '6 × 5 = 30', 'amareloClaro'],
            ],
            { t: 18 },
          ),
          barra(
            236,
            118,
            38,
            [
              [180, '20 × 30 = 600', 'verdeClaro'],
              [160, '20 × 5 = 100', 'verdeClaro'],
            ],
            { t: 18 },
          ),
          txt(610, 101, '6 dias', { t: 16, p: 700 }),
          txt(610, 143, '20 dias', { t: 16, p: 700 }),
          txt(406, 186, 'estimativa: 30 × 30 = 900', { t: 18, c: 'verde' }),
        ),
        depois: [
          'Cada linha da conta junta duas áreas: 210 = 180 + 30 e 700 = 600 + 100. O total é **R$ 910**. A segunda linha termina em zero porque o 2 do 26 vale 20. A estimativa, 900, está perto: é um bom sinal.',
        ],
      },
    ],
    engano: {
      t: 'Conferir a solução: o zero que sumiu',
      quem: 'andre',
      diz: 'São 29 fileiras de 33 lajotas: 9 vezes 33, mais 2 vezes 33.',
      fig: desenho(
        640,
        alturaDaSolucao(4, 16) + 4,
        'A solução de André em três linhas, com a segunda marcada como errada, e a linha 2 corrigida',
        solucao(
          10,
          2,
          620,
          [
            'Começo pelo 9 do 29: 9 × 33 = 297.',
            'Agora o 2 do 29: 2 × 33 = 66.',
            '297 + 66 = 363 lajotas para o depósito.',
          ],
          { t: 16, errada: 2, nova: 'O 2 do 29 vale 20: 20 × 33 = 660.' },
        ),
      ),
      p: [
        'O 2 está na casa das dezenas: são 20 fileiras, e não 2. A linha 2 deixou 18 fileiras sem lajota. Com 660, o total é 297 + 660 = **957 lajotas**.',
        'Uma estimativa antes da conta pega esse erro na hora: 30 × 33 = 990. A resposta tem de ficar um pouco abaixo de 990, e 363 está longe disso.',
      ],
    },
    lembre: 'Duas partes vezes duas partes dão **quatro** produtos. Estime antes da conta.',
    vez: [
      {
        p: 'Um auditório tem 34 fileiras de 27 cadeiras. Escreva cada área no desenho e ache o total de cadeiras.',
        fig: desenho(
          600,
          118,
          'Retângulo cortado em quatro partes, com os lados 30 e 4 em cima e 20 e 7 à esquerda. As áreas estão em branco',
          ...[
            [0, 0, 300, 66],
            [300, 0, 40, 66],
            [0, 66, 300, 23],
            [300, 66, 40, 23],
          ].map(([a, b, w, h]) => ret(140 + a!, 24 + b!, w!, h!, { c: 'papel', b: 'noite', e: 2 })),
          txt(290, 17, '30', { t: 17, c: 'azul' }),
          txt(460, 17, '4', { t: 17, c: 'azul' }),
          txt(130, 63, '20', { t: 17, c: 'azul', a: 'end' }),
          txt(130, 108, '7', { t: 17, c: 'azul', a: 'end' }),
        ),
        r: '30 × 20 = 600, 4 × 20 = 80, 30 × 7 = 210 e 4 × 7 = 28. Total: **918 cadeiras**.',
      },
      {
        p: 'Um serviço paga R$ 48 por dia. Quanto dá em 23 dias? Escreva antes uma estimativa.',
        linhas: 1,
        onde: 'Estimativa e total:',
        r: 'Estimativa: 50 × 20 = 1 000. Conta: 800 + 160 + 120 + 24 = **R$ 1 104**, que fica perto.',
      },
      {
        p: 'Para 52 × 16, Júlio fez 50 × 10 + 2 × 6 = 512. Que partes ficaram de fora? Qual é o total certo?',
        linhas: 2,
        r: 'Ficaram de fora 50 × 6 = 300 e 2 × 10 = 20. O certo é 512 + 300 + 20 = **832**.',
      },
    ],
    jogo: ['intermediario', 'Retângulo partido em quatro'],
  },
]
