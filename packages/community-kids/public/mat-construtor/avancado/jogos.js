// Conferência feita na própria tela: devolve o engano e o próximo passo, ou nada quando está certo.
// `quase` faz o mesmo para a alternativa marcada nos casos em que a tela corrige.
let conferir = null,
  quase = null
// Os caminhos já escritos do jogo 12: falta um dos 10.
const LISTA = ['DDDCC', 'DDCDC', 'DDCCD', 'DCDDC', 'DCDCD', 'DCCDD', 'CDDDC', 'CDDCD', 'CDCDD']
// Os números de cada brinquedo moram aqui: assim a pergunta pode ser escrita em palavras.
const DADOS = {
    78: [0, 2, 3],
    80: [0, 4, 5],
    81: [0, 5, 6],
    82: [2],
    83: [3],
    84: [4],
    85: [5],
    86: [28],
    87: [29],
    91: [4, 6],
    92: [5, 3],
    93: [6, 4],
    94: [7, 5],
    96: [24],
    97: [36],
    98: [48],
    99: [60],
    102: [4],
    105: [10],
    109: [20, 9, 12, 3],
    110: [18, 10, 9, 3],
    111: [20, 11, 10, 3],
    112: [22, 12, 11, 3],
    113: [4],
    114: [5],
    116: [7],
    117: [2],
    118: [3],
    119: [4],
    136: [6, 2],
    137: [3, 3],
    138: [4, 4],
    139: [5, 5],
  },
  ESCOLA = [4, 4],
  LUGARES = [
    {
      tipo: 'escola',
      nome: 'Escola',
      onde: ESCOLA,
      de: [2, 1],
      ponto: 'da casa',
      pista: '3 quadras ao norte e 2 a leste da casa',
      passo: 'Saia da casa. O norte é para cima, e o leste é para a direita.',
    },
    {
      tipo: 'padaria',
      nome: 'Padaria',
      onde: [4, 2],
      de: ESCOLA,
      ponto: 'da escola',
      pista: '2 quadras ao sul da escola',
      passo: 'Saia da escola. O sul é para baixo.',
    },
    {
      tipo: 'praca',
      nome: 'Praça',
      onde: [1, 1],
      de: [2, 1],
      ponto: 'da casa',
      pista: '1 quadra a oeste da casa',
      passo: 'O oeste é o lado esquerdo do mapa. Saia da casa e conte 1 quadra.',
    },
  ],
  CASA = ['casa', 'Casa', [2, 1]],
  // Os números das tabelas da semana, de segunda a domingo.
  SEMANA = {
    52: [6, 4, 7, 5, 8, 3, 2],
    53: [10, 20, 15, 35, 25, 40, 30],
    54: [12, 8, 15, 10, 20, 5, 14],
  }
// Os brinquedos de um caso só: cada um devolve o desenho, a instrução e o que ainda falta fazer.
const milhares = (t) => t.toLocaleString('pt-BR', { useGrouping: 'always' }),
  reais = (t) => 'R$ ' + t.toFixed(2).replace('.', ','),
  // Uma moeda ou uma nota de 1 real, com o valor escrito.
  moeda = (x, y, valor) =>
    pt(x, y, 17, valor === 25 ? '#e8a95b' : valor === 10 ? '#f3c77f' : '#cfd8e6') +
    tx(x, y + 5, valor, 14)
