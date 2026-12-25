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
 * Catálogo editorial do Explorador · Básico, paradas 19 a 32 (o conteúdo da BNCC do 2º e do 3º
 * ano e da prova que as 18 primeiras não cobriam). Leva as soluções: uso exclusivo do gerador de
 * manifesto, dos testes e do Admin.
 */
const JOGOS: readonly (readonly [string, readonly RodadaEscrita[]])[] = [
  [
    'deposito-de-blocos',
    [
      [
        'Monte 134 com placas, barras e cubinhos.',
        'A placa vale 100, a barra vale 10 e o cubinho vale 1.',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 0, 0, 0], alvo: 134, casas: 3 },
          'Isso! 100 mais 30 mais 4: cento e trinta e quatro.',
        ),
      ],
      [
        'Toque nos números do menor para o maior.',
        'Cento e vinte tem 1 centena e 2 dezenas. Olhe primeiro as centenas.',
        rodadaDoAno(
          { tipo: 'ordenar', itens: textos('210', '102', 'cento e vinte', '201') },
          'Isso! 102, 120, 201, 210. Cento e vinte se escreve 120.',
          { certo: [1, 2, 3, 0] },
        ),
      ],
      [
        'Há 2 centenas e 15 unidades. Que número é?',
        'Quinze unidades não cabem numa casa. Dez delas viram o quê?',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 2, 0, 15], alvo: 215, casas: 3 },
          'Isso! 10 unidades viram 1 dezena. Ficam 2 centenas, 1 dezena e 5 unidades: 215.',
          {
            cartao: {
              brinquedo: 'Troque 10 unidades por 1 dezena e leia o número.',
              opcoes: [
                [17, 'Somou 2 com 15. As 2 são centenas.'],
                [35, 'Contou as centenas como dezenas.'],
                [215, ''],
                [251, 'Trocou a dezena com a unidade.'],
                ['2015', 'Juntou 200 e 15 sem trocar.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'pino-na-reta',
    [
      [
        'Leve o pino até o 70.',
        'As marcas andam de 10 em 10.',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 0,
            max: 100,
            marcas: 10,
            inicio: 0,
            alvo: 70,
            saltos: [10],
            mostraAlvo: false,
          },
          'Isso! Sete saltos de 10 chegam ao 70.',
        ),
      ],
      [
        'Monte três contas de mais que dão 10. 4 + 6 e 6 + 4 contam como a mesma.',
        'Comece com 9. Quanto falta para 10?',
        rodadaDoAno(
          { tipo: 'contas', op: '+', alvo: 10, quantas: 3, max: 10, passo: 1 },
          'Isso! Contas diferentes podem dar o mesmo resultado: 10.',
        ),
      ],
      [
        'O pino está no 50. Ele anda 50 e depois mais 30. Onde ele para?',
        'Faça um salto de cada vez.',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 0,
            max: 200,
            marcas: 50,
            inicio: 50,
            alvo: 130,
            saltos: [50, 10],
            mostraAlvo: false,
          },
          'Isso! De 50 para 100 e de 100 para 130.',
          {
            cartao: {
              brinquedo: 'Ande 50 e depois três saltos de 10.',
              opcoes: [
                [80, 'Faltou o salto de 50.'],
                [85, 'O salto foi de 30, não de 35.'],
                [100, 'Faltou andar os 30.'],
                [130, ''],
                [150, 'Andou 50 duas vezes.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'maquina-de-trocar',
    [
      [
        'Troque a nota de 10 reais por moedas e notas menores, sem mudar o valor.',
        'Ponha uma nota de 5 reais. Quanto falta para 10?',
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'dinheiro',
            alvo: 10,
            rotulo: '10 reais',
            pecas: pecas([5, '5 reais'], [2, '2 reais'], [1, '1 real']),
          },
          'Isso! Mudaram as notas e as moedas. O valor continua 10 reais.',
        ),
      ],
      [
        '27 mais 15. Troque 10 unidades por 1 dezena.',
        'Toque em Trocar 10, na casa das unidades.',
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 0, 3, 12],
            alvo: 42,
            casas: 2,
            conta: { a: 27, b: 15, op: '+' },
          },
          'Isso! 7 mais 5 dá 12: fica 2 e vai 1 dezena. São 42.',
        ),
      ],
      [
        'O Dedé tinha 43 figurinhas e deu 18. Com quantas ele ficou?',
        'Não dá para tirar 8 de 3. Abra 1 dezena em 10 unidades.',
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 0, 4, 3],
            alvo: 25,
            casas: 2,
            conta: { a: 43, b: 18, op: '-' },
          },
          'Isso! 13 menos 8 dá 5, e 3 dezenas menos 1 dão 2. Ficam 25.',
          {
            cartao: {
              brinquedo: 'Abra 1 dezena. Depois tire 8 unidades e 1 dezena.',
              opcoes: [
                [15, 'Tirou 1 dezena a mais.'],
                [25, ''],
                [26, 'Confira 13 menos 8.'],
                [35, 'Esqueceu que abriu 1 dezena.'],
                [61, 'Ele deu figurinhas. A quantidade diminui.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'horta-em-fileiras',
    [
      [
        'Plante 3 fileiras com 4 flores em cada uma.',
        'Primeiro as fileiras, depois as flores de cada uma.',
        rodadaDoAno(
          {
            tipo: 'grupos',
            figura: 'flor',
            grupos: 3,
            cada: 4,
            mexe: 'ambos',
            nomes: ['fileiras', 'flores em cada fileira'],
          },
          'Isso! 4 mais 4 mais 4: 3 vezes 4 são 12.',
        ),
      ],
      [
        'Invente um problema para a conta 5 vezes 2.',
        ['São 5 grupos, com 2 em cada um.', 'Some o 2 uma vez para cada grupo.'],
        rodadaDoAno(
          {
            tipo: 'problema',
            partes: historia(
              ['A Debinha', 'O Dedé', 'O Zappy'],
              'plantou',
              ['5 vasos', '3 vasos'],
              'com',
              ['5', '2'],
              ['flores', 'mudas', 'sementes'],
              'em cada um.',
              ['Quantas sobraram?', 'Quantas são ao todo?'],
            ),
          },
          'Isso! 2 mais 2 mais 2 mais 2 mais 2 é 5 vezes 2: 10.',
          {
            aceita: [[0, 1, 2], [0], [1], [0, 1, 2], [1]],
            porItem: [
              '',
              'A conta diz 5 vezes: são 5 grupos.',
              'O segundo número da conta diz quantas há em cada vaso.',
              '',
              'Nada saiu dos vasos. Pergunte pelo total.',
            ],
            depois: 'Que outra conta também resolve o seu problema?',
            cartas: [
              ['2 + 2 + 2 + 2 + 2', ''],
              ['5 + 2', 'O 2 aparece cinco vezes. Some todos os grupos.'],
              ['5 + 5 + 5', 'São cinco grupos de 2.'],
            ],
          },
        ),
      ],
      [
        'Cada carrinho tem 4 rodas. Quantas rodas têm 5 carrinhos?',
        'Cada carrinho é um grupo de 4.',
        rodadaDoAno(
          {
            tipo: 'grupos',
            figura: 'roda',
            grupos: 5,
            cada: 4,
            mexe: 'ambos',
            nomes: ['carrinhos', 'rodas em cada carrinho'],
          },
          'Isso! 4, 8, 12, 16, 20. Cinco vezes 4 são 20.',
          {
            cartao: {
              cena: { fileiras: [figuras(...Array<'carrinho'>(5).fill('carrinho'))] },
              brinquedo: 'Cada fileira é um carrinho. Ponha as rodas.',
              opcoes: [
                [9, 'Somou 5 e 4. São 5 grupos de 4.'],
                [16, 'Contou só 4 carrinhos.'],
                [20, ''],
                [25, 'Pôs 5 rodas em cada carrinho.'],
                [45, 'Juntou os algarismos.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'lanche-repartido',
    [
      [
        'Reparta 8 maçãs em 2 cestas iguais. Cada cesta fica com a metade.',
        'Dê uma para cada cesta, até acabar.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'maca', total: 8, partes: 2 },
          'Isso! A metade de 8 é 4.',
        ),
      ],
      [
        'Reparta 15 laranjas em 3 cestas iguais.',
        ['Use o botão de dar uma para cada parte.', 'Conte as laranjas de uma cesta só.'],
        rodadaDoAno(
          { tipo: 'partes', figura: 'laranja', total: 15, partes: 3 },
          'Isso! 15 repartido em 3 dá 5 para cada um. É a terça parte.',
          {
            depois: 'Quantas laranjas ficaram em cada cesta?',
            cartas: [
              ['3', 'Três são as cestas.'],
              ['5', ''],
              ['12', 'Esse é 15 menos 3.'],
            ],
          },
        ),
      ],
      [
        'São 20 uvas para 4 crianças. Todas ganham o mesmo tanto. Quantas uvas cada uma ganha?',
        'Dê uma para cada criança e repita.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'uva', total: 20, partes: 4 },
          'Isso! 20 dividido por 4 dá 5. E 4 vezes 5 volta para 20.',
          {
            cartao: {
              brinquedo: 'Cada caixa é uma criança. Reparta as uvas.',
              opcoes: [
                [4, 'Quatro são as crianças.'],
                [5, ''],
                [10, 'Repartiu só entre duas.'],
                [16, 'Tirou 4 em vez de repartir.'],
                [24, 'Somou 4 em vez de repartir.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'pizza-em-partes-iguais',
    [
      [
        'A pizza tem 2 partes iguais. Pinte a metade.',
        'Metade: uma das duas partes iguais.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'roda', partes: 2, alvo: 1 },
          'Isso! Duas metades formam a pizza inteira.',
        ),
      ],
      [
        'Agora são 4 partes iguais. Pinte a quarta parte da pizza.',
        [
          'Quarta parte: uma das quatro partes iguais.',
          'Junte as 4 partes da pizza. Falta algum pedaço?',
        ],
        rodadaDoAno(
          { tipo: 'pintar', forma: 'roda', partes: 4, alvo: 1 },
          'Isso! 4 quartas partes formam a pizza inteira. Duas formam a metade.',
          {
            depois: 'Quatro quartas partes juntas formam…',
            cartas: [
              ['a pizza inteira', ''],
              ['a metade', 'A metade são duas quartas partes.'],
            ],
          },
        ),
      ],
      [
        'Uma barra tem 12 quadrinhos. Dedé comeu a terça parte. Quantos quadrinhos ele comeu?',
        'Reparta os 12 em 3 partes iguais.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 12, alvo: 4, colunas: 4 },
          'Isso! 12 em 3 partes iguais dá 4 em cada uma.',
          {
            cartao: {
              brinquedo: 'Cada fileira é uma das 3 partes. Pinte uma parte.',
              opcoes: [
                [3, 'Três são as partes.'],
                [4, ''],
                [6, 'Essa é a metade.'],
                [8, 'Isso é o que sobrou.'],
                [9, 'Tirou 3. A terça parte é repartir em 3.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'museu-das-formas',
    [
      [
        'Leve cada objeto: rola ou não rola?',
        'Quem tem uma parte curva consegue rolar.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('dado', 'lata', 'bola', 'caixa'),
            destinos: textos('rola', 'não rola'),
          },
          'Isso! Só com faces planas, não rola. Com uma parte curva, rola.',
          {
            certo: [1, 0, 0, 1],
            porItem: [
              'O dado só tem faces planas.',
              'Deitada, a lata rola.',
              'A bola rola para todo lado.',
              'A caixa só tem faces planas.',
            ],
          },
        ),
      ],
      [
        'Leve cada objeto ao sólido parecido com ele.',
        'Conte os círculos e procure uma ponta.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('lata', 'chapeu', 'caixa'),
            destinos: [
              { figura: 'paralelepipedo', texto: 'bloco retangular' },
              { figura: 'cilindro', texto: 'cilindro' },
              { figura: 'cone', texto: 'cone' },
            ],
          },
          'Isso! A lata é um cilindro, o chapéu é um cone e a caixa é um bloco retangular.',
          {
            certo: [1, 2, 0],
            porItem: [
              'A lata tem dois círculos iguais.',
              'O chapéu tem um círculo e uma ponta.',
              'A caixa só tem faces planas.',
            ],
          },
        ),
      ],
      [
        'Qual papel, dobrado, vira um cubo?',
        'O cubo tem 6 faces, e todas são quadrados iguais.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('planta-cubo', 'planta-cilindro', 'planta-piramide'),
            destinos: figuras('cubo', 'cilindro', 'piramide'),
          },
          'Isso! Seis quadrados iguais fecham um cubo. O papel aberto é a planificação.',
          {
            certo: [0, 1, 2],
            cartao: {
              brinquedo: 'Leve cada papel aberto ao sólido que ele forma.',
              opcoes: [
                [
                  { label: '2 círculos e 1 retângulo', figura: 'planta-cilindro' },
                  'Esse vira um cilindro.',
                ],
                [
                  { label: '1 círculo e 1 parte curva', figura: 'planta-cone' },
                  'Esse vira um cone.',
                ],
                [
                  { label: '4 triângulos e 1 quadrado', figura: 'planta-piramide' },
                  'Esse vira uma pirâmide.',
                ],
                [
                  { label: '6 retângulos', figura: 'planta-paralelepipedo' },
                  'São 6 faces, mas elas não são quadrados iguais.',
                ],
                [{ label: '6 quadrados', figura: 'planta-cubo' }, ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'atelie-das-figuras',
    [
      [
        'Triângulo ou quadrado? Separe, mesmo que estejam girados.',
        'Girar não muda a quantidade de lados.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: [
              { figura: 'triangulo', gira: 90 },
              { figura: 'quadrado', gira: 45 },
              { figura: 'triangulo', gira: 180 },
              { figura: 'quadrado' },
            ],
            destinos: textos('triângulo', 'quadrado'),
          },
          'Isso! Girado ou não, o triângulo tem 3 lados e o quadrado tem 4 lados iguais.',
          {
            certo: [0, 1, 0, 1],
          },
        ),
      ],
      [
        'Leve cada figura ao número de lados dela.',
        'Marque um lado com o dedo e conte em volta.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('hexagono', 'retangulo', 'triangulo', 'pentagono'),
            destinos: textos('3 lados', '4 lados', '5 lados', '6 lados'),
            unico: true,
          },
          'Isso! 3, 4, 5 e 6 lados. Quantos lados, tantos cantos.',
          {
            certo: [3, 1, 0, 2],
          },
        ),
      ],
      [
        'Tenho 4 lados e só um par de lados paralelos. Quem sou eu?',
        'Lados paralelos são como trilhos: nunca se encontram.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('trapezio', 'retangulo', 'paralelogramo'),
            destinos: textos('1 par de lados paralelos', '2 pares de lados paralelos'),
          },
          'Isso! O trapézio tem só um par de lados paralelos.',
          {
            certo: [0, 1, 1],
            cartao: {
              brinquedo: 'Separe as três figuras pelos lados paralelos.',
              opcoes: [
                [{ label: 'trapézio', figura: 'trapezio' }, ''],
                [{ label: 'retângulo', figura: 'retangulo' }, 'Ele tem dois pares.'],
                [{ label: 'triângulo', figura: 'triangulo' }, 'Ele tem 3 lados.'],
                [{ label: 'paralelogramo', figura: 'paralelogramo' }, 'Ele tem dois pares.'],
                [{ label: 'quadrado', figura: 'quadrado' }, 'Ele tem dois pares.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'sala-dos-espelhos',
    [
      [
        'A linha rosa é o espelho. Pinte o outro lado.',
        'Quem está encostado na linha continua encostado do outro lado.',
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 6,
            linhas: 3,
            modelo: [2, 7, 8, 14],
            eixo: 'v',
          },
          'Isso! Cada casa fica à mesma distância da linha.',
        ),
      ],
      [
        'A Debinha colou três figuras no vidro. O Dedé está do outro lado. Toque nas figuras na ordem que ele vê.',
        [
          'Toque em Ver do outro lado. Que figura aparece primeiro?',
          'Olhe os dois lados do vidro. Uma das figuras não saiu do lugar.',
        ],
        rodadaDoAno(
          { tipo: 'ordenar', itens: figuras('lua', 'peixe', 'flor'), vidro: true },
          'Isso! Do outro lado, a esquerda vira direita. Quem está no meio fica no meio.',
          {
            certo: [2, 1, 0],
            depois: 'Qual figura está no mesmo lugar dos dois lados do vidro?',
            cartas: [
              ['a lua', 'De um lado ela é a primeira. Do outro, é a última.'],
              ['o peixe', ''],
              ['a flor', 'De um lado ela é a última. Do outro, é a primeira.'],
            ],
          },
        ),
      ],
      [
        'Qual letra fica igual quando olhamos no espelho em pé?',
        'Imagine uma linha no meio da letra. Os dois lados são iguais?',
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 6,
            linhas: 5,
            modelo: [2, 7, 13, 14, 19, 25],
            eixo: 'v',
          },
          'Isso! Os dois lados do A são iguais: ele tem um eixo de simetria no meio.',
          {
            cartao: {
              cena: { fileiras: [figuras('espelho')] },
              brinquedo: 'Pinte o outro lado e veja que letra aparece.',
              opcoes: [
                ['A', ''],
                ['F', 'Os braços do F ficam de um lado só.'],
                ['P', 'A barriga do P fica de um lado só.'],
                ['L', 'O pé do L fica de um lado só.'],
                ['R', 'O R muda de lado no espelho.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'oficina-de-relogios',
    [
      [
        'Faça o relógio de ponteiros marcar 4:30.',
        'Meia hora: o ponteiro grande fica no 6.',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 180,
            alvo: 270,
            passo: 30,
            mostraAlvo: true,
          },
          'Isso! 4 horas e 30 minutos: quatro e meia.',
        ),
      ],
      [
        'Leia os ponteiros e acerte o relógio digital.',
        'O ponteiro grande no 3 mostra 15 minutos.',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'digital',
            inicio: 360,
            alvo: 435,
            passo: 15,
            mostraAlvo: false,
          },
          'Isso! São 7:15, sete e quinze.',
        ),
      ],
      [
        'O desenho começou às 2:00 e acabou às 2:45. Quantos minutos ele durou?',
        'Conte de 5 em 5, do 12 até o 9.',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 120,
            alvo: 165,
            passo: 15,
            mostraAlvo: true,
          },
          'Isso! De 2:00 até 2:45 passam 45 minutos.',
          {
            cartao: {
              brinquedo: 'Ande de 15 em 15 minutos, das 2:00 até as 2:45.',
              opcoes: [
                [2, 'Esse é o número da hora.'],
                [9, 'O ponteiro está no 9, mas cada número vale 5 minutos.'],
                [30, 'Até as 2:30 passam 30. Falta mais.'],
                [45, ''],
                [60, 'Uma hora inteira iria até as 3:00.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'cozinha-das-medidas',
    [
      [
        'Encha a jarra até a marca de 1 litro e meio.',
        ['Meio litro são 500 mL.', 'Para pouca água, a medida é menor que o litro.'],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'jarra',
            alvo: 1500,
            rotulo: '1 L e meio',
            pecas: pecas([1000, '1 L'], [500, '500 mL']),
          },
          'Isso! Muita água se mede em litros. Pouca água, em mililitros.',
          {
            depois: 'Encheu a jarra! E a água de um copo pequeno? Qual medida é boa para ela?',
            cartas: [
              ['quilômetros', 'O quilômetro mede distâncias.'],
              ['quilos', 'O quilo mede o peso das coisas.'],
              ['mililitros', ''],
            ],
          },
        ),
      ],
      [
        'Ponha pesos até igualar 1 quilo.',
        [
          'Ponha um peso de cada vez, até os dois pratos ficarem iguais.',
          'Some os pesos que você pôs no prato.',
        ],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'balanca',
            alvo: 1000,
            rotulo: '1 kg',
            pecas: pecas([500, '500 g'], [250, '250 g']),
          },
          'Isso! 1 quilo são 1000 gramas.',
          {
            depois: 'Quantos gramas tem 1 quilo?',
            cartas: [
              ['100', 'Some os pesos que você pôs.'],
              ['500', 'Esse é meio quilo.'],
              ['1000', ''],
            ],
          },
        ),
      ],
      [
        'O que serve para medir o tempo do banho?',
        'O tempo passa em minutos. O que mostra os minutos?',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('régua', 'balança', 'relógio', 'jarra com marcas'),
            destinos: textos('tamanho', 'peso', 'tempo', 'quanto cabe'),
            unico: true,
          },
          'Isso! O relógio conta os minutos: ele mede o tempo.',
          {
            certo: [0, 1, 2, 3],
            porItem: [
              'A régua tem centímetros.',
              'A balança mostra quilos e gramas.',
              'O relógio mostra horas e minutos.',
              'A jarra tem litros e mililitros.',
            ],
            cartao: {
              brinquedo: 'Leve cada instrumento ao que ele mede.',
              opcoes: [
                ['régua', 'A régua mede o tamanho.'],
                ['balança', 'A balança mede o peso.'],
                ['jarra com marcas', 'A jarra mede quanto cabe.'],
                ['termômetro', 'O termômetro mede se está quente ou frio.'],
                ['relógio', ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'saco-das-surpresas',
    [
      [
        'Ponha 4 bolas. Azul e vermelho precisam ter a mesma chance.',
        'Mesma chance: a mesma quantidade das duas cores.',
        rodadaDoAno(
          { tipo: 'saco', cores: ['azul', 'vermelho'], total: 4, regra: 'igual', cor: 0 },
          'Isso! Duas de cada cor: a chance é a mesma.',
        ),
      ],
      [
        'Ponha 5 bolas. Amarelo pode sair, mas com menos chance que as outras cores.',
        ['Precisa ter pelo menos uma amarela.', 'Conte as amarelas. Depois conte as outras bolas.'],
        rodadaDoAno(
          { tipo: 'saco', cores: ['azul', 'amarelo', 'verde'], total: 5, regra: 'menos', cor: 1 },
          'Isso! Pouca chance não é impossível: a amarela está lá.',
          {
            depois: 'Neste saco, sair a amarela é…',
            cartas: [
              ['pouco provável', ''],
              ['impossível', 'Há uma amarela no saco. Ela pode sair.'],
              ['muito provável', 'As outras cores têm mais bolas.'],
            ],
          },
        ),
      ],
      [
        'Um saco tem 6 bolas vermelhas e 1 verde. O que é mais provável?',
        'Mais bolas de uma cor, mais chance dela.',
        rodadaDoAno(
          { tipo: 'saco', cores: ['vermelho', 'verde'], total: 7, regra: 'mais', cor: 0 },
          'Isso! Há mais vermelhas. A verde também pode sair, mas é menos provável.',
          {
            cartao: {
              cena: { valores: [6, 1] },
              brinquedo: 'Monte o saco com 6 vermelhas e 1 verde.',
              opcoes: [
                ['sair verde', 'Só há uma verde.'],
                ['sair vermelha', ''],
                ['sair azul', 'Não há azul: é impossível.'],
                ['tanto faz', 'As quantidades são diferentes.'],
                ['não sair nenhuma', 'Sempre sai uma bola.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'jornal-da-turma',
    [
      [
        'Em que mês cada criança faz aniversário? Conte as respostas e monte o gráfico.',
        [
          'Toque numa resposta para marcar que já contou.',
          'Diga os meses em ordem: março, abril, maio…',
        ],
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: textos('março', 'abril', 'maio'),
            respostas: respostasDa([4, 2, 3]),
          },
          'Isso! Depois de maio vem junho. O ano tem 12 meses.',
          {
            depois: 'Que mês vem logo depois de maio?',
            cartas: [
              ['junho', ''],
              ['julho', 'Julho vem depois de junho. Falta um mês no meio.'],
              ['abril', 'Abril vem antes de maio.'],
            ],
          },
        ),
      ],
      [
        'Qual é a sua fruta preferida? Conte as respostas e monte o gráfico.',
        ['Uma coluna para cada fruta.', 'Procure a coluna mais alta do gráfico.'],
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: figuras('maca', 'banana', 'uva'),
            respostas: respostasDa([3, 5, 2]),
          },
          'Isso! A banana apareceu 5 vezes: é a maior frequência.',
          {
            depois: 'Qual fruta tem a maior frequência, a que mais aparece?',
            cartas: [
              ['maçã', 'A maçã teve 3. Procure a coluna mais alta.'],
              ['banana', ''],
              ['uva', 'A uva teve a coluna mais baixa.'],
            ],
          },
        ),
      ],
      [
        'No gráfico, 4 votos são de bola, 6 de livro e 3 de desenho. Cada criança votou uma vez. Quantas votaram?',
        'Junte as três colunas.',
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: [
              { figura: 'bola', texto: 'bola' },
              { figura: 'livro', texto: 'livro' },
              { figura: 'lapis', texto: 'desenho' },
            ],
            respostas: respostasDa([4, 6, 3]),
          },
          'Isso! 4 mais 6 mais 3 são 13 crianças.',
          {
            cartao: {
              cena: { valores: [4, 6, 3] },
              brinquedo: 'Monte o gráfico e junte as três colunas.',
              opcoes: [
                [3, 'Três são as colunas.'],
                [6, 'Esse é só o mais votado.'],
                [10, 'Faltou uma coluna.'],
                [12, 'Conte de novo as três colunas.'],
                [13, ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'caso-das-pistas',
    [
      [
        'Forme pares com os peixes.',
        ['Junte de dois em dois. Sobrou algum?', 'No par, ninguém fica sozinho. Olhe os peixes.'],
        rodadaDoAno(
          { tipo: 'pares', figura: 'peixe', quantos: 8 },
          'Isso! Ninguém ficou sozinho: 8 é par.',
          {
            depois: 'O número 8 é par ou ímpar?',
            cartas: [
              ['par', ''],
              ['ímpar', 'No ímpar sobra um sozinho.'],
            ],
          },
        ),
      ],
      [
        'Siga as pistas e monte a planta da sala.',
        'Comece pelo sofá. Ele ajuda a achar o lugar das outras peças.',
        rodadaDoAno(
          {
            tipo: 'planta',
            modo: 'montar',
            colunas: 5,
            linhas: 4,
            pecas: [
              { nome: 'porta', desenho: 'porta', na: 'parede' },
              { nome: 'sofá', desenho: 'sofa' },
              { nome: 'mesa', desenho: 'mesa', lado: 'embaixo', de: 1 },
              { nome: 'armário', desenho: 'armario', lado: 'esquerda', de: 1 },
            ],
            pistas: [
              'A porta fica na parede.',
              'A mesa fica logo embaixo do sofá.',
              'O armário fica logo à esquerda do sofá.',
            ],
          },
          'Isso! A planta mostra a sala vista de cima, com cada coisa no seu lugar.',
        ),
      ],
      [
        'Quatro folhas foram postas uma sobre a outra. Qual foi posta por último?',
        'A última fica inteira: nenhuma outra tapa um pedaço dela.',
        rodadaDoAno(
          {
            tipo: 'ordenar',
            itens: textos('azul', 'vermelha', 'amarela', 'verde'),
            folhas: [
              { item: 0, x: 0, y: 0, w: 6, h: 4, cor: 'azul' },
              { item: 2, x: 4, y: 2, w: 5, h: 4, cor: 'amarelo' },
              { item: 3, x: 1, y: 3, w: 5, h: 3, cor: 'verde' },
              { item: 1, x: 5, y: 4, w: 4, h: 3, cor: 'vermelho' },
            ],
          },
          'Isso! A vermelha aparece inteira: foi a última.',
          {
            certo: [0, 2, 3, 1],
            cartao: {
              brinquedo: 'Toque nas folhas da de baixo até a de cima.',
              opcoes: [
                ['azul', 'A azul está embaixo das outras.'],
                ['amarela', 'A verde e a vermelha tapam a amarela.'],
                ['verde', 'A vermelha tapa um canto da verde.'],
                ['vermelha', ''],
                ['não dá para saber', 'Dá: olhe quem tapa quem.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
]

export const EXPLORADOR_ANO_BASICO_ACTIVITIES: readonly FaiscaCatalogActivity[] = montarJogosDoAno(
  'basico',
  JOGOS,
)
