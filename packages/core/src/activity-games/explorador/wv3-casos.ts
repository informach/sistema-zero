import type { CasosDoVisionario } from './visionario-casos'

/**
 * O caso próprio do Visionário nas aulas 11 a 15 (revisão de 22/12/2026; ver `visionario-casos.ts`).
 * Cada aula traz `[momento 1, momento 2]`; `null` deixa o momento do protótipo como está.
 *
 * Os dez momentos repetiam o caso de outra faixa com os mesmos números (Arquiteto 19 e 15,
 * Construtor 9 e 15, Inventor 11). Os números saem da mecânica (`q2.ts` na aula 11, `k2.ts` na 12,
 * `k3.ts` na 13, `k5.ts` na 14, `q1.ts` na 15) e são conferidos em
 * `tests/aulas-visionario-casos-3.test.ts`. Três mecânicas ganharam espaço para um caso que
 * ninguém usa, sem mudar as outras faixas: a tabela joga até 5 × 6 (antes o teto era 20 casas), o
 * polígono vai até 16 lados e a semelhança ganhou o retângulo 5-12-13 e o escaleno 13-14-15. As
 * dicas, os retornos de resposta errada e as previsões apontam o que conferir, sem dizer a resposta
 * de uma lacuna ainda vazia nem o resultado; a festa (`explanation`) e as falas da fronteira (que só
 * aparecem depois do acerto) podem.
 */

