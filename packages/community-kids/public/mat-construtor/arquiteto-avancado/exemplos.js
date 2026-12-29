// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`; o desenho é o do jogo.
// `como` é a etapa que empresta o desenho; `dados` troca os números dele; `tela` é o que muda a cada passo.
const contasDoExemplo = (cap, ...linhas) => panel(cap, linhas.map((x) => big(x)).join(''))
const fichasDoExemplo = (textos, cor = 'white') => flex(textos.map((x) => chip(x, cor)).join(''))
/** Palitos em grupos de 5. Os que saem primeiro ficam rosa. */
const palitosDoExemplo = (cap, grupos, sobra) =>
  panel(
    cap,
    range(grupos)
      .map(() => fichasDoExemplo(['❙', '❙', '❙', '❙', '❙'], '#dceefa'))
      .join('') + (sobra ? fichasDoExemplo(Array(sobra).fill('❙'), '#f7b8cf') : ''),
  )
const camaleoesDoExemplo = (cap, vermelhos, verdes, azuis) =>
  panel(
    cap,
    readout('Vermelhos', vermelhos) +
      bar(vermelhos, 19, 'Vermelhos', pink) +
      readout('Verdes', verdes) +
      bar(verdes, 19, 'Verdes', teal) +
      readout('Azuis', azuis) +
      bar(azuis, 19, 'Azuis', blue),
  )
/** Uma faixa em partes iguais. As partes de `cheias` ficam marcadas. */
const partesDoExemplo = (cap, total, cheias, texto = '') =>
  panel(
    cap,
    grid(total / 2, 2, (k) => chip(texto || k + 1, k < cheias ? '#dceefa' : 'white')) +
      readout('Partes cheias', cheias + ' de ' + total),
  )
const ritmoDoExemplo = (...linhas) =>
  panel(
    'Quanto pintam',
    linhas
      .map(([quem, tempo, metros]) => readout(quem + ', ' + tempo + ':', metros + ' m'))
      .join(''),
  )
const precosDoExemplo = (cap, ...barras) =>
  panel(cap, barras.map(([nome, v]) => readout(nome, 'R$ ' + v) + bar(v, 150, nome)).join(''))
/** Faces de 5 lados: a segunda divide uma aresta com a primeira. */
const facesDoExemplo = (duas) => {
  const face = (cx, lado) =>
    trace(
      'M' +
        [36, 108, 180, 252, 324]
          .map((g) => {
            const a = (g * Math.PI) / 180
            return (
              (cx + lado * 68 * Math.cos(a)).toFixed(1) + ' ' + (95 + 68 * Math.sin(a)).toFixed(1)
            )
          })
          .join('L') +
        'Z',
      'var(--berry)',
      4,
      '#dceefa',
    )
  return duas
    ? face(145, 1) + face(255, -1) + line(200, 55, 200, 135, pink, 8)
    : face(200, 1) + txt(200, 101, '5 lados')
}
/** O quadrado inclinado sobre a malha, com o triângulo que mede o lado. */
const quadradoDoExemplo = (inteiro) => {
  const X = (x) => 125 + 30 * x,
    Y = (y) => 142 - 30 * y
  return svg(
    range(7)
      .map((k) => line(X(k - 0.5), Y(4.5), X(k - 0.5), Y(-1.5), 'var(--edge)', 1))
      .join('') +
      range(7)
        .map((k) => line(X(-0.5), Y(k - 1.5), X(5.5), Y(k - 1.5), 'var(--edge)', 1))
        .join('') +
      (inteiro
        ? trace(
            'M' + [X(0), Y(1), X(2), Y(4), X(5), Y(2), X(3), Y(-1)].join(' ') + 'Z',
            'var(--berry)',
            4,
            '#dceefa',
          )
        : line(X(0), Y(1), X(2), Y(4), 'var(--berry)', 5)) +
      line(X(0), Y(1), X(2), Y(1), pink, 4) +
      line(X(2), Y(1), X(2), Y(4), blue, 4) +
      txt(X(1.35), Y(1) - 8, 2) +
      txt(X(2) + 14, Y(2.5) + 5, 3) +
      point(X(0), Y(1), 6) +
      point(X(2), Y(4), 6),
  )
}
/** O poste, a pessoa e a ponta da sombra. */
const posteDoExemplo = (grande, altura) =>
  svg(
    line(20, 162, 384, 162, 'var(--edge)', 3) +
      line(38, 162, 38, 27, grande ? blue : 'var(--edge)', 6) +
      line(254, 162, 254, 117, pink, 6) +
      trace(
        grande ? 'M38 27L362 162' : 'M254 117L362 162',
        gold,
        4,
        'none',
        'stroke-dasharray="8 6"',
      ) +
      txt(232, 146, '1,5') +
      txt(308, 184, 3) +
      txt(146, 184, 6) +
      (altura ? txt(64, 96, altura) : ''),
  )
