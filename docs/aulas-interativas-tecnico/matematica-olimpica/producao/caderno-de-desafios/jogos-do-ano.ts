/**
 * Os jogos 26 a 39 do Construtor no papel. Na tela eles são de montar, ligar e arrastar; aqui cada
 * rodada vira uma pergunta que se resolve com lápis, com os mesmos números do jogo, e ganha outro caso.
 * Cada caso é `[pergunta, resposta, explicação]`; com alternativas, a quarta parte é a lista delas e a
 * resposta é a letra. `qa/caderno-de-desafios.test.ts` refaz todas as contas.
 */
import {
  barras,
  cartoes,
  dinheiro,
  eixos,
  fotos,
  malhaCom,
  mapa,
  mapaDeCasas,
  moldes,
  movimentos,
  noQuadriculado,
  partes,
  pizzas,
  reta,
  retas,
  roleta,
  sacoCom,
  solido,
  tabelaCom,
  termometro,
} from './figuras'

export type Caso = [string, string, string, string[]?]
export type NoPapel = { caso: Caso; outro: Caso; fig?: string }
type Tres = [NoPapel, NoPapel, NoPapel]
const r = (caso: Caso, outro: Caso, fig?: string): NoPapel => ({ caso, outro, fig })

const DADOS = tabelaCom(
  [40, 40, 40, 40, 40, 40, 40],
  [['+', 1, 2, 3, 4, 5, 6], ...[1, 2, 3, 4, 5, 6].map((n) => [n, '', '', '', '', '', ''])],
  'Tabela das somas de dois dados, com 1 a 6 no alto e 1 a 6 do lado, para completar',
  20,
)

