// O “Ver exemplo” dos 25 jogos, na ordem do mapa. Quem mostra é o `comum.js`.
// `como` é o caso que empresta o desenho. Os desenhos daqui usam as peças do `desenhos.js`.
const exemplos = (() => {
  const setas = (ida, volta) => {
    // Três quadros em fila: a conta de ida vai por cima e a de volta, por baixo.
    const X = [60, 220, 380]
    return svg(
      440,
      190,
      rep(3, (j) => rect(X[j] - 42, 62, 84, 62, volta[j] ? mint : 'white', 8)) +
        rep(3, (j) => tx(X[j], 103, volta[j] || ida[j], 28)) +
        ['× 3', '− 4'].map((t, j) => tx((X[j] + X[j + 1]) / 2, 34, t + ' →', 20)).join('') +
        ['÷ 3', '+ 4']
          .map((t, j) => (volta[j] ? tx((X[j] + X[j + 1]) / 2, 168, '← ' + t, 20, '#8f4600') : ''))
          .join(''),
    )
  }
  const lanches = (texto) =>
    svg(
      440,
      224,
      tx(270, 22, 'Recheio', 17) +
        rep(5, (x) => tx(140 + x * 64, 48, x + 1, 18)) +
        ['Redondo', 'Longo', 'Quadrado']
          .map(
            (nome, y) =>
              tx(54, 90 + y * 54, nome, 17) +
              rep(5, (x) => {
                const t = texto(x, y)
                return (
                  rect(110 + x * 64, 60 + y * 54, 60, 50, t === '×' ? '#ffd3ca' : '#e8f0ff', 6) +
                  tx(140 + x * 64, 93 + y * 54, t, 22)
                )
              }),
          )
          .join(''),
    )
  const ingressos = (quantos, sobra = '') =>
    barra('Dinheiro de Dedé: R$ 30,00', 30, [
      ...range(quantos).map((j) => [6.5, j + 1 + 'º', j % 2 ? gold : mint]),
      [30 - 6.5 * quantos, sobra, 'white'],
    ])
  // Ruas entre dois lugares, uma ao lado da outra.
  const ruas = (x1, y1, x2, y2, quantas, cor) =>
    rep(quantas, (j) => {
      const tam = Math.hypot(x2 - x1, y2 - y1),
        desvio = (j - (quantas - 1) / 2) * 44,
        mx = (x1 + x2) / 2 - ((y2 - y1) / tam) * desvio,
        my = (y1 + y2) / 2 + ((x2 - x1) / tam) * desvio
      return (
        '<path d="M' +
        [x1, y1] +
        'Q' +
        [mx, my] +
        ' ' +
        [x2, y2] +
        '" stroke="' +
        cor +
        '" stroke-width="7"/>'
      )
    })
  const cidade = (ponte, praca) =>
    svg(
      440,
      300,
      ruas(50, 150, 220, 60, 3, ponte) +
        ruas(220, 60, 390, 150, 2, ponte) +
        ruas(50, 150, 220, 230, 1, praca) +
        ruas(220, 230, 390, 150, 4, praca) +
        [
          ['casa', 'Casa', 50, 150],
          ['bandeira', 'Ponte', 220, 60],
          ['praca', 'Praça', 220, 230],
          ['escola', 'Escola', 390, 150],
        ]
          .map(lugar)
          .join(''),
    )
  // Em cada cruzamento, quantos caminhos chegam ali.
  const chegadas = (mostra, acesos) => {
    const X = (u) => 40 + u * 90,
      Y = (t) => 206 - t * 82,
      conta = [
        [1, 1, 1, 1, 1],
        [1, 2, 3, 4, 5],
        [1, 3, 6, 10, 15],
      ]
    return svg(
      440,
      246,
      rep(5, (u) => path('M' + X(u) + ' ' + Y(0) + 'V' + Y(2))) +
        rep(3, (t) => path('M' + X(0) + ' ' + Y(t) + 'H' + X(4))) +
        estrelinha(X(4), Y(2), 27, gold) +
        rep(3, (t) =>
          rep(5, (u) =>
            mostra(u, t)
              ? pt(X(u), Y(t), 18, acesos(u, t) ? gold : 'white') +
                tx(X(u), Y(t) + 7, conta[t][u], 19)
              : '',
          ),
        ),
    )
  }
  const finais = range(2).flatMap((a) =>
    range(3).flatMap((b) => range(2).map((c) => '' + a + b + c)),
  )
  const trajeto = (pelaPraca, direto) => {
    const rua = (d, cor) => '<path d="' + d + '" stroke="' + cor + '" stroke-width="9"/>'
    return svg(
      440,
      266,
      rua('M60 190L220 60L380 190', pelaPraca) +
        rua('M60 190H380', direto) +
        tx(106, 112, '350 m', 18) +
        tx(336, 112, '400 m', 18) +
        tx(220, 178, '600 m', 18) +
        [
          ['escola', 'Escola', 60, 190],
          ['praca', 'Praça', 220, 60],
          ['bandeira', 'Clube', 380, 190],
        ]
          .map(lugar)
          .join(''),
    )
  }
  const cinza = '#c5cfdf',
    azul = '#1b63ee',
    laranja = '#f08a00'
  const tabuleiro = (passos) => {
    const mapa = {
      w: 4,
      h: 3,
      casas: true,
      nomes: true,
      inicio: [0, 0],
      rosa: [2, 3],
      alvo: [4, 1],
    }
    return malha(mapa, [trilhaDe(passos, mapa)])
  }
  const roda = (acesa, arcos) => {
    const lugares = [
      [150, 40],
      [250, 140],
      [150, 240],
      [50, 140],
    ]
    return svg(
      300,
      280,
      pt(150, 140, 100, 'white') +
        path('M150 40V240M50 140H250') +
        // Cada toque anda um quarto de volta no sentido do relógio.
        rep(arcos, (j) => {
          const [x1, y1] = lugares[j % 4],
            [x2, y2] = lugares[(j + 1) % 4]
          return (
            '<path d="M' +
            [x1, y1] +
            'A100 100 0 0 1 ' +
            [x2, y2] +
            '" stroke="' +
            laranja +
            '" stroke-width="9"/>'
          )
        }) +
        lugares
          .map(([x, y], j) => rect(x - 24, y - 22, 48, 44, j === acesa ? blue : 'white', 9))
          .join(''),
    )
  }
  const tapetes = (numeros, medida = '') => {
    const T = 90,
      casas = [
        [0, 0],
        [1, 0],
        [2, 0],
        [1, 1],
      ]
    // O meio de cada lado que fica por fora, na ordem da volta.
    const lados = [
      [0.5, 0],
      [1.5, 0],
      [2.5, 0],
      [3, 0.5],
      [2.5, 1],
      [2, 1.5],
      [1.5, 2],
      [1, 1.5],
      [0.5, 1],
      [0, 0.5],
    ]
    return svg(
      3 * T + 60,
      2 * T + 60,
      casas.map(([x, y]) => rect(30 + x * T, 30 + y * T, T, T, '#d9e6ff', 0)).join('') +
        (medida
          ? casas.map(([x, y]) => tx(30 + (x + 0.5) * T, 38 + (y + 0.5) * T, medida)).join('')
          : '') +
        lados
          .slice(0, numeros)
          .map(
            ([x, y], j) =>
              pt(30 + x * T, 30 + y * T, 16, gold) + tx(30 + x * T, 36 + y * T, j + 1, 17),
          )
          .join(''),
    )
  }
  // A folha começa dobrada no canto de cima, abre para o lado e depois para baixo.
  const folha = (abertas) => {
    const W = 170,
      H = 110,
      furos = [
        [40, 34],
        [118, 30],
        [82, 78],
      ],
      partes = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].slice(0, [1, 2, 4][abertas])
    return svg(
      2 * W + 40,
      2 * H + 40,
      '<rect x="20" y="20" width="' +
        2 * W +
        '" height="' +
        2 * H +
        '" fill="none" stroke-dasharray="5 6" stroke="#8ea5cb"/>' +
        partes.map(([x, y]) => rect(20 + x * W, 20 + y * H, W, H, '#fff3cf', 0)).join('') +
        partes
          .flatMap(([x, y]) =>
            furos.map(([u, t]) =>
              pt(
                20 + (x ? 2 * W - u : u),
                20 + (y ? 2 * H - t : t),
                9,
                x + y === 0 ? '#172541' : azul,
              ),
            ),
          )
          .join(''),
    )
  }
  const painel = (partes) => {
    const X = [70, 300, 400],
      Y = [40, 170, 236]
    return svg(
      440,
      250,
      [
        ['20', 185, 28],
        ['3', 350, 28],
        ['10', 44, 112],
        ['4', 44, 210],
      ]
        .map(([t, x, y]) => tx(x, y, t, 20))
        .join('') +
        rep(2, (y) =>
          rep(2, (x) => {
            const j = y * 2 + x
            return (
              rect(
                X[x],
                Y[y],
                X[x + 1] - X[x],
                Y[y + 1] - Y[y],
                [mint, gold, '#9cc4ff', red][j],
                0,
              ) + tx((X[x] + X[x + 1]) / 2, (Y[y] + Y[y + 1]) / 2 + 7, partes[j], 21)
            )
          }),
        ),
    )
  }
  const saltos = (ate, ultimo = '') =>
    cards(
      range(ate)
        .map((j) => num(j + 1 + 'ª: ' + (5 + 6 * j), j === 7))
        .join('') + ultimo,
    )
  const turmas = (meninas, meninos) =>
    tabela(
      'Alunos das duas turmas',
      ['', 'Meninas', 'Meninos', 'Total'],
      [
        ['Turma A', '9', '14', ''],
        ['Turma B', meninas, meninos, '25'],
        ['Total', '21', '', ''],
      ],
    )
  const compras = (linhas) =>
    tabela(
      'Compras de Debinha',
      ['', 'Preço', 'Quantos', 'Dá'],
      [
        ['Caderno', '9', '2', linhas[0]],
        ['Caneta', '3', '3', linhas[1]],
        ['Borracha', '2', '1', linhas[2]],
      ],
    )
  // O pote com o que sobrou e, embaixo, o que já saiu, na ordem.
  const balas = (limao, uva) => {
    const bala = (x, y, cor, t = '') => pt(x, y, 19, cor) + (t ? tx(x, y + 7, t, 18) : ''),
      dentro = [...Array(6 - limao).fill('#c4de47'), ...Array(4 - uva).fill('#b58ae0')],
      fora = [...Array(limao).fill('#c4de47'), ...Array(uva).fill('#b58ae0')]
    return svg(
      440,
      226,
      rect(96, 14, 248, 112, '#eef4ff', 16) +
        dentro
          .map((cor, j) => bala(128 + (j % 5) * 46, 46 + Math.floor(j / 5) * 48, cor))
          .join('') +
        tx(220, 156, fora.length ? 'Já saíram' : 'Nenhuma saiu ainda', 17) +
        fora
          .map((cor, j) => bala(220 + (j - (fora.length - 1) / 2) * 50, 194, cor, j + 1))
          .join(''),
    )
  }
  const cofre = (acima, abaixo) =>
    cap('Começa com 4') +
    cards(acima.map((t) => num(t, t !== '?')).join('')) +
    cap('Começa com 3') +
    cards(abaixo.map((t) => num(t, t !== '?')).join(''))
  const mes = (domingos) =>
    svg(
      7 * 60 + 6,
      6 * 42 + 6,
      ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
        .map((t, j) => tx(33 + j * 60, 28, t, 17))
        .join('') +
        rep(30, (j) => {
          const casa = j + 4,
            x = 3 + (casa % 7) * 60,
            y = 42 + Math.floor(casa / 7) * 42
          return (
            rect(x, y, 60, 42, domingos.includes(j + 1) ? gold : 'white', 0) +
            tx(x + 30, y + 28, j + 1, 18)
          )
        }),
    )
  const quilos = (vai, resultado) => {
    const X = [150, 180, 210, 250],
      linha = (texto, y, cor) =>
        [...texto].map((t, j) => (t === ' ' ? '' : tx(X[j], y, t, 34, cor))).join('')
    return svg(
      400,
      220,
      rect(60, 6, 280, 208, 'white', 14) +
        (vai ? tx(150, 38, '1', 20, '#b3231f') : '') +
        linha('1,75', 78) +
        linha('2,50', 126) +
        tx(100, 126, '+', 34) +
        path('M84 142H284') +
        linha(resultado, 188, '#8f4600'),
    )
  }
  const pecas = (textos, usadas, total = '') =>
    svg(
      440,
      130,
      (total ? tx(220, 24, total, 21) : '') +
        textos
          .map(
            (t, j) =>
              rect(20 + j * 134, 40, 132, 66, j < usadas ? '#ffc4b8' : mint, 4) +
              tx(86 + j * 134, 81, t, 21),
          )
          .join(''),
    )
  const vezes = (n, t) => Array(n).fill(t)
  return [
    {
      como: 6,
      q: '1 melão equilibra 2 abacaxis. Cada abacaxi equilibra 4 peras. Quantas peras equilibram 1 melão e 1 abacaxi juntos?',
      r: '12',
      passos: [
        {
          fala: 'Comece pelo melão. Ele pesa o mesmo que 2 abacaxis.',
          desenho: () => balanca(['melao'], vezes(2, 'abacaxi')),
        },
        {
          fala: 'Com o outro abacaxi, são 2 + 1 = 3 abacaxis.',
          desenho: () => balanca(['melao', 'abacaxi'], vezes(3, 'abacaxi')),
        },
        {
          fala: 'Troque cada abacaxi por 4 peras: 3 × 4 = 12 peras.',
          desenho: () => balanca(['melao', 'abacaxi'], vezes(12, 'pera')),
        },
      ],
    },
    {
      como: 14,
      q: 'A balança está equilibrada. De um lado há 3 sacos iguais e um peso de 100 gramas. Do outro, 1 saco igual e um peso de 500 gramas. Quantos gramas pesa um saco?',
      r: '200',
      passos: [
        {
          fala: 'Os dois lados pesam igual. Se você tirar o mesmo de cada lado, continuam iguais.',
          desenho: () => balanca([...vezes(3, 'saco'), 'peso:100'], ['saco', 'peso:500']),
        },
        {
          fala: 'Tire 1 saco e 100 gramas de cada lado: 500 − 100 = 400. Dois sacos pesam 400 gramas.',
          desenho: () => balanca(vezes(2, 'saco'), ['peso:400']),
        },
        {
          fala: 'Reparta os 400 gramas entre os 2 sacos: 400 ÷ 2 = 200 gramas.',
          desenho: () => balanca(['saco'], ['peso:200']) + tag('400 ÷ 2 = 200'),
        },
      ],
    },
    {
      como: 300,
      q: 'Pensei em um número. Multipliquei por 3 e tirei 4. Deu 20. Em que número pensei?',
      r: '8',
      passos: [
        {
          fala: 'O caminho foi: vezes 3 e depois menos 4. Você só conhece o fim, que é 20.',
          desenho: () => setas(['?', '?', '20'], []),
        },
        {
          fala: 'Volte pelo caminho e desfaça a última conta. Para desfazer o menos 4, some: 20 + 4 = 24.',
          desenho: () => setas(['?', '', '20'], ['', '24', '20']),
        },
        {
          fala: 'Para desfazer o vezes 3, divida: 24 ÷ 3 = 8. O número é 8.',
          desenho: () => setas(['', '', ''], ['8', '24', '20']),
        },
      ],
    },
    {
      como: 351,
      q: 'Cada lanche leva 1 pão e 1 recheio. São 3 pães e 5 recheios. O pão redondo não pode usar os recheios 4 e 5. Quantos lanches diferentes dá para fazer?',
      r: '13',
      passos: [
        {
          fala: 'Olhe a tabela. Cada quadradinho é um lanche: 3 × 5 = 15.',
          desenho: () => lanches(() => ''),
        },
        {
          fala: 'Marque os lanches que não podem: o redondo com o recheio 4 e com o 5. São 2.',
          desenho: () => lanches((x, y) => (y === 0 && x > 2 ? '×' : '')),
        },
        {
          fala: 'Tire os que não podem: 15 − 2 = 13 lanches.',
          desenho: () => lanches((x, y) => (y ? 4 + (y - 1) * 5 + x : x > 2 ? '×' : x + 1)),
        },
      ],
    },
    {
      como: 376,
      q: 'Dedé tem R$ 30,00. Cada ingresso do cinema custa R$ 6,50. Quantos ingressos ele pode comprar?',
      r: '4',
      passos: [
        {
          fala: 'Junte de dois em dois: 6,50 + 6,50 = 13,00. Dois ingressos custam R$ 13,00.',
          desenho: () => ingressos(2),
        },
        {
          fala: 'Mais dois ingressos: 13,00 + 13,00 = 26,00. Já são quatro.',
          desenho: () => ingressos(4),
        },
        {
          fala: 'Sobram 30 − 26 = 4 reais. Não paga mais um. Ele compra 4 ingressos.',
          desenho: () => ingressos(4, 'R$ 4,00'),
        },
      ],
    },
    {
      como: 38,
      q: 'De casa à escola dá para ir pela ponte ou pela praça. Pela ponte são 3 ruas até ela e 2 depois. Pela praça, 1 rua até ela e 4 depois. Quantos caminhos há ao todo?',
      r: '10',
      passos: [
        {
          fala: 'Conte só pela ponte. Cada uma das 3 ruas combina com 2 depois dela: 3 × 2 = 6.',
          desenho: () => cidade(azul, cinza),
        },
        {
          fala: 'Agora conte só pela praça. A rua do começo combina com 4 depois dela: 1 × 4 = 4.',
          desenho: () => cidade(cinza, laranja),
        },
        {
          fala: 'Você vai por um lado ou pelo outro. Por isso, some: 6 + 4 = 10 caminhos.',
          desenho: () => cidade(azul, laranja),
        },
      ],
    },
    {
      como: 354,
      q: 'O robô vai até a estrela só para a direita e para cima. São 4 passos para a direita e 2 para cima. Quantos caminhos diferentes existem?',
      r: '15',
      passos: [
        {
          fala: 'Escreva quantos caminhos chegam a cada ponto. Nas ruas da beirada só há 1 jeito.',
          desenho: () =>
            chegadas(
              (u, t) => !u || !t,
              () => false,
            ),
        },
        {
          fala: 'Em cada ponto, some o número da esquerda com o de baixo: 1 + 1 = 2 e 2 + 1 = 3.',
          desenho: () =>
            chegadas(
              (u, t) => !u || !t || (t === 1 && u < 3),
              (u, t) => t === 1 && (u === 1 || u === 2),
            ),
        },
        {
          fala: 'Siga assim até o fim. Na estrela chegam 10 + 5 = 15 caminhos.',
          desenho: () =>
            chegadas(
              () => true,
              (u, t) => (u === 3 && t === 2) || (u === 4 && t > 0),
            ),
        },
      ],
    },
    {
      como: 61,
      q: 'O labirinto tem 3 divisões. A 1ª tem 2 passagens. Cada uma leva a outra com 3 passagens, e cada uma dessas, a outra com 2. Quantos finais diferentes existem?',
      r: '12',
      passos: [
        {
          fala: 'Na 1ª divisão há 2 passagens. O robô escolhe uma.',
          desenho: () => arvore([2, 3, 2], [0], []),
        },
        {
          fala: 'Cada uma das 2 se abre em 3. Depois da 2ª divisão são 2 × 3 = 6 passagens.',
          desenho: () => arvore([2, 3, 2], [0, 1], []),
        },
        {
          fala: 'Cada uma das 6 se abre em 2: 6 × 2 = 12 finais.',
          desenho: () => arvore([2, 3, 2], [0, 1, 0], finais),
        },
      ],
    },
    {
      como: 71,
      q: 'Da escola à praça são 350 metros. Da praça ao clube, 400. Da escola direto ao clube, 600. Quantos metros a mais anda quem passa pela praça?',
      r: '150',
      passos: [
        {
          fala: 'Quem passa pela praça anda dois pedaços: 350 + 400 = 750 metros.',
          desenho: () => trajeto(azul, cinza),
        },
        {
          fala: 'Quem vai direto anda 600 metros.',
          desenho: () => trajeto(cinza, laranja),
        },
        {
          fala: 'Compare os dois caminhos: 750 − 600 = 150 metros a mais.',
          desenho: () => trajeto(azul, laranja) + tag('750 − 600 = 150'),
        },
      ],
    },
    {
      como: 46,
      q: 'O robô vai da casa A1 até a estrela, na E2. Antes, ele passa pelo ponto rosa, na C4. Ele não anda na diagonal. Quantos passos ele dá, no mínimo?',
      r: '9',
      passos: [
        {
          fala: 'Faça uma parte de cada vez. De A1 a C4 são 2 para a direita e 3 para cima: 2 + 3 = 5.',
          desenho: () => tabuleiro([0, 0, 1, 1, 1]),
        },
        {
          fala: 'De C4 a E2 são 2 para a direita e 2 para baixo: 2 + 2 = 4.',
          desenho: () => tabuleiro([0, 0, 1, 1, 1, 0, 0, 2, 2]),
        },
        {
          fala: 'Junte as duas partes: 5 + 4 = 9 passos.',
          desenho: () => tabuleiro([0, 0, 1, 1, 1, 0, 0, 2, 2]) + tag('5 + 4 = 9 passos'),
        },
      ],
    },
    {
      como: 307,
      q: 'A fila tem 11 crianças. Debinha é a 8ª da esquerda para a direita. Dedé é o 7º da direita para a esquerda. Quantas crianças há entre eles?',
      r: '2',
      passos: [
        {
          fala: 'Conte 8 lugares a partir da esquerda. Ali está Debinha.',
          desenho: () => filaDeCriancas(11, { 8: 'Debinha' }, []),
        },
        {
          fala: 'Agora comece na direita e conte 7 lugares. Dedé fica no 5º lugar da esquerda.',
          desenho: () => filaDeCriancas(11, { 5: 'Dedé', 8: 'Debinha' }, []),
        },
        {
          fala: 'Entre o 5º e o 8º lugar estão só o 6º e o 7º. São 2 crianças.',
          desenho: () => filaDeCriancas(11, { 5: 'Dedé', 8: 'Debinha' }, [6, 7]),
        },
      ],
    },
    {
      como: 343,
      q: 'A roda-gigante tem 4 cabines e gira um quarto de volta a cada toque, no sentido do relógio. A cabine azul está em cima. Onde ela fica depois de 22 toques?',
      r: 'embaixo',
      passos: [
        {
          fala: 'A cada 4 toques a roda dá uma volta inteira. A azul volta para cima.',
          desenho: () => roda(0, 4) + tag('4 toques: 1 volta'),
        },
        {
          fala: 'Em 22 toques cabem 5 voltas inteiras: 5 × 4 = 20. A azul está em cima de novo.',
          desenho: () => roda(0, 0) + tag('20 toques: 5 voltas'),
        },
        {
          fala: 'Faltam 22 − 20 = 2 toques: um para a direita e outro para baixo. Ela fica embaixo.',
          desenho: () => roda(2, 2) + tag('22 toques'),
        },
      ],
    },
    {
      como: 332,
      q: 'Quatro tapetes quadrados de lado 3 m formam um T. Quantos metros tem a volta por fora?',
      r: '30',
      passos: [
        {
          fala: 'Conte só os lados de fora. Onde um tapete encosta no outro, não conta.',
          desenho: () => tapetes(3),
        },
        {
          fala: 'Dê a volta inteira sem pular nenhum lado. São 10 lados.',
          desenho: () => tapetes(10),
        },
        {
          fala: 'Cada lado mede 3 metros: 10 × 3 = 30 metros.',
          desenho: () => tapetes(10, '3 m'),
        },
      ],
    },
    {
      como: 95,
      q: 'Uma folha é dobrada ao meio duas vezes. Depois ganha 3 furos pequenos, longe das dobras. Quantos furos aparecem quando ela abre?',
      r: '12',
      passos: [
        {
          fala: 'Dobrada, a folha mostra 3 furos. Mas eles atravessam todas as camadas.',
          desenho: () => folha(0),
        },
        {
          fala: 'Abra uma vez. Cada furo ganha um par do outro lado: 3 × 2 = 6 furos.',
          desenho: () => folha(1),
        },
        {
          fala: 'Abra de novo. Os 6 ganham mais um par cada: 6 × 2 = 12 furos.',
          desenho: () => folha(2),
        },
      ],
    },
    {
      como: 372,
      q: 'Um painel tem 23 por 14 azulejos. Corte os lados em dezenas e unidades: ficam 4 partes. Quantos azulejos há no painel?',
      r: '322',
      passos: [
        {
          fala: 'Corte o 23 em 20 e 3. Corte o 14 em 10 e 4. Ficam 4 partes.',
          desenho: () => painel(['20 × 10', '3 × 10', '20 × 4', '3 × 4']),
        },
        {
          fala: 'Conte cada parte: 20 × 10 = 200, 3 × 10 = 30, 20 × 4 = 80 e 3 × 4 = 12.',
          desenho: () => painel(['200', '30', '80', '12']),
        },
        {
          fala: 'Some as quatro partes: 200 + 30 + 80 + 12 = 322 azulejos.',
          desenho: () => painel(['200', '30', '80', '12']) + tag('200 + 30 + 80 + 12 = 322'),
        },
      ],
    },
    {
      como: 302,
      q: 'Uma sequência começa em 5 e sobe de 6 em 6. Em que posição aparece o número 47?',
      r: '8ª',
      passos: [
        {
          fala: 'O 5 já está na 1ª posição, sem nenhum salto. Cada salto soma 6.',
          desenho: () => saltos(3, num('…') + num('?: 47', true)),
        },
        {
          fala: 'De 5 até 47 são 47 − 5 = 42. Com saltos de 6, são 42 ÷ 6 = 7 saltos.',
          desenho: () => saltos(3, num('…') + num('?: 47', true)) + tag('42 ÷ 6 = 7 saltos'),
        },
        {
          fala: 'Conte o começo e mais os saltos: 1 + 7 = 8. O 47 está na 8ª posição.',
          desenho: () => saltos(8),
        },
      ],
    },
    {
      como: 206,
      q: 'A turma A tem 9 meninas e 14 meninos. As turmas A e B têm 21 meninas juntas. A turma B tem 25 alunos ao todo.\n\nQuantos meninos há na turma B?',
      r: '13',
      passos: [
        {
          fala: 'Ponha os números na tabela. Comece pela coluna das meninas, onde só falta um.',
          desenho: () => turmas('?', '?'),
        },
        {
          fala: 'Do total de meninas, tire as da turma A: 21 − 9 = 12 meninas na turma B.',
          desenho: () => turmas('12', '?'),
        },
        {
          fala: 'Agora olhe a linha da turma B: 25 − 12 = 13 meninos.',
          desenho: () => turmas('12', '13'),
        },
      ],
    },
    {
      como: 215,
      q: 'Preços da papelaria. Caderno: 9 reais. Caneta: 3 reais. Borracha: 2 reais.\n\nDebinha compra 2 cadernos, 3 canetas e 1 borracha com 50 reais. Quanto recebe de troco?',
      r: '21 reais',
      passos: [
        {
          fala: 'Faça uma linha de cada vez. Os cadernos custam 2 × 9 = 18 reais.',
          desenho: () => compras(['18', '?', '?']),
        },
        {
          fala: 'As canetas custam 3 × 3 = 9 e a borracha, 2. Some tudo: 18 + 9 + 2 = 29 reais.',
          desenho: () => compras(['18', '9', '2']),
        },
        {
          fala: 'Ela pagou com 50: 50 − 29 = 21 reais de troco.',
          desenho: () => compras(['18', '9', '2']) + tag('50 − 29 = 21'),
        },
      ],
    },
    {
      como: 393,
      q: 'Um pote tem 4 balas de uva e 6 de limão. Dedé tira balas sem olhar. Quantas ele precisa tirar para ter certeza de pegar os dois sabores?',
      r: '7',
      passos: [
        {
          fala: 'Ter certeza é contar com o maior azar. Qual seria? Sair só um sabor por muito tempo.',
          desenho: () => balas(0, 0),
        },
        {
          fala: 'O maior azar é sair primeiro as 6 de limão, que são mais. Ainda não há dois sabores.',
          desenho: () => balas(6, 0),
        },
        {
          fala: 'Agora só restam balas de uva. A próxima resolve: 6 + 1 = 7 balas.',
          desenho: () => balas(6, 1),
        },
      ],
    },
    {
      como: 295,
      q: 'Use os algarismos 1, 3, 4, 7 e 9, uma vez cada um. Qual número de cinco algarismos fica mais perto de 40.000?',
      r: '39.741',
      passos: [
        {
          fala: 'Procure dos dois lados do 40.000: um número que começa com 4 e outro com 3.',
          desenho: () => cofre(['4', '?', '?', '?', '?'], ['3', '?', '?', '?', '?']),
        },
        {
          fala: 'Com 4 na frente, faça o menor: 41.379. Com 3 na frente, faça o maior: 39.741.',
          desenho: () => cofre([...'41379'], [...'39741']),
        },
        {
          fala: 'Até 40.000, o 41.379 fica a 1.379 e o outro, só a 259. O mais perto é 39.741.',
          desenho: () =>
            reta(39000, 42000, 3, { 0: '39.000', 1: '40.000', 2: '41.000', 3: '42.000' }, [
              [39741, red, '39.741'],
              [41379, blue, '41.379'],
            ]),
        },
      ],
    },
    {
      como: 383,
      q: 'Um filme durou 95 minutos e acabou às 16h20. A que horas ele começou?',
      r: '14h45',
      passos: [
        {
          fala: 'Ande para trás no relógio. De 16h20 até as 16h são 20 minutos.',
          desenho: () => clockAt(960) + tag('16h: voltou 20 minutos'),
        },
        {
          fala: 'Volte mais 1 hora, até as 15h. Já são 20 + 60 = 80 minutos.',
          desenho: () => clockAt(900) + tag('15h: voltou 80 minutos'),
        },
        {
          fala: 'Faltam 95 − 80 = 15 minutos. Volte 15 minutos antes das 15h: 14h45.',
          desenho: () => clockAt(885) + tag('14h45: voltou 95 minutos'),
        },
      ],
    },
    {
      como: 233,
      q: 'Um mês tem 30 dias e começa numa quinta-feira. Em que dia cai o último domingo?',
      r: '25',
      passos: [
        {
          fala: 'O dia 1 é quinta. Ande até o primeiro domingo: sexta 2, sábado 3, domingo 4.',
          desenho: () => mes([4]),
        },
        {
          fala: 'Os domingos vêm de 7 em 7 dias: 4 + 7 = 11 e 11 + 7 = 18.',
          desenho: () => mes([4, 11, 18]),
        },
        {
          fala: 'Mais uma semana: 18 + 7 = 25. O próximo seria 32, e o mês já acabou. É o dia 25.',
          desenho: () => mes([4, 11, 18, 25]),
        },
      ],
    },
    {
      como: 326,
      q: 'Entre o 5 e o 6, a reta tem 4 partes iguais. Que número fica no 3º tracinho depois do 5?',
      r: '5,75',
      passos: [
        {
          fala: 'De 5 até 6 é 1 inteiro. Ele foi repartido em 4 partes iguais.',
          desenho: () => reta(5, 6, 4, { 0: '5', 4: '6' }, [[5.75, red, '?']]),
        },
        {
          fala: 'Cada parte vale 1 ÷ 4 = 0,25.',
          desenho: () =>
            reta(
              5,
              6,
              4,
              { 0: '5', 1: '5,25', 4: '6' },
              [[5.75, red, '']],
              [[5, 5.25, gold, '0,25']],
            ),
        },
        {
          fala: 'Até o 3º tracinho são 3 × 0,25 = 0,75. Some ao 5: 5 + 0,75 = 5,75.',
          desenho: () =>
            reta(
              5,
              6,
              4,
              { 0: '5', 1: '5,25', 2: '5,5', 3: '5,75', 4: '6' },
              [[5.75, red, '']],
              [
                [5, 5.25, gold, '0,25'],
                [5.25, 5.5, mint, '0,25'],
                [5.5, 5.75, gold, '0,25'],
              ],
            ),
        },
      ],
    },
    {
      como: 378,
      q: 'Uma caixa leva 1,75 quilo de feijão e 2,5 quilos de arroz. Quantos quilos são ao todo?',
      r: '4,25',
      passos: [
        {
          fala: 'Ponha vírgula embaixo de vírgula. O 2,5 é o mesmo que 2,50.',
          desenho: () => quilos(false, ''),
        },
        {
          fala: 'Depois da vírgula: 75 + 50 = 125. Isso é 1 quilo inteiro e mais 25.',
          desenho: () => quilos(true, ' ,25'),
        },
        {
          fala: 'Some os inteiros, com o 1 que veio: 1 + 2 + 1 = 4. Ao todo, 4,25 quilos.',
          desenho: () => quilos(true, '4,25'),
        },
      ],
    },
    {
      como: 320,
      q: 'Debinha usou um terço das peças. Depois usou metade do que sobrou. No fim sobraram 8 peças. Quantas havia no começo?',
      r: '24',
      passos: [
        {
          fala: 'Reparta a barra em 3 partes iguais. Ela usou um terço, que é 1 parte. Sobraram 2.',
          desenho: () => pecas(['usou', '?', '?'], 1),
        },
        {
          fala: 'Metade de 2 partes é 1 parte. Ela usou mais uma. A que sobrou vale 8 peças.',
          desenho: () => pecas(['usou', 'usou', '8'], 2),
        },
        {
          fala: 'As 3 partes são iguais. Todas valem 8: 3 × 8 = 24 peças.',
          desenho: () => pecas(['8', '8', '8'], 2, '3 × 8 = 24'),
        },
      ],
    },
  ]
})()