/** O mesmo triângulo de canto reto, no chão por um lado curto ou pelo lado comprido. */
const trianguloDoExemplo = (deitado, altura) =>
  svg(
    deitado
      ? trace('M50 165L158 21L350 165Z', 'var(--berry)', 4, '#dceefa') +
          trace('M158 21V165', pink, 4, 'none', dashed) +
          txt(200, 186, 15) +
          txt(88, 88, 9) +
          txt(272, 88, 12) +
          txt(180, 118, altura || '?')
      : trace('M116 165V39L284 165Z', 'var(--berry)', 4, '#dceefa') +
          txt(200, 186, 12) +
          txt(98, 108, 9) +
          txt(216, 92, 15),
  )
const paralelaDoExemplo = (lados, base) =>
  svg(
    trace('M200 12L70 168L330 168Z', 'var(--berry)', 4) +
      trace('M200 12L113 116L287 116Z', pink, 4, '#f7b8cf') +
      txt(200, 106, 'DE = 8') +
      txt(200, 187, 'BC = ' + base) +
      txt(200, 32, '') +
      txt(98, 118, 'D') +
      txt(302, 118, 'E') +
      txt(56, 174, 'B') +
      txt(344, 174, 'C') +
      (lados ? txt(140, 64, 4) + txt(78, 146, 2) : ''),
  )
