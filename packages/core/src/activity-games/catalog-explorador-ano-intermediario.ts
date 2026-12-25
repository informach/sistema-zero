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

/** O teatro do cartão: 8 fileiras de 5 cadeiras, com 3 quebradas. */
const TEATRO = Array.from({ length: 8 }, (_, fileira) =>
  Array.from({ length: 5 }, (_, lugar) => ({
    figura: ['1-3', '4-0', '6-2'].includes(`${fileira}-${lugar}`)
      ? ('cadeira-quebrada' as const)
      : ('cadeira' as const),
  })),
)

/**
 * Catálogo editorial do Explorador · Intermediário, paradas 19 a 32 (o conteúdo da BNCC do 2º e do 3º
 * ano e da prova que as 18 primeiras não cobriam). Leva as soluções: uso exclusivo do gerador de
 * manifesto, dos testes e do Admin.
 */
const JOGOS: readonly (readonly [string, readonly RodadaEscrita[]])[] = [
  [
    'deposito-de-mil',
    [
      [
        'Monte o número 1205.',
        'Uma casa fica vazia. Qual é?',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 0, 0, 0], alvo: 1205, casas: 4 },
          'Isso! 1000 mais 200 mais 5. O zero guarda a casa vazia das dezenas.',
        ),
      ],
      [
        'Toque nos números do menor para o maior.',
        'Quem tem milhar é maior que quem só vai até as centenas.',
        rodadaDoAno(
          { tipo: 'ordenar', itens: textos('989', '1001', '899', '998') },
          'Isso! 899, 989, 998, 1001. Compare pela casa que vale mais.',
          { certo: [2, 0, 3, 1] },
        ),
      ],
      [
        'Um número tem 7 centenas, 12 dezenas e 4 unidades. Que número é?',
        '10 dezenas viram 1 centena.',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 7, 12, 4], alvo: 824, casas: 3 },
          'Isso! 12 dezenas são 1 centena e 2 dezenas. Fica 824.',
          {
            cartao: {
              brinquedo: 'Troque 10 dezenas por 1 centena e leia o número.',
              opcoes: [
                [23, 'Somou os algarismos das casas.'],
                [724, 'Perdeu a centena da troca.'],
                [824, ''],
                [842, 'Trocou dezena com unidade.'],
                ['7124', 'Escreveu 12 numa casa só.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'estrada-dos-numeros',
    [
      [
        'Sem fazer a conta exata: 287 mais 104 fica mais perto de 300, de 400 ou de 500? Leve o pino até lá.',
        '287 é quase 300. E 104 é quase quanto?',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 0,
            max: 600,
            marcas: 100,
            inicio: 0,
            alvo: 400,
            saltos: [100],
            mostraAlvo: false,
          },
          'Isso! 287 é quase 300 e 104 é quase 100. Juntos ficam perto de 400.',
        ),
      ],
      [
        'Monte três contas de menos diferentes que dão 50.',
        'Comece com 100. Quanto precisa sair para sobrar 50?',
        rodadaDoAno(
          { tipo: 'contas', op: '-', alvo: 50, quantas: 3, max: 150, passo: 10 },
          'Isso! 100 menos 50 é igual a 90 menos 40: os dois números diminuem 10, e a diferença fica igual.',
        ),
      ],
      [
        'Que número fica bem no meio do caminho entre 200 e 400?',
        'A distância até o 200 e até o 400 precisa ser igual.',
        rodadaDoAno(
          {
            tipo: 'reta',
            min: 200,
            max: 400,
            marcas: 50,
            inicio: 200,
            alvo: 300,
            saltos: [50],
            mostraAlvo: false,
          },
          'Isso! De 300 até 200 são 100, e de 300 até 400 também.',
          {
            cartao: {
              brinquedo: 'Leve o pino até ele ficar à mesma distância das duas pontas.',
              opcoes: [
                [200, 'Esse é o começo. A distância até ele é zero.'],
                [250, 'Está mais perto do 200.'],
                [300, ''],
                [350, 'Está mais perto do 400.'],
                [600, 'Somou os dois números.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'duas-trocas-na-conta',
    [
      [
        '156 mais 78. Faça as duas trocas.',
        'Troque 10 unidades. Depois olhe as dezenas: passaram de 9?',
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 1, 12, 14],
            alvo: 234,
            casas: 3,
            conta: { a: 156, b: 78, op: '+' },
          },
          'Isso! Uma dezena e uma centena vieram das trocas: 234.',
        ),
      ],
      [
        'De 203, tire 85. Não há dezenas: abra 1 centena.',
        [
          'A centena vira 10 dezenas. Abra uma delas em 10 unidades.',
          'Junte o que saiu com o que sobrou. Tem que voltar ao 203.',
        ],
        rodadaDoAno(
          {
            tipo: 'blocos',
            inicio: [0, 2, 0, 3],
            alvo: 118,
            casas: 3,
            conta: { a: 203, b: 85, op: '-' },
          },
          'Isso! 203 menos 85 são 118. E 118 mais 85 volta para 203.',
          {
            depois: 'Que conta confere o resultado?',
            cartas: [
              ['118 + 85 = 203', ''],
              ['203 + 85 = 288', 'Junte o que ficou com o que saiu.'],
              ['203 + 118 = 321', 'O 203 já é o total do começo.'],
            ],
          },
        ),
      ],
      [
        'A biblioteca tinha 245 livros. Chegaram 138 e depois 27 foram emprestados. Quantos ficaram?',
        'São duas contas: uma junta e a outra tira.',
        rodadaDoAno(
          { tipo: 'blocos', inicio: [0, 3, 7, 13], alvo: 356, casas: 3 },
          'Isso! 245 mais 138 são 383. Menos 27 ficam 356.',
          {
            cartao: {
              cena: {
                fileiras: [
                  [
                    { figura: 'livro', texto: 'tinha 245' },
                    { figura: 'livro', texto: 'chegaram 138' },
                    { figura: 'livro', texto: 'emprestou 27' },
                  ],
                ],
              },
              brinquedo: 'Já juntamos 245 e 138. Tire 2 dezenas e 7 unidades.',
              opcoes: [
                [218, 'Faltou juntar os que chegaram.'],
                [356, ''],
                [366, 'Confira as dezenas que saíram.'],
                [383, 'Faltou tirar os emprestados.'],
                [410, 'Os emprestados saíram. Não some.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'fabrica-de-fileiras',
    [
      [
        'Monte 6 vezes 5.',
        'São 6 fileiras com 5 em cada uma.',
        rodadaDoAno(
          { tipo: 'grupos', figura: 'estrela', grupos: 6, cada: 5, mexe: 'ambos' },
          'Isso! 5, 10, 15, 20, 25, 30.',
        ),
      ],
      [
        'Monte 4 vezes 3.',
        ['Quatro fileiras com 3 em cada uma.', '8 fileiras são duas vezes 4 fileiras.'],
        rodadaDoAno(
          { tipo: 'grupos', figura: 'flor', grupos: 4, cada: 3, mexe: 'ambos' },
          'Isso! O dobro de fileiras dá o dobro do total: 24.',
          {
            depois: '4 vezes 3 são 12. E 8 vezes 3?',
            cartas: [
              ['15', 'Somou uma fileira só. São mais 4 fileiras.'],
              ['24', ''],
              ['11', 'Esse é 8 mais 3.'],
            ],
          },
        ),
      ],
      [
        'Um teatro tem 8 fileiras com 5 cadeiras. Três cadeiras estão quebradas. Quantas dá para usar?',
        'Primeiro todas as cadeiras. Depois tire as quebradas.',
        rodadaDoAno(
          {
            tipo: 'grupos',
            figura: 'cadeira',
            grupos: 8,
            cada: 5,
            mexe: 'ambos',
            nomes: ['fileiras', 'cadeiras em cada fileira'],
          },
          'Isso! 8 vezes 5 são 40, menos 3 são 37.',
          {
            cartao: {
              cena: { fileiras: TEATRO },
              brinquedo: 'Monte as 8 fileiras com 5 cadeiras. Depois pense nas quebradas.',
              opcoes: [
                [10, 'Somou 8 e 5 e tirou 3. São 8 grupos de 5.'],
                [16, 'Somou tudo. São 8 grupos de 5.'],
                [37, ''],
                [40, 'Faltou tirar as quebradas.'],
                [43, 'As quebradas saem da conta.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'partilha-dos-piratas',
    [
      [
        'Reparta 24 estrelas em 4 partes iguais. Cada uma é a quarta parte.',
        'Dê uma para cada parte, várias vezes.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'estrela', total: 24, partes: 4 },
          'Isso! A quarta parte de 24 é 6.',
        ),
      ],
      [
        'Invente um problema para a conta 30 dividido por 5.',
        [
          'O total vem primeiro. Depois, em quantas partes repartir.',
          'Junte as 5 partes iguais. Tem que voltar ao 30.',
        ],
        rodadaDoAno(
          {
            tipo: 'problema',
            partes: historia(
              ['A pirata Debinha', 'O pirata Dedé', 'O pirata Zappy'],
              'repartiu',
              ['5', '30'],
              ['moedas', 'pérolas', 'conchas'],
              'igualmente em',
              ['30 baús', '5 baús'],
              '.',
              ['Quantas há em cada baú?', 'Quantas são ao todo?'],
            ),
          },
          'Isso! 5 vezes 6 são 30. Então 30 dividido por 5 é 6.',
          {
            aceita: [[0, 1, 2], [1], [0, 1, 2], [1], [0]],
            porItem: [
              '',
              'O primeiro número da conta é o total que vai ser repartido.',
              '',
              'O segundo número diz em quantas partes iguais repartir.',
              'O total já está na história. Pergunte quanto fica em cada baú.',
            ],
            depois: 'Que conta de vezes confere a resposta?',
            cartas: [
              ['5 × 6 = 30', ''],
              ['5 × 5 = 25', 'Com 5 em cada baú, ainda sobram moedas.'],
              ['30 × 5 = 150', 'O 30 é o total. Quantas em cada baú, 5 vezes, dão 30?'],
            ],
          },
        ),
      ],
      [
        'O Dedé tinha 18 livros e deu a terça parte. Com quantos ele ficou?',
        'Reparta em 3 montes. Ele deu só um deles.',
        rodadaDoAno(
          { tipo: 'partes', figura: 'livro', total: 18, partes: 3 },
          'Isso! A terça parte é 6. De 18, saem 6 e ficam 12.',
          {
            cartao: {
              brinquedo: 'Reparta em 3 montes iguais. Um monte vai embora.',
              opcoes: [
                [6, 'Esse é o que ele deu.'],
                [9, 'Essa é a metade.'],
                [12, ''],
                [15, 'Tirou 3. A terça parte de 18 é maior.'],
                [21, 'Ele deu livros. A quantidade diminui.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'barra-de-chocolate',
    [
      [
        'A barra tem 5 partes iguais. Pinte a quinta parte.',
        'Quinta parte: uma das cinco partes iguais.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'barra', partes: 5, alvo: 1 },
          'Isso! Cinco quintas partes formam a barra inteira.',
        ),
      ],
      [
        'Agora a mesma barra tem 10 partes iguais. Pinte a décima parte.',
        [
          'Décima parte: uma das dez partes iguais.',
          'Mais partes na mesma barra: cada uma fica maior ou menor?',
        ],
        rodadaDoAno(
          { tipo: 'pintar', forma: 'barra', partes: 10, alvo: 1 },
          'Isso! A quinta parte é maior. Cortar em mais partes deixa cada uma menor.',
          {
            depois: 'Na mesma barra, qual pedaço é maior?',
            cartas: [
              ['a quinta parte', ''],
              ['a décima parte', 'Dez pedaços na mesma barra ficam menores que cinco.'],
            ],
          },
        ),
      ],
      [
        'Um livro tem 20 páginas. Debinha leu a quarta parte. Quantas páginas faltam?',
        'Ache a quarta parte e veja o que sobra.',
        rodadaDoAno(
          { tipo: 'pintar', forma: 'malha', partes: 20, alvo: 5, colunas: 5 },
          'Isso! A quarta parte de 20 é 5. Faltam 15.',
          {
            cartao: {
              brinquedo: 'Cada fileira é uma quarta parte. Pinte as páginas lidas.',
              opcoes: [
                [4, 'Quatro são as partes.'],
                [5, 'Essas ela já leu.'],
                [10, 'Essa é a metade.'],
                [15, ''],
                [16, 'Tirou 4. A quarta parte de 20 é outra.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'fabrica-de-embalagens',
    [
      [
        'Leve cada caixa aberta ao sólido que ela forma.',
        'Quadrados iguais, retângulos ou parte curva?',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('planta-cone', 'planta-paralelepipedo', 'planta-cubo'),
            destinos: [
              { figura: 'cubo', texto: 'cubo' },
              { figura: 'paralelepipedo', texto: 'bloco retangular' },
              { figura: 'cone', texto: 'cone' },
            ],
          },
          'Isso! O papel aberto é a planificação do sólido.',
          {
            certo: [2, 1, 0],
            porItem: [
              'Um círculo só e uma parte que se enrola.',
              'São 6 retângulos.',
              'São 6 quadrados iguais.',
            ],
          },
        ),
      ],
      [
        'Só faces planas ou com parte redonda? Separe os sólidos.',
        [
          'Passe o dedo em volta. Ele faz curva?',
          'Conte a base e depois os triângulos em volta dela.',
        ],
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('cubo', 'cone', 'piramide', 'cilindro', 'esfera'),
            destinos: textos('só faces planas', 'com parte redonda'),
          },
          'Isso! A pirâmide de base quadrada tem 4 triângulos e 1 quadrado: 5 faces.',
          {
            certo: [0, 1, 0, 1, 1],
            depois: 'Quantas faces tem a pirâmide de base quadrada?',
            cartas: [
              ['4', 'Faltou o quadrado de baixo.'],
              ['5', ''],
              ['6', 'Seis são as faces do cubo.'],
            ],
          },
        ),
      ],
      [
        'Tenho 6 faces, 8 vértices e 12 arestas. Nem todas as minhas faces são quadrados. Quem sou eu?',
        'Quem tem 8 cantos é o cubo ou o bloco retangular.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('cubo', 'paralelepipedo', 'piramide'),
            destinos: textos('8 vértices', '5 vértices'),
          },
          'Isso! O bloco retangular tem 6 faces, 8 vértices e 12 arestas, como o cubo, mas as faces não são todas quadradas.',
          {
            certo: [0, 0, 1],
            cartao: {
              brinquedo: 'Conte os cantos de cada sólido e separe.',
              opcoes: [
                [{ label: 'bloco retangular', figura: 'paralelepipedo' }, ''],
                [{ label: 'cubo', figura: 'cubo' }, 'No cubo, todas as faces são quadrados.'],
                [{ label: 'pirâmide', figura: 'piramide' }, 'Ela tem 5 faces.'],
                [{ label: 'cilindro', figura: 'cilindro' }, 'Ele tem parte redonda.'],
                [{ label: 'cone', figura: 'cone' }, 'Ele tem parte redonda.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'quebra-cabeca-dos-lados',
    [
      [
        'Quantos pares de lados paralelos? Separe as figuras.',
        'Se dois lados nunca se encontram, são paralelos.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: [
              { figura: 'trapezio' },
              { figura: 'retangulo' },
              { figura: 'paralelogramo' },
              { figura: 'trapezio', gira: 180 },
              { figura: 'quadrado' },
            ],
            destinos: textos('1 par', '2 pares'),
          },
          'Isso! O trapézio tem um par. Retângulo, quadrado e paralelogramo têm dois.',
          {
            certo: [0, 1, 1, 0, 1],
          },
        ),
      ],
      [
        'Deslize a figura 4 casas para a direita e 1 para baixo.',
        [
          'Leve uma casa por vez, sempre com o mesmo caminho.',
          'Compare as duas: o tamanho e a forma mudaram?',
        ],
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'deslizar',
            colunas: 9,
            linhas: 5,
            modelo: [1, 9, 10, 11, 20],
            desloca: [4, 1],
          },
          'Isso! Deslizar não muda lados nem cantos: as figuras são congruentes.',
          {
            depois: 'A figura nova é como em relação à azul?',
            cartas: [
              ['congruente a ela', ''],
              ['maior que ela', 'Conte as casas das duas.'],
              ['menor que ela', 'Conte as casas das duas.'],
            ],
          },
        ),
      ],
      [
        'Quantos lados têm, juntos, 2 triângulos e 1 trapézio?',
        'Conte os lados de cada figura e some.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: figuras('triangulo', 'trapezio', 'triangulo'),
            destinos: textos('3 lados', '4 lados'),
          },
          'Isso! 3 mais 3 mais 4 são 10 lados.',
          {
            certo: [0, 1, 0],
            cartao: {
              brinquedo: 'Separe as figuras pelo número de lados e some.',
              opcoes: [
                [3, 'Três são as figuras.'],
                [6, 'Contou só os triângulos.'],
                [7, 'Faltou um triângulo.'],
                [9, 'O trapézio tem 4 lados.'],
                [10, ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'papel-dobrado',
    [
      [
        'O espelho está deitado. Pinte embaixo da linha.',
        'O que está perto da linha em cima fica perto embaixo.',
        rodadaDoAno(
          {
            tipo: 'malha',
            modo: 'espelho',
            colunas: 6,
            linhas: 6,
            modelo: [1, 7, 8, 13, 14, 15],
            eixo: 'h',
          },
          'Isso! O espelho deitado troca em cima por embaixo.',
        ),
      ],
      [
        'Dobrei o papel ao meio e fiz 3 furos. Marque os furos do outro lado.',
        ['Conte as casas de cada furo até a dobra.', 'Conte os furos dos dois lados da dobra.'],
        rodadaDoAno(
          { tipo: 'malha', modo: 'dobra', colunas: 8, linhas: 4, modelo: [3, 9, 26], eixo: 'v' },
          'Isso! Cada furo aparece duas vezes: 3 viram 6.',
          {
            depois: 'Quantos furos há no papel aberto?',
            cartas: [
              ['3', 'O papel tinha duas camadas.'],
              ['6', ''],
              ['9', 'Cada furo aparece duas vezes, não três.'],
            ],
          },
        ),
      ],
      [
        'Um papel foi dobrado ao meio duas vezes e furado uma vez. Quantos furos ele tem aberto?',
        'Uma dobra faz 2 camadas. E duas dobras?',
        rodadaDoAno(
          { tipo: 'malha', modo: 'dobra', colunas: 8, linhas: 4, modelo: [10], eixo: 'v' },
          'Isso! Duas dobras fazem 4 camadas: 4 furos.',
          {
            cartao: {
              brinquedo:
                'Abra uma dobra: marque o outro furo. Ao abrir a segunda dobra, tudo dobra de novo.',
              opcoes: [
                [1, 'O furo atravessou mais de uma camada.'],
                [2, 'Seriam 2 com uma dobra só.'],
                [3, 'Cada dobra faz o dobro de camadas.'],
                [4, ''],
                [8, 'Seriam 8 com três dobras.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'estacao-de-trem',
    [
      [
        'Faça o relógio de ponteiros marcar 8:35.',
        'Conte de 5 em 5 a partir do 12. O 35 fica em qual número?',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 480,
            alvo: 515,
            passo: 5,
            mostraAlvo: true,
          },
          'Isso! 7 pulos de 5 minutos: o ponteiro grande fica no 7.',
        ),
      ],
      [
        'É de tarde. Leia os ponteiros e acerte o relógio digital.',
        [
          'O ponteiro pequeno está quase no 5. O grande está no 10.',
          'Depois do meio-dia, tire 12 das horas.',
        ],
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'digital',
            inicio: 960,
            alvo: 1010,
            passo: 5,
            mostraAlvo: false,
          },
          'Isso! 16 horas são 4 da tarde: depois do meio-dia, some 12.',
          {
            depois: '16:50 é o mesmo que…',
            cartas: [
              ['4:50 da tarde', ''],
              ['6:50 da tarde', '16 menos 12 é 4.'],
              ['4:50 da manhã', 'Depois do meio-dia é de tarde.'],
            ],
          },
        ),
      ],
      [
        'O trem da noite sai às 21 horas e chega às 7 horas da manhã. Quantas horas dura a viagem?',
        'Conte primeiro das 21 horas até a meia-noite. Depois, da meia-noite até as 7.',
        rodadaDoAno(
          {
            tipo: 'relogio',
            modo: 'ponteiros',
            inicio: 1260,
            alvo: 420,
            passo: 30,
            mostraAlvo: false,
          },
          'Isso! Das 21 até a meia-noite são 3 horas. Da meia-noite até as 7, mais 7. São 10 horas.',
          {
            cartao: {
              brinquedo:
                'O relógio marca 21 horas, 9 da noite. Ande de 1 em 1 hora até as 7 e conte.',
              opcoes: [
                [7, 'Sete horas é só depois da meia-noite.'],
                [10, ''],
                [11, 'Contou também a hora da saída. Conte só as horas que passam.'],
                [14, 'Fez 21 menos 7. O trem anda para a frente e passa da meia-noite.'],
                [28, 'Somou 21 e 7. Conte as horas que passam.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'laboratorio-das-medidas',
    [
      [
        'Iguale a balança: 2 quilos e 500 gramas.',
        ['Meio quilo são 500 gramas.', 'Um quilo tem 1000 gramas. E dois quilos?'],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'balanca',
            alvo: 2500,
            rotulo: '2 kg e 500 g',
            pecas: pecas([1000, '1 kg'], [500, '500 g']),
          },
          'Isso! 2 quilos são 2000 gramas. Com mais 500, são 2500 gramas.',
          {
            depois: 'Quantos gramas pesa o pacote de 2 quilos e meio?',
            cartas: [
              ['250', 'Um quilo só já tem 1000 gramas.'],
              ['2005', 'Meio quilo são 500 gramas, não 5.'],
              ['2500', ''],
            ],
          },
        ),
      ],
      [
        'Junte fitas até ficar do tamanho de 5 centímetros.',
        [
          'Junte uma fita de cada vez, até chegar ao fim da medida.',
          'Cada centímetro tem 10 milímetros. Conte de 10 em 10.',
        ],
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'regua',
            alvo: 50,
            rotulo: '5 cm',
            pecas: pecas([20, '20 mm'], [10, '10 mm']),
          },
          'Isso! 5 centímetros são 50 milímetros.',
          {
            depois: 'Quantos milímetros há em 5 centímetros?',
            cartas: [
              ['15', 'Não some 10: são 5 grupos de 10.'],
              ['50', ''],
              ['500', 'Cada centímetro tem 10 milímetros, não 100.'],
            ],
          },
        ),
      ],
      [
        'Uma garrafa tem 2 litros. Quantos copos de 250 mL ela enche?',
        '4 copos de 250 mL enchem 1 litro.',
        rodadaDoAno(
          {
            tipo: 'medidas',
            desenho: 'jarra',
            alvo: 2000,
            rotulo: '2 L',
            pecas: pecas([250, '250 mL']),
          },
          'Isso! 4 copos por litro: 8 copos em 2 litros.',
          {
            cartao: {
              brinquedo: 'Ponha copos até a marca de 2 litros e conte.',
              opcoes: [
                [2, 'Dois são os litros.'],
                [4, 'Quatro copos enchem só 1 litro.'],
                [8, ''],
                [10, 'Conte de novo: 4 copos para cada litro.'],
                [250, 'Esse é o tamanho do copo.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'sorteio-da-feira',
    [
      [
        'Ponha 6 bolas. As três cores precisam ter a mesma chance.',
        'Reparta as 6 bolas entre as três cores.',
        rodadaDoAno(
          {
            tipo: 'saco',
            cores: ['azul', 'vermelho', 'amarelo'],
            total: 6,
            regra: 'igual',
            cor: 0,
          },
          'Isso! Duas de cada cor: a mesma chance para todas.',
        ),
      ],
      [
        'Ponha 8 bolas. Verde pode sair, mas com menos chance que azul.',
        ['Menos chance não é nenhuma.', 'Conte as bolas de cada cor.'],
        rodadaDoAno(
          { tipo: 'saco', cores: ['azul', 'verde'], total: 8, regra: 'menos', cor: 1 },
          'Isso! Há mais bolas azuis. Com 99 azuis e 1 verde, sair a verde seria improvável: quase nunca acontece.',
          {
            depois: 'Neste saco, qual cor tem mais chance?',
            cartas: [
              ['verde', 'Há menos bolas verdes do que azuis.'],
              ['as duas igual', 'Seria igual com o mesmo número de bolas das duas cores.'],
              ['azul', ''],
            ],
          },
        ),
      ],
      [
        'Jogo um dado de 6 faces. O que é mais provável?',
        'Conte quantas faces servem em cada caso.',
        rodadaDoAno(
          {
            tipo: 'pintar',
            forma: 'malha',
            partes: 6,
            alvo: 5,
            colunas: 6,
            nomes: ['1', '2', '3', '4', '5', '6'],
          },
          'Isso! 1, 2, 3, 4 e 5 servem: são 5 das 6 faces.',
          {
            cartao: {
              brinquedo: 'Estas são as 6 faces do dado. Pinte as que são menores que 6.',
              opcoes: [
                ['sair o 6', 'Só uma face serve.'],
                ['sair o 7', 'O dado não tem 7: é impossível.'],
                ['sair um número par', 'Três faces servem. Há um caso com mais.'],
                ['sair 1 ou 2', 'Duas faces servem. Há um caso com mais.'],
                ['sair menos que 6', ''],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'redacao-da-escola',
    [
      [
        'Quantas crianças do 3º ano escolheram peixe? Toque no número da tabela.',
        [
          'Siga a linha do peixe e a coluna do 3º ano até elas se encontrarem.',
          'Ache os dois números na coluna do 3º ano. Quanto falta de um para o outro?',
        ],
        rodadaDoAno(
          {
            tipo: 'tabela',
            linhas: figuras('gato', 'cachorro', 'peixe'),
            colunas: ['2º ano', '3º ano'],
            valores: [
              [6, 4],
              [8, 7],
              [3, 5],
            ],
          },
          'Isso! No 3º ano, 7 menos 4: são 3 a mais para o cachorro.',
          {
            certo: [2, 1],
            depois: 'No 3º ano, quantas escolheram cachorro a mais que gato?',
            cartas: [
              ['2', 'Essa é a diferença do 2º ano. Olhe a outra coluna.'],
              ['3', ''],
              ['11', 'Você juntou as duas. A pergunta é quantas a mais.'],
            ],
          },
        ),
      ],
      [
        'A turma votou na fruta do lanche. Monte o gráfico.',
        [
          'Conte uma fruta de cada vez.',
          'Não escolheu banana: escolheu outra fruta. Some as outras.',
        ],
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: figuras('maca', 'banana', 'uva'),
            respostas: respostasDa([6, 3, 5]),
          },
          'Isso! 6 mais 5: 11 crianças não escolheram banana.',
          {
            depois: 'Quantas crianças não escolheram banana?',
            cartas: [
              ['3', 'Essas escolheram banana.'],
              ['11', ''],
              ['14', 'Essas são todas as crianças.'],
            ],
          },
        ),
      ],
      [
        '8 crianças votaram em gato, 5 em cachorro e 4 em peixe. Quantos votos faltam para o peixe empatar com o gato?',
        'Compare só as duas colunas da pergunta.',
        rodadaDoAno(
          {
            tipo: 'pesquisa',
            categorias: figuras('gato', 'cachorro', 'peixe'),
            respostas: respostasDa([8, 5, 4]),
          },
          'Isso! De 4 até 8 faltam 4.',
          {
            cartao: {
              cena: { valores: [8, 5, 4] },
              brinquedo: 'Monte o gráfico e compare as colunas do gato e do peixe.',
              opcoes: [
                [1, 'Comparou com o cachorro.'],
                [3, 'Comparou o gato com o cachorro.'],
                [4, ''],
                [12, 'Somou as duas colunas.'],
                [17, 'Esse é o total de votos.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
  [
    'clube-dos-detetives',
    [
      [
        'Quem chegou primeiro à festa? Toque nos nomes, na ordem em que chegaram.',
        'Ninguém chegou antes de uma delas. Leia as pistas e procure quem é.',
        rodadaDoAno(
          {
            tipo: 'ordenar',
            itens: textos('Debinha', 'Dedé', 'Zappy', 'Helena'),
            pistas: [
              'Debinha chegou depois de Dedé e antes de Zappy.',
              'Helena chegou antes de Dedé.',
            ],
          },
          'Isso! Helena chegou primeiro. Depois vieram Dedé, Debinha e Zappy.',
          {
            certo: [3, 1, 0, 2],
            porItem: [
              'Debinha chegou depois de Dedé e antes de Zappy.',
              'Helena chegou antes de Dedé. E Debinha, depois dele.',
              'Debinha chegou antes de Zappy.',
              'Helena chegou antes de Dedé.',
            ],
          },
        ),
      ],
      [
        'Trace o caminho da entrada até a saída. Passe pelo bebedouro e pela mesa.',
        [
          'Toque num quadradinho vizinho de cada vez e desvie das árvores.',
          'Comece no bebedouro e ande até a mesa. Para que lados você foi?',
        ],
        rodadaDoAno(
          {
            tipo: 'planta',
            modo: 'caminho',
            colunas: 7,
            linhas: 5,
            fixos: [
              { nome: 'entrada', desenho: 'portao', casa: 0, papel: 'entrada' },
              { nome: 'saída', desenho: 'portao', casa: 34, papel: 'saida' },
              { nome: 'bebedouro', desenho: 'bebedouro', casa: 22, papel: 'passa' },
              { nome: 'mesa', desenho: 'mesa', casa: 11, papel: 'passa' },
              { nome: 'árvore', desenho: 'arvore', casa: 8, papel: 'movel' },
              { nome: 'árvore', desenho: 'arvore', casa: 16, papel: 'movel' },
              { nome: 'árvore', desenho: 'arvore', casa: 24, papel: 'movel' },
              { nome: 'árvore', desenho: 'arvore', casa: 26, papel: 'movel' },
            ],
          },
          'Isso! Os pontos de referência ajudam a explicar o caminho para outra pessoa.',
          {
            depois: 'Neste mapa, onde fica a mesa, olhando do bebedouro?',
            cartas: [
              ['À direita e para cima', ''],
              ['À esquerda e para cima', 'À esquerda fica a parede do lado da entrada.'],
              [
                'À direita e para baixo',
                'O lado está certo. Agora olhe: é para cima ou para baixo?',
              ],
            ],
          },
        ),
      ],
      [
        'Debinha: “Foi Dedé.” Dedé: “Não fui eu.” Zappy: “Não fui eu.” Só um disse a verdade. Quem comeu o bolo?',
        'Suponha que foi cada um e conte as frases verdadeiras.',
        rodadaDoAno(
          {
            tipo: 'separar',
            itens: textos('Debinha: “Foi Dedé.”', 'Dedé: “Não fui eu.”', 'Zappy: “Não fui eu.”'),
            destinos: textos('verdade', 'mentira'),
          },
          'Isso! Se foi Zappy, só a frase de Dedé é verdade.',
          {
            certo: [1, 0, 1],
            cartao: {
              brinquedo: 'Suponha que foi Zappy e separe as três frases. Quantas são verdade?',
              opcoes: [
                ['Debinha', 'Então Dedé e Zappy diriam a verdade: seriam dois.'],
                ['Dedé', 'Então Debinha e Zappy diriam a verdade: seriam dois.'],
                ['Zappy', ''],
                ['os três juntos', 'As frases falam de uma pessoa só.'],
                ['não dá para saber', 'Teste um por um. Só um caso deixa uma verdade.'],
              ],
            },
          },
        ),
      ],
    ],
  ],
]

export const EXPLORADOR_ANO_INTERMEDIARIO_ACTIVITIES: readonly FaiscaCatalogActivity[] =
  montarJogosDoAno('intermediario', JOGOS)