const basico: Record<number, Tres> = {
  26: [
    r(
      [
        'A granja tem 156 ovos, e cada caixa leva 12. Quantas caixas cheias dá para montar? Sobra algum ovo?',
        '13 caixas, e não sobra nenhum ovo.',
        '10 caixas levam 120 ovos. Faltam 36, que enchem mais 3 caixas. 10 + 3 = 13.',
      ],
      [
        'E com 180 ovos, quantas caixas de 12 dá para encher?',
        '15 caixas.',
        '10 caixas levam 120 ovos. Faltam 60, que são 5 caixas. 10 + 5 = 15.',
      ],
    ),
    r(
      [
        'São 275 figurinhas em pacotes de 12. Quantos pacotes cheios? Quantas figurinhas sobram?',
        '22 pacotes, e sobram 11 figurinhas.',
        '20 pacotes usam 240. Das 35 que faltam, 2 pacotes usam 24, e sobram 11. Confira: 12 × 22 + 11 = 275.',
      ],
      [
        'E com 310 figurinhas? Quantos pacotes de 12 ficam cheios, e quantas sobram?',
        '25 pacotes, e sobram 10 figurinhas.',
        '12 × 25 = 300, e 310 − 300 = 10.',
      ],
    ),
    r(
      [
        'A festa tem 200 balões, e cada pacote guarda 12. Quantos pacotes são necessários para guardar todos?',
        '17 pacotes.',
        '16 pacotes guardam 192 balões. Sobram 8, que também precisam de um pacote. 16 + 1 = 17.',
      ],
      [
        'E 250 balões, quantos pacotes de 12 pedem?',
        '21 pacotes.',
        '20 pacotes guardam 240. Os 10 que sobram pedem mais um.',
      ],
    ),
  ],
  27: [
    r(
      [
        'Escreva a conta de cada história e resolva.\na) Dedé tinha 45 adesivos e deu 18. Com quantos ficou?\nb) 45 adesivos em 9 folhas, com a mesma quantidade em cada uma. Quantos por folha?\nc) 9 folhas, com 45 adesivos em cada uma. Quantos ao todo?',
        'a) 45 − 18 = 27; b) 45 ÷ 9 = 5; c) 9 × 45 = 405.',
        'Dar é tirar, repartir igual é dividir, e juntar grupos iguais é multiplicar.',
      ],
      [
        'Júlio tinha 36 lápis e ganhou 12. Com quantos ficou? Escreva a conta.',
        '36 + 12 = 48.',
        'Quem ganha junta mais: aqui a conta é de somar.',
      ],
    ),
    r(
      [
        'Quanto é 37 + 48 + 63? Escolha dois números que é bom juntar primeiro.',
        '148.',
        '37 + 63 = 100, e 100 + 48 = 148. Mudar a ordem não muda a soma.',
      ],
      ['Faça do mesmo jeito: 25 + 39 + 75.', '139.', '25 + 75 = 100, e 100 + 39 = 139.'],
    ),
    r(
      [
        'Zappy comprou 4 caixas com 6 ovos em cada uma. No caminho, 5 ovos quebraram. Quantos ovos inteiros ficaram?',
        '19 ovos.',
        '4 × 6 = 24, e 24 − 5 = 19.',
      ],
      [
        'E se fossem 3 caixas com 12 ovos, com 4 ovos quebrados?',
        '32 ovos.',
        '3 × 12 = 36, e 36 − 4 = 32.',
      ],
    ),
  ],
  28: [
    r(
      [
        'O sapo dá pulos de um terço. Marque 2/3 na reta. Quantos pulos ele deu até ali? E até o 1?',
        '2 pulos até 2/3 e 3 pulos até o 1.',
        'Cada pulo vale 1/3. Dois pulos param em 2/3, e três formam o inteiro.',
      ],
      [
        'Com pulos de 1/4, quantos levam o sapo do 0 ao 3/4?',
        '3 pulos.',
        'Cada pulo vale 1/4, e 3/4 são três deles.',
      ],
      reta(0, 1, 3, 'Para marcar 2/3'),
    ),
    r(
      [
        'Agora cada pulo é de um quinto. Marque 1/5 e 4/5 na reta. Do 4/5, quanto falta para o sapo chegar ao 1?',
        '1/5.',
        'O 4/5 é a quarta marca depois do 0. Falta uma parte para formar 5/5, que é o inteiro.',
      ],
      ['E do 2/5, quanto falta para chegar ao 1?', '3/5.', '2/5 + 3/5 = 5/5, que é o inteiro.'],
      reta(0, 1, 5, 'Para marcar 1/5 e 4/5'),
    ),
    r(
      [
        'Três sapos pararam em 1/2, 2/3 e 5/6. Marque cada um na reta dele. Qual está mais perto do 1?',
        'O que parou em 5/6.',
        'Para ele falta só 1/6. Para os outros faltam 1/2 e 1/3, que são pedaços maiores.',
      ],
      [
        'E entre 3/4 e 4/5, qual está mais perto do 1?',
        '4/5.',
        'Para o 4/5 falta 1/5. Para o 3/4 falta 1/4, que é um pedaço maior.',
      ],
      retas(0, 1, [
        [1, 2],
        [2, 3],
        [5, 6],
      ]),
    ),
  ],
  29: [
    r(
      [
        'Dedé comeu 1/2 de uma barra, e Debinha, 2/4 de outra igual. Pinte o que cada um comeu. Quem comeu mais?',
        'Ninguém: os dois comeram igual.',
        'Corte a primeira barra em 4 partes: 1/2 vira 2/4.',
      ],
      [
        'Metade da barra são quantos oitavos?',
        '4/8.',
        'A barra tem 8 pedaços de um oitavo, e a metade de 8 são 4.',
      ],
      barras([
        [1, 2],
        [2, 4],
      ]),
    ),
    r(
      [
        'Zappy comeu 2/3 de uma barra, e Dedé, 3/6 de outra igual. Pinte o que cada um comeu. Quem comeu mais?',
        'Zappy.',
        '2/3 = 4/6, e 4/6 é mais que 3/6.',
      ],
      ['O que é maior: 1/3 ou 3/6 da barra?', '3/6.', '1/3 = 2/6, e 3/6 é mais que 2/6.'],
      barras([
        [2, 3],
        [3, 6],
      ]),
    ),
    r(
      [
        'Escolha, entre 3/4, 1/5, 2/3 e 1/2, a fração que vale o mesmo que cada uma: 3/6, 6/8 e 2/10.',
        '3/6 = 1/2, 6/8 = 3/4 e 2/10 = 1/5.',
        'Junte os pedaços em grupos iguais: no 3/6, de 3 em 3. No 6/8 e no 2/10, de 2 em 2.',
      ],
      [
        '4/6 da barra vale o mesmo que qual destas: 1/2, 2/3 ou 3/4?',
        '2/3.',
        'Juntando os 6 pedaços de 2 em 2, a barra fica com 3 partes, e 2 estão pintadas.',
      ],
    ),
  ],
  30: [
    r(
      [
        'Quantos reais inteiros há em R$ 3,70? E quantos centavos? Desenhe esse valor com notas e moedas.',
        '3 reais inteiros e 70 centavos.',
        'A vírgula separa os reais dos centavos. Um jeito de montar: uma nota de R$ 2,00, uma moeda de R$ 1,00, uma de 50 e duas de 10 centavos.',
      ],
      [
        'E em R$ 5,40, quantos reais inteiros e quantos centavos?',
        '5 reais inteiros e 40 centavos.',
        'Antes da vírgula ficam os reais. Depois dela, os centavos.',
      ],
      dinheiro(),
    ),
    r(
      [
        'Escreva do menor para o maior: 0,9; 0,25; 1,1; 0,6.',
        '0,25; 0,6; 0,9; 1,1.',
        'Compare casa por casa: 2, 6 e 9 décimos. O 1,1 passa de 1 inteiro.',
      ],
      ['Qual é maior: 0,8 ou 0,35?', '0,8.', '8 décimos são mais que 3 décimos.'],
    ),
    r(
      [
        'Escreva com algarismos: quatro reais e seis centavos. Quanto falta para chegar a R$ 4,60?',
        'R$ 4,06, e faltam 54 centavos.',
        'O zero guarda a casa dos décimos. De 4,06 a 4,10 são 4 centavos, e de 4,10 a 4,60, mais 50.',
      ],
      [
        'Escreva com algarismos: sete reais e cinco centavos.',
        'R$ 7,05.',
        'Se fosse R$ 7,50, seriam 50 centavos. O zero guarda a casa dos décimos.',
      ],
    ),
  ],
  31: [
    r(
      [
        'O saco vai levar 9 bolinhas: vermelhas, azuis e amarelas. As três cores devem ter a mesma chance de sair. Quantas bolinhas de cada cor?',
        '3 de cada cor.',
        '9 ÷ 3 = 3. Assim, cada cor tem 3 chances em 9.',
      ],
      [
        'E com 12 bolinhas de 4 cores, com a mesma chance para todas?',
        '3 de cada cor.',
        '12 ÷ 4 = 3.',
      ],
      sacoCom(Array(9).fill('papel'), 'Um saco com 9 bolinhas sem cor, para pintar'),
    ),
    r(
      [
        'O saco tem 6 bolinhas, todas verdes. Sair verde é certo, possível ou impossível? E sair azul?',
        'Sair verde é certo. Sair azul é impossível.',
        'Qualquer bolinha que sair é verde, e nenhuma é azul.',
      ],
      [
        'Troque uma verde por uma azul. Agora, sair azul é certo, possível ou impossível?',
        'É possível.',
        'Há 1 azul entre as 6: ela pode sair ou não.',
      ],
      sacoCom(Array(6).fill('verde'), 'Um saco com 6 bolinhas verdes'),
    ),
    r(
      [
        'O saco tem 2 bolinhas verdes e 8 azuis. Qual é a chance de sair verde?',
        '2 em 10.',
        '2 bolinhas servem, entre as 10 que podem sair. Pouca chance não é impossível.',
      ],
      ['E a chance de sair azul?', '8 em 10.', '8 das 10 bolinhas são azuis.'],
      sacoCom(
        [...Array(4).fill('azul'), 'azul', 'verde', 'azul', 'azul', 'azul', 'verde'],
        'Um saco com 2 bolinhas verdes e 8 azuis',
      ),
    ),
  ],
  32: [
    r(
      [
        'O pão de queijo custa R$ 4,75, e o suco, R$ 3,40. Quanto custam os dois juntos?',
        'R$ 8,15.',
        '4,75 + 3,40 = 8,15. São 11 décimos, que viram 1 inteiro e 1 décimo.',
      ],
      [
        'E um bolo de R$ 5,60 com um leite de R$ 2,75?',
        'R$ 8,35.',
        '5,60 + 2,75 = 8,35. São 13 décimos, que viram 1 inteiro e 3 décimos.',
      ],
    ),
    r(
      [
        'O pedido deu R$ 8,15, e a pessoa pagou com R$ 10,00. Quanto volta de troco?',
        'R$ 1,85.',
        'De 8,15 a 9,00 são 85 centavos, e de 9,00 a 10,00 é mais 1 real.',
      ],
      [
        'E se o pedido desse R$ 6,45, pago com R$ 10,00?',
        'R$ 3,55.',
        'De 6,45 a 7,00 são 55 centavos, e até 10,00 são mais 3 reais.',
      ],
    ),
    r(
      [
        'Um pastel custa R$ 6,50, e um suco, R$ 4,25. A pessoa paga com R$ 20,00. Quanto deu o pedido? Quanto volta?',
        'O pedido deu R$ 10,75, e voltam R$ 9,25.',
        '6,50 + 4,25 = 10,75. De 10,75 a 11,00 são 25 centavos, e até 20,00 são mais 9 reais.',
      ],
      [
        'E dois sucos de R$ 4,25, pagos com R$ 20,00? Quanto volta?',
        'R$ 11,50.',
        '4,25 + 4,25 = 8,50, e 20,00 − 8,50 = 11,50.',
      ],
    ),
  ],
  33: [
    r(
      [
        'Cada suco custa R$ 3,50. Quanto custam 4 sucos?',
        'R$ 14,00.',
        '4 vezes 3 reais são 12 reais. 4 vezes 50 centavos são 2 reais. 12 + 2 = 14.',
      ],
      [
        'E 6 sucos?',
        'R$ 21,00.',
        '6 vezes 3 reais são 18 reais. 6 vezes 50 centavos são 3 reais. 18 + 3 = 21.',
      ],
    ),
    r(
      [
        'A conta deu R$ 12,00 para 5 amigos, e todos pagam a mesma quantia. Quanto cada um paga?',
        'R$ 2,40.',
        'Cada um paga 2 reais, e faltam 2. Troque por 200 centavos: 200 ÷ 5 = 40.',
      ],
      [
        'E se a conta desse R$ 18,00 para 5 amigos?',
        'R$ 3,60.',
        'Cada um paga 3 reais, e faltam 3. Troque por 300 centavos: 300 ÷ 5 = 60.',
      ],
    ),
    r(
      [
        'Um copo leva 200 ml, e 1 litro são 1.000 ml. Quantos copos dá para encher com 1 litro? E com 2 litros?',
        '5 copos com 1 litro e 10 copos com 2 litros.',
        '5 × 200 = 1.000. Com o dobro de suco, dá para encher o dobro de copos.',
      ],
      [
        'E com copos de 250 ml, quantos dá para encher com 2 litros?',
        '8 copos.',
        '4 × 250 = 1.000, então 1 litro enche 4 copos. 2 × 4 = 8.',
      ],
    ),
  ],
  34: [
    r(
      [
        'Zappy tem 8 moedas, e Dedé tem o dobro. Quantas moedas Dedé tem? E os dois juntos?',
        'Dedé tem 16, e juntos eles têm 24.',
        '2 × 8 = 16, e 8 + 16 = 24.',
      ],
      [
        'Zappy tem 12 moedas, e Dedé, o triplo. Quantas eles têm juntos?',
        '48 moedas.',
        '3 × 12 = 36, e 12 + 36 = 48.',
      ],
      partes(
        [
          ['Zappy', 1],
          ['Dedé', 2],
        ],
        '',
        '8',
      ),
    ),
    r(
      [
        'O tesouro tem 45 moedas, e Debinha fica com o dobro de Zappy. Quantas moedas cada um recebe?',
        'Zappy recebe 15, e Debinha, 30.',
        'São 3 partes iguais. 45 ÷ 3 = 15, e 2 × 15 = 30.',
      ],
      [
        'E se o tesouro tivesse 60 moedas?',
        'Zappy recebe 20, e Debinha, 40.',
        '60 ÷ 3 = 20, e 2 × 20 = 40.',
      ],
      partes(
        [
          ['Zappy', 1],
          ['Debinha', 2],
        ],
        'ao todo: 45 moedas',
      ),
    ),
    r(
      [
        'Três piratas dividem 60 moedas. O verde fica com o dobro do azul, e o vermelho, com o triplo do azul. Quantas moedas o vermelho recebe?',
        '30 moedas.',
        '1 + 2 + 3 = 6 partes. 60 ÷ 6 = 10, e 3 × 10 = 30.',
      ],
      ['E se fossem 90 moedas, quantas o azul receberia?', '15 moedas.', '90 ÷ 6 = 15.'],
      partes(
        [
          ['azul', 1],
          ['verde', 2],
          ['vermelho', 3],
        ],
        'ao todo: 60 moedas',
      ),
    ),
  ],
  35: [
    r(
      [
        'Cada centímetro do mapa vale 1.000 centímetros de verdade. Leia na régua o caminho da formiga. Quantos metros ele tem de verdade?',
        '20 metros.',
        'O caminho mede 2 cm no mapa. 2 × 1.000 = 2.000, e 2.000 cm são 20 metros.',
      ],
      [
        'No mesmo mapa, quantos metros tem um caminho de 6 cm?',
        '60 metros.',
        '6 × 1.000 = 6.000, e 6.000 cm são 60 metros.',
      ],
      mapa(2, '1 : 1.000', 'formiga', 'folha'),
    ),
    r(
      [
        'Agora a escala é 1 : 3.000. Leia na régua o caminho até a padaria. Quantos metros ele tem de verdade?',
        '120 metros.',
        'São 4 cm no mapa. 4 × 3.000 = 12.000, e 12.000 cm são 120 metros.',
      ],
      [
        'E um caminho de 3 cm na mesma escala?',
        '90 metros.',
        '3 × 3.000 = 9.000, e 9.000 cm são 90 metros.',
      ],
      mapa(4, '1 : 3.000', 'casa', 'padaria'),
    ),
    r(
      [
        'Na escala 1 : 5.000, leia na régua o caminho até o lago. Quantos metros são? Quanto falta para 1 quilômetro?',
        '250 metros, e faltam 750 metros.',
        '5 × 5.000 = 25.000, e 25.000 cm são 250 metros. 1 quilômetro são 1.000 metros, e 1.000 − 250 = 750.',
      ],
      [
        'E um caminho de 8 cm na mesma escala?',
        '400 metros.',
        '8 × 5.000 = 40.000, e 40.000 cm são 400 metros.',
      ],
      mapa(5, '1 : 5.000', 'casa', 'lago'),
    ),
  ],
  36: [
    r(
      [
        'A janela tem 2 quadradinhos de largura e 1 de altura. Desenhe outra com o dobro do tamanho, sem esticar. Quais são as medidas novas?',
        '4 de largura e 2 de altura.',
        'As duas medidas dobram: 2 × 2 = 4 e 2 × 1 = 2.',
      ],
      ['E se ela ficasse 3 vezes maior?', '6 de largura e 3 de altura.', '3 × 2 = 6 e 3 × 1 = 3.'],
      noQuadriculado(
        12,
        6,
        [
          [1, 1],
          [3, 1],
          [3, 2],
          [1, 2],
        ],
        'Quadriculado com uma janela de 2 por 1',
      ),
    ),
    r(
      [
        'A primeira foto tem 4 de largura e 3 de altura. Qual cópia cresceu sem esticar?',
        'C',
        'As duas medidas foram multiplicadas por 2: 2 × 4 = 8 e 2 × 3 = 6.',
        ['6 por 5', '8 por 3', '8 por 6', '4 por 6'],
      ],
      [
        'Uma foto de 5 por 2 foi ampliada e ficou com 15 de largura. Qual é a altura nova?',
        '6.',
        '3 × 5 = 15, então a altura também é multiplicada por 3: 3 × 2 = 6.',
      ],
      fotos(
        [4, 3],
        [
          [6, 5],
          [8, 3],
          [8, 6],
          [4, 6],
        ],
        15,
        'A primeira foto e quatro cópias: A, 6 por 5; B, 8 por 3; C, 8 por 6; D, 4 por 6',
      ),
    ),
    r(
      [
        'O telhado cobre 1 quadradinho: tem 2 de base e 1 de altura. Desenhe um 3 vezes maior. Quantos quadradinhos ele cobre?',
        '9 quadradinhos.',
        'Ele cresce 3 vezes na largura e 3 vezes na altura. 3 × 3 = 9.',
      ],
      ['E um telhado 2 vezes maior, quantos cobre?', '4 quadradinhos.', '2 × 2 = 4.'],
      noQuadriculado(
        13,
        7,
        [
          [1, 2],
          [2, 1],
          [3, 2],
        ],
        'Quadriculado com um telhado de 2 de base e 1 de altura',
      ),
    ),
  ],
  37: [
    r(
      [
        'A linha rosa é o espelho. Pinte a outra metade da borboleta. Quantas casas você pintou? Quantas tem a borboleta inteira?',
        'Você pintou 8, e a borboleta inteira tem 16.',
        'O espelho repete tudo: 8 de um lado e 8 do outro. 8 + 8 = 16.',
      ],
      [
        'Se a metade tivesse 11 casas, quantas teria a borboleta inteira?',
        '22 casas.',
        '2 × 11 = 22.',
      ],
      malhaCom(
        6,
        4,
        [0, 1, 7, 8, 13, 14, 18, 19],
        'v',
        'Malha de 6 por 4 com a metade esquerda da borboleta e um espelho em pé no meio',
      ),
    ),
    r(
      [
        'O barco está na água parada. Pinte o reflexo dele embaixo da linha rosa. A ponta da vela fica na linha mais baixa ou na mais alta do reflexo?',
        'Na linha mais baixa.',
        'A ponta está na 3ª linha acima da água, então o reflexo dela fica na 3ª linha abaixo.',
      ],
      [
        'Uma casa pintada está na 2ª linha acima da água. Em que linha abaixo da água fica o reflexo dela?',
        'Na 2ª linha.',
        'O reflexo fica à mesma distância do espelho, do outro lado.',
      ],
      malhaCom(
        7,
        6,
        [3, 9, 10, 15, 16, 17, 18, 19],
        'h',
        'Malha de 7 por 6 com um barco na metade de cima e um espelho deitado no meio',
      ),
    ),
    r(
      [
        'Deslize a peça em L 5 casas para a direita e 2 para baixo. Pinte o lugar novo. O que mudou: o tamanho, o lado para onde ela olha ou só o lugar?',
        'Só o lugar.',
        'Quem desliza não vira, não gira e não muda de tamanho.',
      ],
      [
        'Uma casa da peça estava na coluna 2. Depois do deslize, em que coluna ela fica?',
        'Na coluna 7.',
        '2 + 5 = 7.',
      ],
      malhaCom(9, 5, [0, 9, 18, 19], '', 'Malha de 9 por 5 com uma peça em L no canto de cima'),
    ),
  ],
  38: [
    r(
      [
        'As linhas tracejadas são as que ficam escondidas. Quantas faces, arestas e vértices a caixa tem?',
        '6 faces, 12 arestas e 8 vértices.',
        'As faces são os lados planos. As arestas são as dobras, e os vértices, os cantos.',
      ],
      [
        'E um cubo, quantas faces, arestas e vértices tem?',
        '6 faces, 12 arestas e 8 vértices.',
        'O cubo é uma caixa com todas as faces quadradas.',
      ],
      solido('caixa'),
    ),
    r(
      [
        'Esta pirâmide tem a base quadrada. Quantas faces, arestas e vértices ela tem?',
        '5 faces, 8 arestas e 5 vértices.',
        'Faces: 1 base e 4 triângulos. Arestas: 4 na base e 4 que sobem. Vértices: 4 na base e 1 na ponta.',
      ],
      [
        'E uma pirâmide de base triangular, quantas faces tem?',
        '4 faces.',
        'É 1 base e mais 3 triângulos: 1 + 3 = 4.',
      ],
      solido('piramide4'),
    ),
    r(
      [
        'Que sólido cada objeto parece? Escolha entre bloco retangular, cone, pirâmide e cilindro.\na) lata de milho\nb) chapéu de festa\nc) caixa de sapato\nd) barraca de base quadrada, com uma ponta em cima',
        'a) cilindro; b) cone; c) bloco retangular; d) pirâmide.',
        'Olhe as bases, as pontas e as faces de cada um.',
      ],
      [
        'Qual destes não rola: cone, cilindro, esfera ou pirâmide?',
        'A pirâmide.',
        'Todas as faces dela são planas.',
      ],
    ),
  ],
  39: [
    r(
      [
        'De manhã fazia 14 °C, e à tarde, 26 °C. Pinte o termômetro até a temperatura da tarde. Quantos graus ela subiu?',
        '12 graus.',
        'De 14 a 20 são 6, e de 20 a 26 são mais 6. 6 + 6 = 12.',
      ],
      [
        'E se fosse de 14 °C para 31 °C?',
        '17 graus.',
        'De 14 a 20 são 6, e de 20 a 31 são 11. 6 + 11 = 17.',
      ],
      termometro(14),
    ),
    r(
      [
        'À tarde fazia 26 °C, e de noite, 11 °C. Quantos graus a temperatura desceu?',
        '15 graus.',
        '26 − 11 = 15. Confira: 11 + 15 = 26.',
      ],
      ['E se fosse de 26 °C para 8 °C?', '18 graus.', '26 − 8 = 18.'],
      termometro(26),
    ),
    r(
      [
        'Às 6 h fazia 12 °C; às 10 h, 20 °C; às 14 h, 28 °C; às 18 h, 24 °C; às 22 h, 16 °C. Marque os pontos e ligue com linhas. Qual é a diferença entre a mais alta e a mais baixa?',
        '16 graus.',
        'A mais alta foi 28 °C, e a mais baixa, 12 °C. 28 − 12 = 16.',
      ],
      [
        'Entre quais horários a temperatura começou a descer?',
        'Entre 14 h e 18 h.',
        'Ela foi de 28 °C para 24 °C.',
      ],
      eixos(['6 h', '10 h', '14 h', '18 h', '22 h'], 32, 4, '°C'),
    ),
  ],
}