/** Dois quadrados com a mesma razão dos lados: 3 e 5. */
const quadradosDoExemplo = () => {
  const s = 26,
    malha = (x, n, c) =>
      range(n * n)
        .map((k) => box(x + (k % n) * s, 160 - (Math.floor(k / n) + 1) * s, s - 2, s - 2, c))
        .join('')
  return svg(
    malha(70, 3, pink) +
      malha(200, 5, blue) +
      txt(109, 182, '3 × 3 = 9') +
      txt(265, 182, '5 × 5 = 25'),
  )
}
/** Só o cone, com o corte a `v` quartos da altura. */
const coneDoExemplo = (v) => {
  const k = 1 - v / 4,
    y = 160 - v * 34,
    oval = (w, at, c) =>
      '<ellipse cx="200" cy="' +
      at +
      '" rx="' +
      w +
      '" ry="' +
      w / 4 +
      '" fill="' +
      c +
      '" stroke="var(--berry)" stroke-width="3"/>'
  return svg(
    oval(110, 160, v ? 'none' : '#f7b8cf') +
      line(90, 160, 200, 24) +
      line(310, 160, 200, 24) +
      (v ? oval(110 * k, y, '#f7b8cf') : '') +
      line(200, y, 200 + 110 * k, y, blue, 4) +
      txt(200 + 40 * k, y - 5, v ? 6 : 8),
  )
}
const exemplos = [
  {
    como: 12,
    q: 'Um anagrama troca a ordem das letras. Quantos anagramas diferentes tem a palavra CASA?',
    r: '12',
    dados: { vis: { t: 'slots', names: ['1ª letra', '2ª letra', '3ª letra', '4ª letra'], max: 4 } },
    passos: [
      {
        fala: 'Faça de conta que os dois A são diferentes. Então são 4 × 3 × 2 × 1 = 24 ordens.',
        tela: { p0: 4, p1: 3, p2: 2, p3: 1 },
      },
      {
        fala: 'Troque só os dois A de lugar: a palavra é a mesma. Cada uma foi contada 2 vezes.',
        desenho: () =>
          panel(
            'Duas ordens, uma palavra só',
            flex(
              ['C', 'A', 'S', 'A']
                .map((x, k) => chip(x, ['white', '#dceefa', 'white', '#f7b8cf'][k]))
                .join(''),
            ) +
              flex(
                ['C', 'A', 'S', 'A']
                  .map((x, k) => chip(x, ['white', '#f7b8cf', 'white', '#dceefa'][k]))
                  .join(''),
              ),
          ),
      },
      {
        fala: 'Divida por 2: 24 ÷ 2 = 12. A palavra CASA tem 12 anagramas diferentes.',
        desenho: () => contasDoExemplo('Tire as repetidas', '4 × 3 × 2 × 1 = 24', '24 ÷ 2 = 12'),
      },
    ],
  },
  {
    como: 15,
    q: 'Use os algarismos 0, 1, 2, 3, 4 e 5, sem repetir. Quantos números pares de três algarismos dá para formar?',
    r: '52',
    dados: { vis: { t: 'slots', names: ['Centena', 'Dezena', 'Unidade'], max: 5 } },
    passos: [
      {
        fala: 'Comece pelo fim. Com 0 no fim, sobram 5 para a centena e 4 para a dezena: 5 × 4 = 20.',
        tela: { p0: 5, p1: 4, p2: 1 },
      },
      {
        fala: 'Com 2 ou 4 no fim, o 0 não pode ser a centena: sobram 4. São 4 × 4 × 2 = 32.',
        tela: { p0: 4, p1: 4, p2: 2 },
      },
      {
        fala: 'Some os dois casos: 20 + 32 = 52 números pares.',
        desenho: () =>
          contasDoExemplo(
            'Os dois casos',
            'Com 0 no fim: 20',
            'Com 2 ou 4 no fim: 32',
            '20 + 32 = 52',
          ),
      },
    ],
  },
  {
    como: 33,
    q: 'Entre 9 pessoas, quantos grupos de 3 dá para formar sem que A e B fiquem no mesmo grupo?',
    r: '77',
    dados: { vis: { t: 'slots', names: ['1ª pessoa', '2ª pessoa', '3ª pessoa'], max: 9 } },
    passos: [
      {
        fala: 'Em ordem, são 9 × 8 × 7 = 504. Cada grupo aparece 6 vezes: 504 ÷ 6 = 84 grupos.',
        tela: { p0: 9, p1: 8, p2: 7 },
      },
      {
        fala: 'Agora ponha A e B juntos. Falta só a terceira pessoa: são 7 grupos assim.',
        desenho: () =>
          panel(
            'Quem completa o grupo de A e B?',
            fichasDoExemplo(['A', 'B'], '#ffe69e') + fichasDoExemplo([...'CDEFGHI'], '#dceefa'),
          ),
      },
      {
        fala: 'Tire os grupos que não servem: 84 − 7 = 77 grupos.',
        desenho: () =>
          contasDoExemplo(
            'Todos menos os que não servem',
            'Todos: 84',
            'Com A e B juntos: 7',
            '84 − 7 = 77',
          ),
      },
    ],
  },
  {
    como: 49,
    q: 'Em uma turma de 30 alunos, 14 jogam xadrez, 17 jogam damas e 5 jogam os dois. Quantos não jogam nenhum?',
    r: '4',
    dados: { vis: { t: 'sets', a: 'xadrez', b: 'damas', na: 14, nb: 17, total: 30 } },
    passos: [
      {
        fala: 'Some os dois grupos: 14 + 17 = 31. Passou de 30, porque 5 alunos entraram duas vezes.',
        tela: { v: 0 },
      },
      {
        fala: 'Ponha os 5 no meio. Só xadrez são 14 − 5 = 9, e só damas são 17 − 5 = 12.',
        tela: { v: 5 },
      },
      {
        fala: 'Quem joga: 9 + 5 + 12 = 26. Não jogam nenhum: 30 − 26 = 4 alunos.',
        tela: { v: 5 },
        desenho: () => revisedTool() + big('30 − 26 = 4'),
      },
    ],
  },
  {
    como: 57,
    q: 'Você põe peças em 5 caixas, sem escolher a caixa. Quantas peças garantem que alguma caixa fica com pelo menos 4?',
    r: '16',
    dados: { vis: { t: 'bins', n: 16, boxes: 5, cap: 'Tente demorar o máximo', free: 1 } },
    passos: [
      {
        fala: 'Tente demorar o máximo: reparta por igual. Com 1 em cada caixa, já foram 5 peças.',
        tela: { bins: [1, 1, 1, 1, 1] },
      },
      {
        fala: 'Dá para chegar a 3 em cada caixa: 5 × 3 = 15 peças, e nenhuma caixa tem 4.',
        tela: { bins: [3, 3, 3, 3, 3] },
      },
      {
        fala: 'Não importa onde cai a próxima: alguma caixa fica com 4. São 15 + 1 = 16 peças.',
        tela: { bins: [3, 4, 3, 3, 3] },
      },
    ],
  },
  {
    como: 67,
    q: 'Um sólido tem 12 faces, e cada face tem 5 lados. Quantas arestas ele tem?',
    r: '30',
    passos: [
      {
        fala: 'Conte os lados de todas as faces: 12 × 5 = 60.',
        desenho: () => panel('Uma das 12 faces', svg(facesDoExemplo(false)) + big('12 × 5 = 60')),
      },
      {
        fala: 'Cada aresta é o encontro de duas faces. Então ela foi contada duas vezes.',
        desenho: () => panel('A linha rosa é lado das duas faces', svg(facesDoExemplo(true))),
      },
      {
        fala: 'Divida por 2: 60 ÷ 2 = 30. O sólido tem 30 arestas.',
        desenho: () =>
          panel(
            'A linha rosa é lado das duas faces',
            svg(facesDoExemplo(true)) + big('60 ÷ 2 = 30'),
          ),
      },
    ],
  },
  {
    como: 79,
    q: 'Dizem: “n² + n + 11 é sempre primo.” O n é inteiro e começa em 1. Qual é o menor n que mostra que a frase é falsa?',
    r: '10',
    dados: {
      vis: {
        t: 'test',
        cap: 'Teste um valor de n',
        l: 'n',
        min: 1,
        max: 12,
        start: 1,
        rows: [['{v} × {v} + {v} + 11', 'v*v+v+11']],
      },
    },
    passos: [
      {
        fala: 'Comece pelo 1: 1 × 1 + 1 + 11 = 13, que é primo. Um caso certo não prova a frase.',
        tela: { v: 1 },
      },
      {
        fala: 'Continue: 2, 3, 4… até o 9, todos dão primo. No 9 dá 101. Procure um que falhe.',
        tela: { v: 9 },
      },
      {
        fala: 'No 10 dá 121, e 121 = 11 × 11. Não é primo! O menor n que serve é 10.',
        tela: { v: 10 },
        desenho: () => revisedTool() + big('121 = 11 × 11'),
      },
    ],
  },
  {
    como: 102,
    q: 'Debinha diz: “Dedé mente.” Dedé diz: “Debinha e eu falamos a verdade.” Quem fala a verdade?',
    r: 'Debinha',
    passos: [
      {
        fala: 'Teste um caso: Dedé fala a verdade. Pela frase dele, Debinha também fala.',
        desenho: () =>
          panel('Primeiro teste', readout('Dedé', 'verdade') + readout('Debinha', 'verdade')),
      },
      {
        fala: 'Mas Debinha diz que Dedé mente. As duas frases brigam, então esse caso não serve.',
        desenho: () =>
          panel(
            'Primeiro teste',
            readout('Dedé', 'verdade') +
              readout('Debinha', 'verdade') +
              big('“Dedé mente” não combina'),
          ),
      },
      {
        fala: 'Então Dedé mente. É isso que Debinha disse: quem fala a verdade é Debinha.',
        desenho: () =>
          panel(
            'Segundo teste',
            readout('Dedé', 'mentira') + readout('Debinha', 'verdade') + big('Tudo combina'),
          ),
      },
    ],
  },
  {
    como: 120,
    q: 'Há 23 palitos. Você começa. Cada um tira 1, 2, 3 ou 4 por vez, e ganha quem tira o último. Quantos você tira primeiro para garantir a vitória?',
    r: '3',
    passos: [
      {
        fala: 'Pense no fim do jogo. Se você deixar 5, o outro tira de 1 a 4, e você pega o resto.',
        desenho: () => palitosDoExemplo('Deixe 5 para o outro', 1, 0),
      },
      {
        fala: 'Então deixe sempre grupos de 5. Em 23 palitos cabem 4 grupos: 4 × 5 = 20.',
        desenho: () => palitosDoExemplo('Grupos de 5 e a sobra', 4, 3),
      },
      {
        fala: 'Tire a sobra: 23 − 20 = 3. Comece com 3 e, depois, complete 5 com o que o outro tirar.',
        desenho: () => palitosDoExemplo('Você tirou 3. Ficaram 20', 4, 0),
      },
    ],
  },
  {
    como: 131,
    q: 'Há 4 camaleões vermelhos, 6 verdes e 9 azuis. Dois de cores diferentes viram da terceira cor. Dá para todos ficarem da mesma cor?',
    r: 'Sim',
    passos: [
      {
        fala: 'Para acabar com verdes e azuis, eles precisam ser iguais. A diferença é 9 − 6 = 3.',
        desenho: () => camaleoesDoExemplo('No começo', 4, 6, 9),
      },
      {
        fala: 'Um vermelho encontra um azul, e os dois viram verdes. A diferença muda 3: ficam 8 e 8.',
        desenho: () => camaleoesDoExemplo('Depois de 1 encontro', 3, 8, 8),
      },
      {
        fala: 'Agora cada verde encontra um azul, e os dois viram vermelhos. Sim, os 19 ficam iguais.',
        desenho: () => camaleoesDoExemplo('Depois de mais 8 encontros', 19, 0, 0),
      },
    ],
  },
  {
    como: 137,
    q: 'Qual é o resto de 2²⁰ na divisão por 7? Descubra os restos um a um.',
    r: '4',
    dados: {
      vis: {
        t: 'seq',
        vals: [2, 4, 1, 2, 4, 1],
        names: ['2¹', '2²', '2³', '2⁴', '2⁵', '2⁶'],
        cap: 'Resto de cada potência por 7',
      },
    },
    passos: [
      {
        fala: '2 dividido por 7 deixa resto 2. O 4 deixa resto 4. O 8 deixa resto 1.',
        tela: { v: 3 },
      },
      { fala: 'Depois do 1, tudo se repete: 2, 4, 1. A volta tem 3 potências.', tela: { v: 6 } },
      {
        fala: '20 = 3 × 6 + 2: são 6 voltas e mais 2 potências. O segundo resto da volta é 4.',
        tela: { v: 6 },
        desenho: () => revisedTool() + big('20 = 3 × 6 + 2'),
      },
    ],
  },
  {
    como: 156,
    q: 'De 1 a 100, quantos números deixam resto 2 na divisão por 4 e também na divisão por 5?',
    r: '5',
    dados: { vis: { t: 'seq', vals: [2, 22, 42, 62, 82], cap: 'Números que servem' } },
    passos: [
      { fala: 'O 2 já serve: não dá para tirar 4 nem 5 dele, e sobram 2.', tela: { v: 1 } },
      {
        fala: 'Para os dois restos se repetirem, some 20, que divide por 4 e por 5. O próximo é 22.',
        tela: { v: 2 },
      },
      {
        fala: 'Continue de 20 em 20: 2, 22, 42, 62 e 82. O próximo passa de 100. São 5 números.',
        tela: { v: 5 },
      },
    ],
  },
  {
    como: 164,
    q: 'Um tanque está com 1/4 da capacidade. Entram mais 90 litros, e ele fica com 5/8. Quantos litros cabem no tanque cheio?',
    r: '240',
    passos: [
      {
        fala: 'Divida o tanque em 8 partes iguais. 1/4 do tanque são 2 dessas partes.',
        desenho: () => partesDoExemplo('Antes de entrar água', 8, 2),
      },
      {
        fala: 'No fim são 5 partes. Entraram 5 − 2 = 3 partes, que valem 90 litros.',
        desenho: () => partesDoExemplo('Depois de entrar água', 8, 5),
      },
      {
        fala: 'Cada parte tem 90 ÷ 3 = 30 litros. No tanque cheio cabem 8 × 30 = 240 litros.',
        desenho: () => partesDoExemplo('Cada parte tem 30 litros', 8, 8, '30'),
      },
    ],
  },
  {
    como: 171,
    q: 'Uma torneira enche o tanque em 4 horas. Outra enche em 12 horas. Com as duas abertas, em quantas horas ele enche?',
    r: '3',
    passos: [
      {
        fala: 'Divida o tanque em 12 partes. Em 1 hora, a primeira enche 12 ÷ 4 = 3 partes.',
        desenho: () => partesDoExemplo('A primeira, em 1 hora', 12, 3),
      },
      {
        fala: 'A outra enche 1 parte por hora. Juntas, são 3 + 1 = 4 partes por hora.',
        desenho: () => partesDoExemplo('As duas, em 1 hora', 12, 4),
      },
      {
        fala: 'De 4 em 4 partes até 12: 12 ÷ 4 = 3. O tanque enche em 3 horas.',
        desenho: () => partesDoExemplo('As duas, em 3 horas', 12, 12),
      },
    ],
  },
  {
    como: 193,
    q: 'Sem calculadora: √(49 + 25) fica entre quais números?',
    r: 'entre 8 e 9',
    dados: {
      vis: {
        t: 'test',
        cap: 'A soma dentro da raiz é 74',
        l: 'Número',
        min: 1,
        max: 12,
        start: 1,
        rows: [['{v} × {v}', 'v*v']],
      },
    },
    passos: [
      {
        fala: 'Primeiro some o que está dentro da raiz: 49 + 25 = 74. O 7 × 7 = 49 ainda está longe.',
        tela: { v: 7 },
      },
      { fala: 'Suba 1: 8 × 8 = 64. Ainda não chegou a 74.', tela: { v: 8 } },
      {
        fala: 'Suba mais 1: 9 × 9 = 81 já passou. Então a raiz fica entre 8 e 9.',
        tela: { v: 9 },
      },
    ],
  },
  {
    como: 202,
    q: 'As raízes de x² − 9x + 20 são os valores de x que fazem a conta dar 0. São duas. Qual é a maior?',
    r: '5',
    dados: {
      vis: {
        t: 'test',
        cap: 'Procure o x que faz a conta dar 0',
        l: 'x',
        max: 10,
        start: 0,
        rows: [['{v}² − 9 × {v} + 20', 'v*v-9*v+20', 0]],
      },
    },
    passos: [
      { fala: 'Teste o 3: 9 − 27 + 20 = 2. Ainda não deu 0, mas está perto.', tela: { v: 3 } },
      { fala: 'Teste o 4: 16 − 36 + 20 = 0. O 4 é uma raiz. Falta a outra.', tela: { v: 4 } },
      { fala: 'Teste o 5: 25 − 45 + 20 = 0. As raízes são 4 e 5. A maior é 5.', tela: { v: 5 } },
    ],
  },
  {
    como: 205,
    q: 'Quatro pessoas pintam 120 metros de muro em 3 dias. No mesmo ritmo, em quantos dias 6 pessoas pintam 360 metros?',
    r: '6',
    passos: [
      {
        fala: 'Descubra 1 dia: as 4 pessoas pintam 120 ÷ 3 = 40 metros por dia.',
        desenho: () => ritmoDoExemplo(['4 pessoas', '3 dias', 120], ['4 pessoas', '1 dia', 40]),
      },
      {
        fala: 'Cada pessoa pinta 40 ÷ 4 = 10 metros por dia. As 6 pintam 6 × 10 = 60.',
        desenho: () =>
          ritmoDoExemplo(
            ['4 pessoas', '1 dia', 40],
            ['1 pessoa', '1 dia', 10],
            ['6 pessoas', '1 dia', 60],
          ),
      },
      {
        fala: 'Para chegar a 360 metros, são 360 ÷ 60 = 6 dias.',
        desenho: () => ritmoDoExemplo(['6 pessoas', '1 dia', 60], ['6 pessoas', '6 dias', 360]),
      },
    ],
  },
  {
    como: 219,
    q: 'Um preço subiu 10% e, depois, mais 30%. De quantos por cento foi o aumento no total?',
    r: '43',
    passos: [
      {
        fala: 'Comece com um preço de R$ 100. Subiu 10%: agora são 100 + 10 = 110 reais.',
        desenho: () => precosDoExemplo('O preço', ['No começo', 100], ['Depois dos 10%', 110]),
      },
      {
        fala: 'Os 30% são do preço novo. 10% de 110 são 11, então 30% são 3 × 11 = 33 reais.',
        desenho: () => precosDoExemplo('O preço', ['Depois dos 10%', 110], ['30% de 110', 33]),
      },
      {
        fala: 'O preço foi a 110 + 33 = 143. De 100 para 143, o aumento foi de 43%, e não de 40%.',
        desenho: () => precosDoExemplo('O preço', ['No começo', 100], ['No fim', 143]),
      },
    ],
  },
  {
    como: 224,
    q: 'Um lado de um quadrado vai do ponto (0, 1) até o ponto (2, 4). Qual é a área do quadrado?',
    r: '13',
    passos: [
      {
        fala: 'De um ponto ao outro, você anda 2 para a direita e 3 para cima.',
        desenho: () => panel('O lado do quadrado', quadradoDoExemplo(false)),
      },
      {
        fala: 'É um triângulo com ângulo reto. O lado vezes ele mesmo dá 2 × 2 + 3 × 3 = 13.',
        desenho: () =>
          panel('O lado do quadrado', quadradoDoExemplo(false) + big('2 × 2 + 3 × 3 = 13')),
      },
      {
        fala: 'A área é o lado vezes ele mesmo. Então nem precisa da raiz: a área é 13.',
        desenho: () => panel('O quadrado inteiro', quadradoDoExemplo(true) + big('Área: 13')),
      },
    ],
  },
  {
    como: 242,
    q: 'Uma pessoa de 1,5 m está a 6 m de um poste. A lâmpada do poste faz a sombra dela medir 3 m. Qual é a altura do poste, em metros?',
    r: '4,5',
    passos: [
      {
        fala: 'A pessoa e a sombra formam um triângulo pequeno: 1,5 de altura e 3 de base.',
        desenho: () => panel('O triângulo pequeno', posteDoExemplo(false)),
      },
      {
        fala: 'O poste forma outro, de mesma forma. A base vai até a ponta da sombra: 6 + 3 = 9.',
        desenho: () => panel('O triângulo grande', posteDoExemplo(true)),
      },
      {
        fala: 'A base ficou 9 ÷ 3 = 3 vezes maior. A altura também: 3 × 1,5 = 4,5 metros.',
        desenho: () =>
          panel('O triângulo grande', posteDoExemplo(true, '4,5') + big('3 × 1,5 = 4,5')),
      },
    ],
  },
  {
    como: 254,
    q: 'Um triângulo retângulo tem catetos de 9 e 12 e hipotenusa de 15. Qual é a altura dele quando a hipotenusa fica no chão?',
    r: '7,2',
    passos: [
      {
        fala: 'Ache a área com um cateto no chão: 9 × 12 ÷ 2 = 54.',
        desenho: () => panel('O cateto de 12 no chão', trianguloDoExemplo(false) + big('Área: 54')),
      },
      {
        fala: 'Vire o triângulo: a área continua 54. Então 15 vezes a altura dá o dobro, 108.',
        desenho: () => panel('A hipotenusa no chão', trianguloDoExemplo(true) + big('Área: 54')),
      },
      {
        fala: 'Divida pela base: 108 ÷ 15 = 7,2. Essa é a altura.',
        desenho: () =>
          panel('A hipotenusa no chão', trianguloDoExemplo(true, '7,2') + big('108 ÷ 15 = 7,2')),
      },
    ],
  },
  {
    como: 259,
    q: 'No triângulo ABC, DE é paralelo a BC, com D em AB e E em AC. AD mede 4, DB mede 2 e DE mede 8. Quanto mede BC?',
    r: '12',
    passos: [
      {
        fala: 'DE é paralelo a BC, então os ângulos são iguais. ADE e ABC têm a mesma forma.',
        desenho: () => panel('Um triângulo dentro do outro', paralelaDoExemplo(false, '?')),
      },
      {
        fala: 'Compare os lados inteiros. AB mede 4 + 2 = 6, e AD mede 4: 6 ÷ 4 = 1,5.',
        desenho: () =>
          panel('Um triângulo dentro do outro', paralelaDoExemplo(true, '?') + big('6 ÷ 4 = 1,5')),
      },
      {
        fala: 'Tudo fica 1,5 vez maior. BC mede 8 × 1,5 = 12.',
        desenho: () =>
          panel('Um triângulo dentro do outro', paralelaDoExemplo(true, 12) + big('8 × 1,5 = 12')),
      },
    ],
  },
  {
    como: 265,
    q: 'Dois triângulos têm a mesma forma. As áreas são 18 cm² e 50 cm². Um lado do menor mede 6 cm. Quanto mede o mesmo lado no maior, em cm?',
    r: '10',
    passos: [
      {
        fala: 'Divida as duas áreas por 2. A razão entre elas é de 9 para 25.',
        desenho: () =>
          contasDoExemplo('Simplifique a razão das áreas', '18 ÷ 2 = 9', '50 ÷ 2 = 25'),
      },
      {
        fala: 'A área cresce com o quadrado do lado: 9 = 3 × 3 e 25 = 5 × 5. Nos lados, é 3 para 5.',
        desenho: () => panel('Os lados: 3 para 5', quadradosDoExemplo()),
      },
      {
        fala: 'O lado de 6 cm são 3 partes de 2 cm. No maior são 5 partes: 5 × 2 = 10 centímetros.',
        desenho: () =>
          panel(
            'Cada parte vale 2 cm',
            readout('No menor', '6 cm') +
              fichasDoExemplo([2, 2, 2], '#f7b8cf') +
              readout('No maior', '10 cm') +
              fichasDoExemplo([2, 2, 2, 2, 2], '#dceefa'),
          ),
      },
    ],
  },
  {
    como: 267,
    q: 'Um cone tem raio de 8 cm na base. Um corte paralelo à base fica a 1/4 da altura, contando da base. A área do corte é quantas vezes π, em cm²?',
    r: '36',
    passos: [
      {
        fala: 'Na base, o raio é 8. Na ponta, é 0. Ele diminui sempre no mesmo ritmo.',
        desenho: () => panel('O raio na base', coneDoExemplo(0)),
      },
      {
        fala: 'O corte subiu 1/4 da altura, e o raio perdeu 1/4 do tamanho: 8 − 2 = 6 centímetros.',
        desenho: () => panel('O corte a 1/4 da altura', coneDoExemplo(1)),
      },
      {
        fala: 'A área do círculo é raio vezes raio vezes π. Como 6 × 6 = 36, a área é 36 vezes π.',
        desenho: () => panel('O corte a 1/4 da altura', coneDoExemplo(1) + big('6 × 6 = 36')),
      },
    ],
  },
  {
    como: 272,
    q: 'Uma construção tem 4 lugares, em 2 filas de 2. De frente, as alturas são 3 e 1. De lado, são 3 e 2. Qual é o maior número de cubos?',
    r: '7',
    dados: { vis: { t: 'views', front: [3, 1], side: [3, 2], top: 3 } },
    passos: [
      {
        fala: 'Cada lugar aparece nas duas vistas. No primeiro, as duas dizem 3: cabem 3 cubos.',
        tela: { h: [3, 0, 0, 0] },
      },
      {
        fala: 'Ao lado, a frente diz 1: só cabe 1. Atrás do primeiro, o lado diz 2: cabem 2.',
        tela: { h: [3, 1, 2, 0] },
      },
      {
        fala: 'No último, uma vista diz 1 e a outra diz 2. Vale a menor: 3 + 1 + 2 + 1 = 7 cubos.',
        tela: { h: [3, 1, 2, 1] },
      },
    ],
  },
]
