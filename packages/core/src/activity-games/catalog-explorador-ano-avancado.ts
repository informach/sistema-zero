import type { FaiscaCatalogActivity } from './catalog'
import { montarJogosDoAno, type RodadaEscrita } from './catalog-explorador-ano'
import {
  figuras,
  historia,
  pecas,
  respostasDa,
  rodadaDoAno,
  textos,
} from './explorador/ano-rodadas'

/**
 * Catálogo editorial do Explorador · Avançado, paradas 19 a 32 (o conteúdo da BNCC do 2º e do 3º
 * ano e da prova que as 18 primeiras não cobriam). Leva as soluções: uso exclusivo do gerador de
 * manifesto, dos testes e do Admin.
 */
const JOGOS: readonly (readonly [string, readonly RodadaEscrita[]])[] = [
  [
    'cofre-dos-milhares',
    [
      [
        'Há 9 centenas, 14 dezenas e 10 unidades. Troque até cada casa ter menos de 10.',
        'Comece pelas unidades. Uma troca pode pedir outra.',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 9, 14, 10], alvo: 1050, casas: 4 },
          'Isso! 900 mais 140 mais 10 são 1050. Uma troca puxou a outra.',
        ),
      ],
      [
        'Agora do maior para o menor. Toque nos números.',
        [
          'O milhar é igual em todos. Vá para a casa seguinte.',
          'Do 2034 ao 2040 são 6. E do 2040 ao 2043?',
        ],
        rodadaDoAno(
          { tipo: 'ordenar', itens: textos('2034', '2304', '2043', '2340') },
          'Isso! De 2034 até 2043 são 9: do 34 ao 43.',
          {
            certo: [3, 1, 2, 0],
            depois: 'Quanto falta de 2034 até 2043?',
            cartas: [
              ['1', 'A dezena subiu 1, mas a unidade também mudou.'],
              ['9', ''],
              ['11', 'Do 34 ao 43 é menos que 10.'],
            ],
          },
        ),
      ],
      [
        'Um número tem 3 algarismos. A unidade é zero. A centena é o dobro da dezena. A soma dos algarismos é 6. Qual é?',
        'Ache dois números em que um é o dobro do outro e juntos dão 6.',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 0, 0, 0], alvo: 420, casas: 3 },
          'Isso! 4 é o dobro de 2, e 4 mais 2 mais 0 são 6.',
          {
            cartao: {
              brinquedo: 'Monte um número e confira as três pistas.',
              opcoes: [
                [240, 'A centena é que é o dobro.'],
                [330, 'A centena não é o dobro da dezena.'],
                [402, 'A unidade precisa ser zero.'],
                [420, ''],
                [600, 'Seis não é o dobro de zero.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'salto-do-sapo-gigante',
    [
      [
        'Esta reta vai de 1000 a 2000. Leve o pino até o 1450.',
        'As marcas andam de 100 em 100. O 1450 fica entre duas.',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 1000,
            max: 2000,
            marcas: 100,
            inicio: 1000,
            alvo: 1450,
            saltos: [100, 50],
            mostraAlvo: false,
          },
          'Isso! 4 saltos de 100 e um de 50.',
        ),
      ],
      [
        'O sapo só salta de 60 em 60. Leve-o até a bandeira e conte os saltos.',
        ['Conte em voz alta a cada salto.', 'Conte de novo: 60, 120, 180… até o 480.'],
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 0,
            max: 600,
            marcas: 60,
            inicio: 0,
            alvo: 480,
            saltos: [60],
            mostraAlvo: true,
          },
          'Isso! 8 saltos de 60 chegam ao 480.',
          {
            depois: 'Quantos saltos de 60 vão do 0 ao 480?',
            cartas: [
              ['6', 'Seis saltos chegam ao 360.'],
              ['8', ''],
              ['10', 'Dez saltos chegam ao 600.'],
            ],
          },
        ),
      ],
      [
        'Um sapo está no 150 e outro no 450. Eles saltam do mesmo tamanho e se encontram no meio. Onde?',
        'A distância entre eles é 300. Cada um anda a metade.',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 100,
            max: 500,
            marcas: 50,
            inicio: 150,
            alvo: 300,
            saltos: [50],
            mostraAlvo: false,
          },
          'Isso! Cada um anda 150: o encontro é no 300.',
          {
            cartao: {
              brinquedo: 'Leve o pino até ficar tão longe do 150 quanto do 450.',
              opcoes: [
                [225, 'Está mais perto do 150.'],
                [250, 'Está mais perto do 150.'],
                [300, ''],
                [350, 'Está mais perto do 450.'],
                [600, 'Somou os dois lugares.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'conta-escondida',
    [
      [
        'De 500, tire 236. Não há dezenas nem unidades: abra 1 centena.',
        'Abra a centena em 10 dezenas e uma dezena em 10 unidades.',
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 5, 0, 0],
            alvo: 264,
            casas: 3,
            conta: { a: 500, b: 236, op: '-' },
          },
          'Isso! 500 menos 236 são 264. E 264 mais 236 volta para 500.',
        ),
      ],
      [
        'Monte três contas de mais que dão 500. 300 + 200 e 200 + 300 contam como a mesma.',
        [
          'Aumente um número e diminua o outro do mesmo tanto.',
          'Faça a conta de cada lado do sinal e compare.',
        ],
        rodadaDoAno(
          { tipo: 'contas', op: '+', alvo: 500, quantas: 3, max: 500, passo: 50 },
          'Isso! Se um número ganha 50 e o outro perde 50, o total não muda.',
          {
            depois: '450 + 50 = 400 + 100. O que o sinal de igual diz?',
            cartas: [
              ['Que a conta acabou', 'Depois do igual ainda há uma conta.'],
              ['Que os dois lados valem o mesmo', ''],
              ['Que os números são os mesmos', 'Os números mudaram. O total é que é o mesmo.'],
            ],
          },
        ),
      ],
      [
        'Pensei num número, somei 58 e deu 134. Em que número pensei?',
        'Volte o filme: se somou 58, agora tire 58.',
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 1, 3, 4],
            alvo: 76,
            casas: 3,
            conta: { a: 134, b: 58, op: '-' },
          },
          'Isso! 134 menos 58 são 76. E 76 mais 58 são 134.',
          {
            cartao: {
              cena: { fileiras: [textos('? + 58 = 134')] },
              brinquedo: 'De 134, tire 58. Abra o que precisar.',
              opcoes: [
                [76, ''],
                [84, 'Tirou 4 de 8 em vez de abrir uma dezena.'],
                [86, 'Esqueceu que abriu uma dezena.'],
                [176, 'Esqueceu que abriu a centena.'],
                [192, 'Somou de novo. Precisa voltar.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'fileiras-do-desfile',
    [
      [
        'Monte 7 vezes 4.',
        'Se 5 vezes 4 são 20, faltam 2 fileiras.',
        rodadaDoAno(
          { tipo: 'grupos', figura: 'bandeira', grupos: 7, cada: 4, mexe: 'ambos' },
          'Isso! 20 mais 8: 28.',
        ),
      ],
      [
        'Invente um problema de compra com duas contas: 4 vezes 6, menos 5.',
        [
          'Primeiro, quantas coisas e o preço de cada uma. Depois, o que diminui o total.',
          'Ache o total das bolas. Depois tire o desconto.',
        ],
        rodadaDoAno(
          {
            tipo: 'problema',
            partes: historia(
              ['A Debinha', 'O Dedé', 'O Zappy'],
              'comprou',
              ['4 bolas', '6 bolas', '5 bolas'],
              'de',
              ['4 reais', '5 reais', '6 reais'],
              'cada uma.',
              ['Pagou mais uma entrega de', 'Teve um desconto de'],
              ['6 reais', '5 reais', '4 reais'],
              '.',
              ['Quanto pagou?', 'Quantas bolas comprou?'],
            ),
          },
          'Isso! 4 vezes 6 são 24. Com o desconto de 5, são 19 reais.',
          {
            aceita: [[0, 1, 2], [0], [2], [1], [1], [0]],
            // 6 bolas de 4 reais também dão 24.
            outroJeito: [[0, 1, 2], [1], [0], [1], [1], [0]],
            porItem: [
              '',
              'A conta é 4 vezes 6. Confira quantas bolas são.',
              'A conta é 4 vezes 6. Confira o preço de cada bola.',
              'A segunda conta é de menos. A entrega aumenta o total.',
              'O desconto é o número que vem depois do menos.',
              'Isso a história já diz. Pergunte quanto a pessoa pagou.',
            ],
            depois: 'Qual é a resposta do seu problema?',
            cartas: [
              ['5 reais', 'Somou 4 e 6 e depois tirou 5. A primeira conta é de vezes.'],
              ['19 reais', ''],
              ['24 reais', 'Esse é o total antes do desconto.'],
              ['29 reais', 'O desconto diminui o total.'],
            ],
          },
        ),
      ],
      [
        'São 4 caixas. Cada caixa tem 3 pacotes, e cada pacote tem 5 lápis. Quantos lápis há?',
        'Primeiro os pacotes, depois os lápis.',
        rodadaDoAno(
          {
            tipo: 'grupos',
            figura: 'pacote-lapis',
            grupos: 4,
            cada: 3,
            mexe: 'ambos',
            nomes: ['caixas', 'pacotes em cada caixa'],
          },
          'Isso! 4 vezes 3 são 12 pacotes. 12 vezes 5 são 60 lápis.',
          {
            cartao: {
              cena: { valores: [4, 3] },
              brinquedo: 'Cada fileira é uma caixa. Cada pacote tem 5 lápis. Monte as 4 caixas.',
              opcoes: [
                [12, 'Esses são os pacotes.'],
                [20, 'Faltaram os 3 pacotes de cada caixa.'],
                [30, 'Contou só a metade dos pacotes.'],
                [35, 'Some de 5 em 5 para cada pacote. São 12.'],
                [60, ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'heranca-das-moedas',
    [
      [
        'Que valores dá para pagar com este dinheiro, sem receber troco?',
        [
          'Comece com uma nota só. Depois junte duas e, por fim, as três.',
          'Conte também 1, 2 e 5 reais: cada um usa uma peça só.',
        ],
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('3 reais', '4 reais', '6 reais', '7 reais', '8 reais', '9 reais'),
            destinos: textos('dá para pagar', 'não dá'),
            pistas: ['Você tem: uma nota de 5 reais, uma nota de 2 reais e uma moeda de 1 real.'],
          },
          'Isso! Dá para pagar 1, 2, 3, 5, 6, 7 e 8 reais: são 7 valores.',
          {
            certo: [0, 1, 0, 0, 0, 1],
            porItem: [
              '2 mais 1 são 3.',
              'Com 2 e 1 dá 3. O próximo valor já usa a nota de 5.',
              '5 mais 1 são 6.',
              '5 mais 2 são 7.',
              '5 mais 2 mais 1 são 8.',
              'As três peças juntas somam 8.',
            ],
            depois: 'De 1 até 8 reais, quantos valores diferentes dá para pagar?',
            cartas: [
              ['3', 'Três são as peças. Elas também podem se juntar.'],
              ['4', 'Faltou contar 1, 2 e 5 reais, com uma peça só.'],
              ['7', ''],
              ['8', 'O 4 não dá para pagar.'],
            ],
          },
        ),
      ],
      [
        'Reparta 27 estrelas em 3 partes iguais.',
        [
          'Dê uma para cada parte, até acabar.',
          'Chegaram mais 2 estrelas. Dá uma para cada parte?',
        ],
        rodadaDoAno(
          { tipo: 'partes', figura: 'estrela', total: 27, partes: 3 },
          'Isso! 27 cabe certinho. As outras 2 não dão uma para cada parte: sobram.',
          {
            depois: 'E 29 estrelas em 3 partes iguais? Quantas sobram?',
            cartas: [
              ['0', '29 tem 2 a mais que 27.'],
              ['2', ''],
              ['9', 'Nove é quanto fica em cada parte.'],
            ],
          },
        ),
      ],
      [
        '5 crianças dividiram um pacote. Cada uma ganhou 8 biscoitos. E se fossem só 4 crianças? Quantos cada uma ganharia?',
        'Descubra primeiro quantos biscoitos há no pacote.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'bolinha', total: 40, partes: 4 },
          'Isso! 5 vezes 8 são 40. 40 para 4 crianças dá 10.',
          {
            cartao: {
              brinquedo: 'O pacote tem 40 biscoitos. Reparta entre 4 crianças.',
              opcoes: [
                [7, 'Com menos crianças, cada uma ganha mais.'],
                [8, 'Isso é com 5 crianças.'],
                [9, 'Uma criança a menos deixa 8 biscoitos para repartir entre 4.'],
                [10, ''],
                [40, 'Esse é o pacote inteiro.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'mapa-do-terreno',
    [
      [
        'São 20 quadrados. Pinte a décima parte deles.',
        ['Reparta 20 em 10 partes iguais.', 'Quantas vezes esse pedaço cabe no inteiro?'],
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 20, alvo: 2, colunas: 5 },
          'Isso! A décima parte é 2. Duas décimas partes são 4, e 4 é a quinta parte de 20.',
          {
            depois: 'Duas décimas partes juntas formam…',
            cartas: [
              ['a quinta parte', ''],
              ['a metade', 'A metade de 20 são 10. Duas décimas partes são 4.'],
              ['a quarta parte', 'A quarta parte de 20 são 5. Duas décimas partes são 4.'],
            ],
          },
        ),
      ],
      [
        'O terreno tem 12 quadrados. Pinte a terça parte. Depois, pinte a metade do que sobrou.',
        'Reparta os 12 em 3 partes iguais e pinte uma. Conte quantos sobraram.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 12, alvo: 8, colunas: 4 },
          'Isso! A terça parte de 12 são 4. Sobraram 8, e a metade de 8 são 4. Ao todo, 8 pintados.',
        ),
      ],
      [
        'Uma barra tem 16 quadradinhos. Comi a metade e depois a metade do que sobrou. Quantos ficaram?',
        'A segunda metade é só do que sobrou.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 16, alvo: 12, colunas: 4 },
          'Isso! Ficaram 8 e, depois, 4. Comi 12.',
          {
            cartao: {
              brinquedo: 'Pinte os que foram comidos: primeiro 8, depois a metade do resto.',
              opcoes: [
                [0, 'A segunda metade é só do que sobrou.'],
                [2, 'Repartiu uma vez a mais.'],
                [4, ''],
                [8, 'Parou na primeira metade.'],
                [12, 'Esses foram comidos.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'torre-do-arquiteto',
    [
      [
        'Prisma tem duas faces iguais, uma em cada ponta, e lados retangulares. Quais caixas abertas formam um prisma?',
        [
          'Comece pelas que têm círculo ou triângulo.',
          'Conte a face de cima, a de baixo e as que ficam em volta.',
        ],
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras(
              'planta-cilindro',
              'planta-cubo',
              'planta-piramide',
              'planta-paralelepipedo',
              'planta-cone',
            ),
            destinos: textos('forma um prisma', 'não forma'),
          },
          'Isso! O cubo e o bloco retangular são prismas, e cada um tem 6 faces.',
          {
            certo: [1, 0, 1, 0, 1],
            porItem: [
              'Este tem círculos. O prisma só tem faces planas com lados retos.',
              'Quadrado também é retângulo. As duas pontas são iguais.',
              'Os triângulos se juntam numa ponta só.',
              'As duas pontas são iguais e os lados são retângulos.',
              'Este tem um círculo e termina numa ponta.',
            ],
            depois: 'Os dois prismas são o cubo e o bloco retangular. Quantas faces tem cada um?',
            cartas: [
              ['4', 'Quatro ficam em volta. Conte também a de cima e a de baixo.'],
              ['6', ''],
              ['8', 'Oito são os vértices, os cantos.'],
            ],
          },
        ),
      ],
      [
        'Quantos vértices tem cada sólido? Vértice é o canto onde as arestas se encontram.',
        [
          'Conte também os cantos escondidos atrás.',
          'Conte as de cima, as de baixo e as que ligam as duas.',
        ],
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('cubo', 'piramide', 'cilindro', 'paralelepipedo'),
            destinos: textos('8 vértices', '5 vértices', 'nenhum vértice'),
          },
          'Isso! O cubo tem 4 arestas em cima, 4 embaixo e 4 em pé: 12.',
          {
            certo: [0, 1, 2, 0],
            depois: 'Quantas arestas tem o cubo?',
            cartas: [
              ['6', 'Seis são as faces.'],
              ['8', 'Oito são os vértices.'],
              ['12', ''],
            ],
          },
        ),
      ],
      [
        'No dado, duas faces opostas somam 7. A face de cima mostra 2. Que número está embaixo?',
        'Dois mais quanto dá 7?',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('4', '5', '6'),
            destinos: textos('oposta ao 1', 'oposta ao 2', 'oposta ao 3'),
            unico: true,
          },
          'Isso! 2 mais 5 são 7. O 5 está embaixo.',
          {
            certo: [2, 1, 0],
            cartao: {
              brinquedo: 'Leve cada número à face oposta. Cada par soma 7.',
              opcoes: [
                [1, 'O 1 fica oposto ao 6.'],
                [2, 'O 2 está em cima.'],
                [5, ''],
                [7, 'Sete é a soma das duas.'],
                [9, 'O dado vai só até 6.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'detetive-dos-lados',
    [
      [
        'Três lados, quatro lados ou mais? Separe as seis figuras.',
        'Marque um lado com o dedo e conte até voltar a ele.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: [
              { figura: 'losango' },
              { figura: 'hexagono' },
              { figura: 'triangulo', gira: 90 },
              { figura: 'trapezio' },
              { figura: 'pentagono' },
              { figura: 'paralelogramo' },
            ],
            destinos: textos('3 lados', '4 lados', 'mais de 4'),
          },
          'Isso! Losango, trapézio e paralelogramo têm 4 lados.',
          {
            certo: [1, 2, 0, 1, 2, 1],
          },
        ),
      ],
      [
        'Deslize a figura 5 casas para a direita e 1 para cima.',
        ['Leve uma casa por vez.', 'Compare as duas: o tamanho, a forma e o lugar.'],
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'deslizar',
            colunas: 10,
            linhas: 5,
            modelo: [11, 12, 21, 31, 32],
            desloca: [5, -1],
          },
          'Isso! Só o lugar mudou. Lados, cantos e posição ficaram iguais: é uma translação.',
          {
            depois: 'O que mudou quando a figura deslizou?',
            cartas: [
              ['só o lugar', ''],
              ['o tamanho', 'Conte as casas: a quantidade é a mesma.'],
              ['o lado para onde ela olha', 'Isso acontece no espelho, não ao deslizar.'],
            ],
          },
        ),
      ],
      [
        'Quantos quadrados há nesta figura? Conte os pequenos e o grande.',
        'Não esqueça o quadrado grande.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 4, alvo: 4, colunas: 2 },
          'Isso! 4 pequenos e 1 grande: 5 quadrados.',
          {
            cartao: {
              brinquedo: 'Pinte todos os pequenos. Que figura eles formam juntos?',
              opcoes: [
                [1, 'Contou só o grande.'],
                [2, 'Conte os pequenos e o grande.'],
                [4, 'Faltou o quadrado grande.'],
                [5, ''],
                [8, 'Contou alguns duas vezes.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'dobra-dupla',
    [
      [
        'A água é um espelho deitado. Pinte o reflexo.',
        'Quem está mais alto fica mais fundo no reflexo.',
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 8,
            linhas: 6,
            modelo: [2, 9, 10, 11, 17, 18, 19, 20],
            eixo: 'h',
          },
          'Isso! Em cima virou embaixo, e as distâncias ficaram iguais.',
        ),
      ],
      [
        'Dobrei o papel duas vezes, nas duas linhas, e fiz 3 furos. Marque todos os outros.',
        [
          'Leve cada furo para o outro lado da linha em pé. Depois leve todos para baixo.',
          'Uma dobra faz 2 camadas. Duas fazem 4. E três?',
        ],
        rodadaDoAno(
          { tipo: 'malha', modo: 'dobra', colunas: 6, linhas: 6, modelo: [1, 6, 14], eixo: 'vh' },
          'Isso! As camadas dobram a cada vez: 2, 4, 8. Um furo atravessa as 8.',
          {
            depois: 'E com três dobras e um furo só? Quantos furos aparecem?',
            cartas: [
              ['3', 'Três são as dobras. O furo atravessa todas as camadas.'],
              ['6', 'As camadas não somam 2 de cada vez. Elas dobram.'],
              ['8', ''],
            ],
          },
        ),
      ],
      [
        'A letra F ficou na frente de um espelho em pé. Como ela aparece?',
        'O espelho em pé troca esquerda e direita. Em cima continua em cima.',
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 8,
            linhas: 5,
            modelo: [1, 2, 3, 9, 17, 18, 25, 33],
            eixo: 'v',
          },
          'Isso! Os braços trocam de lado, e o de cima continua em cima.',
          {
            cartao: {
              brinquedo: 'Pinte o outro lado do espelho e compare.',
              opcoes: [
                [{ label: '1', figura: 'letra-f' }, 'Essa não passou pelo espelho.'],
                [{ label: '2', figura: 'letra-f', gira: 180 }, 'Essa foi girada.'],
                [{ label: '3', figura: 'letra-f-espelhada' }, ''],
                [
                  { label: '4', figura: 'letra-f-espelhada', gira: 180 },
                  'Os braços ficaram embaixo.',
                ],
                [{ label: '5', figura: 'letra-f', gira: 90 }, 'Essa deitou.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'agenda-do-maquinista',
    [
      [
        'Faltam 10 minutos para o meio-dia. Marque no relógio de ponteiros.',
        'O ponteiro grande volta dois números a partir do 12.',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 720,
            alvo: 710,
            passo: 5,
            mostraAlvo: false,
          },
          'Isso! São 11:50. O ponteiro pequeno quase chega ao 12.',
        ),
      ],
      [
        'É de noite. Leia os ponteiros e acerte o relógio digital.',
        [
          'De noite, some 12: 7 horas viram 19.',
          'Volte 35 minutos e chegue às 19:00. Quantos ainda faltam voltar?',
        ],
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'digital',
            inicio: 1140,
            alvo: 1175,
            passo: 5,
            mostraAlvo: false,
          },
          'Isso! 35 minutos antes eram 19:00. Volte mais 15: 18:45.',
          {
            depois: 'O filme acabou agora, às 19:35, e durou 50 minutos. A que horas começou?',
            cartas: [
              ['19:00', 'Assim o filme teria 35 minutos. Volte mais 15.'],
              ['18:45', ''],
              ['20:25', 'Você andou para a frente. O começo vem antes.'],
            ],
          },
        ),
      ],
      [
        'O relógio mostra 2 horas, 58 minutos e 40 segundos. Quantos segundos faltam para 2 horas e 59 minutos?',
        'Um minuto tem 60 segundos.',
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'tempo',
            alvo: 60,
            rotulo: '1 minuto',
            pecas: pecas([20, '20 s'], [10, '10 s']),
          },
          'Isso! 40 mais 20 são 60 segundos: completa 1 minuto.',
          {
            cartao: {
              cena: { valores: [2, 0] },
              brinquedo: 'Monte 1 minuto. Já passaram 40 segundos: quanto falta?',
              opcoes: [
                [1, 'Falta menos que 1 minuto. A pergunta é em segundos.'],
                [20, ''],
                [40, 'Esses já passaram.'],
                [60, 'Esse é o minuto inteiro.'],
                [80, 'O minuto tem só 60 segundos.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'a-mudanca',
    [
      [
        'Iguale a balança: 3 quilos e 250 gramas.',
        [
          'Dois pesos de 500 gramas formam 1 quilo. Quantos formam 3 quilos?',
          'São 2 gramas. Junte os miligramas de cada um.',
        ],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'balanca',
            alvo: 3250,
            rotulo: '3 kg e 250 g',
            pecas: pecas([500, '500 g'], [250, '250 g']),
          },
          'Isso! 1 grama tem 1000 miligramas: 2 gramas são 2000 miligramas.',
          {
            depois:
              '1 grama tem 1000 miligramas. No rótulo há 2 gramas de sal. Quantos miligramas são?',
            cartas: [
              ['200', 'Um grama já tem 1000 miligramas.'],
              ['2000', ''],
              ['1002', 'São 2 vezes 1000, não 1000 mais 2.'],
            ],
          },
        ),
      ],
      [
        'Encha o balde de 2 litros e meio com potes de 500 mL.',
        ['Dois potes fazem 1 litro.', 'Em cada pote de 500 mL cabem 2 copos de 250 mL.'],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'jarra',
            alvo: 2500,
            rotulo: '2 L e meio',
            pecas: pecas([500, '500 mL']),
          },
          'Isso! O copo é a metade do pote: precisa do dobro, 10.',
          {
            depois: 'Foram 5 potes de 500 mL. E com copos de 250 mL?',
            cartas: [
              ['3', 'O copo é menor. Precisa de mais copos.'],
              ['7', 'Dois copos valem um pote. São 5 potes.'],
              ['10', ''],
            ],
          },
        ),
      ],
      [
        'Uma trilha tem 2 quilômetros. A Debinha já andou 1 quilômetro e 400 metros. Quantos metros faltam?',
        '1 quilômetro são 1000 metros.',
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'regua',
            alvo: 2000,
            rotulo: '2 km',
            pecas: pecas([1000, '1 km'], [200, '200 m']),
          },
          'Isso! 2000 menos 1400 são 600 metros.',
          {
            cartao: {
              cena: { valores: [1, 2] },
              brinquedo:
                'Ponha 1 km e pedaços de 200 m até completar 2 km. Dois pedaços ela já andou.',
              opcoes: [
                [160, 'Confira: 1 quilômetro tem 1000 metros.'],
                [400, 'Esses ela já andou.'],
                [600, ''],
                ['1400', 'Esse é o caminho que ela já fez.'],
                ['1600', 'Esqueceu o quilômetro que ela andou.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'jogo-justo',
    [
      [
        'Ponha 9 bolas. Vermelho pode sair, mas é a cor com menos chance.',
        'Vermelho tem de estar no saco, em menor quantidade.',
        rodadaDoAno(
          {
            tipo: 'saco',
            cores: ['vermelho', 'azul', 'amarelo'],
            total: 9,
            regra: 'menos',
            cor: 0,
          },
          'Isso! Vermelho é a cor mais rara, mas ainda pode sair.',
        ),
      ],
      [
        'Ponha 10 bolas. As duas cores precisam ter a mesma chance.',
        [
          'Reparta as 10 bolas entre as duas cores.',
          'A bola volta para o saco. A mesma cor pode sair de novo?',
        ],
        rodadaDoAno(
          { tipo: 'saco', cores: ['verde', 'roxo'], total: 10, regra: 'igual', cor: 0 },
          'Isso! Chance igual não promete resultado igual. Às vezes sai mais de uma cor.',
          {
            depois: 'Tirando e devolvendo 10 vezes, sai sempre 5 de cada cor?',
            cartas: [
              ['pode dar diferente', ''],
              ['sim, sempre', 'A chance é igual, mas cada tirada pode dar qualquer cor.'],
            ],
          },
        ),
      ],
      [
        'Jogo dois dados e somo. Por que a soma 7 sai mais que a soma 12?',
        'Para dar 7, comece com 1 e 6. Que outros pares dão 7? E para dar 12?',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('1 e 6', '6 e 6', '2 e 5', '3 e 4'),
            destinos: textos('soma 7', 'soma 12'),
          },
          'Isso! 7 se forma com 1 e 6, 2 e 5, 3 e 4. O 12 só com 6 e 6.',
          {
            certo: [0, 1, 0, 0],
            cartao: {
              brinquedo: 'Separe os pares de dados pela soma.',
              opcoes: [
                ['há mais jeitos de formar 7', ''],
                ['12 é impossível', 'Sai com 6 e 6.'],
                ['7 é ímpar', 'Ser ímpar não aumenta a chance.'],
                ['7 é a menor soma', 'A menor soma é 2.'],
                ['a chance é igual', 'Conte os jeitos de formar cada soma.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'a-reportagem',
    [
      [
        'Quantas crianças do 2º ano escolheram bola? Toque no número da tabela.',
        [
          'Ache a linha da bola e desça pela coluna do 2º ano.',
          'Desça pela coluna do 3º ano e procure o maior número.',
        ],
        rodadaDoAno(
          {
            tipo: 'tabela',
            linhas: [
              { figura: 'livro', texto: 'livro' },
              { figura: 'bola', texto: 'bola' },
              { figura: 'lapis', texto: 'desenho' },
              { texto: 'música' },
            ],
            colunas: ['1º ano', '2º ano', '3º ano'],
            valores: [
              [4, 6, 9],
              [8, 7, 5],
              [3, 5, 4],
              [6, 2, 7],
            ],
          },
          'Isso! No 3º ano, o livro apareceu 9 vezes: é a maior frequência.',
          {
            certo: [1, 1],
            depois: 'No 3º ano, qual tem a maior frequência?',
            cartas: [
              ['bola', 'A bola ganha no 1º ano. Olhe a coluna do 3º.'],
              ['música', 'A música apareceu 7 vezes. Alguém passou dela.'],
              ['livro', ''],
            ],
          },
        ),
      ],
      [
        'A turma marcou o tempo de 20 dias. Conte e monte o gráfico.',
        [
          'Toque num dia para marcar que já contou.',
          'Compare a coluna do sol com o total de dias.',
        ],
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: textos('sol', 'chuva', 'nublado'),
            respostas: respostasDa([10, 6, 4]),
          },
          'Isso! Foram 10 dias de sol em 20. É a metade.',
          {
            depois: 'Foram 20 dias ao todo. Que parte dos dias teve sol?',
            cartas: [
              ['a metade', ''],
              [
                'a terça parte',
                'A terça parte são 3 partes iguais. Junte chuva e nublado e compare.',
              ],
              ['a décima parte', 'Dez é o número de dias de sol. Compare com os 20.'],
            ],
          },
        ),
      ],
      [
        'No gráfico, cada desenho vale 2 votos. A maçã tem 5 desenhos e a uva tem 3. Quantos votos a maçã tem a mais?',
        'Ache a diferença em desenhos e troque por votos.',
        rodadaDoAno(
          { tipo: 'pesquisa', categorias: figuras('maca', 'uva'), respostas: respostasDa([5, 3]) },
          'Isso! 2 desenhos a mais, cada um vale 2: são 4 votos.',
          {
            cartao: {
              cena: {
                fileiras: [
                  figuras('maca', 'maca', 'maca', 'maca', 'maca'),
                  figuras('uva', 'uva', 'uva'),
                ],
                legenda: 'Cada desenho vale 2 votos.',
              },
              brinquedo: 'Cada bloco da coluna vale 2 votos. Monte e compare.',
              opcoes: [
                [2, 'São 2 desenhos. Cada um vale 2 votos.'],
                [4, ''],
                [8, 'Somou os desenhos.'],
                [10, 'Esses são os votos da maçã.'],
                [16, 'Esse é o total de votos.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'tribunal-das-pistas',
    [
      [
        'Descubra o bicho de cada um.',
        'Procure a pista que só serve para um bicho.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('Debinha', 'Dedé', 'Júlio', 'Helena'),
            destinos: figuras('gato', 'cachorro', 'peixe', 'passaro'),
            pistas: [
              'Os bichos de Debinha e de Júlio não voam nem nadam.',
              'O bicho de Júlio mia.',
              'Helena não tem peixe.',
            ],
            unico: true,
          },
          'Isso! Júlio tem o gato, Debinha o cachorro, Helena o passarinho e Dedé o peixe.',
          {
            certo: [1, 2, 0, 3],
            porItem: [
              'Não voa, não nada, e o gato é de Júlio.',
              'Helena não tem peixe. Então de quem é?',
              'Que bicho mia?',
              'Não é o peixe. Sobrou qual?',
            ],
          },
        ),
      ],
      [
        'Complete o quadro. Em cada linha e em cada coluna, cada figura aparece uma vez só.',
        'Procure uma casa em que só uma figura cabe.',
        rodadaDoAno(
          {
            tipo: 'latino',
            figuras: ['sol', 'lua', 'estrela', 'bola'],
            dadas: [
              [0, 0],
              [1, 1],
              [2, 2],
              [4, 2],
              [6, 0],
              [8, 3],
              [13, 0],
            ],
          },
          'Isso! Cada casa que você fechou abriu a próxima. Nada se repete.',
        ),
      ],
      [
        'Quatro times jogam um campeonato. Cada time joga uma vez com cada um dos outros. Quantos jogos há?',
        'O jogo do azul com o verde é o mesmo do verde com o azul.',
        rodadaDoAno(
          { tipo: 'grupos', figura: 'bola', grupos: 4, cada: 3, mexe: 'ambos' },
          'Isso! 4 vezes 3 são 12, mas cada jogo foi contado duas vezes: são 6.',
          {
            cartao: {
              cena: {
                fileiras: [
                  [
                    { figura: 'camisa-azul', texto: 'azul' },
                    { figura: 'camisa-verde', texto: 'verde' },
                    { figura: 'camisa-vermelha', texto: 'vermelho' },
                    { figura: 'camisa-amarela', texto: 'amarelo' },
                  ],
                ],
              },
              brinquedo:
                'Cada fileira é um time, com 3 bolas: uma para cada jogo dele. Cada jogo aparece em duas fileiras.',
              opcoes: [
                [3, 'Esses são os jogos de um time só.'],
                [4, 'Quatro são os times.'],
                [6, ''],
                [
                  8,
                  'O azul joga 3 vezes. O jogo do verde com o azul já foi contado. Conte de novo.',
                ],
                [12, 'Contou cada jogo duas vezes.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
]

export const EXPLORADOR_ANO_AVANCADO_ACTIVITIES: readonly FaiscaCatalogActivity[] =
  montarJogosDoAno('avancado', JOGOS)