const intermediario: Record<number, Tres> = {
  26: [
    r(
      [
        'O caminhão leva 18 sacos por viagem, e a carga tem 414 sacos. Quantas viagens cheias ele faz? Sobra algum saco?',
        '23 viagens, e não sobra nenhum saco.',
        '20 viagens levam 360. Faltam 54, que são 3 viagens. 20 + 3 = 23.',
      ],
      [
        'E com 396 sacos?',
        '22 viagens, e não sobra nenhum.',
        '20 viagens levam 360. Faltam 36, que são 2 viagens. 20 + 2 = 22.',
      ],
    ),
    r(
      [
        'São 530 caixas, e cada viagem leva 25. Quantas viagens cheias? Quantas caixas sobram?',
        '21 viagens, e sobram 5 caixas.',
        '21 × 25 = 525, e 530 − 525 = 5.',
      ],
      ['E com 610 caixas?', '24 viagens, e sobram 10 caixas.', '24 × 25 = 600, e 610 − 600 = 10.'],
    ),
    r(
      [
        'Uma carga tem 700 sacos, e cada viagem leva 32. Quantas viagens, no mínimo, levam tudo? Quantos sacos vão na última?',
        '22 viagens, e a última leva 28 sacos.',
        '21 × 32 = 672, e 700 − 672 = 28. Os 28 sacos pedem mais uma viagem.',
      ],
      [
        'E uma carga de 500 sacos, com 32 por viagem?',
        '16 viagens, e a última leva 20 sacos.',
        '15 × 32 = 480, e 500 − 480 = 20. Os 20 sacos pedem mais uma viagem.',
      ],
    ),
  ],
  27: [
    r(
      [
        'Cuidado com as palavras “a mais” e “vezes”. Escreva a conta e resolva.\na) Dedé tem 24 bolinhas, 6 a mais que Zappy. Quantas tem Zappy?\nb) Debinha tem 24 conchas. Júlio tem 6 a mais. Quantas tem Júlio?\nc) Helena tem 24 botões, 6 vezes os de Dedé. Quantos tem Dedé?',
        'a) 24 − 6 = 18; b) 24 + 6 = 30; c) 24 ÷ 6 = 4.',
        'Descubra primeiro quem tem mais em cada história. A palavra sozinha não diz a conta.',
      ],
      [
        'Dedé tem 35 cartas, 5 vezes as de Zappy. Quantas tem Zappy?',
        '7 cartas.',
        'Zappy tem menos. 35 ÷ 5 = 7.',
      ],
    ),
    r(
      [
        'Invente uma história que combine com a conta 72 ÷ 8. Depois, resolva.',
        'Exemplo: 72 conchas em 8 potes, com a mesma quantidade em cada um. Ficam 9 em cada pote.',
        '72 ÷ 8 = 9, porque 8 × 9 = 72. A sua história pode ser outra: confira se ela reparte 72 em partes iguais.',
      ],
      [
        'Agora invente uma para 6 × 7.',
        'Exemplo: 6 caixas com 7 lápis em cada uma. São 42 lápis.',
        '6 × 7 = 42. Confira se a sua história tem grupos iguais.',
      ],
    ),
    r(
      [
        'Há 8 caixas com 12 lápis em cada uma. Júlio levou 2 caixas. Quantos lápis ficaram? Resolva de dois jeitos.',
        '72 lápis.',
        'Um jeito: 8 − 2 = 6 caixas, e 6 × 12 = 72. Outro: 8 × 12 = 96, 2 × 12 = 24 e 96 − 24 = 72.',
      ],
      ['E se Júlio levasse 3 caixas?', '60 lápis.', '8 − 3 = 5, e 5 × 12 = 60.'],
    ),
  ],
  28: [
    r(
      [
        'São 3 pizzas para 4 amigos, e cada pizza tem 8 fatias. Quantas fatias cada um come? Que parte de uma pizza é isso?',
        '6 fatias, que são 6/8, ou 3/4 de uma pizza.',
        '3 × 8 = 24 fatias, e 24 ÷ 4 = 6. Juntando de 2 em 2, 6/8 = 3/4.',
      ],
      [
        'E 3 pizzas de 8 fatias para 6 amigos? Que parte de uma pizza cada um come?',
        '4/8, ou metade de uma pizza.',
        '3 × 8 = 24 fatias, e 24 ÷ 6 = 4. E 4/8 = 1/2.',
      ],
      pizzas(3, 8),
    ),
    r(
      [
        'São 2 pizzas para 5 amigos. Cada pizza tem 5 fatias. Que parte de uma pizza cada amigo come?',
        '2/5 de uma pizza.',
        '2 × 5 = 10 fatias, e 10 ÷ 5 = 2. Cada fatia vale 1/5.',
      ],
      [
        'E 2 pizzas de 3 fatias para 3 amigos?',
        '2/3 de uma pizza.',
        '2 × 3 = 6 fatias, e 6 ÷ 3 = 2. Cada fatia vale 1/3.',
      ],
      pizzas(2, 5),
    ),
    r(
      [
        'São 5 pizzas para 3 amigos. Cada pizza tem 3 fatias. Quanto cada amigo come?',
        '5/3, ou 1 pizza inteira e 2/3 de outra.',
        '5 × 3 = 15 fatias, e 15 ÷ 3 = 5. Com 3 fatias se forma 1 pizza, e sobram 2.',
      ],
      [
        'E 7 pizzas de 3 fatias para 3 amigos?',
        '7/3, ou 2 pizzas inteiras e 1/3 de outra.',
        '7 × 3 = 21 fatias, e 21 ÷ 3 = 7. Com 6 fatias se formam 2 pizzas, e sobra 1.',
      ],
      pizzas(5, 3),
    ),
  ],
  29: [
    r(
      [
        'Qual é maior: 3/4 ou 5/6? Corte as duas barras em 12 pedaços, pinte e compare.',
        '5/6.',
        '3/4 = 9/12 e 5/6 = 10/12. É 1 pedacinho a mais.',
      ],
      ['E entre 2/3 e 5/8? Use 24 pedaços.', '2/3.', '2/3 = 16/24 e 5/8 = 15/24.'],
      barras([
        [3, 4],
        [5, 6],
      ]),
    ),
    r(
      [
        'Ponha em ordem, da menor para a maior: 7/10, 1/2 e 3/5. Corte as barras em 10 pedaços.',
        '1/2, 3/5 e 7/10.',
        '1/2 = 5/10 e 3/5 = 6/10. São 5, 6 e 7 décimos.',
      ],
      ['E 4/5, 1/2 e 6/10?', '1/2, 6/10 e 4/5.', '1/2 = 5/10 e 4/5 = 8/10. São 5, 6 e 8 décimos.'],
      barras([
        [1, 2],
        [3, 5],
        [7, 10],
      ]),
    ),
    r(
      [
        'Passe para décimos: 1/2, 2/5 e 4/5. Depois, escreva quanto falta a cada uma para formar 1 inteiro.',
        '5/10, 4/10 e 8/10. Faltam 5/10, 6/10 e 2/10.',
        'O inteiro são 10 décimos: 10 − 5 = 5, 10 − 4 = 6 e 10 − 8 = 2.',
      ],
      [
        'Quais duas destas formam 1 inteiro juntas: 1/2, 3/5 e 4/10?',
        '3/5 e 4/10.',
        '3/5 = 6/10, e 6/10 + 4/10 = 10/10.',
      ],
    ),
  ],
  30: [
    r(
      [
        'Marque 1,3 e 1,75 na reta. Qual vem depois? Por quê?',
        '1,75, porque 7 décimos passam de 3 décimos.',
        'O 1,3 é a terceira marca depois do 1. O 1,75 fica bem no meio, entre 1,7 e 1,8.',
      ],
      ['Qual vem depois na reta: 1,4 ou 1,09?', '1,4.', 'O 1,4 tem 4 décimos, e o 1,09, nenhum.'],
      reta(1, 2, 10, 'Para marcar 1,3 e 1,75'),
    ),
    r(
      [
        'Use os três cartões, uma vez cada um, em números com duas casas depois da vírgula. Qual é o maior? E o menor?',
        'O maior é 8,50, e o menor, 0,58.',
        'No maior, o algarismo maior vai para a casa que vale mais. No menor, é o algarismo menor que vai para ela.',
      ],
      [
        'E com os cartões 3, 0 e 6?',
        'O maior é 6,30, e o menor, 0,36.',
        'Nos inteiros, fica o 6 para o maior e o 0 para o menor.',
      ],
      cartoes([5, 0, 8]),
    ),
    r(
      [
        'Escreva do maior para o menor: 2,1; 2,09; 2,9; 2,19.',
        '2,9; 2,19; 2,1; 2,09.',
        'Os inteiros são iguais, então compare os décimos. Entre 2,19 e 2,10, os centésimos decidem.',
      ],
      [
        'Escreva um número que fica entre 2,1 e 2,19.',
        'Exemplo: 2,15.',
        'O 2,1 é o mesmo que 2,10. Vale qualquer número entre 2,10 e 2,19.',
      ],
    ),
  ],
  31: [
    r(
      [
        'A roleta tem 8 partes iguais. Pinte de azul para a chance do azul ser 2 em 8. Essa chance é o mesmo que 1 em quantos?',
        'São 2 partes azuis. É o mesmo que 1 em 4.',
        'Junte as partes de 2 em 2: são 4 grupos, e 1 deles é azul.',
      ],
      ['E 4 em 8 é o mesmo que 1 em quantos?', '1 em 2.', '4 é a metade de 8.'],
      roleta(8),
    ),
    r(
      [
        'A roleta tem 4 partes azuis e 4 brancas. Ela caiu 3 vezes seguidas no azul. Na próxima vez, qual cor tem mais chance?',
        'As duas têm a mesma chance.',
        'A roleta não mudou: são 4 partes de cada cor. O que já saiu não muda a próxima vez.',
      ],
      [
        'Com quantas partes azuis, no mínimo, o azul teria mais chance que o branco?',
        '5 partes.',
        '8 − 5 = 3. São 5 azuis contra 3 brancas.',
      ],
      roleta(8, [0, 2, 4, 6]),
    ),
    r(
      [
        'Pinte a roleta para o azul ter 3 chances em cada 4. Quantas partes ficam azuis? Qual é a chance de não sair azul?',
        '6 partes azuis. A chance de não sair azul é de 1 em 4.',
        'As 8 partes são 2 grupos de 4, com 3 azuis em cada um: 2 × 3 = 6. Sobra 1 parte branca em cada 4.',
      ],
      [
        'E numa roleta de 12 partes, quantas ficariam azuis?',
        '9 partes.',
        'São 3 grupos de 4, e 3 × 3 = 9.',
      ],
      roleta(8),
    ),
  ],
  32: [
    r(
      [
        'O livro custa R$ 13,35. Júlio pagou com uma nota de R$ 20,00. Quanto volta?',
        'R$ 6,65.',
        'De 13,35 a 14,00 são 65 centavos, e até 20,00 são mais 6 reais.',
      ],
      [
        'E se o livro custasse R$ 11,80?',
        'R$ 8,20.',
        'De 11,80 a 12,00 são 20 centavos, e até 20,00 são mais 8 reais.',
      ],
    ),
    r(
      [
        'Um jogo custa R$ 12,90, e um lanche, R$ 7,45. A pessoa paga com R$ 25,00. Quanto deram as compras? Quanto volta?',
        'As compras deram R$ 20,35, e voltam R$ 4,65.',
        '12,90 + 7,45 = 20,35, e 25,00 − 20,35 = 4,65.',
      ],
      [
        'E um jogo de R$ 15,60 com um lanche de R$ 6,90, pagos com R$ 25,00?',
        'As compras deram R$ 22,50, e voltam R$ 2,50.',
        '15,60 + 6,90 = 22,50, e 25,00 − 22,50 = 2,50.',
      ],
    ),
    r(
      [
        'A conta deu R$ 13,10, e Zappy pagou com R$ 20,10. Quanto volta? Por que Zappy deu 10 centavos a mais?',
        'Voltam R$ 7,00. Zappy deu os 10 centavos para o troco ser só de reais inteiros.',
        '20,10 − 13,10 = 7,00. Com R$ 20,00, o troco seria de R$ 6,90.',
      ],
      [
        'A conta deu R$ 8,50. Quanto a pessoa entrega para receber exatamente R$ 2,00 de troco?',
        'R$ 10,50.',
        '8,50 + 2,00 = 10,50.',
      ],
    ),
  ],
  33: [
    r(
      [
        'O patins custa R$ 180,00 à vista ou 6 parcelas de R$ 32,50. Quanto dão as parcelas juntas? Quanto se paga a mais?',
        'R$ 195,00, que são R$ 15,00 a mais.',
        '6 × 32,50 = 195,00, e 195 − 180 = 15.',
      ],
      [
        'E se fossem 5 parcelas de R$ 38,00?',
        'R$ 190,00, que são R$ 10,00 a mais.',
        '5 × 38 = 190, e 190 − 180 = 10.',
      ],
    ),
    r(
      [
        'A mochila custa R$ 115,00 à vista ou 10 parcelas de R$ 12,90. Quem junta o dinheiro e paga à vista economiza quanto?',
        'R$ 14,00.',
        '10 × 12,90 = 129,00, e 129 − 115 = 14.',
      ],
      [
        'E se as 10 parcelas fossem de R$ 11,50?',
        'Nada: os dois jeitos custam o mesmo.',
        '10 × 11,50 = 115,00.',
      ],
    ),
    r(
      [
        'A mesma bola em três lojas:\nazul: R$ 84,00 à vista\nverde: 4 parcelas de R$ 19,50\nroxa: 3 parcelas de R$ 27,00\nEscreva da que cobra menos à que cobra mais. Qual é a diferença entre a primeira e a última?',
        'Verde, roxa e azul. A diferença é de R$ 6,00.',
        '4 × 19,50 = 78,00 e 3 × 27,00 = 81,00. E 84 − 78 = 6.',
      ],
      [
        'Outra loja vende a bola em 5 parcelas de R$ 16,00. Ela cobra mais ou menos que a verde?',
        'Cobra R$ 2,00 a mais.',
        '5 × 16 = 80, e 80 − 78 = 2.',
      ],
    ),
  ],
  34: [
    r(
      [
        'São 40 pontos. Para cada 2 de Dedé, Debinha fez 3. Quantos pontos cada um fez?',
        'Dedé fez 16, e Debinha, 24.',
        '2 + 3 = 5 partes. 40 ÷ 5 = 8. Então 2 × 8 = 16 e 3 × 8 = 24.',
      ],
      [
        'E se fossem 55 pontos?',
        'Dedé faria 22, e Debinha, 33.',
        '55 ÷ 5 = 11. Então 2 × 11 = 22 e 3 × 11 = 33.',
      ],
      partes(
        [
          ['Dedé', 2],
          ['Debinha', 3],
        ],
        'ao todo: 40 pontos',
      ),
    ),
    r(
      [
        'Na turma há 63 livros: 3 de aventura para cada 4 de história. Quantos há de cada tipo?',
        '27 de aventura e 36 de história.',
        '3 + 4 = 7 partes. 63 ÷ 7 = 9. Então 3 × 9 = 27 e 4 × 9 = 36.',
      ],
      [
        'E se fossem 84 livros?',
        '36 de aventura e 48 de história.',
        '84 ÷ 7 = 12. Então 3 × 12 = 36 e 4 × 12 = 48.',
      ],
      partes(
        [
          ['aventura', 3],
          ['história', 4],
        ],
        'ao todo: 63 livros',
      ),
    ),
    r(
      [
        'Dedé e Debinha têm 75 adesivos. Debinha tem 4 vezes os de Dedé. Quantos ela tem a mais?',
        '45 adesivos.',
        '1 + 4 = 5 partes. 75 ÷ 5 = 15. Debinha tem 3 partes a mais, e 3 × 15 = 45.',
      ],
      ['E se fossem 40 adesivos?', '24 adesivos.', '40 ÷ 5 = 8, e 3 × 8 = 24.'],
      partes(
        [
          ['Dedé', 1],
          ['Debinha', 4],
        ],
        'ao todo: 75 adesivos',
      ),
    ),
  ],
  35: [
    r(
      [
        'Neste mapa, 1 centímetro vale 50 metros na rua. Complete a tabela. A escola está a 7 cm no mapa: quantos metros são?',
        '350 metros.',
        'Na tabela, 3 cm são 150 metros, e 5 cm, 250. E 7 × 50 = 350.',
      ],
      ['E um lugar a 9 cm no mapa?', '450 metros.', '9 × 50 = 450.'],
      tabelaCom(
        [150, 80, 80, 80],
        [
          ['no mapa (cm)', 1, 3, 5],
          ['na rua (m)', 50, '', ''],
        ],
        'Tabela: 1 centímetro vale 50 metros. Faltam 3 e 5 centímetros',
      ),
    ),
    r(
      [
        'Agora, cada 20 metros da rua viram 1 centímetro no mapa. A quadra tem 180 metros. Quantos centímetros ela mede no mapa?',
        '9 centímetros.',
        '180 ÷ 20 = 9.',
      ],
      ['E uma rua de 260 metros?', '13 centímetros.', '260 ÷ 20 = 13.'],
      tabelaCom(
        [150, 80, 80, 80],
        [
          ['na rua (m)', 20, 40, 100],
          ['no mapa (cm)', 1, '', ''],
        ],
        'Tabela: 20 metros da rua viram 1 centímetro. Faltam 40 e 100 metros',
      ),
    ),
    r(
      [
        'Vá de casa até a biblioteca sem passar pelo lago. Cada quadrado do mapa vale 50 metros. Quantos metros tem o caminho mais curto?',
        '300 metros.',
        'São 4 quadrados para o lado e 2 para cima. 4 + 2 = 6, e 6 × 50 = 300.',
      ],
      ['E se cada quadrado valesse 30 metros?', '180 metros.', '6 × 30 = 180.'],
      mapaDeCasas(),
    ),
  ],
  36: [
    r(
      [
        'A cabeça do robô é um quadrado de lado 4. Desenhe outra com a metade do tamanho. Quantos quadradinhos cobre cada uma?',
        'A nova cobre 4, e a grande, 16.',
        'O lado passa de 4 para 2. 2 × 2 = 4 e 4 × 4 = 16.',
      ],
      [
        'E um quadrado de lado 6, com a metade do tamanho, quantos quadradinhos cobre?',
        '9 quadradinhos.',
        'O lado passa de 6 para 3, e 3 × 3 = 9.',
      ],
      noQuadriculado(
        12,
        7,
        [
          [1, 1],
          [5, 1],
          [5, 5],
          [1, 5],
        ],
        'Quadriculado com um quadrado de lado 4',
      ),
    ),
    r(
      [
        'O braço do robô tem a forma de L. Desenhe com a metade do tamanho. Quanto medem agora os lados de 6, de 4 e de 2?',
        '3, 2 e 1.',
        '6 ÷ 2 = 3, 4 ÷ 2 = 2 e 2 ÷ 2 = 1. Todos os lados ficam pela metade.',
      ],
      [
        'Se o lado de 6 virasse 2, quanto mediria o lado que tinha 3?',
        '1.',
        '6 ÷ 3 = 2, então tudo foi dividido por 3. E 3 ÷ 3 = 1.',
      ],
      noQuadriculado(
        14,
        8,
        [
          [1, 1],
          [3, 1],
          [3, 5],
          [7, 5],
          [7, 7],
          [1, 7],
        ],
        'Quadriculado com uma figura em L: lados de 6, 6, 2, 4, 4 e 2',
      ),
    ),
    r(
      [
        'A primeira foto tem 6 de largura e 8 de altura. Qual cópia menor não deformou?',
        'C',
        'As duas medidas foram divididas por 2: 6 ÷ 2 = 3 e 8 ÷ 2 = 4.',
        ['5 por 7', '3 por 8', '3 por 4', '6 por 4'],
      ],
      [
        'O braço do robô mede 5 na primeira foto. Quanto mede na cópia certa?',
        '2 e meio.',
        'A metade de 5 é 2 e meio.',
      ],
      fotos(
        [6, 8],
        [
          [5, 7],
          [3, 8],
          [3, 4],
          [6, 4],
        ],
        14,
        'A primeira foto e quatro cópias: A, 5 por 7; B, 3 por 8; C, 3 por 4; D, 6 por 4',
      ),
    ),
  ],
  37: [
    r(
      [
        'O que cada bandeira fez: espelhou, deslizou ou girou?',
        'A girou, B espelhou e C deslizou.',
        'Quem desliza só muda de lugar. Quem espelha troca a direita pela esquerda. Quem gira roda a figura inteira.',
      ],
      [
        'Uma seta aponta para a direita. Num espelho em pé, para onde aponta o reflexo dela?',
        'Para a esquerda.',
        'O espelho em pé troca a direita pela esquerda.',
      ],
      movimentos(['gira', 'espelha', 'desliza']),
    ),
    r(
      [
        'Complete o azulejo: o lado direito é o espelho do esquerdo. Quantas casas pintadas ele tem ao todo?',
        '12 casas.',
        'São 6 de cada lado, e 2 × 6 = 12.',
      ],
      [
        'Uma casa pintada está na coluna 1 deste azulejo de 8 colunas. Em que coluna fica o reflexo dela?',
        'Na coluna 8.',
        'Ela encosta na borda esquerda, então o reflexo encosta na borda direita.',
      ],
      malhaCom(
        8,
        4,
        [0, 3, 9, 18, 24, 27],
        'v',
        'Malha de 8 por 4 com 6 casas pintadas do lado esquerdo e um espelho em pé no meio',
      ),
    ),
    r(
      [
        'A peça anda 6 casas para a direita, volta 2 e desce 2. Pinte o lugar em que ela para. Que deslize único faz o mesmo?',
        '4 para a direita e 2 para baixo.',
        '6 − 2 = 4 para a direita. Depois, desce 2.',
      ],
      [
        'E 5 para a direita, 1 para baixo e mais 2 para a direita?',
        '7 para a direita e 1 para baixo.',
        '5 + 2 = 7.',
      ],
      malhaCom(9, 5, [0, 1, 2, 10], '', 'Malha de 9 por 5 com uma peça em T no canto de cima'),
    ),
  ],
  38: [
    r(
      [
        'Um destes moldes não fecha o cubo. Qual? Por quê?',
        'O A, porque duas faces caem no mesmo lugar.',
        'A volta do cubo tem 4 faces. A quinta da fila cai em cima da primeira.',
      ],
      [
        'Um molde com 5 quadrados pode fechar um cubo inteiro?',
        'Não.',
        'O cubo tem 6 faces, e cada quadrado cobre uma.',
      ],
      moldes([
        [
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
          [4, 1],
          [2, 0],
        ],
        [
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [1, 2],
          [1, 3],
        ],
      ]),
    ),
    r(
      [
        'Qual destes moldes fecha o cubo? Quantas faces o cubo tem? Quantas dobras tem o molde?',
        'O C. São 6 faces e 5 dobras.',
        'No A e no B, duas faces caem no mesmo lugar. No C, 5 dobras juntam os 6 quadrados.',
      ],
      [
        'O cubo fechado tem 12 arestas. No molde, 5 delas já são dobras. Quantas aparecem quando o cubo fecha?',
        '7 arestas.',
        '12 − 5 = 7.',
      ],
      moldes([
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [2, 1],
          [2, 2],
          [1, 2],
        ],
        [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
        ],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [2, 1],
          [2, 2],
          [3, 2],
        ],
      ]),
    ),
    r(
      [
        'Dedé quer montar um dado de papel. Qual molde fecha? No dado, as faces opostas somam 7: com o 2 em cima, que número fica embaixo?',
        'O B. Embaixo fica o 5.',
        'No A, as duas abas estão do mesmo lado da fila e caem juntas. E 7 − 2 = 5.',
      ],
      ['E com o 1 em cima, que número fica embaixo?', '6.', '7 − 1 = 6.'],
      moldes([
        [
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
          [1, 0],
          [3, 0],
        ],
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [2, 1],
          [3, 1],
          [3, 2],
        ],
      ]),
    ),
  ],
  39: [
    r(
      [
        'Complete a tabela: quantos graus a temperatura mudou em cada lugar? Onde mudou mais?',
        'Praia, 5 graus; serra, 15; sertão, 20. O sertão mudou mais.',
        '30 − 25 = 5, 20 − 5 = 15 e 35 − 15 = 20.',
      ],
      ['Na ilha fez 29 °C de dia e 22 °C à noite. Quanto mudou?', '7 graus.', '29 − 22 = 7.'],
      tabelaCom(
        [96, 96, 96, 96],
        [
          ['', 'de dia', 'à noite', 'mudou'],
          ['praia', '30 °C', '25 °C', ''],
          ['serra', '20 °C', '5 °C', ''],
          ['sertão', '35 °C', '15 °C', ''],
        ],
        'Tabela da temperatura de dia e à noite na praia, na serra e no sertão',
      ),
    ),
    r(
      [
        'Na serra fazia 23 °C à tarde e 4 °C de madrugada. Quantos graus a temperatura desceu?',
        '19 graus.',
        'De 23 a 20 são 3, de 20 a 10 são 10, e de 10 a 4 são 6. 3 + 10 + 6 = 19.',
      ],
      ['E se fosse de 21 °C para 6 °C?', '15 graus.', '21 − 6 = 15.'],
      termometro(23),
    ),
    r(
      [
        'Ponha os lugares em ordem, do que mais mudou ao que menos mudou.',
        'Deserto, montanha, cidade e ilha.',
        '38 − 8 = 30, 17 − 1 = 16, 31 − 19 = 12 e 28 − 24 = 4.',
      ],
      [
        'De madrugada, o deserto esfriou mais 3 graus. Quanto mudou ao todo?',
        '33 graus.',
        'A mais baixa passou a ser 5 °C, e 38 − 5 = 33.',
      ],
      tabelaCom(
        [120, 90, 90],
        [
          ['', 'de dia', 'à noite'],
          ['cidade', '31 °C', '19 °C'],
          ['deserto', '38 °C', '8 °C'],
          ['ilha', '28 °C', '24 °C'],
          ['montanha', '17 °C', '1 °C'],
        ],
        'Tabela da temperatura de dia e à noite na cidade, no deserto, na ilha e na montanha',
      ),
    ),
  ],
}

