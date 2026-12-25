// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `tela` é o que muda nele a cada passo.
const paresDoExemplo = (pegos, conta = '') =>
  panel(
    'Pares que somam 7',
    group(3, (k) =>
      flex(
        btn(k + 1, '', pegos.includes(k + 1)) +
          ' + ' +
          btn(6 - k, '', pegos.includes(6 - k)) +
          ' = 7',
      ),
    ),
    big(conta),
  )
const dadosDoExemplo = (jeitos, conta) =>
  panel(
    'Dado A × dado B',
    grid(6, 6, (k) => {
      const [a, b] = [Math.floor(k / 6) + 1, (k % 6) + 1]
      return btn(a + b, '', jeitos.includes(`${a}${b}`))
    }),
    big(conta),
  )
const diasDoExemplo = (contados, conta) =>
  panel(
    'Conte os dias',
    series(['29 mai', '30 mai', '31 mai', '1 jun', '2 jun', '3 jun', '4 jun'], (dia, k) =>
      btn(dia, '', contados.includes(k)),
    ),
    big(conta),
  )
const angulosDoExemplo = (dentro, fora) =>
  panel(
    'Dentro e fora do triângulo',
    svg(
      line(60, 160, 260, 160) +
        line(260, 160, 370, 160, pink) +
        line(60, 160, 204, 39) +
        line(204, 39, 260, 160) +
        txt(103, 150, '40°') +
        txt(200, 76, '75°') +
        txt(232, 150, dentro) +
        txt(294, 150, fora),
    ),
  )