const SO_UM = {
  126: () => {
    const q = 20 + s.n,
      // Cada coluna é um grupo. O que não completa a última coluna fica amarelo.
      grupos = (de, x0) =>
        tx(x0 + (de === 4 ? 91 : 65), 18, 'De ' + de + ' em ' + de, 17) +
        rep(q, (j) =>
          pt(x0 + Math.floor(j / de) * 26, 44 + (j % de) * 26, 10, j < q - (q % de) ? mint : gold),
        )
    return [
      mat(
        svg(420, 166, grupos(4, 22) + grupos(5, 266)) +
          cards(
            tap('−', 's.n--', false, s.n ? '' : 'disabled') +
              num(q + ' figurinhas') +
              tap('+', 's.n++', false, s.n < 10 ? '' : 'disabled'),
          ),
      ),
      'Mude o total. As amarelas sobraram: precisa sobrar 1 de um lado e 4 do outro.',
    ]
  },
  127: () => {
    const resta = 23450 - 1000 * s.n
    return [
      mat(
        cap('23.450 adesivos, 1.000 em cada caixa') +
          cards(
            num(s.n + (s.n === 1 ? ' caixa cheia' : ' caixas cheias')) +
              num('Fora das caixas: ' + milhares(resta), true),
          ) +
          cards(
            tap('Encher 10 caixas', 's.n+=10', false, resta >= 10000 ? '' : 'disabled') +
              tap('Encher 1 caixa', 's.n++', false, resta >= 1000 ? '' : 'disabled') +
              tap('Recomeçar', 's.n=0', false, s.n ? '' : 'disabled'),
          ),
      ),
      'Encha as caixas até não dar mais para completar outra.',
    ]
  },
  128: () => {
    // n: reais que cada amigo já recebeu. m: os 2 reais trocados por moedas. k: moedas entregues.
    const { n, m, k } = s,
      sobra = 10 - 4 * n
    return [
      mat(
        cards(
          rep(4, (j) =>
            box(
              'Amigo ' + (j + 1),
              num(
                (n ? n + (n > 1 ? ' reais' : ' real') : '0') + (k ? ' + 50 centavos' : ''),
                !!(n || k),
              ),
            ),
          ),
        ) +
          note(
            k
              ? 'O dinheiro acabou.'
              : m
                ? 'Falta repartir 4 moedas de 50 centavos.'
                : 'Ainda há ' + sobra + ' reais para repartir.',
          ) +
          cards(
            tap('Dar 1 real a cada um', 's.n++', false, sobra >= 4 ? '' : 'disabled') +
              tap('Trocar 2 reais por moedas', 's.m=1', false, n === 2 && !m ? '' : 'disabled') +
              tap('Dar 1 moeda a cada um', 's.k=1', false, m && !k ? '' : 'disabled') +
              tap('Recomeçar', 's.n=s.m=s.k=0', false, n ? '' : 'disabled'),
          ),
      ),
      'Reparta por igual. Quando não der mais 1 real para cada um, troque o que sobrou.',
    ]
  },
  140: () => [
    svg(
      330,
      250,
      s.n
        ? path('M70 196L200 226L282 168L152 142Z', gold) +
            path('M70 196L176 26L200 226Z', blue) +
            path('M200 226L176 26L282 168Z', '#a6ceff')
        : rect(121, 81, 88, 88, gold, 0) +
            path('M121 81L165 7L209 81Z', blue) +
            path('M209 81L283 125L209 169Z', '#a6ceff') +
            path('M209 169L165 243L121 169Z', blue) +
            path('M121 169L47 125L121 81Z', '#a6ceff'),
    ) + cards(tap(s.n ? 'Abrir de novo' : 'Levantar os triângulos', 's.n=1-s.n')),
    'O quadrado é a base. Levante os triângulos e veja onde as pontas se encontram.',
  ],
  142: () => {
    const p = [
        [62, 190],
        [62, 62],
        [150, 190],
        [226, 160],
        [226, 32],
        [314, 160],
      ],
      nomes = ['frente', 'frente', 'frente', 'trás', 'trás', 'trás', 'lado', 'lado', 'lado'],
      linhas = [
        [0, 1],
        [1, 2],
        [2, 0],
        [3, 4],
        [4, 5],
        [5, 3],
        [0, 3],
        [1, 4],
        [2, 5],
      ]
    return [
      svg(
        376,
        222,
        path('M' + p[0] + 'L' + p[1] + 'L' + p[2] + 'Z', '#ffe9a8') +
          path('M' + p[1] + 'L' + p[4] + 'L' + p[5] + 'L' + p[2] + 'Z', '#dcebff') +
          linhas
            .map(([u, v], j) => {
              const on = s.a.includes(j),
                d = 'M' + p[u] + 'L' + p[v],
                atras = [3, 5, 6].includes(j)
              return alvo(
                'aresta' + j,
                'Linha ' + (j + 1) + ', ' + nomes[j] + (on ? ', marcada' : ''),
                'toggle(' + j + ')',
                '<path d="' +
                  d +
                  '" stroke="transparent" stroke-width="26"/><path d="' +
                  d +
                  '" stroke="' +
                  (on ? '#db4e24' : '#172541') +
                  '" stroke-width="' +
                  (on ? 7 : 3) +
                  '"' +
                  (atras ? ' stroke-dasharray="7 6"' : '') +
                  '/>',
              )
            })
            .join('') +
          p.map(([x, y]) => pt(x, y, 5, 'white')).join(''),
      ) + note('A linha tracejada fica atrás, escondida.'),
      'Toque em cada aresta para marcar. Marque também as que ficam atrás.',
    ]
  },
  88: () => {
    const linha = (nome, cor, passo, q, y) =>
      tx(38, y + 6, nome, 15) +
      path('M76 ' + y + 'H372') +
      rep(
        q + 1,
        (j) =>
          pt(84 + j * passo * 11.6, y, 9, cor) + tx(84 + j * passo * 11.6, y + 27, j * passo, 14),
      )
    return [
      mat(
        cap('Os segundos em que cada luz pisca') +
          svg(388, 136, linha('Azul', blue, 4, s.n, 26) + linha('Amarela', gold, 6, s.m, 94)) +
          cards(
            tap('Azul: +4 segundos', 's.n++', false, s.n < 6 ? '' : 'disabled') +
              tap('Amarela: +6 segundos', 's.m++', false, s.m < 4 ? '' : 'disabled') +
              tap('Recomeçar', 's.n=s.m=0', false, s.n || s.m ? '' : 'disabled'),
          ),
      ),
      'As duas piscaram no 0. Avance uma luz de cada vez até elas piscarem no mesmo segundo.',
    ]
  },
  89: () => [
    mat(
      grid(
        8,
        rep(24, (j) => btn(j + 1, 'toggle(' + j + ')', s.a.includes(j))),
        48,
      ) + note('Os múltiplos de 4 são 4, 8, 12 e assim por diante, de 4 em 4.'),
    ),
    'Marque os múltiplos de 4. A pergunta quer os que ficaram sem marca.',
  ],
  79: () => {
    const [c, u] = [s.n, s.m]
    return [
      mat(
        cap('A senha') +
          cards(num(c || '?', !!c) + num(7) + num(u || '?', !!u)) +
          counter('no primeiro', 'n', 9) +
          counter('no último', 'm', 9) +
          note(
            c && u
              ? c + ' + 7 + ' + u + ' = ' + (c + 7 + u) + '. Precisa dar 13.'
              : 'Escolha os dois algarismos que faltam.',
          ),
      ),
      'Teste o primeiro e o último. O primeiro precisa ser o dobro do último.',
    ]
  },
  103: () => {
    const lado = s.n ? 27 : 13.5,
      [w, h] = [6 * lado, 4 * lado],
      X = 160 - w / 2,
      Y = 72 - h / 2
    return [
      mat(
        svg(
          320,
          172,
          rep(24, (j) =>
            rect(
              X + (j % 6) * lado,
              Y + Math.floor(j / 6) * lado,
              lado,
              lado,
              Math.floor(j / 6) < 2 ? '#cfe5ff' : '#bdebc9',
              0,
            ),
          ) +
            pt(X + 4.5 * lado, Y + lado, lado * 0.6, gold) +
            path(
              'M' +
                (X + 0.5 * lado) +
                ' ' +
                (Y + 3 * lado) +
                'l' +
                1.5 * lado +
                ' ' +
                -2 * lado +
                'l' +
                1.5 * lado +
                ' ' +
                2 * lado +
                'Z',
              mint,
            ) +
            tx(160, Y + h + 24, s.n ? '? centímetros' : '6 centímetros', 16) +
            tx(X - 26, 78, s.n ? '8 cm' : '4 cm', 15),
        ) +
          tap(s.n ? 'Voltar à foto pequena' : 'Ampliar a foto', 's.n=1-s.n') +
          note(
            s.n
              ? 'O lado menor foi de 4 para 8 centímetros.'
              : 'Cada quadradinho da foto tem 1 centímetro.',
          ),
      ),
      'Amplie a foto. O que aconteceu com o lado menor acontece também com o maior.',
    ]
  },
  104: () => {
    const base = 1 + s.n,
      altura = 8 - base
    return [
      mat(
        svg(
          300,
          192,
          rep(base * altura, (j) =>
            rect(
              150 - base * 12 + (j % base) * 24,
              96 - altura * 12 + Math.floor(j / base) * 24,
              24,
              24,
              '#bdebc9',
              0,
            ),
          ) +
            '<rect x="' +
            (150 - base * 12) +
            '" y="' +
            (96 - altura * 12) +
            '" width="' +
            base * 24 +
            '" height="' +
            altura * 24 +
            '" stroke="#a5672f" stroke-width="5"/>',
        ) +
          cards(
            tap('−', 's.n--', false, s.n ? '' : 'disabled') +
              num(altura + ' por ' + base) +
              tap('+', 's.n++', false, s.n < 6 ? '' : 'disabled'),
          ) +
          note('A volta usa sempre os 16 metros. Área: ' + altura + ' × ' + base + ' = ?'),
      ),
      'Mude a forma do canteiro. Conte os quadradinhos de dentro em cada uma.',
    ]
  },
  130: () => {
    const grupos = [
      [5, 50, 2.5],
      [3, 25, 0.75],
      [4, 10, 0.4],
    ]
    return [
      mat(
        svg(
          330,
          146,
          grupos
            .map(
              ([q, valor, total], k) =>
                rep(q, (j) => moeda(26 + j * 40, 24 + k * 48, valor)) +
                tx(272, 30 + k * 48, s.a.includes(k) ? reais(total) : '?', 18),
            )
            .join(''),
        ) +
          (cardMode
            ? ''
            : cards(
                grupos
                  .map(([, valor], k) =>
                    btn('Somar as de ' + valor, 'toggle(' + k + ')', s.a.includes(k)),
                  )
                  .join(''),
              )) +
          note('1 real são 100 centavos.'),
      ),
      'Some cada tipo de moeda. Depois junte os três valores.',
    ]
  },
  100: () => {
    // b guarda os números que estão na lousa. Vazio quer dizer que ninguém começou ainda.
    const lousa = s.b.length ? s.b : [1, 2, 3, 4, 5, 6]
    window.trocarDois = (j) => {
      if (!s.a.length || s.a[0] === j) return toggle(j)
      const soma = lousa[s.a[0]] + lousa[j]
      s.b = [...lousa.filter((_, t) => t !== j && t !== s.a[0]), soma]
      s.a = []
      change()
    }
    return [
      mat(
        cap('A lousa') +
          cards(
            lousa
              .map((t, j) => (cardMode ? num(t) : btn(t, 'trocarDois(' + j + ')', s.a.includes(j))))
              .join(''),
          ) +
          cards(tap('Recomeçar', 's.a=[];s.b=[]', false, s.b.length ? '' : 'disabled')) +
          note(
            lousa.length > 1
              ? 'Ainda há ' + lousa.length + ' números na lousa.'
              : 'Sobrou um número só.',
          ),
      ),
      'Toque em dois números para trocar os dois pela soma. Repita até sobrar um só.',
    ]
  },
  106: () => {
    const numeros = [8, 7, 10, 12],
      q = numeros[s.n % 4]
    return [
      mat(
        cards(numeros.map((t, j) => tap(t, 's.n=' + j, s.n === j)).join('')) +
          svg(
            200,
            96,
            rep(q, (j) =>
              pt(40 + (j % 4) * 40, 18 + Math.floor(j / 4) * 30, 11, j < q - (q % 4) ? mint : gold),
            ),
          ) +
          note(
            q +
              (q % 2 ? ' é ímpar. ' : ' é par. ') +
              (q % 4 ? 'De 4 em 4, sobram ' + (q % 4) + '.' : 'De 4 em 4, não sobra nada.'),
          ),
      ),
      'Toque em cada número. Procure um que seja par e que não seja múltiplo de 4.',
    ]
  },
}
function render() {
  let [q, v, exp, hints, opts, , kind, title] = data[i],
    nums = (q.match(/\d+/g) || []).map(Number),
    [x, y, z, w] = DADOS[i] ?? nums
  let { n, m, a, b, k, l } = s,
    L = a.length,
    H = '',
    ins = '',
    g = game
  correct = null
  why = exp
  need = ''
  conferir = null
  quase = null
  dicas = hints
  sortMode = kind === 'ordering'
  cardMode = round === 2 && !trial && !sortMode && i !== 141
  const plus = (t, max, step = 1) => counter(t, 'n', max, step),
    reset = (t) => tap(t, 's.a=[]'),
    bar = (amount, total, color = mint, texto = amount) => tape([[amount, color, texto]], total)
  // A história e a pergunta ficam juntas.
  q = q.replace('\n\n', ' ')
  if (sortMode) {
    // Um projeto guardado antes da troca do caso pode trazer marcas que não são passos.
    if (new Set(a).size !== L || a.some((j) => !(j in opts))) {
      s.a = a = []
      L = 0
    }
    H = chooseSteps(opts)
    ins = 'Toque nos passos na ordem certa. Toque de novo para tirar.'
    need = L !== opts.length ? 'Ainda há passos sem número. Toque em todos.' : ''
    if (i === 47) {
      const cartoes = ['direita', 2, null, 3],
        noInicio = a[0] === 2,
        andou = s.marks[0] === a.join(),
        { trilha, olha, fora } = andar(a.slice(1).map((j) => cartoes[j]))
      H =
        mapaDaCidade({
          marcas: [CASA, ['escola', 'Escola', ESCOLA]],
          trilha: andou && noInicio ? trilha : [],
          robo: andou && noInicio ? [trilha.at(-1), olha] : [noInicio ? [2, 1] : null, 0],
        }) + H
      ins = 'Toque nos cartões na ordem certa. Toque de novo para tirar.'
      need = L !== opts.length ? 'Ainda há cartões sem número. Toque em todos.' : ''
      conferir = () => {
        s.marks = [a.join()]
        change()
        if (!noInicio)
          return [
            'O robô ainda não está no mapa. Ele não sabe de onde sai.',
            'Comece pelo cartão que diz de onde o robô sai e para onde ele olha.',
          ]
        const parou = trilha.at(-1)
        if (!fora && quadrado(parou) === quadrado(ESCOLA)) return ''
        return [
          (fora
            ? 'O robô passou de ' + quadrado(parou) + ' e saiu do mapa.'
            : 'O robô parou em ' + quadrado(parou) + '.') + ' A escola fica em E4.',
          'Primeiro ele precisa andar 3 quadras para o norte. Que cartão faz isso?',
        ]
      }
    }
    if (i === 63)
      H =
        mapaDaCidade({
          marcas: [CASA, ['escola', 'Escola', ESCOLA]],
          trilha: andar([3, 'direita', 2]).trilha,
        }) + H
  } else if (SO_UM[i]) {
    ;[H, ins, need = ''] = SO_UM[i]()
  } else if (i === 36 || i === 90) {
    let size = i === 36 ? 4 + n : 5 + n,
      pos = i === 36 ? 4 : 5
    H = mat(
      cards(rep(size, (j) => num(j === pos - 1 ? '★' : j + 1, j === pos - 1))) +
        plus('atrás', 10) +
        note(
          i === 36
            ? 'A frente da corrida fica à esquerda.'
            : 'Contando de trás, a estrela é a ' + (size - pos + 1) + 'ª.',
        ),
    )
    ins =
      i === 36
        ? 'A estrela é Dedé, em 4º lugar. Ponha as crianças que chegaram atrás dele.'
        : 'A estrela é Debinha, a 5ª da frente. Ponha crianças atrás até ela ser a 7ª de trás.'
  } else if (i === 32) {
    H = mat(
      grid(
        8,
        rep(48, (j) => btn(j < n ? '●' : '·', 's.n=' + (j + 1) + ';change()', j < n)),
        39,
      ) + note('Cadeiras ocupadas: ' + n + '.'),
    )
    ins = 'Toque em uma cadeira. Ela e todas as de antes ficam ocupadas.'
  } else if (i === 46) {
    const falta = LUGARES.findIndex((_, j) => !s.p[j]),
      vez = s.k
    window.porNoMapa = (c, l) => {
      const onde = [c, l],
        dono = LUGARES.findIndex((_, j) => j !== vez && s.p[j]?.join() === onde.join())
      if (onde.join() === CASA[2].join())
        return msg('Em C1 já fica a casa. Toque em outro quadrado.')
      if (dono >= 0)
        return msg(
          'Em ' +
            quadrado(onde) +
            ' já fica a ' +
            LUGARES[dono].nome.toLowerCase() +
            '. Toque em outro quadrado.',
        )
      s.p[vez] = onde
      const proximo = LUGARES.findIndex((_, j) => !s.p[j])
      if (proximo >= 0) s.k = proximo
      change()
    }
    H =
      cards(
        LUGARES.map(({ tipo, nome }, j) =>
          tap(
            desenhoDoLugar(tipo) + nome,
            's.k=' + j,
            j === vez,
            'aria-pressed="' + (j === vez) + '"',
          ),
        ).join(''),
      ) +
      note(LUGARES[vez].nome + ': ' + LUGARES[vez].pista + '.') +
      mapaDaCidade({
        marcas: [
          CASA,
          ...LUGARES.map(({ tipo, nome }, j) => [tipo, nome, s.p[j]]).filter((m) => m[2]),
        ],
        tocar: true,
      })
    ins = 'Escolha um lugar. Depois toque no quadrado do mapa onde ele fica.'
    if (falta >= 0) need = 'Falta pôr a ' + LUGARES[falta].nome.toLowerCase() + ' no mapa.'
    conferir = () => {
      const j = LUGARES.findIndex((lugar, k) => s.p[k].join() !== lugar.onde.join())
      if (j < 0) return ''
      const { nome, de, ponto, pista, passo } = LUGARES[j]
      s.k = j
      change()
      return [
        'A ' +
          nome.toLowerCase() +
          ' fica ' +
          pista +
          '. Você pôs ' +
          distancia(de, s.p[j]) +
          ' ' +
          ponto +
          '. Olhe a bússola.',
        passo,
      ]
    }
  } else if (i === 48) {
    const cartoes = [n ? 2 : 3, m ? 'direita' : 'esquerda', k ? 3 : 2],
      nomes = [
        'Ande ' + cartoes[0] + ' quadras',
        'Vire à ' + cartoes[1],
        'Ande ' + cartoes[2] + ' quadras',
      ],
      { trilha, olha, fora } = andar(cartoes),
      parou = quadrado(trilha.at(-1))
    H =
      mapaDaCidade({
        marcas: [CASA, ['escola', 'Escola', ESCOLA]],
        trilha,
        robo: [trilha.at(-1), olha],
      }) +
      cards(
        nomes
          .map((t, j) =>
            cardMode
              ? num(j + 1 + '. ' + t)
              : tap(j + 1 + '. ' + t, 's.' + 'nmk'[j] + '=1-s.' + 'nmk'[j], [n, m, k][j]),
          )
          .join(''),
      ) +
      note(
        fora
          ? 'O robô passou de ' + parou + ' e saiu do mapa.'
          : parou === 'E4'
            ? 'O robô chegou à escola.'
            : 'O robô parou em ' + parou + '.',
      )
    ins =
      'Toque em um cartão para trocar. Veja aonde o robô chega. Troque um cartão só de cada vez.'
  } else if ([0, 1, 3, 4, 5, 7, 9].includes(i)) {
    let pairs = {
      0: [
        ['Gato', 'Coelho'],
        ['Coelho', 'Hamster'],
      ],
      1: [
        ['Azul', 'Vermelha'],
        ['Vermelha', 'Verde'],
      ],
      3: [
        ['Urso', 'Boneca'],
        ['Boneca', 'Carro'],
      ],
      4: [
        ['Debinha + Dedé', '60 kg'],
        ['Dedé + Júlio', '70 kg'],
        ['Debinha + Júlio', '66 kg'],
      ],
      5: [['2 × A', '3 × B']],
      7: [
        ['Livro', 'Caderno'],
        ['Caderno', 'Livro'],
      ],
      9: [['A', 'B']],
    }[i]
    let [u, t] = pairs[m],
      eq = [4, 5, 9].includes(i) || (i === 3 && m)
    H =
      beam(
        eq ? 1 : 3,
        1,
        tx(0, -13, i === 9 ? 6 - n + (n === 5 ? ' bala' : ' balas') : u, 17),
        i === 9 ? tx(0, -13, 6 - n + (n === 5 ? ' bala' : ' balas'), 17) : t,
      ) +
      cards(
        pairs
          .map((pair, j) =>
            tap(
              i === 9 ? 'Retirar uma de cada' : 'Pista ' + (j + 1),
              i === 9 ? 's.n=Math.min(6,s.n+1)' : 's.m=' + j,
              j === m && i !== 9,
            ),
          )
          .join(''),
      )
    ins =
      i === 9
        ? 'Tire uma bala de cada pacote. A balança mudou?'
        : i === 5
          ? 'Os pratos têm o mesmo peso. Em qual há menos caixas?'
          : 'Compare os pratos. O objeto mais pesado desce.'
    if (i === 5) {
      H +=
        cards(tap(n ? 'Juntar' : 'Separar em partes iguais', 's.n=1-s.n')) +
        (n ? cards(num('A · ●●●') + num('B · ●●')) : '')
    }
    if (i === 4)
      H += table(
        ['Dupla', 'kg'],
        [
          ['Debinha + Dedé', 60],
          ['Dedé + Júlio', 70],
          ['Debinha + Júlio', 66],
        ],
      )
  } else if (i === 2 || i === 6) {
    let names = i === 2 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'],
      wt = i === 2 ? [3, 7, 4, 9] : [1, 1, 4]
    H =
      beam(wt[a[0]] || 0, wt[a[1]] || 0, tx(0, -12, names[a[0]] || '?', 24), names[a[1]] || '?') +
      cards(
        names
          .map((t, j) =>
            btn(t, 'toggle(' + j + ')', a.includes(j), L === 2 && !a.includes(j) ? 'disabled' : ''),
          )
          .join(''),
      ) +
      cards(
        tap('Anotar pesagem', 's.b.push(s.a);s.a=[]', false, L === 2 ? '' : 'disabled') +
          reset('Limpar'),
      ) +
      note(
        b
          .map(
            ([u, t]) =>
              names[u] + (wt[u] > wt[t] ? ' > ' : wt[u] === wt[t] ? ' = ' : ' < ') + names[t],
          )
          .join(' · '),
      )
    ins = 'Toque em dois para pesar e anote. Quem ainda pode ser o mais pesado?'
  } else if (g === 2) {
    const [maior, menor] = {
        82: ['Debinha', 'Dedé'],
        83: ['Caixa azul', 'Caixa amarela'],
        84: ['Debinha', 'Dedé'],
        85: ['Pilha maior', 'Pilha menor'],
      }[i],
      start = n + 1,
      move = Math.min(m, start * 3),
      valor = (t) => (cardMode ? '' : t)
    H = mat(
      cap(maior) +
        bar(3 * start - move, 4 * start, mint, valor(3 * start - move)) +
        cap(menor) +
        bar(start + move, 4 * start, gold, valor(start + move)) +
        cards(
          tap('−', 's.n=Math.max(0,s.n-1);s.m=0', false, 'aria-label="Começar com menos"') +
            num(cardMode ? 'Quantas no começo?' : 'Começo: ' + start) +
            tap('+', 's.n=Math.min(8,s.n+1);s.m=0', false, 'aria-label="Começar com mais"'),
        ) +
        tap(
          m ? 'Desfazer a troca' : 'Passar ' + x + ' para baixo',
          's.m=s.m?0:' + x,
          m,
          3 * start < x ? 'disabled' : '',
        ),
    )
    ins =
      'Use − e + para mudar o começo da barra de baixo. A de cima tem sempre o triplo. Passe ' +
      x +
      ' e compare as duas.'
  } else if (i === 33 || i === 125 || i === 131) {
    if (i === 131) {
      let left = Math.max(0, 1234 - 7 * n)
      H = mat(
        cap('Vans: ' + n) +
          bar(1234 - left, 1234) +
          cards(
            [100, 10, 1, -1, -10]
              .map((t) =>
                tap((t > 0 ? '+' : '') + t, 's.n=Math.min(177,Math.max(0,s.n+' + t + '))'),
              )
              .join(''),
          ) +
          note('Esperando: ' + left + '. Lugares livres: ' + Math.max(0, 7 * n - 1234) + '.'),
      )
      ins = 'Mude o número de vans. Todos os passageiros conseguiram lugar?'
    } else if (i === 33) {
      H = mat(cap('Balões que sobram') + cards(dots(30 - n * 2)) + plus('crianças', 15))
      ins = 'Entregue 2 balões para cada criança. Pare quando sobrarem 4.'
    } else {
      const bolinhas = () =>
        svg(
          240,
          54,
          rep(x, (j) => pt(120 + (j - (x - 1) / 2) * 38, 26, 14, blue)),
        )
      H = mat(
        cap('Ficou de fora') +
          (n ? note('Nada.') + box('Mais um saquinho', bolinhas()) : bolinhas()) +
          cards(tap(n ? 'Tirar do saquinho' : 'Pôr em um saquinho', 's.n=1-s.n')),
      )
      ins = 'Ponha as bolinhas de fora em um saquinho. Ele enche?'
      if (!n) need = 'Toque em “Pôr em um saquinho” e veja se ele enche.'
    }
  } else if (g === 4) {
    const nome = i === 138 ? 'Envelope ' : 'Caixa ',
      counts = range(y).map((j) => a.filter((t) => t === j).length)
    H = mat(
      cards(
        counts
          .map((t, j) => tap(nome + (j + 1) + '<br>' + t, 's.a.push(' + j + ')', t >= x))
          .join(''),
      ) +
        cards(tap('Tirar a última', 's.a.pop()', false, L ? '' : 'disabled')) +
        note('Quantas ao todo? Conte você.'),
    )
    ins =
      'Toque para pôr uma ' +
      (i === 138 ? 'carta' : 'peça') +
      ' de cada vez. Quantas dá para pôr sem nenhum' +
      (i === 138 ? ' envelope' : 'a caixa') +
      ' chegar a ' +
      x +
      '?'
  } else if ([10, 11, 12, 13, 14, 15, 16, 17, 29].includes(i)) {
    let [cols, rows, t] = {
      10: [6, 4, 2],
      11: [3, 3, 2],
      12: [6, 4, 4],
      13: [5, 5, 4],
      14: [3, 2, 1],
      15: [6, 2, 3],
      16: [8, 3, 5],
      17: [4, 3, 2],
      29: [3, 3, 2],
    }[i]
    let parts =
      t === 1
        ? [0]
        : t === 4
          ? [0, 1, cols, cols + 1]
          : t === 3
            ? [0, 1, cols, cols + 1].filter((_, j) => j !== 3 - (n % 4))
            : t === 5
              ? n % 2
                ? [0, cols, 2 * cols]
                : [0, 1, 2]
              : [0, n % 2 ? cols : 1]
    window.tileAt = (j) => {
      let p = a.findIndex((p) => p.includes(j))
      if (p >= 0) a.splice(p, 1)
      else {
        let cells = parts.map((z) => j + z - parts[0])
        if (
          cells.some(
            (z, k) =>
              z >= cols * rows ||
              z < 0 ||
              z % cols !== (j % cols) + (parts[k] % cols) - (parts[0] % cols) ||
              a.flat().includes(z),
          )
        )
          return msg('A peça passa da borda ou cobre outra. Tente uma nova posição.')
        a.push(cells)
      }
      change()
    }
    let draw = (id, small = false) => {
      let p = a.findIndex((v) => v.includes(id))
      return btn(
        p < 0 ? '·' : 'ABCDEFGHIJKL'[p],
        'tileAt(' + id + ')',
        false,
        p < 0
          ? ''
          : 'style="color:#122246;background:' +
              ['#97d7ff', '#ffda78', '#83e2ce', '#ffafad'][p % 4] +
              '"',
      )
    }
    H = mat(
      grid(
        cols,
        rep(cols * rows, (j) => draw(j)),
        49,
      ) +
        cards(
          svg(
            76,
            65,
            parts
              .map((j) => rect(5 + (j % cols) * 21, 3 + Math.floor(j / cols) * 20, 20, 19, gold, 2))
              .join(''),
          ) +
            ([2, 3, 5].includes(t) ? tap('Girar', 's.n++') : '') +
            num([10, 12, 14, 16].includes(i) ? 'Peças: ?' : L + (L === 1 ? ' peça' : ' peças')),
        ) +
        note('Casas livres: ' + (cols * rows - a.flat().length)),
    )
    ins =
      'Toque no tabuleiro para pôr uma peça. Toque nela de novo para tirar.' +
      (i === 14 ? ' Cada casa mede 20 centímetros de lado.' : '')
  } else if (i === 19) {
    // No cartão a folha já está dobrada e furada; quem abre é a criança, no brinquedo.
    const dobras = cardMode ? 2 : n
    H =
      svg(
        330,
        160,
        '<path d="M13 12H317V147H13Z" stroke-dasharray="5 5" stroke="#7891bc"/>' +
          rect(13, 12, 304 / 2 ** dobras, 135, '#b9ddff', 0) +
          rep(2 ** (2 - dobras), (j) => (m || cardMode ? pt(51 + j * 76, 75, 8, red) : '')),
      ) +
      cards(
        tap('Dobrar', 's.n=Math.min(2,s.n+1)', false, n === 2 ? 'disabled' : '') +
          tap('Furar', 's.m=1', m, n === 2 ? '' : 'disabled') +
          tap('Abrir', 's.n=Math.max(0,s.n-1)', false, n ? '' : 'disabled'),
      ) +
      note(cardMode ? 'A folha dobrada, com o furo. O pontilhado é a folha aberta.' : '')
    ins = 'Dobre duas vezes, fure e abra aos poucos.'
  } else if (i === 26) {
    const L = [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
      ],
      peca = (virada) =>
        svg(
          160,
          160,
          L.map(([u, t], j) => {
            if (virada) {
              u = 2 - u
              for (let k = 0; k < n % 4; k++) [u, t] = [2 - t, u]
            }
            return rect(8 + 48 * u, 8 + 48 * t, 47, 47, j ? mint : gold)
          }).join(''),
        )
    H = mat(
      '<div class=duo>' +
        box('Original', peca(false)) +
        box('Virada', peca(true)) +
        '</div>' +
        cards(tap('Girar ¼', 's.n++') + num(n + (n === 1 ? ' giro' : ' giros'))),
    )
    ins = 'Gire a peça virada. Em cada giro, compare com a original.'
    if (n < 3) need = 'Ainda falta testar um giro. Toque em “Girar ¼” e compare.'
  } else if ([20, 22, 27, 108].includes(i)) {
    let shape =
      i === 22
        ? [
            [0, 1],
            [1, 1],
            [2, 1],
          ]
        : [
            [0, 0],
            [0, 1],
            [0, 2],
            [1, 2],
          ]
    let show = (ops) =>
      svg(
        160,
        160,
        shape
          .map(([u, t], j) => {
            for (let op of ops) [u, t] = op ? [2 - u, t] : [2 - t, u]
            return rect(8 + 48 * u, 8 + 48 * t, 47, 47, j ? mint : gold)
          })
          .join(''),
      )
    H = mat(
      '<div class=duo>' +
        show(b) +
        show(a) +
        '</div>' +
        cards(
          tap('Girar ¼', 's.a.push(0)') +
            tap('Espelhar', 's.a.push(1)') +
            (i === 108
              ? tap(
                  'Guardar',
                  's.b=s.a;s.a=[]',
                  false,
                  ['01', '10'].includes(a.join('')) ? '' : 'disabled',
                )
              : tap('Voltar ao começo', 's.a=[]', false, L ? '' : 'disabled')),
        ) +
        note(
          i === 27
            ? '4 quadradinhos. O contorno tem 10 lados.'
            : L
              ? 'Você fez: ' + a.map((j) => (j ? 'espelhar' : 'girar')).join(', depois ') + '.'
              : 'A peça da direita ainda não mudou.',
        ),
    )
    ins = {
      20: 'Meia volta são dois giros de ¼. Gire a peça da direita e compare com a da esquerda.',
      22: 'Gire a fila da direita e compare com a da esquerda.',
      27: 'Gire e espelhe a peça da direita. O número de quadradinhos mudou? E o contorno?',
    }[i]
  } else if (i === 21 || i === 25) {
    const count = i === 25 ? 3 : 4
    H = mat(
      paint(4, 4, 50) +
        cards(tap('Guardar forma', 'saveShape(' + count + ')') + reset('Limpar')) +
        (L ? '' : note('As formas que você guardar ficam aqui embaixo.')) +
        cards(
          b
            .map((forma) => {
              const casas = forma.split(',').map((t) => [t % 4, Math.floor(t / 4)])
              return pecaSolta(casas)
            })
            .join(''),
        ),
    )
    ins = 'Toque em ' + count + ' casas que se encostam por um lado. Depois guarde a forma.'
  } else if (i === 43) {
    H = mat(
      cards(
        PECAS.map(([nome, casas], j) =>
          tap(
            pecaSolta(meiaVolta(casas, s.v[j]), casas) + nome,
            's.v[' + j + ']=1-(s.v[' + j + ']||0)',
            !!s.v[j],
            'aria-label="' + nome + (s.v[j] ? ', com meia volta' : '') + '"',
          ),
        ).join(''),
      ) + note('A sombra pontilhada mostra como a peça estava.'),
    )
    ins = 'Toque em cada peça para dar meia volta. Ela cobre a sombra inteira?'
  } else if (i === 44) {
    const [nome, casas] = PECAS[s.pick],
      tem = (u, t) => casas.some(([c, l]) => c === u && l === t),
      X = (u) => 45 + 50 * u,
      Y = (t) => 20 + 50 * t
    H = mat(
      cards(PECAS.map(([t], j) => tap(t, 's.pick=' + j, j === s.pick)).join('')) +
        svg(
          290,
          190,
          casas.map(([u, t]) => rect(X(u), Y(t), 50, 50, '#cfe1ff', 0)).join('') +
            '<g stroke="#bf2363" stroke-width="6">' +
            casas
              .map(
                ([u, t]) =>
                  (tem(u, t - 1) ? '' : path('M' + (X(u) + 5) + ' ' + Y(t) + 'h40')) +
                  (tem(u, t + 1) ? '' : path('M' + (X(u) + 5) + ' ' + Y(t + 1) + 'h40')) +
                  (tem(u - 1, t) ? '' : path('M' + X(u) + ' ' + (Y(t) + 5) + 'v40')) +
                  (tem(u + 1, t) ? '' : path('M' + X(u + 1) + ' ' + (Y(t) + 5) + 'v40')),
              )
              .join('') +
            '</g>',
        ) +
        note(nome + '. Cada risco vermelho é 1 lado do contorno.'),
    )
    ins = 'Toque em uma peça e conte os riscos vermelhos. Compare as cinco.'
  } else if (i === 45) {
    const cores = ['#a9ddff', '#b5edc9', '#ffd877', '#ffc1ba', '#d6c4ff'],
      virada = PECAS[s.pick][1].map(([u, t]) => {
        for (let j = 0; j < n % 4; j++) [u, t] = [-t, u]
        return [m ? -u : u, t]
      }),
      topo = Math.min(...virada.map((t) => t[1])),
      esquerda = Math.min(...virada.filter((t) => t[1] === topo).map((t) => t[0])),
      casas = virada.map(([u, t]) => [u - esquerda, t - topo]),
      recuo = 12 - 23 * Math.min(...casas.map((t) => t[0]))
    window.lay = (j) => {
      const posta = s.pieces.findIndex((t) => t?.includes(j))
      if (posta >= 0) {
        delete s.pieces[posta]
        s.pick = posta
        change()
        return
      }
      const pts = casas.map(([u, v]) => [(j % 5) + u, Math.floor(j / 5) + v]),
        ids = pts.map(([u, v]) => v * 5 + u)
      if (
        pts.some(([u, v]) => u < 0 || u >= 5 || v >= 4) ||
        s.pieces.some((p, t) => t !== s.pick && p?.some((z) => ids.includes(z)))
      )
        return msg('A peça não cabe aqui. Gire ou escolha outra casa.')
      s.pieces[s.pick] = ids
      s.n = s.m = 0
      s.pick = range(5).find((t) => !s.pieces[t]) ?? s.pick
      change()
    }
    const cobertas = s.pieces.flat().filter(Number.isInteger),
      escuras = cobertas.filter((t) => t % 2 === 0).length
    H = mat(
      cards(
        PECAS.map(([nome], j) =>
          tap(nome + (s.pieces[j] ? ' ✓' : ''), 's.pick=' + j + ';s.m=s.n=0', j === s.pick),
        ).join(''),
      ) +
        cards(
          '<span class="previewPiece">' +
            svg(
              120,
              108,
              casas
                .map(([u, v]) => rect(recuo + 23 * u, 8 + 23 * v, 23, 23, cores[s.pick], 1))
                .join('') + tx(recuo + 12, 26, '★', 16),
            ) +
            '</span>' +
            tap('Girar', 's.n++') +
            tap('Espelhar', 's.m=1-s.m'),
        ) +
        grid(
          5,
          rep(20, (j) => {
            const id = s.pieces.findIndex((t) => t?.includes(j))
            return btn(
              id < 0 ? '·' : PECAS[id][0][0],
              'lay(' + j + ')',
              false,
              'aria-label="Casa ' +
                (j + 1) +
                (j % 2 ? ' clara' : ' escura') +
                '" style="color:#152943;background:' +
                (id >= 0 ? cores[id] : j % 2 ? 'white' : '#b7cbee') +
                ';' +
                (j % 2 ? '' : 'box-shadow:inset 0 -5px #40578c') +
                '"',
            )
          }),
          46,
        ) +
        note(
          'Cobertas: ' +
            escuras +
            ' escuras e ' +
            (cobertas.length - escuras) +
            ' claras. Livres: ' +
            (20 - cobertas.length) +
            '.',
        ),
    )
    ins =
      'Escolha uma peça e toque onde vai a estrela dela. Toque na peça do tabuleiro para tirar. As casas escuras têm uma faixa azul.'
  } else if (i === 23) {
    H = mat(
      grid(
        n ? 6 : 3,
        rep(6, (j) => num('■', j < 3)),
        53,
      ) + tap('Mover os pedaços', 's.n=1-s.n'),
    )
    ins = 'Mova os pedaços e conte os quadradinhos outra vez.'
  } else if (i === 24) {
    H =
      svg(
        250,
        178,
        '<path d="M28 14H178V164H28Z" stroke-dasharray="5 4" stroke="#7891bc"/>' +
          path('M28 164L78 14H178V164Z', mint) +
          path(n ? 'M178 164V14H228Z' : 'M28 164V14H78Z', gold),
      ) + tap(n ? 'Repor recorte' : 'Mover recorte', 's.n=1-s.n')
    ins = 'Mova o recorte e compare as duas figuras.'
  } else if (i === 141) {
    const shape = [[0], [0], [0, 1], [0, 1, 7], [0, 1, 7, 2, 8]]
    const layer = (off, example) =>
      grid(
        3,
        rep(6, (j) => {
          let id = j + off,
            t = s.pieces.findIndex((u) => u?.includes(id))
          if (example)
            return (
              '<b style="border-radius:6px;padding:6px;background:' +
              (shape[s.pick].includes(id) ? gold : '#e0e7f3') +
              '">' +
              (id === shape[s.pick][0] ? '★' : '·') +
              '</b>'
            )
          return btn(
            t < 0 ? '·' : t + 1,
            'place(' + id + ')',
            false,
            t < 0
              ? ''
              : 'style="background:' +
                  ['#88dfca', '#a6c3ff', '#ffac92', '#d7bcff', '#8ae591'][t] +
                  '"',
          )
        }),
        example ? 32 : 48,
      )
    window.place = (id) => {
      let p = shape[s.pick],
        offset = id - p[0],
        cells = p.map((j) => j + offset)
      if (
        cells.some(
          (j, k) =>
            j < 0 ||
            j >= 12 ||
            (j % 3) - (p[k] % 3) !== (id % 3) - (p[0] % 3) ||
            (Math.floor(j / 3) % 2) - (Math.floor(p[k] / 3) % 2) !==
              (Math.floor(id / 3) % 2) - (Math.floor(p[0] / 3) % 2) ||
            s.pieces.some((u, l) => l !== s.pick && u?.includes(j)),
        )
      )
        return msg('A peça ' + (s.pick + 1) + ' não cabe aí. Escolha outro lugar para a estrela.')
      s.pieces[s.pick] = cells
      s.pick = range(5).find((j) => !s.pieces[j]) ?? s.pick
      change()
    }
    H =
      cards(
        rep(5, (j) =>
          tap('Peça ' + (j + 1) + (s.pieces[j] ? ' ✓' : ''), 's.pick=' + j, j === s.pick),
        ),
      ) +
      cards(
        box('Peça · base e topo', cards(layer(0, true) + layer(6, true))) +
          box('Base', layer(0, false)) +
          box('Topo', layer(6, false)),
      ) +
      tap('Retirar peça', 'delete s.pieces[s.pick]')
    ins =
      'Escolha a peça e toque onde fica o cubo ★. A miniatura mostra a base à esquerda e o topo à direita.'
    const falta = range(5).find((j) => !s.pieces[j])
    if (falta !== undefined) need = 'Falta pôr a peça ' + (falta + 1) + ' na caixa.'
    why =
      'As duas camadas ficaram cheias. São 3 × 2 = 6 cubinhos em cada uma: 6 + 6 = 12 cubinhos, sem sobrar espaço.'
  } else if (i === 107) {
    let u = s.stack.slice(0, 4),
      front = [Math.max(u[0], u[2]), Math.max(u[1], u[3])],
      side = [Math.max(u[0], u[1]), Math.max(u[2], u[3])]
    H = mat(
      grid(
        2,
        rep(4, (j) => tap(u[j], 's.stack[' + j + ']=(s.stack[' + j + ']+1)%3', u[j])),
        64,
      ) +
        '<div class=duo>' +
        box('Frente', cubes(front)) +
        box('Lado', cubes(side)) +
        '</div>' +
        tap('Guardar esta montagem', 's.b=s.stack.slice(0,4)') +
        note(
          cardMode
            ? 'Os números mostram a altura das pilhas, vistas de cima.'
            : b.length
              ? 'A frente ' +
                (front.join() === [Math.max(b[0], b[2]), Math.max(b[1], b[3])].join()
                  ? 'está igual à da montagem guardada'
                  : 'mudou') +
                '. Antes eram ' +
                b.reduce((p, t) => p + t) +
                ' cubos. Agora são ' +
                u.reduce((p, t) => p + t) +
                '.'
              : 'Agora são ' + u.reduce((p, t) => p + t) + ' cubos.',
        ),
    )
    ins =
      'Toque em uma pilha para mudar a altura. A frente e o lado precisam continuar com duas torres de 2.'
  } else if (i === 57 || i === 59) {
    H = mat(
      cap('↑ Norte') +
        grid(
          1,
          (i === 57
            ? ['Parque', 'Praça', 'Padaria']
            : ['Debinha', '1', '2', 'Árvore', '4', '5', 'Tesouro']
          )
            .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
            .join(''),
          160,
        ) +
        cap('Sul ↓'),
    )
    ins = 'Toque nos lugares por onde Debinha passa, na ordem.'
  } else if (i === 64) {
    const pessoa = (x0, nome, olha) =>
      '<g transform="translate(' +
      x0 +
      ' 106) rotate(' +
      olha * 90 +
      ')">' +
      path('M0 -52L13 -32H-13Z', blue) +
      path('M34 -8H52V-17L70 0L52 17V8H34Z', red) +
      '<ellipse rx="30" ry="15" fill="#b9ddff"/>' +
      pt(0, -3, 14, '#8a5a34') +
      '</g>' +
      tx(x0, 196, nome, 16)
    H =
      svg(
        390,
        206,
        path('M195 24L204 52H186Z', red) +
          path('M195 52V84') +
          tx(195, 16, 'Norte', 16) +
          pessoa(88, 'Pessoa 1', 0) +
          pessoa(302, 'Pessoa 2', 1 + n),
      ) +
      (cardMode ? '' : cards(tap('Virar a pessoa 2', 's.n++'))) +
      note('Azul: a frente. Vermelho: a direita.')
    ins = 'Vire a pessoa 2 e olhe a seta vermelha. O norte mudou de lugar?'
  } else if ([60, 62].includes(i)) {
    H =
      svg(
        240,
        220,
        pt(120, 110, 86, '#d5e5ff') +
          tx(120, 18, 'Norte') +
          tx(120, 216, 'Sul') +
          tx(214, 116, 'Leste', 14) +
          tx(25, 116, 'Oeste', 14) +
          '<g transform="rotate(' +
          n * 90 +
          ' 120 110)">' +
          path('M120 44L145 135L120 122L95 135Z', blue) +
          path('M145 100H160V90L184 110L160 130V120H145Z', red) +
          '</g>',
      ) + tap('Virar ¼', 's.n++')
    ins = 'Azul é a frente e vermelho é a sua direita. Mude a direção inicial.'
  } else if (g >= 10 && g <= 13) {
    let [cols, rows] =
      i === 58 ? [2, 4] : i === 61 ? [4, 0] : i === 76 ? [2, 2] : g === 13 ? [x, 2] : [3, 2]
    H = route(cols, rows)
    ins =
      g === 13
        ? 'Trace um caminho e guarde. Depois faça outro diferente.'
        : i === 41
          ? 'Trace um caminho com → e ↑. As letras dele aparecem embaixo do mapa.'
          : g === 11
            ? 'Trace um caminho com → e ↑ e guarde. Depois faça outro diferente.'
            : i === 76
              ? 'Desvie das pedras escuras. Use ↶ para desfazer um passo.'
              : 'Use as setas para traçar o caminho. O norte fica para cima.'
    if (i === 58)
      ins = 'Use as setas na ordem da pergunta. A bolinha verde mostra onde você começou.'
    if (i === 61) {
      ins = 'Ande da escola até a biblioteca. Conte 100 metros a cada passo.'
      H += note('Cada passo vale 100 metros.')
    }
    if (i === 41)
      H +=
        grid(3, LISTA.map((t) => '<b>' + [...t].join(' ') + '</b>').join(''), 120) +
        note('Os 9 caminhos que Debinha escreveu.')
    if (i === 76) {
      q =
        'Vá da bolinha verde até a estrela, sem passar pelas pedras. Qual é o menor número de passos?'
      correct = 4
      why =
        'A estrela fica 2 quadras acima e 2 à direita. Todo caminho usa pelo menos 2 + 2 = 4 passos.'
      quase = (t) =>
        t < 4
          ? 'Com ' +
            t +
            ' passos você ainda não chega. A estrela fica 2 para cima e 2 para a direita.'
          : 'Dá para chegar com menos de ' + t + ' passos.'
    }
  } else if (i === 35) {
    H = mat(
      grid(
        7,
        ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((t) => '<b>' + t + '</b>').join('') +
          rep(30, (j) => btn(j + 1, 'toggle(' + j + ')', a.includes(j))),
        48,
      ),
    )
    ins = 'Toque nas segundas-feiras. O dia 1 é a primeira.'
  } else if (i === 133) {
    const X = (j) => 36 + j * 62,
      quadro = cardMode ? (h) => h : mat
    H = quadro(
      svg(
        382,
        110,
        rep(
          n,
          (j) =>
            path('M' + X(j) + ' 48Q' + (X(j) + 31) + ' 2 ' + X(j + 1) + ' 48') +
            path(
              'M' + (X(j + 1) - 9) + ' 41L' + X(j + 1) + ' 49L' + (X(j + 1) + 1) + ' 36',
              'none',
            ),
        ) +
          ['28', '29', '30', '1', '2', '3']
            .map(
              (t, j) =>
                rect(X(j) - 23, 52, 46, 50, j <= n ? gold : 'white') +
                tx(X(j), 76, t, 19) +
                tx(X(j), 94, j < 3 ? 'abril' : 'maio', 13),
            )
            .join(''),
      ) +
        cards(
          tap('Voltar um dia', 's.n=Math.max(0,s.n-1)') +
            tap('Pular um dia', 's.n=Math.min(5,s.n+1)'),
        ) +
        note('Dias que se passaram: ?'),
    )
    ins = 'Pule de uma data para a outra até 3 de maio. Conte os saltos.'
  } else if (g === 14 || i === 74) {
    const [total, passo, base = 0] = { 30: [5, 10], 34: [7, 2], 74: [10, 4, 5] }[i] ?? [x, y],
      // Quando a pergunta é quantas marcas ou quantos saltos, elas aparecem conforme a criança anda.
      conta = [30, 34, 94].includes(i),
      fim = base + (total - 1) * passo,
      texto = (j) =>
        conta
          ? base + j * passo
          : i === 92
            ? j === 0
              ? '0 s'
              : j === total - 1
                ? '12 s'
                : ''
            : j < (i === 74 ? 3 : 2)
              ? base + j * passo
              : '?'
    H = mat(
      svg(
        360,
        105,
        (conta ? path('M25 53H335') + tx(335, 90, fim, 16) : '') +
          rep(total, (j) => {
            const dx = 310 / (total - 1),
              u = 25 + dx * j
            if (conta && j > n) return ''
            return (
              (j && !conta ? path('M' + (u - dx) + ' 53H' + u) : '') +
              pt(u, 53, 11, j <= n ? gold : 'white') +
              (conta && j === total - 1 ? '' : tx(u, j % 2 ? 90 : 24, texto(j), 16))
            )
          }),
      ) +
        cards(
          tap('↶', 's.n=Math.max(0,s.n-1)', false, n ? '' : 'disabled') +
            tap(
              i === 30
                ? 'Próxima árvore'
                : i === 34
                  ? 'Mais um passo'
                  : i === 74
                    ? 'Mais um salto'
                    : i === 92
                      ? 'Próxima piscada'
                      : 'Próximo toque',
              's.n=Math.min(' + (total - 1) + ',s.n+1)',
              false,
              n < total - 1 ? '' : 'disabled',
            ),
        ) +
        (conta || cardMode
          ? ''
          : note((i === 74 ? 'Saltos' : 'Intervalos') + ' até aqui: ' + n + '.')),
    )
    ins = {
      30: 'Plante de 10 em 10 metros até o fim da rua. Depois conte as árvores.',
      34: 'Suba de 2 em 2 degraus até o 12. Depois conte os passos, sem contar o chão.',
      74: 'Dê um salto de cada vez até o 10º número.',
      92: 'Avance uma piscada de cada vez até o fim dos 12 segundos.',
      94: 'Avance de 5 em 5 segundos até o 30. Depois conte os toques.',
    }[i]
    if (!ins)
      ins = 'Avance um toque de cada vez até o ' + total + 'º. Quanto tempo dura cada intervalo?'
  } else if (g === 15) {
    if ([65, 66, 71].includes(i)) {
      const mes = i === 71,
        aberto = mes ? 7 : 15
      H = mat(
        grid(
          mes ? 7 : 5,
          (mes ? ['S', 'D', 'S', 'T', 'Q', 'Q', 'S'].map((t) => '<b>' + t + '</b>').join('') : '') +
            rep(mes ? 30 : 35, (j) =>
              btn(j < aberto ? j + 1 : '·', 'toggle(' + j + ')', a.includes(j)),
            ),
          54,
        ),
      )
      ins = mes
        ? 'Só a primeira semana está escrita. Marque as terças-feiras a partir do dia 4.'
        : 'Só as três primeiras linhas estão escritas. Descubra como as outras continuam.'
    } else {
      let size = 1 + n
      let art =
        i === 68
          ? paint(size, size, 35)
          : i === 69
            ? cards(rep(size, (j) => num(j < 4 ? 6 * (j + 1) : '?')))
            : i === 70
              ? rep(size, (j) => cards(dots(j + 1)))
              : svg(
                  20 + size * 46,
                  70,
                  rep(
                    size,
                    (j) =>
                      rect(10 + 46 * j, 10, 46, 46, '#cfe1ff', 0) +
                      pt(10 + j * 46, 10, 5, gold) +
                      pt(10 + j * 46, 56, 5, gold),
                  ) +
                    pt(10 + 46 * size, 10, 5, gold) +
                    pt(10 + 46 * size, 56, 5, gold),
                )
      H = mat(
        art +
          cards(
            tap('−', 's.n=Math.max(0,s.n-1)') +
              num((i === 69 ? 'Número ' : i === 70 ? 'Andar ' : 'Etapa ') + size) +
              tap('+', 's.n=Math.min(' + (i === 68 ? 4 : 7) + ',s.n+1)'),
          ),
      )
      ins = {
        68: 'Avance uma etapa de cada vez. Quantos canteiros entram?',
        69: 'Ande até o 8º número. Some 6 a cada passo.',
        70: 'Ponha um andar de cada vez e conte as latas.',
      }[i]
      if (!ins) ins = 'Ponha um quadrado de cada vez. Quantos palitos novos ele usa?'
    }
  } else if (g === 16) {
    const figuras = ['?', '★', '●', '■']
    if (i < 52) {
      const tabuas = Math.min(12, 6 + 3 * n)
      H =
        svg(
          tabuas * 30 + 16,
          112,
          rect(4, 34, tabuas * 30 + 8, 9, '#c79a6b', 0) +
            rect(4, 66, tabuas * 30 + 8, 9, '#c79a6b', 0) +
            rep(
              tabuas,
              (j) =>
                path('M' + (11 + 30 * j) + ' 22l12 -14l12 14v66h-24Z', j % 3 === 2 ? gold : blue) +
                tx(23 + 30 * j, 107, j + 1, 14),
            ),
        ) +
        cards(tap('Mais 3 tábuas', 's.n=Math.min(2,s.n+1)', false, tabuas < 12 ? '' : 'disabled'))
      ins = 'Olhe as cores, uma tábua de cada vez. A cerca continua sempre do mesmo jeito.'
    } else {
      window.trocaFigura = (j) => {
        s.v[j] = ((s.v[j] || 0) + 1) % 4
        change()
      }
      H = mat(
        cap('O padrão') +
          cards([1, 2, 3].map((t) => num(figuras[t])).join('')) +
          grid(
            3,
            rep(6, (j) =>
              j
                ? btn(
                    x + j + 'ª ' + figuras[s.v[j] || 0],
                    'trocaFigura(' + j + ')',
                    !!s.v[j],
                    'aria-label="Posição ' +
                      (x + j) +
                      ', ' +
                      ['vazia', 'estrela', 'círculo', 'quadrado'][s.v[j] || 0] +
                      '"',
                  )
                : '<b>' + x + 'ª ' + figuras[1 + ((x - 1) % 3)] + '</b>',
            ),
            88,
          ),
      )
      ins =
        'A figura da ' + x + 'ª posição já está pronta. Toque nas outras para continuar o padrão.'
    }
  } else if (i === 31) {
    H = mat(
      cards(rep(12, (j) => btn(j + 1, 'toggle(' + j + ')', a.includes(j)))) +
        note('Marque o que quiser separar.'),
    )
    ins = 'Toque nas páginas que têm 2 algarismos. As outras têm só 1.'
  } else if (g === 17) {
    window.guardarNumero = () => {
      const t = a.join('')
      if (L < 3) return msg('Escolha os 3 algarismos primeiro.')
      if (b.includes(t)) return msg('O ' + t + ' já está na lista.')
      if (!a[0] && i !== 81)
        return msg(
          i === 80
            ? 'Dedé não contou o ' + t + '. Quantas centenas ele tem?'
            : 'Com o zero na frente, ' + t + ' é o mesmo que ' + Number(t) + '.',
        )
      b.push(t)
      s.a = []
      change()
    }
    H = mat(
      cap(i === 81 ? 'A senha' : 'Centena, dezena, unidade') +
        cards(rep(3, (j) => num(a[j] ?? '?'))) +
        cards(
          DADOS[i].map((t) => btn(t, 'toggle(' + t + ')', a.includes(t))).join('') +
            btn('Guardar', 'guardarNumero()'),
        ) +
        (b.length ? cards(b.map((t) => num(t)).join('')) : ''),
    )
    ins =
      'Toque nos algarismos para ' +
      (i === 81 ? 'formar uma senha' : 'formar um número') +
      ' e guarde. Depois forme outro.'
  } else if (i === 37) {
    H = mat(
      grid(
        4,
        '<b></b>' +
          rep(3, (j) => '<b>Bermuda ' + (j + 1) + '</b>') +
          rep(
            2,
            (j) =>
              '<b>Camiseta ' +
              (j + 1) +
              '</b>' +
              rep(3, (t) => {
                const id = 3 * j + t
                return btn(
                  a.includes(id) ? '✓' : '·',
                  'toggle(' + id + ')',
                  a.includes(id),
                  'aria-label="Camiseta ' + (j + 1) + ' com bermuda ' + (t + 1) + '"',
                )
              }),
          ),
        86,
      ),
    )
    ins = 'Cada casa é uma roupa: uma camiseta com uma bermuda. Marque as que dá para montar.'
  } else if (i === 39 || i === 115) {
    const amigos = 'ABCD'
    window.amigo = (j) => {
      if (a.includes(j) || !L) return toggle(j)
      const dupla = [a[0], j].sort().join('')
      s.a = []
      const repetida = b.includes(dupla)
      if (!repetida) b.push(dupla)
      change()
      const nome = [...dupla].map((k) => amigos[k])
      if (repetida)
        msg(
          'A dupla ' +
            nome.join('') +
            ' já está na lista. ' +
            nome.join('') +
            ' e ' +
            nome.reverse().join('') +
            ' são a mesma dupla.',
        )
    }
    H = mat(
      cap('Amigos') +
        cards(rep(4, (j) => btn(amigos[j], 'amigo(' + j + ')', a.includes(j)))) +
        note(b.length ? 'Duplas que você já formou' : 'As duplas que você formar ficam aqui.') +
        (b.length
          ? cards(
              b.map((d) => num([...d].map((k) => amigos[k]).join(' e '))).join('') +
                tap('Limpar', 's.a=[];s.b=[]'),
            )
          : ''),
    )
    ins = 'Toque em dois amigos para formar uma dupla. Ache todas, sem repetir.'
    if (!b.length) need = 'Toque em dois amigos para formar a primeira dupla.'
  } else if (g === 18) {
    const abc = 'ABCDEFG',
      dupla = i === 114 || i === 116,
      valem = (j) => range(x).filter((t) => t !== j && (!dupla || t > j))
    window.linhaToda = (j) => {
      const ids = valem(j).map((t) => j * x + t)
      s.a = ids.every((t) => a.includes(t))
        ? a.filter((t) => !ids.includes(t))
        : [...new Set([...a, ...ids])]
      change()
    }
    H = mat(
      cap(
        i === 116
          ? 'A com B é o mesmo jogo que B com A'
          : dupla
            ? 'AB e BA são a mesma dupla'
            : 'AB e BA são códigos diferentes',
      ) +
        grid(
          x + 1,
          '<b></b>' +
            rep(x, (j) => '<b>' + abc[j] + '</b>') +
            rep(
              x,
              (j) =>
                (valem(j).length && !cardMode
                  ? btn(
                      abc[j],
                      'linhaToda(' + j + ')',
                      false,
                      'aria-label="Marcar a linha toda da letra ' + abc[j] + '"',
                    )
                  : '<b>' + abc[j] + '</b>') +
                rep(x, (t) => {
                  const id = j * x + t
                  return btn(
                    a.includes(id) ? '✓' : valem(j).includes(t) ? '·' : '×',
                    'toggle(' + id + ')',
                    a.includes(id),
                    valem(j).includes(t) ? 'aria-label="' + abc[j] + abc[t] + '"' : 'disabled',
                  )
                }),
            ),
          43,
        ),
    )
    ins =
      'Cada casa junta a letra da linha com a da coluna. Toque na letra da linha para marcar a linha toda.'
  } else if (i === 77) {
    q =
      'A tabela mostra os livros que duas salas pegaram em três dias. A sala B pegou mais no total. Dá para ter certeza de que ela vai pegar mais também na quinta-feira?'
    opts = [
      'Sim, porque ela tem o maior total',
      'Não, faltam os dados de quinta',
      'Só se quinta for igual a quarta',
    ]
    correct = 1
    why =
      'A tabela conta só o que já aconteceu em três dias. Na quinta, qualquer uma das duas salas pode pegar mais.'
    quase = (t) =>
      t === opts[0]
        ? 'O total é de segunda a quarta. A quinta ainda não está na tabela.'
        : 'Na quarta foi a sala A que pegou mais: 14 contra 10.'
    H = mat(
      table(
        ['Dia', 'Sala A', 'Sala B'],
        [
          ['Seg', 8, 12],
          ['Ter', 6, 9],
          ['Qua', 14, 10],
        ],
      ) +
        note('Uma quinta-feira possível. Toque para ver outra:') +
        tap(n ? 'Sala A: 0, sala B: 20' : 'Sala A: 20, sala B: 0', 's.n=1-s.n'),
    )
    ins = 'Toque na quinta-feira para trocar os números. As duas podem acontecer?'
  } else if (i === 52) {
    const v = SEMANA[52].map((_, d) => Math.min(8, s.v[d] || 0)),
      errada = v.findIndex((t, d) => t !== SEMANA[52][d])
    window.barra = (d, t) => {
      s.k = d
      s.v[d] = t
      change()
    }
    H =
      tabelaDaSemana(SEMANA[52], 'Copos') +
      graficoDaSemana({
        valores: v,
        linhas: 8,
        unidade: 1,
        rotulos: v.map((t) => t || ''),
        tocar: range(7),
      }) +
      note('Cada quadradinho vale 1 copo.')
    ins = 'Toque no gráfico, na altura certa de cada dia. Use a tabela.'
    if (errada >= 0)
      need = v[errada]
        ? 'A barra de ' +
          semana[errada][1] +
          ' mostra ' +
          v[errada] +
          '. Na tabela são ' +
          SEMANA[52][errada] +
          '.'
        : 'Falta a barra de ' + semana[errada][1] + '. Toque no gráfico, na altura certa.'
  } else if (i === 53) {
    const t = Math.min(8, s.v[3] || 0)
    window.barra = (_, u) => {
      s.v[3] = u
      change()
    }
    H =
      tabelaDaSemana(SEMANA[53], 'Min') +
      graficoDaSemana({
        valores: SEMANA[53].map((u, d) => (d === 3 ? t : u / 5)),
        linhas: 8,
        unidade: 5,
        rotulos: SEMANA[53].map((u, d) => (d === 3 ? '?' : u)),
        tocar: [3],
        marcados: [3],
      }) +
      cards(
        tap('−', 's.v[3]=Math.max(0,(s.v[3]||0)-1)', false, 'aria-label="Tirar um quadradinho"') +
          num('Quinta') +
          tap('+', 's.v[3]=Math.min(8,(s.v[3]||0)+1)', false, 'aria-label="Pôr um quadradinho"'),
      )
    ins = 'Monte a barra de quinta-feira até 35 minutos. Conte os quadradinhos.'
    if (t !== 7)
      need = t
        ? 'A barra de quinta mostra ' + t * 5 + ' minutos. Na tabela são 35.'
        : 'Falta a barra de quinta-feira. Monte até 35 minutos.'
  } else if (i === 54) {
    const soma = a.reduce((p, d) => p + SEMANA[54][d], 0)
    H =
      graficoDaSemana({
        valores: SEMANA[54].map((t) => t / 2),
        linhas: 10,
        unidade: 2,
        rotulos: SEMANA[54],
        marcados: a,
      }) +
      (cardMode
        ? ''
        : cards(semana.map(([t], d) => btn(t, 'toggle(' + d + ')', a.includes(d))).join('')) +
          note(L ? 'Nos dias marcados, ela leu ' + soma + ' páginas.' : 'Nenhum dia marcado.'))
    ins = 'Marque os dias que você quer somar. Depois compare as duas partes da semana.'
  } else if (g === 19) {
    // Repartir por igual: cada quadradinho é uma página, ou um gol.
    const coisa = i === 122 ? 'gol' : 'página',
      nomes = i === 122 ? ['Jogo 1', 'Jogo 2', 'Jogo 3'] : ['1º dia', '2º dia', '3º dia', '4º dia'],
      inicio = { 121: [2, 4, 9], 122: [3, 5, 10], 123: [4, 6, 14, 0], 124: [5, 7, n] }[i],
      dias = i === 124 ? inicio : inicio.map((t, j) => s.v[j] ?? t),
      topo = 210,
      altura = 13
    window.mover = (j) => {
      s.v = dias.slice()
      if (k) s.v[j]++
      else if (!dias[j]) return msg('Aí não tem ' + coisa + ' para pegar. Toque em outra coluna.')
      else s.v[j]--
      s.k = 1 - k
      change()
    }
    H = mat(
      svg(
        70 * dias.length + 20,
        topo + 26,
        dias
          .map(
            (t, j) =>
              rep(t, (l) =>
                rect(22 + 70 * j, topo - altura * (l + 1), 46, altura, j % 2 ? gold : mint, 0),
              ) + tx(45 + 70 * j, topo + 20, i === 124 && j === 2 && !t ? '?' : t, 16),
          )
          .join('') +
          path('M10 ' + topo + 'H' + (70 * dias.length + 10)) +
          (i === 124
            ? '<path d="M10 ' +
              (topo - 8 * altura) +
              'H220" stroke="#bf2363" stroke-width="3" stroke-dasharray="7 5"/>'
            : ''),
      ) +
        (i === 124
          ? cards(
              tap('−', 's.n=Math.max(0,s.n-1)', false, 'aria-label="Menos uma página"') +
                num('3º dia') +
                tap('+', 's.n=Math.min(14,s.n+1)', false, 'aria-label="Mais uma página"'),
            ) + note('A linha marca 8 páginas.')
          : cards(
              nomes
                .slice(0, dias.length)
                .map((t, j) => btn(t, 'mover(' + j + ')'))
                .join(''),
            ) +
            note(
              k
                ? 'Você pegou 1 ' + coisa + '. Toque em quem vai receber.'
                : 'Toque em uma coluna para pegar 1 ' + coisa + '.',
            )),
    )
    ins =
      i === 124
        ? 'Aumente o 3º dia. O que passa da linha precisa completar o que falta nos outros dias.'
        : 'Passe de uma coluna para a outra até todas ficarem iguais.'
  } else if (g === 20) {
    const [primeiro, segundo] = {
        109: ['Bola', 'Natação'],
        110: ['Desenho', 'Canto'],
        111: ['Xadrez', 'Damas'],
        112: ['Gato', 'Cachorro'],
      }[i],
      fora = x - y - z + n
    H =
      svg(
        330,
        196,
        pt(115, 112, 78, '#8dc1ff') +
          '<g opacity=".65">' +
          pt(215, 112, 78, mint) +
          '</g>' +
          tx(92, 24, primeiro, 17) +
          tx(238, 24, segundo, 17) +
          tx(78, 120, i === 110 ? '?' : y - n, 25) +
          tx(252, 120, z - n, 25) +
          tx(165, 120, n, 26),
      ) +
      counter('nos dois', 'n', Math.min(y, z)) +
      note(
        i === 109
          ? 'Fora dos dois círculos: ?'
          : fora < 0
            ? 'Assim há mais alunos que os ' + x + ' da turma.'
            : 'Fora dos dois círculos: ' + fora + '.',
      )
    ins =
      i === 112
        ? 'Mude o número do meio até ficarem 2 alunos fora dos círculos.'
        : 'Ponha no meio quem faz as duas coisas. Os outros números mudam junto.'
  } else if (i === 95 || i === 132) {
    let small = 12,
      big = i === 95 ? 8 : 6
    H = mat(
      cap(i === 95 ? 'Peças de 10 centímetros' : 'Clipes pequenos') +
        tape(
          range(small).map((j) => [1, j < n ? mint : '#f2f5ff', '']),
          small,
        ) +
        cap(i === 95 ? 'Peças de 15 centímetros' : 'Clipes grandes') +
        tape(
          range(big).map((j) => [1, j < m ? gold : '#f2f5ff', '']),
          big,
        ) +
        cards(
          tap(i === 95 ? '+ 1 peça de 10' : '+ 1 pequeno', 's.n=Math.min(12,s.n+1)') +
            tap(i === 95 ? '+ 1 peça de 15' : '+ 1 grande', 's.m=Math.min(' + big + ',s.m+1)'),
        ),
    )
    ins = 'Preencha as duas fitas, uma peça de cada vez. Veja onde as peças terminam juntas.'
    if (i === 132)
      ins = ins
        .replace('uma peça', 'um clipe')
        .replace('as peças', 'os clipes')
        .replace('juntas', 'juntos')
  } else if (g === 21) {
    let total = i === 134 ? 12 : x,
      widths = i === 134 ? [4, 6, 12] : i === 105 ? [10] : [total, total / 2],
      cols = widths[n % widths.length],
      rows = total / cols
    H = mat(
      svg(
        20 + cols * 26,
        20 + rows * 26,
        rep(total, (j) =>
          rect(10 + (j % cols) * 26, 10 + Math.floor(j / cols) * 26, 26, 26, '#bcd4ff', 0),
        ) +
          '<rect x="10" y="10" width="' +
          cols * 26 +
          '" height="' +
          rows * 26 +
          '" stroke="#bf2363" stroke-width="4"/>',
      ) +
        cap(rows + ' por ' + cols) +
        (i === 105
          ? note('O contorno está em vermelho.')
          : cards(
              tap('Mudar a forma', 's.n++') +
                tap('Medir o contorno', 'if(!s.b.includes(' + cols + '))s.b.push(' + cols + ')'),
            ) +
            note(
              b
                .map((t) => total / t + ' por ' + t + ': contorno ' + 2 * (t + total / t))
                .join('. '),
            )),
    )
    ins =
      i === 105
        ? 'Conte os lados vermelhos: em cima, embaixo e nas pontas.'
        : 'Meça o contorno de cada forma. O número de quadradinhos é sempre ' + total + '.'
  } else if (i === 129) {
    H = mat(
      cap(n ? '1 centena e 10 dezenas' : '2 centenas') +
        cards(rep(2 - n, (j) => num(100))) +
        grid(
          5,
          rep(n * 10, (j) => num(10, true)),
          52,
        ) +
        tap(n ? 'Reagrupar' : 'Trocar uma centena', 's.n=1-s.n'),
    )
    ins = 'Faça a troca. O que muda e o que continua igual?'
    if (!n) need = 'Toque em “Trocar uma centena” e compare o antes e o depois.'
  } else if (g === 23) {
    const metadeAntes = [x, x / 2, x / 3],
      tercoAntes = [x, (x * 2) / 3, x / 3],
      // O que a pergunta quer saber fica com "?".
      texto = (lista, passo) =>
        i === 99 ? (passo === 2 ? 20 : '?') : i !== 98 && passo === 2 ? '?' : lista[passo],
      barra = (nome, lista, passo, chave, botoes, cor) =>
        cap(nome) +
        bar(lista[passo], x, cor, texto(lista, passo)) +
        tap(botoes[passo], 's.' + chave + '=(s.' + chave + '+1)%3')
    H = mat(
      (i === 99
        ? ''
        : barra(
            i === 98 ? 'Debinha' : 'Dedé',
            metadeAntes,
            n,
            'n',
            ['Usar a metade', 'Usar um terço do que sobrou', 'Começar de novo'],
            mint,
          )) +
        (i === 97 || i === 99
          ? barra(
              i === 97 ? 'Debinha' : 'Dedé',
              tercoAntes,
              m,
              'm',
              ['Usar um terço', 'Usar a metade do que sobrou', 'Começar de novo'],
              gold,
            )
          : ''),
    )
    ins = 'Faça uma parte de cada vez. Olhe quanto da barra continua colorido.'
  } else if (i === 75) {
    q = 'Conte todos os quadrados da parte azul, pequenos e grandes. Quantos são?'
    let side = 3 + n
    let positions = range(side).map((t) =>
      range((side - t) ** 2)
        .map((j) =>
          range((t + 1) ** 2).map(
            (p) =>
              (Math.floor(j / (side - t)) + Math.floor(p / (t + 1))) * side +
              (j % (side - t)) +
              (p % (t + 1)),
          ),
        )
        .filter((c) => c.every((j) => !a.includes(j))),
    )
    let matches = positions[m],
      current = matches[k % matches.length] || []
    correct = positions.reduce((p, j) => p + j.length, 0)
    window.fillCell = (j) => {
      s.k = 0
      picked = null
      toggle(j)
    }
    H = mat(
      grid(
        side,
        rep(side ** 2, (j) =>
          btn(
            a.includes(j) ? '·' : '',
            'fillCell(' + j + ')',
            false,
            'aria-label="Casa ' +
              (j + 1) +
              (a.includes(j) ? ' vazia' : ' preenchida') +
              '" style="border-radius:4px;aspect-ratio:1;background:' +
              (a.includes(j) ? 'white' : current.includes(j) ? gold : '#acd2ff') +
              '"',
          ),
        ),
        46,
      ) +
        cards(
          tap('Mudar o tamanho', 's.m=(s.m+1)%' + side + ';s.k=0') +
            tap('Mover', 's.k++', false, matches.length < 2 ? 'disabled' : '') +
            tap(n ? 'Malha menor' : 'Malha maior', 's.n=1-s.n;s.k=s.m=0;s.a=[];picked=null'),
        ) +
        note(
          matches.length
            ? 'Em amarelo, um quadrado de lado ' + (m + 1) + '.'
            : 'Não há quadrado de lado ' + (m + 1) + '.',
        ),
    )
    ins = 'Mova o quadrado amarelo e conte os lugares dele. Depois mude o tamanho e conte de novo.'
    quase = (t) =>
      t === positions[0].length
        ? 'Esses são só os quadrados de lado 1. Há quadrados maiores.'
        : t < correct
          ? 'Ainda faltam quadrados. Conte cada tamanho separado.'
          : 'São menos que ' + t + '. Algum quadrado foi contado duas vezes.'
    why =
      positions
        .filter((p) => p.length)
        .map((p, j) => 'De lado ' + (j + 1) + (p.length > 1 ? ' são ' : ' é ') + p.length)
        .join('. ') +
      '. Ao todo, ' +
      correct +
      (correct > 1 ? ' quadrados.' : ' quadrado.')
    if (!correct) need = 'A figura está vazia. Pinte pelo menos uma casa.'
  } else if (i === 101) {
    H = mat(
      svg(
        242,
        180,
        rep(n ? 16 : 4, (j) => {
          let side = n ? 4 : 2,
            u = j % side,
            v = Math.floor(j / side)
          return rect(
            121 - 20 * side + 40 * u,
            90 - 20 * side + 40 * v,
            40,
            40,
            [mint, gold, '#b6cdfc', '#faadb3'][Math.floor(u / 2) + 2 * Math.floor(v / 2)],
            0,
          )
        }),
      ) +
        cards(tap(n ? 'Voltar ao tamanho de antes' : 'Dobrar os lados', 's.n=1-s.n')) +
        note('Cada lado mede ' + (n ? 4 : 2) + ' centímetros.'),
    )
    ins = 'Dobre os lados. Conte os quadradinhos de antes e os de depois.'
    if (!n) need = 'Toque em “Dobrar os lados” e compare os dois tamanhos.'
  } else if (i === 135) {
    const largura = [100, 140, 180, 220, 60][n % 5],
      x0 = 150 - largura / 2,
      cantos = [
        [x0, 20, 1, 1],
        [x0 + largura, 20, -1, 1],
        [x0, 120, 1, -1],
        [x0 + largura, 120, -1, -1],
      ]
    H = mat(
      svg(
        300,
        152,
        rect(x0, 20, largura, 100, mint, 0) +
          cantos
            .map(([u, v, p, q]) =>
              path('M' + (u + 14 * p) + ' ' + v + 'v' + 14 * q + 'h' + -14 * p, 'white'),
            )
            .join('') +
          tx(150, 143, largura / 20 + ' cm', 16) +
          tx(x0 - 26, 76, '5 cm', 16),
      ) +
        cards(tap('Mudar a largura', 's.n++')) +
        note(
          '4 cantos retos. ' +
            (largura === 100 ? 'Os 4 lados são iguais.' : 'Os lados não são todos iguais.'),
        ),
    )
    ins = 'Mude a largura e olhe os lados e os cantos. Quando a figura é um quadrado?'
    if (!n) need = 'Toque em “Mudar a largura” e compare as figuras.'
  } else if (i === 120) {
    const triangulo = (x0, listras) =>
      '<g transform="translate(' +
      x0 +
      ' 0)">' +
      path('M48 4L92 84H4Z', '#ffdf83') +
      (listras
        ? rep(4, (k) => path('M' + (37 - k * 8) + ' ' + (26 + k * 15) + 'H' + (59 + k * 8)))
        : '') +
      '</g>'
    H = cardMode
      ? svg(
          330,
          94,
          rep(3, (j) => triangulo(12 + j * 107, true)),
        ) + note('Assim, a frase “todo cartão triangular é listrado” seria verdadeira.')
      : mat(
          cards(
            rep(3, (j) =>
              btn(
                svg(96, 89, triangulo(0, !a.includes(j))),
                'toggle(' + j + ')',
                a.includes(j),
                'aria-label="Cartão ' +
                  (j + 1) +
                  (a.includes(j) ? ', sem listras"' : ', listrado"'),
              ),
            ),
          ) +
            note('A frase “todo cartão triangular é listrado” é ' + (L ? 'falsa.' : 'verdadeira.')),
        )
    ins = 'Toque em um cartão para tirar ou pôr as listras. Quando a frase fica falsa?'
  }
  if (i === 108) {
    ins =
      'Na peça da direita, gire e espelhe. Guarde. Depois espelhe e gire. Onde ficou a marca amarela?'
    H += cards(
      tap('Desfazer', 's.a.pop()', false, L ? '' : 'disabled') +
        tap('Recomeçar a peça', 's.a=[]', false, L ? '' : 'disabled'),
    )
  }
  pose(0)
  stats()
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : 'Conferir'
  bulb.disabled = false
  board.inert = false
  answer.inert = false
  target = null
  options = []
  if (!trial && !sortMode && i !== 141 && i !== 46) {
    if (kind === 'numeric') options = v
    else if (opts.length) {
      options = opts
      target = correct
    } else {
      let step = correct >= 1000 ? 10 : correct >= 100 ? 10 : 1,
        count = cardMode ? 5 : 3
      let pool = i === 75 ? [(3 + n) ** 2 - L, correct - 1, correct + 1, correct + 2] : [2, 3, 5, 6]
      options = [
        ...new Set(
          [
            ...pool,
            correct - step,
            correct + step,
            correct + 2 * step,
            correct - 2 * step,
            correct + 3 * step,
            correct + 4 * step,
            correct + 5 * step,
          ].filter((t) => t >= 0 && t !== correct),
        ),
      ].slice(0, count - 1)
      target = (i * 7 + round + 1) % count
      options.splice(target, 0, correct)
    }
  }
  normal.innerText = q
  question.innerText = cardMode
    ? 'Cartão de desafio'
    : trial
      ? 'Teste sua ideia'
      : sortMode
        ? 'Organize as etapas'
        : ''
  instruction.innerText = cardMode
    ? 'Escolha uma resposta. Você pode testar sua ideia antes de conferir.'
    : ins
  board.className = 'board' + (cardMode ? ' cardFace' : '')
  board.innerHTML = cardMode ? '<div inert class=cardpreview>' + H + '</div>' : H
  if (cardMode)
    board.querySelectorAll('.cells button').forEach((e) => {
      let el = document.createElement('b')
      el.innerHTML = e.innerHTML
      e.replaceWith(el)
    })
  if (cardMode)
    board.querySelectorAll('button').forEach((e) => {
      e.hidden = true
    })
  if (
    cardMode &&
    !SO_UM[i] &&
    (!board.querySelector('svg,.tape,.cells') ||
      (board.innerText.trim().length < 3 && !board.querySelector('svg')))
  ) {
    board.innerHTML = mat(
      cap(title.startsWith('Avançado') ? games[game][0] : title) +
        cards(nums.length ? nums.map((t) => num(t)).join('') : mapIcons[game]) +
        note('Quais pistas ajudam a resolver?'),
    )
  }
  let j = cardMode ? choice : picked
  answer.className =
    'row' +
    (cardMode ? ' letters' : '') +
    (options.some((t) => String(t).length > 10) ? ' long' : '')
  answer.innerHTML = options
    .map((t, r) =>
      btn(
        (cardMode ? '<b>' + 'ABCDE'[r] + '</b> ' : '') +
          (typeof t === 'number' ? String(t).replace('.', ',') : t),
        'selectAnswer(' + r + ')',
        r === j,
        'id="op' + r + '" aria-pressed="' + (r === j) + '"',
      ),
    )
    .join('')
  let ids = games[g][round + 1]
  get('tray').innerHTML =
    (cardMode ? btn('Testar no brinquedo', 'openTest()') : '') +
    (!trial && ids.length > 1
      ? btn('Caso ' + ((version % ids.length) + 1) + ' de ' + ids.length + ' ▾', 'chooseCase()')
      : '')

  board.querySelectorAll('button').forEach((el, j) => {
    if (!el.hasAttribute('aria-label') && ['·', '✓', '', '↶'].includes(el.textContent.trim()))
      el.setAttribute('aria-label', el.textContent.trim() === '↶' ? 'Desfazer' : 'Casa ' + (j + 1))
    if (el.getAttribute('onclick')?.startsWith('toggle('))
      el.setAttribute('aria-pressed', el.classList.contains('on') ? 'true' : 'false')
  })
  get('speech').scrollTop = 0
  fit()
}
function verify() {
  if (trial) return backCard()
  if (won) return next()
  let j = cardMode ? choice : picked
  if (!cardMode && need) {
    pose(1)
    return msg(need)
  }
  if (options.length && j == null) {
    pose(1)
    return msg('Falta escolher uma resposta.')
  }
  const engano = conferir?.()
  if (engano) return wrong(...engano)
  if (target != null && options.length && j !== target) return wrong(quase?.(options[j]))
  if (
    i === 76 &&
    (preview?.a.length !== 4 ||
      preview.a.filter((t) => t === 0).length !== 2 ||
      preview.a.filter((t) => t === 1).length !== 2)
  ) {
    openTest()
    return msg('Mostre o caminho: trace os passos até a estrela. Depois volte ao cartão e confira.')
  }
  submitCase()
}
function submitCase() {
  const j = cardMode ? choice : picked
  let answer = options[j]
  if (i === 77 && j === 1) answer = 'Não, esses dados não bastam'
  if (sortMode) answer = JSON.stringify(s.a)
  if (i === 141) answer = ''
  if (i === 46)
    answer = LUGARES.map(
      ({ nome }, k) => (k ? nome.toLowerCase() : nome) + ' em ' + quadrado(s.p[k]),
    ).join(', ')
  get('play').inert = true
  check.innerText = 'Conferindo…'
  send({
    type: 'submit',
    id: i,
    answer: String(answer),
    helped,
    pieces: s.pieces,
    model: i === 76 ? preview : s,
  })
}
// O primeiro erro diz só o engano. Do segundo em diante vem também o próximo passo.
function wrong(engano, passo) {
  const j = cardMode ? choice : picked,
    novo = engano && !ditas.includes(engano),
    fala = novo ? [dizer(engano)] : []
  attempts++
  erros++
  remember()
  get('op' + j)?.classList.add('bad')
  pose(1)
  if (erros > 1 || !novo) fala.push(proxima([passo, ...dicas].filter(Boolean)))
  msg(fala.join(' '))
}
function result({ error, passed, feedback, lab }) {
  get('play').inert = false
  check.innerText = 'Conferir'
  if (error) return msg('Não consegui salvar. Confira a conexão e toque de novo.')
  if (!passed) return wrong(feedback)
  if (lab) activeLabs.add(i)
  finish(why || feedback)
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed, stored } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = !narracao
  for (const id of event.data.labs ?? []) activeLabs.add(id)
  canSave = stored
  if (progress?.cases && progress.last) book = progress
  for (const id of completed) book.cases[id] = { ...book.cases[id], complete: true }
  port.onmessage = (event) => result(event.data)
  menu()
})