const avancado: Record<number, Tres> = {
  26: [
    r(
      [
        'São 552 passageiros, e cada vagão tem 24 lugares. Quantos vagões ficam cheios?',
        '23 vagões.',
        '20 vagões levam 480. Faltam 72, que enchem mais 3. 20 + 3 = 23.',
      ],
      [
        'E com 624 passageiros?',
        '26 vagões.',
        '20 vagões levam 480. Faltam 144, que enchem mais 6. 20 + 6 = 26.',
      ],
    ),
    r(
      [
        'São 790 passageiros, com 24 lugares por vagão. Quantos vagões levam todos? Quantos lugares ficam vazios no último?',
        '33 vagões, com 2 lugares vazios no último.',
        '32 × 24 = 768, e 790 − 768 = 22. Os 22 vão em mais um vagão, e 24 − 22 = 2.',
      ],
      [
        'E com 500 passageiros?',
        '21 vagões, com 4 lugares vazios no último.',
        '20 × 24 = 480, e 500 − 480 = 20. Os 20 vão em mais um vagão, e 24 − 20 = 4.',
      ],
    ),
    r(
      [
        'Um trem vai levar 2.955 pessoas, com 24 lugares por vagão. Cada locomotiva puxa 41 vagões. Quantos vagões e quantas locomotivas são necessários?',
        '124 vagões e 4 locomotivas.',
        '123 × 24 = 2.952, e 3 pessoas pedem mais um vagão. 3 × 41 = 123, que não chega a 124.',
      ],
      [
        'E para levar 2.952 pessoas?',
        '123 vagões e 3 locomotivas.',
        '123 × 24 = 2.952 e 3 × 41 = 123. Tudo fica cheio.',
      ],
    ),
  ],
  27: [
    r(
      [
        'Debinha pensou num número, multiplicou por 3 e somou 15. Deu 96. Em que número ela pensou?',
        '27.',
        'Volte do fim para o começo: 96 − 15 = 81, e 81 ÷ 3 = 27.',
      ],
      ['E se ela multiplicasse por 4, tirasse 8 e desse 60?', '17.', '60 + 8 = 68, e 68 ÷ 4 = 17.'],
    ),
    r(
      [
        'Um número foi dividido por 9. Deu 14, e sobraram 5. Que número era?',
        '131.',
        '14 × 9 = 126, e 126 + 5 = 131.',
      ],
      [
        'E se fosse dividido por 12, desse 11 e sobrassem 7?',
        '139.',
        '11 × 12 = 132, e 132 + 7 = 139.',
      ],
    ),
    r(
      [
        'Zappy gastou metade das moedas e depois mais 6. Ficou com 15. Quantas moedas Zappy tinha no começo?',
        '42 moedas.',
        '15 + 6 = 21, que é a metade. 2 × 21 = 42.',
      ],
      [
        'E se gastasse metade, depois mais 10, e ficasse com 8?',
        '36 moedas.',
        '8 + 10 = 18, que é a metade. 2 × 18 = 36.',
      ],
    ),
  ],
  28: [
    r(
      [
        'Marque 7/3 na reta. Quantos inteiros cabem em 7/3? Quanto sobra?',
        'Cabem 2 inteiros, e sobra 1/3.',
        'Cada inteiro são 3/3. 7 ÷ 3 dá 2, e sobra 1 terço.',
      ],
      ['E em 11/4?', 'Cabem 2 inteiros, e sobram 3/4.', '11 ÷ 4 dá 2, e sobram 3 quartos.'],
      reta(0, 3, 3, 'Para marcar 7/3'),
    ),
    r(
      [
        'Marque cada fração na reta dela. Qual está mais perto do 2?',
        '11/6.',
        'Faltam 1/4, 1/5 e 1/6. Um sexto é o menor pedaço dos três.',
      ],
      ['E entre 13/7 e 15/8?', '15/8.', 'Faltam 1/7 e 1/8. Um oitavo é menor que um sétimo.'],
      retas(1, 2, [
        [7, 4],
        [9, 5],
        [11, 6],
      ]),
    ),
    r(
      [
        'Todas passam de 1. Escreva da menor para a maior: 3/2, 7/6, 5/3 e 5/4.',
        '7/6, 5/4, 3/2 e 5/3.',
        'Compare só o pedaço que passa do 1: 1/6, 1/4, 1/2 e 2/3.',
      ],
      [
        'Qual destas passa de 2 inteiros: 7/4, 9/4 ou 12/6?',
        '9/4.',
        '2 inteiros são 8/4, e 9/4 têm 1/4 a mais. 12/6 são exatamente 2.',
      ],
    ),
  ],
  29: [
    r(
      [
        'Qual é maior: 5/8 ou 7/12? Passe as duas para 24 pedaços.',
        '5/8.',
        '5/8 = 15/24 e 7/12 = 14/24.',
      ],
      ['E entre 3/8 e 5/12?', '5/12.', '3/8 = 9/24 e 5/12 = 10/24.'],
      barras([
        [5, 8],
        [7, 12],
      ]),
    ),
    r(
      [
        'Ponha em ordem, da menor para a maior: 2/3, 7/12 e 3/4. Corte as barras em 12 pedaços.',
        '7/12, 2/3 e 3/4.',
        '2/3 = 8/12 e 3/4 = 9/12. São 7, 8 e 9 pedaços.',
      ],
      [
        'E 5/6, 3/4 e 11/12?',
        '3/4, 5/6 e 11/12.',
        '3/4 = 9/12 e 5/6 = 10/12. São 9, 10 e 11 pedaços.',
      ],
      barras([
        [2, 3],
        [7, 12],
        [3, 4],
      ]),
    ),
    r(
      [
        'Escreva da maior para a menor: 2/3, 5/6, 1/2 e 7/9. Passe todas para 18 avos.',
        '5/6, 7/9, 2/3 e 1/2.',
        '5/6 = 15/18, 2/3 = 12/18, 1/2 = 9/18 e 7/9 = 14/18.',
      ],
      [
        'Que fração fica entre 1/2 e 2/3: 3/4, 3/5 ou 5/6?',
        '3/5.',
        'Em 30 avos: 1/2 = 15/30, 3/5 = 18/30 e 2/3 = 20/30.',
      ],
    ),
  ],
  30: [
    r(
      [
        'Marque 3,8 e 4,25 na reta. Qual está mais perto do 4?',
        '3,8.',
        'Do 3,8 ao 4 são 20 centésimos. Do 4 ao 4,25 são 25.',
      ],
      ['E entre 3,7 e 4,28?', '4,28.', 'Do 3,7 ao 4 são 30 centésimos. Do 4 ao 4,28 são 28.'],
      reta(3, 5, 10, 'Para marcar 3,8 e 4,25'),
    ),
    r(
      [
        'Escreva do mais perto do 4 ao mais longe dele: 4,35; 3,95; 3,8; 4,1.',
        '3,95; 4,1; 3,8; 4,35.',
        'As distâncias são 5, 10, 20 e 35 centésimos.',
      ],
      ['Que número passa 8 centésimos do 4?', '4,08.', 'O zero guarda a casa dos décimos.'],
    ),
    r(
      [
        'Primeiro, estime: 3,90 + 4,15 fica perto de 5, de 8 ou de 80? Depois, faça a conta.',
        'Perto de 8. A soma é 8,05.',
        'Os dois ficam perto do 4, e 4 + 4 = 8. A conta certa: 3,90 + 4,15 = 8,05.',
      ],
      [
        'Use a mesma ideia: quanto é 4 × 3,98?',
        '15,92.',
        '4 × 4 = 16. Tire 4 vezes 2 centésimos, que são 8 centésimos: 16 − 0,08 = 15,92.',
      ],
    ),
  ],
  31: [
    r(
      [
        'Some um dado azul com um vermelho e complete a tabela. De quantos jeitos sai cada soma: 2, 3, 5 e 7?',
        '1, 2, 4 e 6 jeitos.',
        'Soma 2: só 1 e 1. Soma 3: 1 e 2 ou 2 e 1. Conte na tabela quantas vezes aparecem o 5 e o 7.',
      ],
      ['E a soma 12, de quantos jeitos sai?', '1 jeito.', 'Só com 6 e 6.'],
      DADOS,
    ),
    r(
      [
        'De quantos jeitos sai cada soma, de 4 a 10? Em qual delas você apostaria?',
        '3, 4, 5, 6, 5, 4 e 3 jeitos. Na soma 7.',
        'A soma 7 sai de mais jeitos. Isso não garante, mas dá a maior chance.',
      ],
      ['E a soma 11, de quantos jeitos sai?', '2 jeitos.', '5 e 6 ou 6 e 5.'],
      tabelaCom(
        [84, 44, 44, 44, 44, 44, 44, 44],
        [
          ['soma', 4, 5, 6, 7, 8, 9, 10],
          ['jeitos', '', '', '', '', '', '', ''],
        ],
        'Tabela com as somas de 4 a 10, para escrever de quantos jeitos sai cada uma',
      ),
    ),
    r(
      [
        'Dois dados caem de 6 × 6 = 36 jeitos. Ponha em ordem, da menor chance à maior.\na) sair soma 7\nb) sair soma 1\nc) sair uma soma de 2 a 12\nd) sair soma 4',
        'b, d, a e c.',
        'São 0, 3, 6 e 36 jeitos. Sair soma 1 é impossível, e sair de 2 a 12 é certo.',
      ],
      [
        'Qual é a chance de sair soma 7?',
        '6 em 36, ou 1 em 6.',
        'São 6 jeitos entre os 36, e 36 ÷ 6 = 6.',
      ],
    ),
  ],
  32: [
    r(
      [
        'Uma mochila custa R$ 34,55, e um estojo, R$ 27,68. Quanto deu a compra?',
        'R$ 62,23.',
        '34,55 + 27,68 = 62,23. São três trocas: nos centésimos, nos décimos e nas unidades.',
      ],
      ['E uma compra de R$ 45,87 com outra de R$ 18,46?', 'R$ 64,33.', '45,87 + 18,46 = 64,33.'],
    ),
    r(
      [
        'A conta deu R$ 62,40, e a pessoa pagou com uma nota de R$ 100,00. Quanto volta?',
        'R$ 37,60.',
        'São 60 centavos até 63, 7 reais até 70 e 30 reais até 100.',
      ],
      [
        'E se a conta desse R$ 48,75?',
        'R$ 51,25.',
        'São 25 centavos até 49, 1 real até 50 e 50 reais até 100.',
      ],
    ),
    r(
      [
        'São três compras: R$ 18,90, R$ 12,45 e R$ 9,10. Quais duas é bom juntar primeiro? Quanto dão as três?',
        'É bom juntar 18,90 e 9,10. As três dão R$ 40,45.',
        '18,90 + 9,10 = 28,00, e 28,00 + 12,45 = 40,45.',
      ],
      [
        'E R$ 7,35, R$ 14,20 e R$ 12,65?',
        'R$ 34,20.',
        '7,35 + 12,65 = 20,00, e 20,00 + 14,20 = 34,20.',
      ],
    ),
  ],
  33: [
    r(
      [
        'Reparta R$ 25,00 entre 4 amigos, sem deixar nada na mesa. Quanto cada um recebe?',
        'R$ 6,25.',
        'Cada um recebe 6 reais, e sobra 1. Troque por 100 centavos: 100 ÷ 4 = 25.',
      ],
      [
        'E R$ 27,00 entre 4 amigos?',
        'R$ 6,75.',
        'Cada um recebe 6 reais, e sobram 3. Troque por 300 centavos: 300 ÷ 4 = 75.',
      ],
    ),
    r(
      [
        'Cinco amigos dividem R$ 36,00 em partes iguais. Quanto cada um recebe?',
        'R$ 7,20.',
        'Cada um recebe 7 reais, e sobra 1. Troque por 100 centavos: 100 ÷ 5 = 20.',
      ],
      [
        'E R$ 43,00 entre 5 amigos?',
        'R$ 8,60.',
        'Cada um recebe 8 reais, e sobram 3. Troque por 300 centavos: 300 ÷ 5 = 60.',
      ],
    ),
    r(
      [
        'Em qual destas divisões sobra 1 centavo?',
        'C',
        '4 × 2,25 = 9,00 e 5 × 1,40 = 7,00. Já 3 × 3,33 = 9,99, e falta 1 centavo para R$ 10,00.',
        ['R$ 9,00 para 4 amigos', 'R$ 7,00 para 5 amigos', 'R$ 10,00 para 3 amigos'],
      ],
      [
        'Três amigos repartem R$ 10,20. Sobra algum centavo?',
        'Não: cada um recebe R$ 3,40.',
        '3 × 3,40 = 10,20.',
      ],
    ),
  ],
  34: [
    r(
      [
        'São 91 moedas. O baú de prata tem o dobro do de madeira, e o de ouro, o dobro do de prata. Quantas moedas há em cada um?',
        'Madeira, 13; prata, 26; ouro, 52.',
        '1 + 2 + 4 = 7 partes. 91 ÷ 7 = 13. Então 2 × 13 = 26 e 4 × 13 = 52.',
      ],
      [
        'E se fossem 140 moedas?',
        'Madeira, 20; prata, 40; ouro, 80.',
        '140 ÷ 7 = 20. Então 2 × 20 = 40 e 4 × 20 = 80.',
      ],
      partes(
        [
          ['madeira', 1],
          ['prata', 2],
          ['ouro', 4],
        ],
        'ao todo: 91 moedas',
      ),
    ),
    r(
      [
        'São 120 moedas em três baús: para cada 2 do primeiro, há 3 do segundo e 5 do terceiro. Quantas moedas há em cada um?',
        '24, 36 e 60.',
        '2 + 3 + 5 = 10 partes. 120 ÷ 10 = 12. Então 2 × 12 = 24, 3 × 12 = 36 e 5 × 12 = 60.',
      ],
      [
        'E se fossem 200 moedas?',
        '40, 60 e 100.',
        '200 ÷ 10 = 20. Então 2 × 20 = 40, 3 × 20 = 60 e 5 × 20 = 100.',
      ],
      partes(
        [
          ['baú 1', 2],
          ['baú 2', 3],
          ['baú 3', 5],
        ],
        'ao todo: 120 moedas',
      ),
    ),
    r(
      [
        'São 72 moedas em três baús: um tem 1 parte, outro, 3 partes, e outro, 5. Quantas moedas passam do grande para o pequeno para os três ficarem iguais?',
        '16 moedas.',
        '1 + 3 + 5 = 9 partes, e 72 ÷ 9 = 8. Passam 2 partes: 2 × 8 = 16. Cada baú fica com 3 partes.',
      ],
      ['E se fossem 90 moedas?', '20 moedas.', '90 ÷ 9 = 10, e 2 × 10 = 20.'],
      partes(
        [
          ['pequeno', 1],
          ['médio', 3],
          ['grande', 5],
        ],
        'ao todo: 72 moedas',
      ),
    ),
  ],
  35: [
    r(
      [
        'Neste mapa, 2 centímetros valem 1 quilômetro. Complete a tabela. Quantos metros valem 1 centímetro e 7 centímetros?',
        '500 metros e 3.500 metros.',
        '1 quilômetro são 1.000 metros, e a metade são 500. 7 × 500 = 3.500.',
      ],
      ['E 9 centímetros?', '4.500 metros.', '9 × 500 = 4.500, que são 4 quilômetros e meio.'],
      tabelaCom(
        [170, 70, 70, 70],
        [
          ['no mapa (cm)', 2, 4, 10],
          ['na cidade (km)', 1, '', ''],
        ],
        'Tabela: 2 centímetros valem 1 quilômetro. Faltam 4 e 10 centímetros',
      ),
    ),
    r(
      [
        'Quanto vale 1 centímetro em cada mapa?\na) planta da casa, 1 : 100\nb) mapa do bairro, 1 : 5.000\nc) mapa da cidade, 1 : 100.000',
        'a) 1 metro; b) 50 metros; c) 1 quilômetro.',
        '100 cm são 1 metro. 5.000 cm são 50 metros. 100.000 cm são 1.000 metros, que formam 1 quilômetro.',
      ],
      [
        'No mapa da cidade, duas praças estão a 4 cm e meio. Qual é a distância de verdade?',
        '4 quilômetros e 500 metros.',
        '4 cm são 4 quilômetros, e meio centímetro vale meio quilômetro.',
      ],
    ),
    r(
      [
        'No mapa, a quadra mede 4 cm por 3 cm, e 1 cm vale 25 metros. Quantos metros tem a volta? Quantas voltas completas são precisas para andar 1 quilômetro ou mais?',
        '350 metros, e são precisas 3 voltas.',
        '4 + 3 + 4 + 3 = 14, e 14 × 25 = 350. 2 × 350 = 700, que é pouco. 3 × 350 = 1.050.',
      ],
      [
        'E uma quadra de 5 cm por 3 cm no mesmo mapa?',
        '400 metros, e são precisas 3 voltas.',
        '5 + 3 + 5 + 3 = 16, e 16 × 25 = 400. 2 × 400 = 800, que é pouco. 3 × 400 = 1.200.',
      ],
      noQuadriculado(
        8,
        5,
        [
          [2, 1],
          [6, 1],
          [6, 4],
          [2, 4],
        ],
        'Quadriculado com uma quadra de 4 por 3',
      ),
    ),
  ],
  36: [
    r(
      [
        'O retângulo tem 4 de largura e 2 de altura. Desenhe outro uma vez e meia maior. Quais são as medidas novas?',
        '6 de largura e 3 de altura.',
        'Uma vez e meia é a medida e mais a metade dela: 4 + 2 = 6 e 2 + 1 = 3.',
      ],
      ['E um retângulo de 8 por 6, uma vez e meia maior?', '12 por 9.', '8 + 4 = 12 e 6 + 3 = 9.'],
      noQuadriculado(
        14,
        6,
        [
          [1, 1],
          [5, 1],
          [5, 3],
          [1, 3],
        ],
        'Quadriculado com um retângulo de 4 por 2',
      ),
    ),
    r(
      [
        'Desenhe a cópia desta figura com o dobro do tamanho. O que acontece com os lados? E com os ângulos?',
        'Os lados dobram, e os ângulos continuam iguais.',
        'O lado de cima passa de 2 para 4, e o de baixo, de 3 para 6. A forma é a mesma, então a abertura dos cantos não muda.',
      ],
      ['Numa cópia 4 vezes maior, quanto mede o lado de baixo, que tem 3?', '12.', '4 × 3 = 12.'],
      noQuadriculado(
        14,
        7,
        [
          [1, 1],
          [3, 1],
          [4, 3],
          [1, 3],
        ],
        'Quadriculado com uma figura de quatro lados, um deles inclinado',
      ),
    ),
    r(
      [
        'O primeiro cartaz tem 2 de largura e 1 de altura. Qual é a cópia gigante perfeita?',
        'C',
        'As duas medidas foram multiplicadas por 4: 4 × 2 = 8 e 4 × 1 = 4.',
        ['8 por 7', '6 por 5', '8 por 4', '8 por 2'],
      ],
      [
        'Pintar o cartaz pequeno gasta 1 pote de tinta. Quantos potes gasta a cópia certa?',
        '16 potes.',
        'Nela cabem 4 fileiras de 4 cartazes pequenos, e 4 × 4 = 16.',
      ],
      fotos(
        [2, 1],
        [
          [8, 7],
          [6, 5],
          [8, 4],
          [8, 2],
        ],
        13,
        'O primeiro cartaz e quatro cópias: A, 8 por 7; B, 6 por 5; C, 8 por 4; D, 8 por 2',
      ),
    ),
  ],
  37: [
    r(
      [
        'Em cada par, a figura espelhou, deslizou ou girou?',
        'A deslizou, B girou, C espelhou e D girou.',
        'Quem desliza só muda de lugar. Quem espelha troca a direita pela esquerda. Quem gira roda a figura inteira.',
      ],
      [
        'A bandeira dá meia volta e depois mais meia volta. Como ela fica?',
        'Igual a antes.',
        'Duas meias voltas formam uma volta inteira.',
      ],
      movimentos(['desliza', 'gira', 'espelha', 'quarto']),
    ),
    r(
      [
        'O papel foi dobrado duas vezes, nas linhas rosa, e levou 3 furos. Pinte os furos que aparecem ao abrir. Quantos são ao todo?',
        '12 furos.',
        'Com duas dobras, a tesoura atravessa 4 folhas: 4 × 3 = 12.',
      ],
      [
        'E com três dobras e os mesmos 3 furos, quantos seriam?',
        '24 furos.',
        'Cada dobra dobra o número de folhas: 2, 4 e 8. E 8 × 3 = 24.',
      ],
      malhaCom(
        8,
        6,
        [1, 10, 16],
        'vh',
        'Malha de 8 por 6 com 3 casas pintadas num canto e duas linhas de dobra, em pé e deitada',
      ),
    ),
    r(
      [
        'O espelho está em pé, ao lado da palavra. Quais continuam iguais no reflexo: OVO, ASA, MATAM e RADAR?',
        'OVO e MATAM.',
        'As letras O, V, M, A e T são iguais dos dois lados. O S, o R e o D mudam no espelho.',
      ],
      [
        'E com o espelho embaixo da palavra, qual fica igual: COCO, OVO ou ASA?',
        'COCO.',
        'O C e o O são iguais em cima e embaixo da linha do meio.',
      ],
    ),
  ],
  38: [
    r(
      [
        'Quem é cada sólido?\na) 6 faces, todas quadradas e iguais\nb) 5 faces: 4 triângulos e 1 quadrado\nc) 5 faces: 2 triângulos e 3 retângulos\nd) uma base redonda e uma ponta',
        'a) cubo; b) pirâmide de base quadrada; c) prisma triangular; d) cone.',
        'Comece pela forma da base. Depois, olhe as outras faces.',
      ],
      [
        'Qual deles tem exatamente 6 vértices: o cubo, o prisma triangular ou o cone?',
        'O prisma triangular.',
        'São 3 vértices em cada uma das duas bases: 2 × 3 = 6.',
      ],
    ),
    r(
      [
        'Este prisma tem bases de seis lados. Quantas faces, arestas e vértices ele tem?',
        '8 faces, 18 arestas e 12 vértices.',
        'Faces: 2 bases e 6 lados. Arestas: 6 em cada base e 6 em pé, 3 × 6 = 18. Vértices: 2 × 6 = 12.',
      ],
      [
        'E um prisma com bases de cinco lados?',
        '7 faces, 15 arestas e 10 vértices.',
        '2 + 5 = 7, 3 × 5 = 15 e 2 × 5 = 10.',
      ],
      solido('prisma6'),
    ),
    r(
      [
        'Some as faces com os vértices e tire as arestas. Quanto dá num cubo, com 6 faces, 8 vértices e 12 arestas? E nesta pirâmide de base triangular?',
        'Dá 2 nos dois.',
        'Cubo: 6 + 8 − 12 = 2. Pirâmide: 4 + 4 − 6 = 2.',
      ],
      [
        'Um prisma tem 7 faces e 10 vértices. Pelo mesmo segredo, quantas arestas ele tem?',
        '15 arestas.',
        '7 + 10 = 17, e 17 − 2 = 15.',
      ],
      solido('piramide3'),
    ),
  ],
  39: [
    r(
      [
        'Quantos graus a temperatura mudou em cada dia? O dia mais quente foi também o que mais mudou?',
        '8, 14, 4, 12 e 10 graus. Não: a quinta foi a mais quente, e a terça mudou mais.',
        '28 − 20 = 8, 29 − 15 = 14, 25 − 21 = 4, 34 − 22 = 12 e 27 − 17 = 10.',
      ],
      [
        'No sábado, a mais alta foi 30 °C, e mudou 11 graus. Qual foi a mais baixa?',
        '19 °C.',
        '30 − 11 = 19.',
      ],
      tabelaCom(
        [104, 60, 60, 60, 60, 60],
        [
          ['', 'seg', 'ter', 'qua', 'qui', 'sex'],
          ['mais alta', 28, 29, 25, 34, 27],
          ['mais baixa', 20, 15, 21, 22, 17],
          ['mudou', '', '', '', '', ''],
        ],
        'Tabela com a temperatura mais alta e a mais baixa de segunda a sexta',
      ),
    ),
    r(
      [
        'Às 6 h fazia 17 °C. A temperatura subiu 12 graus e depois desceu 15. Qual foi a mais alta do dia? Onde o termômetro parou?',
        'A mais alta foi 29 °C, e ele parou em 14 °C.',
        '17 + 12 = 29, e 29 − 15 = 14.',
      ],
      [
        'E se começasse em 20 °C, com as mesmas mudanças?',
        'A mais alta seria 32 °C, e ele pararia em 17 °C.',
        '20 + 12 = 32, e 32 − 15 = 17.',
      ],
      termometro(17),
    ),
    r(
      [
        'Descubra o que falta em cada cidade.\na) A mais alta foi 31 °C, e mudou 12 graus. A mais baixa foi…\nb) A mais baixa foi 7 °C, e mudou 15 graus. A mais alta foi…\nc) A mais alta foi 28 °C, e a mais baixa, 23 °C. Mudou…',
        'a) 19 °C; b) 22 °C; c) 5 graus.',
        '31 − 12 = 19, 7 + 15 = 22 e 28 − 23 = 5.',
      ],
      [
        'A mais alta foi o dobro da mais baixa, e mudou 13 graus. Qual foi a mais alta?',
        '26 °C.',
        'Se uma é o dobro da outra, a mudança é igual à menor. 2 × 13 = 26.',
      ],
    ),
  ],
}

export const JOGOS_DO_ANO = { basico, intermediario, avancado }