const exemplos = [
  {
    como: 7,
    q: 'São 3 adesivos diferentes. Você decide levar ou não cada um. Quantas escolhas existem, contando a de não levar nenhum?',
    r: '8',
    passos: [
      {
        fala: 'Comece pelo adesivo A. São 2 escolhas: não levar (∅) ou levar.',
        tela: { pa: [0], list: ['∅', 'A'] },
      },
      {
        fala: 'Cada escolha se abre em 2: sem o B ou com o B. Agora são 2 × 2 = 4.',
        tela: { pa: [0, 1], list: ['∅', 'A', 'B', 'AB'] },
      },
      {
        fala: 'O adesivo C dobra outra vez: 4 × 2 = 8 escolhas, com a de não levar nenhum.',
        tela: { pa: [0, 1, 2], list: ['∅', 'A', 'B', 'AB', 'C', 'AC', 'BC', 'ABC'] },
      },
    ],
  },
  {
    como: 24,
    q: 'Com 5 letras, forme duplas de letras diferentes. AB e BA são a mesma dupla. Quantas são?',
    r: '10',
    passos: [
      {
        fala: 'Comece com a letra A. Ela combina com as outras 4: AB, AC, AD e AE.',
        tela: { lead: 0, family: [1, 2, 3, 4] },
      },
      {
        fala: 'As 5 letras fazem o mesmo: 5 × 4 = 20 códigos. Aqui AB e BA contam separados.',
        tela: { lead: 4, family: range(25).filter((k) => k % 6) },
      },
      {
        fala: 'Cada dupla foi contada duas vezes, como AB e BA. Divida: 20 ÷ 2 = 10 duplas.',
        tela: { lead: 4, family: range(25).filter((k) => k % 6), v: 1 },
      },
    ],
  },
  {
    como: 33,
    q: 'Vá de (0, 0) até (3, 3), só para a direita ou para cima. Quantos caminhos passam por (2, 1)?',
    r: '9',
    passos: [
      {
        fala: 'Vá só até o alvo, em (2, 1). Dá para ir de 3 jeitos: →→↑, →↑→ e ↑→→.',
        tela: { commands: [...'EEN'] },
      },
      {
        fala: 'Do alvo até B faltam um → e dois ↑. São mais 3 jeitos: →↑↑, ↑→↑ e ↑↑→.',
        tela: { commands: [...'EENENN'] },
      },
      {
        fala: 'Cada começo combina com cada final: 3 × 3 = 9 caminhos.',
        tela: {
          commands: [...'EENENN'],
          recorded: ['EEN', 'ENE', 'NEE'].flatMap((comeco) =>
            ['ENN', 'NEN', 'NNE'].map((final) => [...(comeco + final)]),
          ),
        },
      },
    ],
  },
  {
    como: 36,
    q: 'Os cartões vão de 1 a 6. Qual é o menor número de cartões que garante dois com soma 7?',
    r: '4',
    passos: [
      {
        fala: 'Junte os cartões que somam 7: 1 e 6, 2 e 5, 3 e 4. São 3 pares.',
        desenho: () => paresDoExemplo([]),
      },
      {
        fala: 'Com azar, você pega só um cartão de cada par. São 3 cartões e nenhuma soma 7.',
        desenho: () => paresDoExemplo([1, 2, 3], '3 cartões'),
      },
      {
        fala: 'Qualquer outro cartão completa um par. A garantia vem com 3 + 1 = 4 cartões.',
        desenho: () => paresDoExemplo([1, 2, 3, 5], '4 cartões'),
      },
    ],
  },
  {
    como: 74,
    q: 'As fichas têm 7 símbolos. Qual é o menor número de fichas que garante três com o mesmo símbolo?',
    r: '15',
    passos: [
      {
        fala: 'No pior caso, os símbolos demoram a repetir. Primeiro sai um de cada: 7 fichas.',
        tela: { total: 7 },
        fim: true,
        desenho: () => tool().replace('caixas', 'símbolos').replace('Caixa mais', 'Coluna mais'),
      },
      {
        fala: 'Depois sai mais um de cada: 2 × 7 = 14 fichas. Ainda não há três iguais.',
        tela: { total: 14 },
        fim: true,
        desenho: () => tool().replace('caixas', 'símbolos').replace('Caixa mais', 'Coluna mais'),
      },
      {
        fala: 'A próxima faz três iguais, seja qual for o símbolo. São 14 + 1 = 15 fichas.',
        tela: { total: 15 },
        fim: true,
        desenho: () => tool().replace('caixas', 'símbolos').replace('Caixa mais', 'Coluna mais'),
      },
    ],
  },
  {
    como: 90,
    q: 'Dedé diz: “todo número par é múltiplo de 4”. Qual é o menor número maior que 7 que mostra que ele errou?',
    r: '10',
    passos: [
      {
        fala: 'Teste o 8. Ele é par e é múltiplo de 4, porque 4 × 2 = 8. Ele segue a frase.',
        tela: { v: 8 },
      },
      {
        fala: 'Teste o 9. Ele é ímpar, e a frase só fala dos pares. O 9 não serve.',
        tela: { v: 9 },
      },
      {
        fala: 'Teste o 10. Ele é par, mas não é múltiplo de 4. Só ele já derruba a frase.',
        tela: { v: 10 },
      },
    ],
  },
  {
    como: 95,
    q: 'Uma sala tem 4 lâmpadas. Qual frase é a negação de “todas as lâmpadas estão acesas”?',
    r: 'pelo menos uma lâmpada está apagada',
    passos: [
      {
        fala: 'A frase só é verdadeira quando as 4 lâmpadas estão acesas.',
        tela: { pa: [0, 1, 2, 3] },
        desenho: () => countTest(4, 'Lâmpadas da sala', 'acesa'),
      },
      {
        fala: 'Apague uma. A frase já ficou falsa. Não foi preciso apagar todas.',
        tela: { pa: [0, 1, 2] },
        desenho: () => countTest(4, 'Lâmpadas da sala', 'acesa'),
      },
      {
        fala: 'A negação diz o que basta para a frase ser falsa: pelo menos uma lâmpada está apagada.',
        tela: { pa: [0, 1, 2] },
        desenho: () =>
          countTest(4, 'Lâmpadas da sala', 'acesa') + big('Pelo menos uma está apagada'),
      },
    ],
  },
  {
    como: 127,
    q: 'Quanto falta somar a 59 para chegar ao próximo múltiplo de 7?',
    r: '4',
    passos: [
      { fala: 'Veja quantos grupos de 7 cabem em 59. Cabem 8: 8 × 7 = 56.', tela: { g: 8 } },
      {
        fala: 'Sobram 59 − 56 = 3. Falta completar mais um grupo de 7.',
        tela: { g: 8 },
        desenho: () => tool() + big('59 − 56 = 3'),
      },
      {
        fala: 'Para 3 virar 7, faltam 7 − 3 = 4. Confira: 59 + 4 = 63, que é 9 × 7.',
        tela: { g: 9, v: 4 },
      },
    ],
  },
  {
    como: 151,
    q: 'As potências de 2 terminam em 2, 4, 8, 6 e recomeçam. Em que algarismo termina 2 elevado a 15?',
    r: '8',
    passos: [
      {
        fala: 'O bloco de finais tem 4 algarismos: 2, 4, 8 e 6. Depois ele recomeça.',
        tela: { v: 3 },
      },
      {
        fala: 'Conte os blocos inteiros: 3 × 4 = 12. Até 15 sobram 15 − 12 = 3 lugares.',
        tela: { v: 11 },
      },
      {
        fala: 'Ande 3 lugares no bloco: 2, 4, 8. Então 2 elevado a 15 termina em 8.',
        tela: { v: 14 },
      },
    ],
  },
  {
    como: 154,
    q: 'Uma sequência começa em 5 e cresce sempre 3. Que regra dá o valor na posição n?',
    r: '5 + (n − 1) × 3',
    dados: { lab: { rule: 'linear', start: 5, step: 3, position: 6 } },
    passos: [
      { fala: 'Na posição 1 o valor é 5. Ainda não houve nenhum salto.', tela: { v: 1 } },
      {
        fala: 'Na posição 4 já houve 3 saltos de 3: 5 + 3 × 3 = 14. É um salto a menos que a posição.',
        tela: { v: 4 },
      },
      {
        fala: 'Na posição n houve n − 1 saltos de 3. A regra é 5 + (n − 1) × 3.',
        tela: { v: 4 },
        desenho: () => tool() + big('5 + (n − 1) × 3'),
      },
    ],
  },
  {
    como: 173,
    q: 'Quanto é 2 ÷ 1/3?',
    r: '6',
    passos: [
      {
        fala: 'Leia a conta como pergunta: quantos pedaços de 1/3 cabem em 2 faixas inteiras?',
        desenho: () => panel('2 faixas inteiras', strip(3) + strip(3, 'pb')),
      },
      {
        fala: 'Em uma faixa inteira cabem 3 pedaços de 1/3.',
        tela: { pa: range(3) },
        desenho: () => panel('2 faixas inteiras', strip(3) + strip(3, 'pb'), big('3 pedaços')),
      },
      {
        fala: 'Em 2 faixas cabem 2 × 3 = 6 pedaços. Então 2 ÷ 1/3 é 6.',
        tela: { pa: range(3), pb: range(3) },
        desenho: () => panel('2 faixas inteiras', strip(3) + strip(3, 'pb'), big('6 pedaços')),
      },
    ],
  },
  {
    como: 182,
    q: 'Um jogo custava 200 moedas. O preço subiu 10% e depois caiu 10%. Quantas moedas ele custa agora?',
    r: '198',
    passos: [
      {
        fala: 'Ache 10% de 200: 200 ÷ 10 = 20. O preço sobe para 200 + 20 = 220.',
        desenho: () =>
          panel(
            'Cada mudança parte do preço de agora',
            info('Início', 200, 220) + info('Subiu 10%', 220, 220, blue),
          ),
      },
      {
        fala: 'A queda é sobre o preço de agora, 220. Ache 10% dele: 220 ÷ 10 = 22.',
        desenho: () =>
          panel(
            'Cada mudança parte do preço de agora',
            info('Início', 200, 220) + info('Subiu 10%', 220, 220, blue),
            big('10% de 220 → 22'),
          ),
      },
      {
        fala: 'Tire 22 de 220: 220 − 22 = 198. O preço não volta para 200.',
        desenho: () =>
          panel(
            'Cada mudança parte do preço de agora',
            info('Início', 200, 220) +
              info('Subiu 10%', 220, 220, blue) +
              info('Caiu 10%', 198, 220, teal),
          ),
      },
    ],
  },
  {
    como: 186,
    q: 'Uma tira mede 40 cm e a outra mede 56 cm. Você vai cortar as duas em pedaços iguais, sem sobra. Quantos centímetros tem o maior pedaço que serve para as duas tiras?',
    r: '8',
    passos: [
      {
        fala: 'Teste pedaços de 10 cm. A tira de 40 dá certo, mas na de 56 sobram 6 cm.',
        tela: { v: 10 },
      },
      {
        fala: 'O pedaço precisa caber certinho nas duas. O de 4 cm serve: 40 ÷ 4 = 10 e 56 ÷ 4 = 14.',
        tela: { v: 4 },
      },
      {
        fala: 'O de 8 cm também serve: 40 ÷ 8 = 5 e 56 ÷ 8 = 7. Nenhum maior serve. É 8 cm.',
        tela: { v: 8 },
      },
    ],
  },
  {
    como: 200,
    q: 'Um quadrado usa 81 quadradinhos e outro usa 144. Junte todos e monte um quadrado só. Quantos quadradinhos tem cada lado dele?',
    r: '15',
    passos: [
      { fala: 'Primeiro junte os quadradinhos: 81 + 144 = 225.', tela: { v: 1 } },
      {
        fala: 'Procure o número que, vezes ele mesmo, dá 225. Teste 10: 10 × 10 = 100. É pouco.',
        tela: { v: 10 },
      },
      {
        fala: 'Teste 15: 15 × 15 = 225, sem sobra. Cada lado tem 15 quadradinhos.',
        tela: { v: 15 },
      },
    ],
  },
  {
    como: 213,
    q: 'Um passeio foi de 29 de maio a 4 de junho. Contando o primeiro e o último dia, quantos dias ele durou?',
    r: '7',
    passos: [
      {
        fala: 'Maio tem 31 dias. Conte até o fim do mês: 29, 30 e 31. São 3 dias.',
        desenho: () => diasDoExemplo([0, 1, 2], '3 dias em maio'),
      },
      {
        fala: 'Depois conte os dias de junho: 1, 2, 3 e 4. São 4 dias.',
        desenho: () => diasDoExemplo([3, 4, 5, 6], '4 dias em junho'),
      },
      {
        fala: 'Junte os dois meses: 3 + 4 = 7. O passeio durou 7 dias.',
        desenho: () => diasDoExemplo(range(7), '3 + 4 = 7 dias'),
      },
    ],
  },
  {
    como: 223,
    q: 'Com 20 quadradinhos, monte um retângulo cheio. Qual é o menor contorno que ele pode ter?',
    r: '18',
    passos: [
      {
        fala: 'Comece com uma fila, de 20 por 1. O contorno é 20 + 1 + 20 + 1 = 42.',
        tela: { v: 0 },
        fim: true,
        desenho: () => hideEdge(dimensions(20)),
      },
      {
        fala: 'Faça duas linhas, de 10 por 2. O contorno cai: 10 + 2 + 10 + 2 = 24.',
        tela: { v: 1 },
        fim: true,
        desenho: () => hideEdge(dimensions(20)),
      },
      {
        fala: 'Quanto mais perto de um quadrado, menor ele fica. Com 5 por 4: 5 + 4 + 5 + 4 = 18.',
        tela: { v: 2 },
        fim: true,
        desenho: () => hideEdge(dimensions(20)),
      },
    ],
  },
  {
    como: 229,
    q: 'Um triângulo tem base 10 cm e altura 7 cm. Quantos centímetros quadrados tem a área dele?',
    r: '35',
    passos: [
      {
        fala: 'Ponha outro triângulo igual ao lado. Os dois juntos formam um retângulo.',
        tela: { v: 1 },
      },
      {
        fala: 'A área do retângulo é 10 × 7 = 70 centímetros quadrados.',
        tela: { v: 1 },
        desenho: () => tool() + big('10 × 7 = 70'),
      },
      {
        fala: 'O triângulo é a metade: 70 ÷ 2 = 35. A área dele é 35 centímetros quadrados.',
        tela: { v: 0 },
        desenho: () => tool() + big('70 ÷ 2 = 35'),
      },
    ],
  },
  {
    como: 240,
    q: 'O ponto (1, 3) é refletido no eixo vertical, gira 90° para a esquerda e anda 5 casas para a direita. Qual é o x no final?',
    r: '2',
    dados: {
      lab: { x: 1, y: 3, tx: 5, ty: 0, turns: 1, axis: 'vertical', secondReflection: false },
    },
    passos: [
      {
        fala: 'No reflexo do eixo vertical só o x troca de sinal: (1, 3) vira (−1, 3).',
        tela: { n: 1 },
        fim: true,
      },
      {
        fala: 'Gire um quarto de volta em torno do centro. O ponto (−1, 3) vai para (−3, −1).',
        tela: { n: 2 },
        fim: true,
      },
      {
        fala: 'Ande 5 casas para a direita, saindo do x = −3. O ponto para no x = 2.',
        tela: { n: 3 },
        fim: true,
      },
    ],
  },
  {
    como: 245,
    q: 'Dois ângulos de um triângulo medem 40° e 75°. Quantos graus mede o ângulo de fora, no terceiro canto?',
    r: '115',
    passos: [
      {
        fala: 'Some os dois ângulos que você já sabe: 40 + 75 = 115.',
        desenho: () => angulosDoExemplo('?', '?'),
      },
      {
        fala: 'Os três de dentro somam 180. O terceiro mede 180 − 115 = 65 graus.',
        desenho: () => angulosDoExemplo('65°', '?'),
      },
      {
        fala: 'O de fora completa meia-volta com ele, que são 180 graus: 180 − 65 = 115 graus.',
        desenho: () => angulosDoExemplo('65°', '115°'),
      },
    ],
  },
  {
    como: 248,
    q: 'Numa base de 2 por 2, a vista de frente mostra alturas 2 e 1. A vista de lado mostra 1 e 2. Qual é o menor número de cubos que dá essas vistas?',
    r: '3',
    passos: [
      {
        fala: 'Ponha uma torre de 2 num canto. Ela aparece na frente e no lado.',
        tela: { h: [0, 0, 2, 0] },
      },
      {
        fala: 'Falta a altura 1 nas duas vistas. Com mais dois cubos dá certo: 2 + 1 + 1 = 4 cubos.',
        tela: { h: [1, 0, 2, 1] },
      },
      {
        fala: 'Um cubo só, no canto oposto, aparece nas duas vistas: 2 + 1 = 3 cubos.',
        tela: { h: [0, 1, 2, 0] },
      },
    ],
  },
  {
    como: 261,
    q: 'Uma urna tem 2 fichas vermelhas e 2 azuis. Você tira duas, e a primeira não volta. Qual é a chance de sair uma vermelha e uma azul, em qualquer ordem?',
    r: '2/3',
    dados: { lab: { red: 2, blue: 2, replacement: false } },
    passos: [
      {
        fala: 'Vermelha e depois azul: 2/4 na primeira e 2/3 na segunda. Multiplicando, dá 4/12.',
        tela: { pa: [1] },
      },
      {
        fala: 'Também vale azul e depois vermelha. Esse caminho dá outros 4/12.',
        tela: { pa: [1, 2] },
      },
      {
        fala: 'Some os dois caminhos: 4/12 + 4/12 = 8/12. Divida em cima e embaixo por 4: 2/3.',
        tela: { pa: [1, 2] },
        desenho: () => tool() + big('8/12 = 2/3'),
      },
    ],
  },
  {
    como: 276,
    q: 'Você lança dois dados de cores diferentes, A e B. De quantos jeitos a soma pode dar 9?',
    r: '4',
    passos: [
      {
        fala: 'Com A em 1 ou 2 não dá, porque B só vai até 6. Comece com A em 3: 3 + 6 = 9.',
        desenho: () => dadosDoExemplo(['36'], '3 + 6'),
      },
      {
        fala: 'Aumente o A de 1 em 1: 4 + 5 = 9, 5 + 4 = 9 e 6 + 3 = 9.',
        desenho: () => dadosDoExemplo(['36', '45', '54', '63'], '3 + 6 · 4 + 5 · 5 + 4 · 6 + 3'),
      },
      {
        fala: 'As cores são diferentes, então 4 + 5 e 5 + 4 contam separados. São 4 jeitos.',
        desenho: () => dadosDoExemplo(['36', '45', '54', '63'], '4 de 36'),
      },
    ],
  },
  {
    como: 277,
    q: 'Os pontos de três partidas foram 2, 5 e 8. Na partida seguinte, foram 45. Quanto a média aumentou?',
    r: '10',
    passos: [
      {
        fala: 'Média das três: some e divida por 3. São 2 + 5 + 8 = 15, e 15 ÷ 3 = 5.',
        tela: { v: 0, showStats: true },
      },
      {
        fala: 'Entrou mais uma partida: 15 + 45 = 60. Agora divida por 4: 60 ÷ 4 = 15.',
        tela: { v: 1, z: 45 },
      },
      {
        fala: 'A média foi de 5 para 15: 15 − 5 = 10. Ela aumentou 10.',
        tela: { v: 1, z: 45, showStats: true },
        fim: true,
      },
    ],
  },
  {
    como: 281,
    q: 'Numa turma de 25, 14 jogam futebol, 12 jogam vôlei e 5 jogam os dois. Quantos não jogam nenhum?',
    r: '4',
    passos: [
      {
        fala: 'Os 5 que jogam os dois ficam no meio. Só futebol: 14 − 5 = 9. Só vôlei: 12 − 5 = 7.',
        tela: { v: 5 },
      },
      {
        fala: 'Some as três partes: 9 + 5 + 7 = 21. Assim, cada pessoa é contada uma vez só.',
        tela: { v: 5 },
        desenho: () => tool() + big('9 + 5 + 7 = 21'),
      },
      {
        fala: 'O resto da turma está fora: 25 − 21 = 4. São 4 que não jogam nenhum.',
        tela: { v: 5, showOut: true },
        fim: true,
        desenho: () => tool().replace('Cada pessoa foi contada uma vez.', ''),
      },
    ],
  },
  {
    como: 285,
    q: 'Uma caixa mede 4 por 2 por 2 cubinhos. Uma peça de 6 e duas de 3 já estão dentro. Quantos cubinhos faltam para encher a caixa?',
    r: '4',
    passos: [
      {
        fala: 'Conte os lugares da caixa: 4 × 2 × 2 = 16 cubinhos.',
        desenho: () => panel('Caixa · 16 lugares', blocks(4, 2, 2)),
      },
      {
        fala: 'As três peças juntas ocupam 6 + 3 + 3 = 12 lugares.',
        desenho: () =>
          panel(
            'Peças · 6, 3 e 3 cubinhos',
            blocks(4, 2, 2, [1, 1, 1, 1, 1, 1, 2, 2, 0, 3, 3, 3, 0, 0, 0, 2]),
          ),
      },
      {
        fala: 'Tire do total: 16 − 12 = 4. Faltam 4 cubinhos, e não sobra buraco.',
        desenho: () =>
          panel(
            'Mais 4 cubinhos',
            blocks(4, 2, 2, [1, 1, 1, 1, 1, 1, 2, 2, 4, 3, 3, 3, 4, 4, 4, 2]),
          ),
      },
    ],
  },
]