// Aula 11 · Ordem, repetição e restrições (`aula_arq_separadores`).
// Antes: 2 objetos (4 posições, 6 filas) e 4 objetos (6 posições, 15 filas), os do Arquiteto 19.
// Agora: 1 objeto (3 posições, 3 filas: a lista inteira em 3 filas; a mecânica lista no máximo 6,
// e 2 objetos é o caso do Arquiteto) e 3 objetos (5 posições, 5 × 4 ÷ 2 = 10 filas). A fronteira
// do momento 1 põe à prova a conta com ordem (P × (P − 1)); a do momento 2, objetos diferentes.
const V11_M1 = {
  prompt:
    '1 objeto e 3 caixas, caixa vazia vale. Ponha os 2 separadores na fila: toque num separador e depois numa posição.',
  hints: ['Cada fila diferente é uma distribuição. Liste todas antes de contar sem listar.'],
  config: { objetos: 1 },
  solution: {
    filas: 3,
    registro: [
      {
        certo: 3,
        erros: [
          {
            valor: 6,
            fala: '6 conta cada fila duas vezes: trocar os dois separadores de lugar dá a mesma fila.',
          },
          { valor: 2, fala: '2 são os separadores. Conte as filas da sua lista.' },
          {
            valor: 1,
            fala: '1 é o objeto. Cada fila da lista é uma distribuição: conte as filas.',
          },
        ],
        outro:
          'Cada fila da lista é uma escolha de 2 posições para os separadores. Confira a conta com a lista.',
      },
    ],
    explanation:
      'Isso! Separadores iguais: 3 × 2 conta cada fila duas vezes, então são 3 × 2 ÷ 2 = 3 filas.',
  },
  prever: {
    pergunta: 'Com 1 objeto, a lista vai ter mais filas que caixas, menos ou o mesmo número?',
    opcoes: ['Mais filas', 'O mesmo número', 'Menos filas'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Pôr 2 separadores em P posições dá sempre P × (P − 1) filas.',
    casos: [
      {
        t: 'Separadores de cores diferentes',
        fala: 'Com cores diferentes, trocar os dois dá fila nova: 3 × 2 = 6. Este caso só confirma.',
      },
      {
        t: 'Um separador só',
        fala: 'Com 1 separador o problema é outro: nem testa a afirmação sobre 2.',
      },
      {
        t: 'Separadores iguais, 3 posições',
        fala: 'Separadores iguais: a lista tem 3 filas, não 3 × 2 = 6. A afirmação cai!',
      },
    ],
    casoCerto: 2,
    pergunta: 'Para P × (P − 1) contar as filas, o que precisa ser verdade?',
    condicoes: [
      { t: 'Os separadores são diferentes entre si.', porque: '' },
      {
        t: 'Há mais posições que separadores.',
        porque: '3 posições e 2 separadores iguais: há mais posições, e são 3 filas, não 6.',
      },
      {
        t: 'Caixa vazia vale.',
        porque: 'Aqui caixa vazia vale, e com separadores iguais são 3 filas, não 6.',
      },
    ],
    certa: 0,
  },
} as const
const V11_M2 = {
  prompt: 'Agora 3 objetos e 5 posições. Monte uma fila com os 2 separadores.',
  hints: ['Cada fila é uma escolha de 2 posições, entre todas as da fila, para os separadores.'],
  config: { objetos: 3 },
  solution: {
    filas: 10,
    registro: [
      {
        certo: 10,
        erros: [
          {
            valor: 20,
            fala: '20 conta cada fila duas vezes: trocar os separadores dá a mesma fila.',
          },
          {
            valor: 27,
            fala: '3 × 3 × 3 trata os objetos como diferentes. Aqui eles são iguais.',
          },
          {
            valor: 1,
            fala: 'Caixa vazia vale: a fila 3, 0, 0 também conta. 1 é sem caixa vazia.',
          },
          { valor: 25, fala: '5 × 5 deixa os 2 separadores na mesma posição. Não pode.' },
          { valor: 6, fala: '6 era com 2 objetos, em 4 posições. Esta fila é mais longa.' },
          {
            valor: 15,
            fala: '15 seria com 4 objetos, em 6 posições. Conte as posições desta fila.',
          },
        ],
        outro:
          'Cada fila é uma escolha de 2 posições, entre as 5, para os separadores. Trocar os dois não faz fila nova.',
      },
    ],
    realce: [{ lacuna: 0, valor: 1, marca: 'vazia' }],
    explanation:
      'Isso! Objetos iguais: cada fila de 5 posições é uma distribuição, e 5 × 4 ÷ 2 = 10.',
  },
  prever: {
    pergunta: 'De 1 para 3 objetos. As filas...',
    opcoes: ['Triplicam', 'Mais que triplicam', 'Menos que triplicam'],
    certo: 1,
  },
  fronteira: {
    afirmacao:
      'Contar filas de objetos e separadores conta as distribuições de quaisquer 3 objetos.',
    casos: [
      {
        t: '3 balas iguais',
        fala: 'Balas iguais: cada fila é uma distribuição, 10 ao todo. Este caso só confirma.',
      },
      {
        t: '3 balas de sabores diferentes',
        fala: 'Cada bala escolhe a caixa: 3 × 3 × 3 = 27, não 10. A afirmação cai!',
      },
      {
        t: '3 balas iguais em 1 caixa só',
        fala: 'Com 1 caixa não há separador nem escolha: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando as filas contam as distribuições certas?',
    condicoes: [
      {
        t: 'Quando caixa vazia vale.',
        porque: 'Com sabores diferentes a caixa vazia vale, e são 27, não 10.',
      },
      { t: 'Quando os objetos são iguais entre si.', porque: '' },
      {
        t: 'Quando há tantos objetos quanto caixas.',
        porque: '3 balas de sabores em 3 caixas: são 27, não 10.',
      },
    ],
    certa: 1,
  },
} as const

// Aula 12 · Contagem em etapas e por casos (`aula_con_tabela`).
// Antes: 2 símbolos × 5 molduras (10, 9) e 4 × 4 (16, 15), os do Construtor 9. As tabelas até 20
// casas já são de outras faixas (2 × 5, 3 × 4, 3 × 5, 4 × 4, 4 × 5, 5 × 3, 5 × 4, 3 × 6), e o
// momento 1 (registro embaixo) cabe no quadro só com até 3 símbolos.
// Agora: 3 × 3 com o raio no círculo proibido (9 ao todo, 8 podem) e 5 × 5 com a gota no
// pentágono proibida (25, 24 podem; a tabela passou a aceitar até 5 × 6 em `k2.ts`). A fronteira
// do momento 1 é a de duas regras que se cruzam (o par contado duas vezes); a do momento 2, a de
// linhas × colunas quando a mesma dupla aparece duas vezes.
const V12_M1 = {
  prompt:
    '3 símbolos e 3 molduras. Toque num símbolo para testar cada moldura. A casa do cadeado é proibida.',
  hints: [
    'Toque num símbolo: ele testa cada moldura. Depois conte a tabela toda e tire só o proibido.',
  ],
  config: {
    simbolos: ['lua', 'gota', 'raio'],
    molduras: ['circulo', 'losango', 'hexagono'],
    proibido: [2, 0],
    contas: ['todos', 'podem'],
    registro: [1, 1],
  },
  solution: {
    lacunas: [
      {
        certo: 9,
        erros: [
          {
            valor: 6,
            fala: '3 mais 3 conta as peças, não os pares. Cada linha tem uma casa por moldura.',
          },
          {
            valor: 8,
            fala: 'Esse número deixa o proibido de fora. Aqui conte todas as casas, até a do cadeado.',
          },
        ],
        outro: 'Conte as casas: uma linha por símbolo, uma casa por moldura.',
      },
      {
        certo: 8,
        erros: [
          { valor: 9, fala: 'Esse número conta o proibido também. Tire ele.' },
          { valor: 7, fala: 'Só um par é proibido. Tire só ele.' },
          { valor: 6, fala: 'Só sai a casa do cadeado, não a linha inteira do raio.' },
          { valor: 4, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
        ],
        outro: 'Confira: a tabela toda menos o par proibido.',
      },
    ],
    proximos: ['Isso, a tabela toda. Agora tire só o par proibido.'],
    explanation:
      'Isso! Sem par contado duas vezes, é só tirar: 3 × 3 = 9 pares, menos o proibido, 8.',
  },
  prever: {
    pergunta: '3 símbolos, 3 molduras e 1 par proibido. Passa de 7 pares?',
    opcoes: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Com 2 regras, os pares que valem são o total menos o que cada regra proíbe.',
    casos: [
      {
        t: 'Sem lua; sem raio no losango',
        fala: '9 − 3 − 1 = 5, e valem 5 mesmo: nenhum par é proibido duas vezes. Só confirma.',
      },
      {
        t: 'Sem lua; sem círculo',
        fala: '9 − 3 − 3 = 3, mas valem 4: a lua no círculo foi tirada duas vezes. A afirmação cai!',
      },
      {
        t: 'Só sem a lua no círculo',
        fala: 'Aqui há uma regra só: nem testa a afirmação sobre 2 regras.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando "o total menos o que cada regra proíbe" dá a conta certa?',
    condicoes: [
      { t: 'Quando nenhum par é proibido pelas duas regras.', porque: '' },
      {
        t: 'Quando as duas regras proíbem o mesmo número de pares.',
        porque: 'Sem lua e sem círculo proíbem 3 cada, e a conta dá 3, não 4.',
      },
      {
        t: 'Quando a tabela é quadrada.',
        porque: 'A tabela 3 por 3 é quadrada, e a lua no círculo sai duas vezes.',
      },
    ],
    certa: 0,
  },
} as const
const V12_M2 = {
  prompt: 'Agora 5 símbolos e 5 molduras. Um par é proibido. Faça a tabela.',
  hints: ['Cada símbolo vai com cada moldura uma vez. Conte todos e tire só o do cadeado.'],
  config: {
    simbolos: ['estrela', 'lua', 'coracao', 'gota', 'raio'],
    molduras: ['circulo', 'quadrado', 'triangulo', 'losango', 'pentagono'],
    proibido: [3, 4],
    contas: ['podem'],
    registro: [2],
  },
  solution: {
    lacunas: [
      {
        certo: 24,
        erros: [
          { valor: 25, fala: 'Essa é a tabela toda. Um par é proibido.' },
          { valor: 10, fala: '5 mais 5 conta as peças, não os pares.' },
          { valor: 20, fala: 'Só sai a casa do cadeado, não a linha inteira da gota.' },
          { valor: 16, fala: 'Só sai a casa do cadeado, não a linha e a coluna dela.' },
        ],
        outro: 'Conte os pares de cada linha e some.',
      },
    ],
    explanation: 'Isso! 5 × 5 = 25 pares, cada um uma vez; tirando o proibido, 24.',
  },
  prever: {
    pergunta: '5 símbolos, 5 molduras e 1 proibido. Passa de 20?',
    opcoes: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Os pares de uma tabela são sempre linhas × colunas.',
    casos: [
      {
        t: '5 símbolos e 5 molduras',
        fala: 'Cada símbolo com cada moldura, uma vez: 5 × 5 = 25. Este caso só confirma.',
      },
      {
        t: 'Duplas entre 5 amigos',
        fala: '5 × 5 = 25, mas as duplas são 10: a mesma dupla aparece 2 vezes, e há o par de alguém consigo. A afirmação cai!',
      },
      {
        t: '5 símbolos, sem molduras',
        fala: 'Sem molduras não há pares para contar: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Quando linhas × colunas conta os pares de verdade?',
    condicoes: [
      {
        t: 'Quando a tabela é quadrada.',
        porque: '5 amigos com 5 amigos é quadrada, e as duplas são 10, não 25.',
      },
      {
        t: 'Quando os itens são diferentes entre si.',
        porque: 'Os 5 amigos são diferentes, e a mesma dupla ainda conta 2 vezes.',
      },
      { t: 'Quando cada casa da tabela é um par diferente, contado uma vez.', porque: '' },
    ],
    certa: 2,
  },
} as const

// Aula 13 · Garantir exige olhar o pior caso (`aula_con_caixas`).
// Antes: 2 caixas, meta 4 (6 no pior caso, 7 garante) e 4 caixas, meta 4 (13), os do Construtor 15.
// Agora: 3 caixas, meta 4 (3 em cada: 9; a 10ª garante) e 5 caixas, meta 2 (1 em cada: 5; a 6ª
// garante): mais caixas e meta menor pedem MENOS peças (a regra "mais caixas, mais peças" falha).
// A tela do momento 1 com 3 caixas ganhou um desenho próprio (`k3-caixas.tsx`), à esquerda do
// registro. A fronteira do momento 1 separa "pelo menos" de "exatamente"; a do momento 2, a meta 2
// (mais peças que caixas basta) da meta 3.
const V13_M1 = {
  prompt: 'Quantas peças garantem 4 numa caixa, com 3 caixas? Monte o pior caso: 3 em cada.',
  hints: [
    'Espalhe: ponha nas caixas por igual, sem deixar 4 numa.',
    'Toque numa caixa para pôr a próxima peça.',
  ],
  config: { caixas: 3, limite: 3, pecas: 12, lacunas: [1, 2] },
  solution: {
    espalhar: 'Com 4 numa caixa ficou fácil. Espalhe.',
    registro: [
      {
        certo: 9,
        erros: [{ valor: 6, fala: 'Faltou uma caixa: conte as peças das 3 caixas.' }],
        outro: 'Conte as peças nas 3 caixas.',
      },
      {
        certo: 10,
        erros: [
          { valor: 9, fala: 'Com essas ainda dá para não ter 4. Conte a peça a mais.' },
          { valor: 12, fala: '12 é 4 em todas. Basta uma caixa com 4.' },
          {
            valor: 13,
            fala: 'Esse soma uma caixa inteira a mais. Basta uma peça além do pior caso.',
          },
        ],
        outro: 'Some a peça que fez 4 ao pior caso.',
      },
    ],
    falas: [
      'Quantas peças garantem 4 numa caixa, com 3 caixas? Monte o pior caso: 3 em cada.',
      'Todas com 3: é o pior caso. Registre quantas peças há nas caixas.',
      'Ainda nenhuma caixa com 4. Ponha mais uma.',
      'Mais uma fez 4 numa caixa! Registre: quantas peças ao todo?',
    ],
    explanation:
      'Isso! No pior caso, 3 em cada caixa: 9. Mais uma garante 4: 10. Pelo menos 4, não exatamente 4.',
  },
  prever: {
    pergunta: 'Com 3 caixas, bastam 4 peças para garantir 4 numa caixa?',
    opcoes: ['Bastam', 'Precisa mais'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Com 10 peças em 3 caixas, alguma caixa fica com exatamente 4.',
    casos: [
      { t: '3, 3 e 4', fala: 'Uma caixa com 4, exatamente. Este caso só confirma.' },
      {
        t: '10, 0 e 0',
        fala: 'Tudo numa caixa: ela tem 10, e nenhuma tem exatamente 4. A afirmação cai!',
      },
      { t: '9 peças: 3, 3 e 3', fala: 'São 9 peças, não 10: este caso nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'O que a afirmação precisa dizer para valer sempre?',
    condicoes: [
      { t: 'Pelo menos 4 numa caixa, não exatamente 4.', porque: '' },
      {
        t: 'Que as caixas recebem quantidades parecidas.',
        porque: 'Ninguém garante isso: 10, 0 e 0 também é um jeito de pôr.',
      },
      {
        t: 'Que há mais peças que caixas.',
        porque: '10, 0 e 0 tem mais peças que caixas, e nenhuma tem exatamente 4.',
      },
    ],
    certa: 0,
  },
} as const
const V13_M2 = {
  prompt:
    'Agora 5 caixas e a meta é 2 numa. Pior caso: ponha sem deixar 2 numa. Toque na caixa para pôr.',
  hints: [
    'Uma peça em cada caixa, sem repetir caixa.',
    'Com todas com uma, o que faz a próxima peça?',
  ],
  config: {
    caixas: 5,
    limite: 1,
    pecas: 8,
    lacunas: [2],
    plano: ['Pior caso: 1 em cada', 'Mais uma', 'Contar'],
  },
  solution: {
    espalhar: 'Com 2 numa caixa ficou fácil. Espalhe.',
    registro: [
      {
        certo: 6,
        erros: [
          {
            valor: 5,
            fala: 'Com uma em cada caixa ainda não há 2 numa. Conte a peça a mais.',
          },
          { valor: 10, fala: 'Esse é 2 em todas. Basta uma caixa com 2.' },
          { valor: 2, fala: '2 é numa caixa só, se tiver sorte. Garantir é no pior caso.' },
          { valor: 7, fala: 'Uma peça além do pior caso já basta. Confira as peças postas.' },
        ],
        outro: 'Conte as peças postas: o pior caso e mais uma.',
      },
    ],
    falas: [
      'Agora 5 caixas e a meta é 2 numa. Pior caso: ponha sem deixar 2 numa. Toque na caixa para pôr.',
      'Todas com uma: é o pior caso. E a próxima peça?',
      'Com mais uma, uma caixa ficou com 2! Quantas peças garantem 2?',
    ],
    explanation:
      'Isso! Com 5, pode ser uma em cada caixa. A 6ª repete uma caixa: mais peças que caixas garante 2 numa.',
  },
  prever: {
    pergunta: 'Mais caixas que antes, meta menor. Precisa de mais peças que com 3 caixas?',
    opcoes: ['Precisa de mais', 'Precisa de menos'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Ter mais peças que caixas garante 3 numa caixa.',
    casos: [
      {
        t: '11 peças em 5 caixas',
        fala: '11 passa de 2 por caixa: 2, 2, 2, 2 e 3. Alguma tem 3. Este caso só confirma.',
      },
      {
        t: '6 peças em 5 caixas',
        fala: '2, 1, 1, 1 e 1: mais peças que caixas, e nenhuma com 3. A afirmação cai!',
      },
      {
        t: '4 peças em 5 caixas',
        fala: '4 peças é menos que 5 caixas: este caso nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para "mais peças que caixas" bastar, qual precisa ser a meta?',
    condicoes: [
      { t: 'A meta é 2 numa caixa.', porque: '' },
      {
        t: 'Há pelo menos 5 caixas.',
        porque: 'Com 5 caixas e 6 peças, 2, 1, 1, 1 e 1 não tem caixa com 3.',
      },
      {
        t: 'As peças são todas iguais.',
        porque: 'Iguais ou não, 2, 1, 1, 1 e 1 não tem caixa com 3.',
      },
    ],
    certa: 0,
  },
} as const

// Aula 14 · Relações geométricas que explicam a figura (`aula_con_diagonais`).
// Antes: o pentágono (3 triângulos, 540°) e o hexágono (720°), os do Inventor 11. Os polígonos de
// 5 a 14 lados já são todos de outras faixas; o polígono passou a ir até 16 lados (`k5.ts`).
// Agora: 15 lados (12 diagonais, 13 triângulos, 2340°) e 16 lados (14 triângulos, 2520°): um lado a
// mais, 180° a mais. A fronteira do momento 1 é a hipótese da prova (os triângulos não se sobrepõem
// e têm os cantos nos cantos do polígono); a do momento 2, as viradas que somam 360° só sem canto
// para dentro.
const V14_M1 = {
  prompt:
    'Qual é a soma dos ângulos de um polígono de 15 lados? Do canto amarelo, trace as diagonais.',
  hints: [
    'Do canto amarelo, toque nos cantos que não são vizinhos.',
    'Conte os triângulos pintados antes de pensar na soma.',
  ],
  config: {
    lados: 15,
    lacunas: [
      { caixas: 2, max: 2 },
      { caixas: 4, max: 4 },
    ],
  },
  solution: {
    registro: [
      {
        certo: 13,
        erros: [
          { valor: 12, fala: '12 são as diagonais. Conte os triângulos pintados.' },
          { valor: 15, fala: '15 são os lados. Conte os triângulos pintados.' },
        ],
        outro: 'Conte os triângulos pintados.',
      },
      {
        certo: 2340,
        erros: [
          {
            valor: 2700,
            fala: '15 × 180 conta um triângulo por lado. Use os triângulos que você contou.',
          },
          {
            valor: 2160,
            fala: 'Isso dá 12 triângulos: 12 são as diagonais. Use os triângulos.',
          },
        ],
        outro: 'Confira a conta: 180 é 100 + 80. Multiplique cada parte pelos triângulos e some.',
      },
    ],
    explanation: 'Isso! 13 triângulos de 180°: 13 × 180 = 2340°.',
  },
  prever: {
    pergunta: 'Quantos triângulos saem de um canto do polígono de 15 lados?',
    opcoes: ['15, um por lado', 'Menos de 15', 'Mais de 15'],
    certo: 1,
  },
  fronteira: {
    afirmacao: 'Para achar a soma dos ângulos, basta contar triângulos e fazer vezes 180.',
    casos: [
      {
        t: 'Diagonais de um canto só',
        fala: 'Os triângulos encostam canto com canto do polígono: 13 × 180. Este caso só confirma.',
      },
      {
        t: 'Todas as diagonais',
        fala: 'Aparecem muitos triângulos, e os cantos de muitos ficam no meio: a conta passa da soma. A afirmação cai!',
      },
      { t: 'Um círculo', fala: 'O círculo não tem lados nem cantos: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Para a conta dos triângulos dar a soma, o que precisa valer?',
    condicoes: [
      {
        t: 'Os triângulos não se sobrepõem e os cantos deles são cantos do polígono.',
        porque: '',
      },
      {
        t: 'O polígono tem um número ímpar de lados.',
        porque: '15 é ímpar, e com todas as diagonais a conta passa da soma.',
      },
      {
        t: 'Os triângulos têm o mesmo tamanho.',
        porque: 'Do canto amarelo, os 13 triângulos têm tamanhos diferentes, e a conta vale.',
      },
    ],
    certa: 0,
  },
} as const
const V14_M2 = {
  prompt:
    'Agora um polígono de 16 lados. Trace as diagonais do canto amarelo e ache a soma dos ângulos.',
  hints: ['Trace todas as diagonais do canto amarelo. Cada triângulo tem 180°.'],
  config: { lados: 16, lacunas: [{ caixas: 4, max: 4 }] },
  solution: {
    registro: [
      {
        certo: 2520,
        erros: [
          {
            valor: 2880,
            fala: '16 × 180 conta um por lado. De um canto saem menos triângulos.',
          },
          {
            valor: 2340,
            fala: 'Isso dá 13 triângulos: são as diagonais, e é a soma do de 15 lados. Conte os triângulos pintados.',
          },
        ],
        outro: 'Conte os triângulos pintados. Cada um tem 180°.',
      },
    ],
    explanation: 'Isso! 14 triângulos de 180°: 2520°. E as 16 viradas: 16 × 180 − 2520 = 360°.',
  },
  prever: {
    pergunta: 'De 15 para 16 lados. A soma dos ângulos...',
    opcoes: ['Cresce 180°', 'Cresce 360°', 'Não muda'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Dando a volta num polígono, as viradas nos cantos somam sempre 360°.',
    casos: [
      {
        t: 'Polígono regular de 16 lados',
        fala: '16 viradas de 22,5°: 360°. Este caso só confirma.',
      },
      {
        t: 'Seta: cantos de 30°, 30°, 60° e 240°',
        fala: 'No canto de 240° se vira para o outro lado: 150 + 150 + 120 + 60 = 480°. A afirmação cai!',
      },
      { t: 'Um círculo', fala: 'O círculo não tem cantos para virar: nem testa a afirmação.' },
    ],
    casoCerto: 1,
    pergunta: 'Para as viradas somarem 360°, como precisa ser o polígono?',
    condicoes: [
      {
        t: 'Com um número par de lados.',
        porque: 'A seta tem 4 lados, par, e as viradas somam 480°.',
      },
      { t: 'Sem canto para dentro: em todo canto se vira para o mesmo lado.', porque: '' },
      {
        t: 'Com os ângulos internos somando (n − 2) × 180°.',
        porque: 'A seta também soma 360° por dentro, e as viradas dão 480°.',
      },
    ],
    certa: 1,
  },
} as const

// Aula 15 · Mesma forma, medidas que mudam por fatores (`aula_arq_semelhanca`).
// Antes: o retângulo 3-4-5 (área 6 → 24) e o isósceles 5-5-6 (área 12 → 48), os do Arquiteto 15;
// a mecânica só tinha essas duas figuras. Agora (figuras novas em `q1.ts`): o retângulo 5-12-13,
// de área 30 e perímetro 30 (área do maior 120; o perímetro só dobra, 60), e o escaleno 13-14-15
// (base 14, altura 12, área 84 → 336). A fronteira do momento 1 separa área de perímetro; a do
// momento 2, lados proporcionais com e sem a mesma forma (o quadrado e o losango).
const V15_M1 = {
  prompt:
    'O maior é o menor, de área 30, ampliado e girado. Toque num lado do menor e no lado que corresponde a ele no maior.',
  hints: ['Ligue cada lado do menor ao lado do maior que é o dobro dele.'],
  config: { figura: 'retangulo-5-12-13' },
  solution: {
    areaMaior: 120,
    registro: [
      {
        certo: 4,
        erros: [
          { valor: 2, fala: '2 é o fator do lado. Conte as cópias que cobrem o maior.' },
          { valor: 8, fala: 'Conte só as cópias dentro do maior.' },
        ],
        outro: 'O lado é que dobrou. Conte as cópias que cobrem o maior.',
      },
      {
        certo: 120,
        erros: [
          {
            valor: 60,
            fala: '60 = 30 × 2 usa o fator do lado. A área segue as cópias que cobrem o maior.',
          },
          { valor: 34, fala: '30 + 4 soma. Cada cópia tem a área inteira do menor.' },
          {
            valor: 900,
            fala: '900 = 30 × 30 multiplica a área por ela mesma. Use o número de cópias.',
          },
        ],
        outro: 'Cada cópia tem a área do menor. Junte todas as que cobrem o maior.',
      },
    ],
    explanation:
      'Isso! Lado × 2, área × 4: 4 cópias de 30 dão 120. O perímetro, que também era 30, só dobra.',
  },
  prever: {
    pergunta: 'A área do menor é 30. Com o lado dobrado, a do maior passa de 100?',
    opcoes: ['Passa', 'Não passa'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Dobrar os lados de um triângulo multiplica qualquer medida dele por 4.',
    casos: [
      {
        t: 'Área: 30 vira 120',
        fala: '4 cópias de 30 cobrem o maior: 120, 4 vezes. Este caso só confirma.',
      },
      {
        t: 'Perímetro: 30 vira 60',
        fala: '5 + 12 + 13 = 30 vira 10 + 24 + 26 = 60: só 2 vezes. A afirmação cai!',
      },
      {
        t: 'Lados 6, 8, 10 e 5, 12, 13',
        fala: 'Esses dois nem têm a mesma forma: não é ampliação. Nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para "vezes 4" valer, de que medida se fala?',
    condicoes: [
      {
        t: 'Só triângulos com ângulo reto.',
        porque: 'O 5-12-13 tem ângulo reto, e o perímetro foi de 30 a 60, só 2 vezes.',
      },
      { t: 'Só medidas de área.', porque: '' },
      {
        t: 'Só lados inteiros.',
        porque: '5, 12 e 13 são inteiros, e o perímetro só dobrou: de 30 a 60.',
      },
    ],
    certa: 1,
  },
} as const
const V15_M2 = {
  prompt: 'Agora o menor tem área 84. Ligue cada lado do menor ao lado correspondente do maior.',
  hints: ['Os lados dobraram. Pense nas cópias do menor que cobririam o maior.'],
  config: { figura: 'escaleno-13-14-15' },
  solution: {
    areaMaior: 336,
    registro: [
      {
        certo: 336,
        erros: [
          {
            valor: 168,
            fala: '168 = 84 × 2 usa o fator do lado. Veja quantas cópias cabem no maior.',
          },
          { valor: 252, fala: '252 = 84 × 3: três cópias ainda não cobrem o maior.' },
          { valor: 88, fala: '84 + 4 soma. Cada cópia tem a área inteira do menor.' },
        ],
        outro: 'Os lados dobraram. Quantas cópias de área 84 cobririam o maior?',
      },
    ],
    explanation: 'Isso! Lados × 2 com a mesma forma: área × 4, de 84 para 336.',
  },
  prever: {
    pergunta: 'Agora um triângulo sem ângulo reto. Com os lados dobrados, a área...',
    opcoes: ['Fica 4 vezes', 'Fica 2 vezes', 'Depende da forma'],
    certo: 0,
  },
  fronteira: {
    afirmacao: 'Lados proporcionais na razão 2 sempre multiplicam a área por 4.',
    casos: [
      {
        t: '13-14-15 e 26-28-30',
        fala: 'Triângulos com lados proporcionais têm a mesma forma: 84 vira 336. Só confirma.',
      },
      {
        t: 'Quadrado de lado 2 e losango de lado 4',
        fala: 'Os 4 lados dobram, mas o losango com ângulo de 30° tem área 8, não 4 × 4 = 16. A afirmação cai!',
      },
      {
        t: '13-14-15 e 5-12-13',
        fala: 'Os lados não são proporcionais: nem testa a afirmação.',
      },
    ],
    casoCerto: 1,
    pergunta: 'Para lados proporcionais garantirem área × 4, o que mais precisa valer?',
    condicoes: [
      { t: 'Os ângulos correspondentes são iguais: a mesma forma.', porque: '' },
      {
        t: 'As figuras têm lados inteiros.',
        porque:
          'O quadrado de lado 2 e o losango de lado 4 têm lados inteiros, e a área é 8, não 16.',
      },
      {
        t: 'As figuras têm 4 lados.',
        porque: 'Quadrado e losango têm 4 lados, e a área é 8, não 16.',
      },
    ],
    certa: 0,
  },
} as const

export const CASOS_WV3: CasosDoVisionario = {
  11: [V11_M1, V11_M2],
  12: [V12_M1, V12_M2],
  13: [V13_M1, V13_M2],
  14: [V14_M1, V14_M2],
  15: [V15_M1, V15_M2],
}
