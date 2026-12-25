// Conferência feita na própria tela: devolve o que falta acertar, ou nada quando está certo.
let conferir = null
const ESCOLA = [4, 4],
  LUGARES = [
    {
      tipo: 'escola',
      nome: 'Escola',
      onde: ESCOLA,
      de: [2, 1],
      ponto: 'da casa',
      pista: '3 quadras ao norte e 2 a leste da casa',
      passo: 'Saia da casa. Suba 3 quadras e ande 2 para a direita.',
    },
    {
      tipo: 'padaria',
      nome: 'Padaria',
      onde: [4, 2],
      de: ESCOLA,
      ponto: 'da escola',
      pista: '2 quadras ao sul da escola',
      passo: 'Saia da escola. Desça 2 quadras.',
    },
    {
      tipo: 'praca',
      nome: 'Praça',
      onde: [1, 1],
      de: [2, 1],
      ponto: 'da casa',
      pista: '1 quadra a oeste da casa',
      passo: 'Saia da casa. Ande 1 quadra para a esquerda.',
    },
  ],
  CASA = ['casa', 'Casa', [2, 1]],
  // Os números das tabelas da semana, de segunda a domingo.
  SEMANA = {
    52: [6, 4, 7, 5, 8, 3, 2],
    53: [10, 20, 15, 35, 25, 40, 30],
    54: [12, 8, 15, 10, 20, 5, 14],
  }
function render() {
  let [q, v, exp, hints, opts, , kind, title, rubric] = data[i],
    nums = (q.match(/\d+/g) || []).map(Number),
    [x, y, z, w] = nums
  let { n, m, a, b, k, l } = s,
    L = a.length,
    H = '',
    ins = '',
    tip = questions[game],
    g = game,
    lab = kind === 'lab',
    home = i >= 40 && i <= 54
  correct = null
  why = exp
  need = ''
  conferir = null
  oral = kind === 'justification'
  sortMode = kind === 'ordering'
  cardMode = round === 2 && !trial && !oral && !sortMode && i !== 141
  const plus = (t, max, step = 1) => counter(t, 'n', max, step),
    reset = (t) => tap(t, 's.a=[]'),
    mark = (items, t) => mat(cap(t) + selectMark(items) + note(L + ' pistas marcadas')),
    bar = (amount, total, color = mint) => tape([[amount, color, amount]], total)
  // A história e a pergunta ficam juntas; nas investigações abertas, a história é a dica.
  if (home && !oral) q = q.replace('\n\n', ' ')
  else if (home) {
    let parts = q.split('\n\n')
    q = parts.pop()
    tip = parts.join(' ')
    why = (rubric[(i - 40) % 3] || rubric[0]).replace(/ \(0–\d\)/g, '') + '.'
  }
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
        const jaErrou = attempts > 0
        s.marks = [a.join()]
        change()
        if (!noInicio)
          return jaErrou
            ? 'Comece pelo cartão que diz de onde o robô sai e para onde ele olha.'
            : 'O robô ainda não está no mapa. Ele não sabe de onde sai.'
        const parou = trilha.at(-1)
        if (!fora && quadrado(parou) === quadrado(ESCOLA)) return ''
        return (
          (fora
            ? 'O robô passou de ' + quadrado(parou) + ' e saiu do mapa.'
            : 'O robô parou em ' + quadrado(parou) + '.') +
          (jaErrou
            ? ' Primeiro ele precisa andar 3 quadras para o norte. Que cartão faz isso?'
            : ' A escola fica em E4.')
        )
      }
    }
    if (i === 63)
      H =
        mapaDaCidade({
          marcas: [CASA, ['escola', 'Escola', ESCOLA]],
          trilha: andar([3, 'direita', 2]).trilha,
        }) + H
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
      const { nome, de, ponto, passo } = LUGARES[j],
        jaErrou = s.marks.includes(j)
      s.k = j
      if (!jaErrou) s.marks.push(j)
      change()
      return jaErrou
        ? passo
        : 'A ' +
            nome.toLowerCase() +
            ' está em ' +
            quadrado(s.p[j]) +
            '. Aí ela fica ' +
            distancia(de, s.p[j]) +
            ' ' +
            ponto +
            '.'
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
        ['Ana + Bia', '60 kg'],
        ['Bia + Caio', '70 kg'],
        ['Ana + Caio', '66 kg'],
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
          ['Ana + Bia', 60],
          ['Bia + Caio', 70],
          ['Ana + Caio', 66],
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
    ins = 'Escolha dois objetos e registre o resultado. Quem pode ser o mais pesado?'
  } else if (g === 2) {
    let start = n + 1,
      move = Math.min(m, start * 3)
    H = mat(
      cap('Coleção A') +
        bar(3 * start - move, 4 * start) +
        cap('Coleção B') +
        bar(start + move, 4 * start, gold) +
        cards(
          tap('−', 's.n=Math.max(0,s.n-1);s.m=0') +
            num('B começa com ' + start) +
            tap('+', 's.n=Math.min(8,s.n+1);s.m=0'),
        ) +
        tap(
          m ? 'Desfazer troca' : 'Passar ' + x + ' de A para B',
          's.m=s.m?0:' + x,
          m,
          3 * start < x ? 'disabled' : '',
        ),
    )
    ins = 'Escolha o tamanho inicial de B. Faça a transferência e compare as barras.'
    if (!m || start !== x)
      need = !m
        ? 'Passe as peças de A para B e compare as barras.'
        : start > x
          ? 'A ainda tem mais. Experimente um início menor.'
          : 'B ficou com mais. Experimente um início maior.'
  } else if (i === 33 || (i >= 125 && i <= 128) || i === 131) {
    if (i === 131) {
      let left = Math.max(0, 1234 - 7 * n)
      H = mat(
        cap('Veículos · ' + n) +
          bar(1234 - left, 1234) +
          cards(
            [100, 10, 1, -1, -10]
              .map((t) =>
                tap((t > 0 ? '+' : '') + t, 's.n=Math.min(177,Math.max(0,s.n+' + t + '))'),
              )
              .join(''),
          ) +
          note('Aguardando · ' + left + '　Lugares livres · ' + Math.max(0, 7 * n - 1234)),
      )
      ins = 'Teste o número de veículos. Será que todos embarcaram?'
    } else if (i === 33) {
      H = mat(cap('Balões disponíveis') + cards(dots(30 - n * 2)) + plus('crianças', 15))
      ins = 'Entregue pares até sobrarem quatro balões.'
    } else {
      const [sobra, pote] = {
        125: ['as bolinhas', 'saquinho'],
        126: ['as figurinhas', 'pacote'],
        127: ['as canetas', 'estojo'],
        128: ['os botões', 'pote'],
      }[i]
      H = mat(
        cap('Ficou de fora') +
          (n ? note('Nada.') : pecasDeFora(i, x)) +
          (n ? box('Mais um ' + pote, pecasDeFora(i, x)) : '') +
          cards(tap(n ? 'Tirar do ' + pote : 'Pôr em um ' + pote, 's.n=1-s.n')),
      )
      ins = 'Ponha ' + sobra + ' de fora em um ' + pote + '. Ele enche?'
      if (!n) need = 'Toque em “Pôr em um ' + pote + '” e veja se ele enche.'
    }
  } else if (g === 4) {
    let counts = range(y).map((j) => a.filter((t) => t === j).length)
    H = mat(
      cards(
        counts
          .map((t, j) => tap('Caixa ' + (j + 1) + '<br>' + t, 's.a.push(' + j + ')', t >= x))
          .join(''),
      ) +
        cards(tap('↶', 's.a.pop()') + num(L + ' peças')) +
        note('Meta · ' + x + ' na mesma caixa'),
    )
    ins = 'Distribua sem atingir a meta. Depois acrescente só mais uma peça.'
    if (!counts.some((t) => t >= x) || L !== (x - 1) * y + 1 || !counts.every((t) => t >= x - 1))
      need = 'Deixe ' + (x - 1) + ' peças em cada caixa. O que acontece com a próxima?'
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
        p < 0 ? '·' : p + 1,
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
            num(L + ' peças'),
        ) +
        note(cols * rows - a.flat().length + ' casas livres'),
    )
    ins =
      'Toque onde vai a primeira casa da linha de cima da peça. Toque nela para retirar.' +
      (i === 14 ? ' Cada casa mede 20 cm de lado.' : '')
  } else if (i === 19) {
    H =
      svg(
        330,
        160,
        rect(13, 12, 304 / 2 ** n, 135, '#b9ddff') +
          rep(2 ** (2 - n), (j) => (m ? pt(51 + j * 76, 75, 8, red) : '')),
      ) +
      cards(
        tap('Dobrar', 's.n=Math.min(2,s.n+1)') +
          tap('Furar', 's.m=1', m, n === 2 ? '' : 'disabled') +
          tap('Abrir', 's.n=Math.max(0,s.n-1)'),
      )
    ins = 'Dobre duas vezes, fure e abra aos poucos.'
    if (!m || n) need = 'Faça o furo e abra a folha até o fim.'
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
            tap(
              'Guardar',
              's.b=s.a;s.a=[]',
              false,
              i === 108 && !['01', '10'].includes(a.join('')) ? 'disabled' : '',
            ),
        ) +
        note('À direita · ' + a.map((j) => (j ? 'espelho' : '¼')).join(' → ')),
    )
    ins = 'Transforme a peça e guarde a primeira montagem. Compare com outra ordem.'
  } else if ([21, 25, 43, 44, 45].includes(i)) {
    let count = i === 25 ? 3 : 4
    H = mat(
      paint(i === 45 ? 5 : 4, 4, 50) +
        cards(tap('Guardar forma', 'saveShape(' + count + ')') + reset('Limpar')) +
        note('Formas distintas · ' + b.length + '　Contorno · ' + rimCount(a, i === 45 ? 5 : 4)),
    )
    ins =
      i === 45
        ? 'Use as peças de papel. Marque na tela as casas cobertas e registre no papel o que sobrou.'
        : 'Monte ' + count + ' casas unidas pelos lados. Giros e reflexos contam como uma forma.'
    if (i === 45) {
      q =
        'Dá para cobrir o tabuleiro 4 × 5 com as cinco peças? Conte quantas casas claras e escuras cada peça cobre.'
      const set = [
          [
            [0, 0],
            [1, 0],
            [2, 0],
            [3, 0],
          ],
          [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ],
          [
            [0, 0],
            [1, 0],
            [2, 0],
            [1, 1],
          ],
          [
            [0, 0],
            [0, 1],
            [0, 2],
            [1, 2],
          ],
          [
            [1, 0],
            [2, 0],
            [0, 1],
            [1, 1],
          ],
        ],
        colors = ['#a9ddff', '#b5edc9', '#ffd877', '#ffc1ba', '#d6c4ff'],
        names = 'IOTLS'
      const rotated = set[s.pick].map(([u, t]) => {
        for (let j = 0; j < n % 4; j++) [u, t] = [-t, u]
        return [m ? -u : u, t]
      })
      const top = Math.min(...rotated.map((t) => t[1])),
        left = Math.min(...rotated.filter((t) => t[1] === top).map((t) => t[0]))
      const coords = rotated.map(([u, t]) => [u - left, t - top]),
        shift = 12 - 23 * Math.min(...coords.map((t) => t[0]))
      const onDark = (arr) => arr.filter((t) => t % 2 === 0).length
      window.lay = (j) => {
        let old = s.pieces.findIndex((t) => t?.includes(j))
        if (old >= 0) {
          delete s.pieces[old]
          s.pick = old
          change()
          return
        }
        const pts = coords.map(([u, v]) => [(j % 5) + u, Math.floor(j / 5) + v]),
          ids = pts.map(([u, v]) => v * 5 + u)
        if (
          pts.some(([u, v]) => u < 0 || u >= 5 || v >= 4) ||
          s.pieces.some((p, t) => t !== s.pick && p?.some((z) => ids.includes(z)))
        )
          return msg('A peça não cabe aqui. Gire ou tente outra casa para a estrela.')
        s.pieces[s.pick] = ids
        s.n = s.m = 0
        s.pick = range(5).find((t) => !s.pieces[t]) ?? s.pick
        change()
      }
      const filled = s.pieces.flat().filter(Number.isInteger),
        dark = onDark(filled)
      H = mat(
        cards(
          rep(5, (j) =>
            tap(names[j] + (s.pieces[j] ? ' ✓' : ''), 's.pick=' + j + ';s.m=s.n=0', j === s.pick),
          ),
        ) +
          cards(
            '<span class="previewPiece">' +
              svg(
                120,
                108,
                coords
                  .map(([u, v]) => rect(shift + 23 * u, 8 + 23 * v, 23, 23, colors[s.pick], 1))
                  .join('') + tx(shift + 12, 26, '★', 16),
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
                id < 0 ? '·' : names[id],
                'lay(' + j + ')',
                false,
                'aria-label="Casa ' +
                  (j + 1) +
                  (j % 2 ? ' clara' : ' escura') +
                  '" style="color:#152943;background:' +
                  (id >= 0 ? colors[id] : j % 2 ? 'white' : '#b7cbee') +
                  ';' +
                  (j % 2 ? '' : 'box-shadow:inset 0 -5px #40578c') +
                  '"',
              )
            }),
            46,
          ) +
          note(
            'Cobertas · ' +
              dark +
              ' escuras e ' +
              (filled.length - dark) +
              ' claras. Livres · ' +
              (20 - filled.length),
          ),
      )
      ins = 'Toque onde vai ★. Toque na peça para retirar. A faixa marca as casas escuras.'
      if (!s.pieces[2]) need = 'Encaixe a peça T e conte as cores das quatro casas que ela cobre.'
      why =
        'A peça T cobre três casas de uma cor e uma da outra. Cada uma das outras quatro peças cobre duas de cada cor. O total seria 11 de uma cor e 9 da outra. O tabuleiro tem 10 de cada, por isso sempre sobra ou falta espaço.'
    }
    if (i === 43 || i === 44)
      H += cards(
        b
          .map((shape, j) =>
            tap('Peça ' + (j + 1), 's.a=s.b[' + j + '].split(String.fromCharCode(44)).map(Number)'),
          )
          .join(''),
      )
  } else if (i === 23 || i === 24 || i === 106) {
    H =
      i === 23
        ? mat(
            grid(
              n ? 6 : 3,
              rep(6, (j) => num('■', j < 3)),
              53,
            ) + tap('Reorganizar', 's.n=1-s.n'),
          )
        : svg(
            330,
            170,
            rect(45, 15, 234, 140, '#eaf2ff', 0) +
              path('M45 155L279 155L279 15Z', mint) +
              (n ? path('M45 15L45 155L279 15Z', gold) : ''),
          ) + tap(n ? 'Tirar a cópia' : 'Juntar uma cópia', 's.n=1-s.n')
    if (i === 24)
      H =
        svg(
          250,
          178,
          '<path d="M28 14H178V164H28Z" stroke-dasharray="5 4" stroke="#7891bc"/>' +
            path('M28 164L78 14H178V164Z', mint) +
            path(n ? 'M178 164V14H228Z' : 'M28 164V14H78Z', gold),
        ) + tap(n ? 'Repor recorte' : 'Mover recorte', 's.n=1-s.n')
    ins = 'Compare as partes antes e depois. Houve perda ou sobreposição?'
    if (i === 106) {
      ins = 'Junte uma cópia do triângulo. Que figura as duas peças formam?'
      if (!n) need = 'Toque em “Juntar uma cópia” e compare com o retângulo.'
    }
  } else if (i === 140) {
    H = cubes([1, 1, 2, 3, 5]) + selectMark([1, 1, 2, 3, 5])
    ins = 'Marque cada coluna uma vez enquanto soma.'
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
        return msg('A peça não cabe aí. Tente outra posição para a estrela.')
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
    tip = 'Comece com a peça 5 na linha inferior da base.'
    need =
      s.pieces.flat().filter((j) => j != null).length === 12
        ? ''
        : 'Cubra as duas camadas sem sobrepor peças.'
    why = 'As cinco peças preenchem 3 × 2 × 2 cubinhos.'
  } else if (i === 107 || i === 142) {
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
        tap('Guardar vista', 's.b=s.stack.slice(0,4)') +
        note(
          'Agora · ' +
            u.reduce((a, b) => a + b) +
            ' cubos' +
            (b.length ? '　Antes · ' + b.join(' / ') : ''),
        ),
    )
    ins = 'Toque para mudar a altura das pilhas. Guarde uma montagem e compare com outra.'
    if (!b.length || b.join() === u.join())
      need = 'Guarde uma montagem e altere pelo menos uma pilha.'
    else if (front.join() !== [Math.max(b[0], b[2]), Math.max(b[1], b[3])].join())
      need = 'Compare as alturas da frente. Elas precisam continuar iguais.'
    else if (
      i === 107 &&
      [...front, ...side, Math.max(b[0], b[1]), Math.max(b[2], b[3])].some((v) => v !== 2)
    )
      need = 'As duas vistas de cada montagem precisam mostrar duas colunas de altura 2.'
    tip =
      'Experimente colocar pilhas de altura 2 nos cantos de uma diagonal. Guarde e acrescente uma pilha.'
  } else if (i === 57 || i === 59) {
    H = mat(
      cap('↑ Norte') +
        grid(
          1,
          (i === 57
            ? ['Parque', 'Praça', 'Padaria']
            : ['Menino', '1', '2', 'Árvore', '4', '5', 'Tesouro']
          )
            .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
            .join(''),
          160,
        ) +
        cap('Sul ↓'),
    )
    ins = 'Marque o caminho do início ao destino.'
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
      i === 58 ? [2, 4] : i === 61 ? [4, 1] : i === 76 ? [2, 2] : g === 13 ? [nums[2], 2] : [3, 2]
    H = route(cols, rows)
    ins =
      g === 13
        ? 'Guarde rotas diferentes. Separe as que passam pelo ponto rosa das que evitam o ponto.'
        : g === 11
          ? 'Use → e ↑. Guarde cada percurso diferente até a estrela.'
          : i === 76
            ? 'Desvie das pedras escuras. Use ↶ para desfazer um passo.'
            : 'Use as setas para traçar o percurso. O norte fica para cima.'
    if (i === 42) ins = 'Escolha o ponto rosa e compare as rotas guardadas. Quantas passam por ele?'
    if (i === 58)
      ins = 'Use as setas na ordem dada. Compare a altura final com o ponto verde de partida.'
    if (i === 61) H += note('Cada trecho vale 100 m.')
    if (i === 76) {
      correct = 4
      why = 'São dois passos ao norte e dois a leste. Não há como usar menos.'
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
    ins = 'Marque as segundas-feiras.'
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
    let count = i === 30 ? 5 : i === 34 ? 7 : i === 74 ? 10 : x,
      step = i === 30 ? 10 : i === 34 ? 2 : i === 74 ? 4 : y,
      base = i === 74 ? 5 : 0
    H = mat(
      svg(
        360,
        105,
        rep(count, (j) => {
          let dx = 310 / (count - 1),
            u = 25 + dx * j
          return (
            (j ? path('M' + (u - dx) + ' 53H' + u) : '') +
            pt(u, 53, 11, j <= n ? gold : 'white') +
            tx(u, j % 2 ? 90 : 24, base + j * step, 16)
          )
        }),
      ) +
        cards(
          tap('↶', 's.n=Math.max(0,s.n-1)') +
            tap('Avançar', 's.n=Math.min(' + (count - 1) + ',s.n+1)'),
        ) +
        note(n + ' intervalos · ' + (n + 1) + ' marcas'),
    )
    ins = 'Avance uma marca de cada vez. Compare o número de marcas com o de intervalos.'
  } else if (g === 15) {
    if ([65, 66, 71].includes(i)) {
      let cols = i === 71 ? 7 : 5
      H = mat(
        grid(
          cols,
          rep(cols * (i === 71 ? 4 : 7), (j) => btn(j + 1, 'toggle(' + j + ')', a.includes(j))),
          54,
        ),
      )
      ins = 'Marque as casas que ajudam a responder. Compare linhas e colunas.'
    } else {
      let size = 1 + n
      let art =
        i === 68
          ? paint(size, size, 35)
          : i === 69
            ? cards(rep(size, (j) => num(6 * (j + 1))))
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
              num('Etapa ' + size) +
              tap('+', 's.n=Math.min(' + (i === 68 ? 4 : 7) + ',s.n+1)'),
          ),
      )
      ins = 'Avance uma etapa. Qual parte se repete e qual é nova?'
    }
  } else if (g === 16) {
    let symbols = ['★', '●', '■', '▲']
    if (home) {
      H = mat(
        cap('Seu bloco') +
          cards(
            symbols
              .map((t, j) => tap(t, 's.a.push(' + j + ')', false, L === 6 ? 'disabled' : ''))
              .join('') + tap('↶', 's.a.pop()'),
          ) +
          cards(a.map((j) => num(symbols[j])).join('')) +
          plus('saltos', 30) +
          tap('Pular um bloco', 's.n=Math.min(30,s.n+s.a.length)') +
          note('Posição ' + (n + 1) + ' · ' + (L ? symbols[a[n % L]] : '?')),
      )
      ins = 'Monte uma sequência curta. Confira o que aparece na posição escolhida.'
    } else {
      H = mat(
        cards(
          symbols
            .slice(0, 3)
            .map((t) => num(t))
            .join(''),
        ) +
          grid(
            3,
            rep(6, (j) =>
              btn(
                x + j + ' ' + (m ? symbols[(x + j - 1) % 3] : '?'),
                'toggle(' + j + ')',
                a.includes(j),
              ),
            ),
            88,
          ) +
          tap(m ? 'Ocultar símbolos' : 'Testar previsão', 's.m=1-s.m'),
      )
      ins = 'Marque as posições com o mesmo símbolo da primeira. Depois teste a previsão.'
      if (a.slice().sort().join() !== '0,3')
        need = 'Observe o intervalo entre duas aparições do mesmo símbolo.'
    }
  } else if (i === 31) {
    H = mat(
      cards(rep(12, (j) => btn(j + 1, 'toggle(' + j + ')', a.includes(j)))) +
        cap(a.reduce((p, t) => p + String(t + 1).length, 0) + ' algarismos marcados'),
    )
    ins = 'Marque as páginas. O que muda depois do 9?'
  } else if (g === 17) {
    H = mat(
      cap('Centena · Dezena · Unidade') +
        cards(rep(3, (j) => num(a[j] ?? '?'))) +
        cards(
          nums
            .slice(0, 3)
            .map((t) => btn(t, 'toggle(' + t + ')', a.includes(t)))
            .join(''),
        ) +
        tap(
          'Guardar número',
          's.b.push(s.a.join(""));s.a=[]'.replaceAll('"', "'"),
          false,
          L === 3 && a[0] && !b.includes(a.join('')) ? '' : 'disabled',
        ) +
        cards(b.map((t) => num(t)).join('')),
    )
    ins = 'Monte todos os números diferentes. A primeira carta não pode ser zero.'
    if (b.length !== 4)
      need =
        'Fixe o primeiro algarismo e inverta os outros dois. Explore os dois começos possíveis.'
  } else if (i === 39) {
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
    let size = x,
      abc = 'ABCDEFG'
    H = mat(
      cap(m ? 'Sem ordem · AB = BA' : 'Com ordem · AB ≠ BA') +
        grid(
          size + 1,
          '<b></b>' +
            rep(size, (j) => '<b>' + abc[j] + '</b>') +
            rep(
              size,
              (j) =>
                '<b>' +
                abc[j] +
                '</b>' +
                rep(size, (t) => {
                  let id = j * size + t
                  return btn(
                    j === t ? '×' : a.includes(id) ? '✓' : '·',
                    'toggle(' + id + ')',
                    a.includes(id),
                    j === t || (m && j > t) ? 'disabled' : 'aria-label="' + abc[j] + abc[t] + '"',
                  )
                }),
            ),
          43,
        ) +
        cards(tap('Trocar regra', '[s.a,s.b]=[s.b,s.a];s.m=1-s.m') + num(L + ' pares')),
    )
    ins = 'Escolha a primeira letra na linha e a segunda na coluna. Compare as duas regras.'
  } else if (i === 77) {
    opts = ['Sim, sempre', 'Não, faltam dados', 'Só nos sábados']
    correct = 1
    why = 'Os três dias contam o que ocorreu. Um novo dia pode mudar a tendência.'
    H = mat(
      table(
        ['Dia', 'A', 'B'],
        [
          ['Seg', 8, 12],
          ['Ter', 6, 9],
          ['Qua', 14, 10],
        ],
      ) +
        note('Hipótese para quinta-feira') +
        tap(n ? 'A · 0　B · 20' : 'A · 20　B · 0', 's.n=1-s.n'),
    )
    ins = 'Troque os valores de quinta. Qualquer uma das duas hipóteses seria possível?'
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
    let values = m ? [x, y, z, w] : [x, y, z],
      mean = values.reduce((p, t) => p + t) / values.length,
      median = m ? (y + z) / 2 : y,
      fmt = (t) => String(t).replace('.', ',')
    H = mat(
      cards(values.map((t) => num(t)).join('')) +
        tap(m ? 'Retirar ' + w : 'Incluir ' + w, 's.m=1-s.m') +
        cards(tap('Média', 's.n=1-s.n', n) + tap('Mediana', 's.k=1-s.k', k)) +
        grid(
          3,
          [
            'Medida',
            'Antes',
            'Agora',
            'Média',
            n ? fmt((x + y + z) / 3) : '?',
            n ? fmt(mean) : '?',
            'Mediana',
            k ? y : '?',
            k ? fmt(median) : '?',
          ]
            .map((t) => '<b>' + t + '</b>')
            .join(''),
          112,
        ) +
        (n ? note('Média · (' + values.join(' + ') + ') ÷ ' + values.length) : '') +
        (k ? note('Centro · ' + (m ? '(' + y + ' + ' + z + ') ÷ 2' : y)) : ''),
    )
    ins = 'Abra as duas medidas. Compare os resultados antes e depois de incluir ' + w + '.'
  } else if (i === 32) {
    H = mat(
      grid(
        8,
        rep(48, (j) => btn(j < n ? '●' : '·', 's.n=' + (j + 1) + ';change()', j < n)),
        39,
      ) + note(n + ' lugares ocupados'),
    )
    ins = 'Toque na última cadeira ocupada para preencher as anteriores.'
  } else if (i === 36 || i === 90) {
    let size = i === 36 ? 4 + n : 5 + n,
      pos = i === 36 ? 4 : 5
    H = mat(
      cards(rep(size, (j) => num(j === pos - 1 ? '★' : j + 1, j === pos - 1))) +
        plus('atrás', 10) +
        note('Da direita · ' + (size - pos + 1) + 'ª posição'),
    )
    ins = 'A estrela indica a pessoa. Ajuste a fila depois dela.'
  } else if (g === 20) {
    H =
      svg(
        320,
        180,
        pt(110, 90, 78, '#8dc1ff') +
          '<g opacity=".65">' +
          pt(210, 90, 78, mint) +
          '</g>' +
          tx(76, 68, 'A') +
          tx(246, 68, 'B') +
          tx(75, 105, y - n, 25) +
          tx(245, 105, z - n, 25) +
          tx(160, 103, n, 26),
      ) +
      plus('nos dois', Math.min(y, z)) +
      cap(
        x - y - z + n < 0
          ? 'Há mais pessoas que o total.'
          : 'Fora dos círculos · ' + (x - y - z + n),
      )
    ins = 'Ajuste a interseção. Todos os grupos precisam caber no total.'
    if (n !== w) need = 'Coloque no centro o número de pessoas que usam ambos.'
  } else if (i === 95 || i === 132) {
    let small = 12,
      big = i === 95 ? 8 : 6
    H = mat(
      cap(i === 95 ? 'Peças de 10 cm' : 'Unidades pequenas') +
        tape(
          range(small).map((j) => [1, j < n ? mint : '#f2f5ff', '']),
          small,
        ) +
        cap(i === 95 ? 'Peças de 15 cm' : 'Unidades grandes') +
        tape(
          range(big).map((j) => [1, j < m ? gold : '#f2f5ff', '']),
          big,
        ) +
        cards(
          tap('+ pequena', 's.n=Math.min(12,s.n+1)') +
            tap('+ grande', 's.m=Math.min(' + big + ',s.m+1)'),
        ) +
        note(n + ' pequenas · ' + m + ' grandes'),
    )
    ins = 'Preencha as duas fitas. Compare o tamanho da unidade e a contagem.'
  } else if (g === 21) {
    let total = i === 134 ? 12 : x,
      widths = i === 134 ? [12, 6, 4] : [total, total / 2],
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
        cap(cols + ' × ' + rows) +
        cards(
          tap('Mudar forma', 's.n++') +
            tap('Medir borda', 'if(!s.b.includes(' + cols + '))s.b.push(' + cols + ')'),
        ) +
        note(b.map((t) => t + ' × ' + total / t + ' → ' + 2 * (t + total / t)).join('　')),
    )
    ins = 'Meça cada contorno. A quantidade de quadradinhos muda?'
    if (b.length < widths.length) need = 'Use “Medir borda” em cada formato antes de comparar.'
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
  } else if (i === 130) {
    H = mat(
      svg(
        306,
        177,
        rect(10, 22, 286, 110, mint, 0) +
          rect(10, 132, 286, 44, gold, 0) +
          tx(150, 17, '26') +
          tx(152, 80, n ? '260' : '26 × 10') +
          tx(152, 159, m ? '104' : '26 × 4'),
      ) + cards(tap('Parte de cima', 's.n=1-s.n') + tap('Parte de baixo', 's.m=1-s.m')),
    )
    ins = 'Toque em cada parte para ver quanto ela vale. Depois junte as duas.'
    if (!n || !m) need = 'Abra as duas partes antes de juntar.'
  } else if (i === 100) {
    H = mat(
      cap('Exemplo · 100') +
        bar(100, 120) +
        tap('Aumentar 20%', 's.n=1', n) +
        (n ? bar(120, 120, gold) + tap('Reduzir 20%', 's.m=1', m) : '') +
        (m ? bar(96, 120) + note('Retiramos 24 de 120.') : ''),
    )
    ins = 'Aplique as duas mudanças. De qual valor você tirou os 20%?'
    if (!m) need = 'Faça o aumento e depois a redução.'
  } else if (g === 23) {
    H = mat(
      cap('A · metade, depois um terço') +
        bar([x, x / 2, x / 3][n], x) +
        tap(['Tirar metade', 'Tirar um terço', 'Repetir A'][n], 's.n=(s.n+1)%3') +
        cap('B · um terço, depois metade') +
        bar([x, (x * 2) / 3, x / 3][m], x, gold) +
        tap(['Tirar um terço', 'Tirar metade', 'Repetir B'][m], 's.m=(s.m+1)%3'),
    )
    ins = 'Experimente as duas ordens. Compare as sobras em cada passo.'
    if (n !== 2 || m !== 2) need = 'Complete as duas etapas de A e de B.'
  } else if (i === 75) {
    q = 'Quantos quadrados de todos os tamanhos cabem na parte colorida da malha?'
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
          tap('Malha ' + side + ' × ' + side, 's.n=1-s.n;s.k=s.m=0;s.a=[];picked=null') +
            tap('Lado ' + (m + 1), 's.m=(s.m+1)%' + side + ';s.k=0') +
            tap('Mover', 's.k++', false, matches.length < 2 ? 'disabled' : ''),
        ) +
        note(matches.length ? 'Em amarelo · lado ' + (m + 1) : 'Não há quadrado desse tamanho.'),
    )
    ins = 'Toque para incluir ou retirar casas. Varie o lado e mova o quadrado amarelo.'
    why =
      positions.map((p, j) => 'Lado ' + (j + 1) + ' · ' + p.length).join(' / ') +
      '. Ao todo, ' +
      correct +
      ' quadrados.'
    if (!correct) need = 'Preencha ao menos uma casa para começar.'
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
  if (i === 41 && b.length < 10)
    need = 'Há caminhos por descobrir. Consulte “Ver rotas” e troque a posição de uma subida.'
  if (i === 43 && !b.length) need = 'Guarde uma forma de quatro casas antes de comparar.'
  if (i === 44 && (L !== 4 || !connected(a)))
    need = 'Monte uma peça de quatro casas ou toque em uma forma guardada.'
  if (i === 29 && L < 4)
    need = 'Encaixe quatro dominós. Se ficar sem espaço, toque em uma peça para reposicioná-la.'
  if (i === 108) {
    const pair = [a.join(''), b.join('')].sort().join('/')
    ins = 'Gire ¼ e espelhe. Guarde. Agora espelhe e gire ¼. Onde está a marca amarela?'
    if (pair !== '01/10')
      need = b.length
        ? 'À direita, faça as duas operações na ordem inversa. Use ↶ para desfazer.'
        : 'Faça um giro e uma reflexão. Guarde essa primeira montagem.'
    H += cards(tap('↶ Desfazer', 's.a.pop()') + tap('Limpar direita', 's.a=[]'))
  }
  if (i === 131 && n !== 177)
    need = n < 177 ? 'Verifique se ainda há passageiros aguardando.' : 'Tente usar menos veículos.'
  if (i === 90 && n !== 6) need = 'Confira a posição da estrela contando da direita.'
  if (i >= 91 && i <= 94 && n !== x - 1)
    need = 'Avance até o último toque. Quantos intervalos você percorreu?'
  if (i === 74 && n !== 9) need = 'Avance até a décima marca.'
  if (i === 95 || i === 132) {
    if (n !== 12 || m !== (i === 95 ? 8 : 6)) need = 'Complete as duas fileiras para comparar.'
  }
  if (i >= 121 && i <= 124 && (!m || !n || !k))
    need = 'Inclua o valor distante e abra as duas medidas para comparar.'
  if (i >= 113 && i <= 116 && (!a.length || !b.length))
    need = 'Marque ao menos um par com cada regra. Use “Trocar regra” e veja o que muda.'
  if (i >= 49 && i <= 51 && L < 2) need = 'Escolha pelo menos dois símbolos para formar seu bloco.'
  if (i === 50 && n !== 19) need = 'Avance até a posição 20 para conferir sua previsão.'
  if (home && oral)
    ins +=
      ' ' +
      {
        11: 'Em papel, use uma malha 2 por 3.',
        8: i === 45 ? '' : 'Recorte as formas em papel.',
        16: 'Procure um padrão ao seu redor.',
      }[g]
  if (oral && i !== 45 && !need && !n && !m && !k && !L && !b.length && !s.v.length)
    need = 'Experimente uma mudança no material antes de explicar.'
  if (g === 2)
    why =
      'Imagine três montinhos iguais de um lado e um do outro. Passe um montinho para o outro lado. Ficam dois de cada lado. Cada montinho tem ' +
      x +
      ' peças. No início havia ' +
      3 * x +
      ' e ' +
      x +
      '.'
  if (g === 13) {
    const cols = nums[2],
      total = ((cols + 2) * (cols + 1)) / 2
    why =
      'Até o ponto rosa há ' +
      cols +
      ' jeitos de escolher quando subir. Depois dele, você pode subir primeiro ou ir para a direita primeiro. Assim, ' +
      cols +
      ' × 2 = ' +
      2 * cols +
      ' caminhos passam pelo ponto. Dos ' +
      total +
      ' caminhos possíveis, ' +
      (total - 2 * cols) +
      ' passam por fora.'
  }
  if (g === 23)
    why =
      'A começa com ' +
      x +
      ', fica com ' +
      x / 2 +
      ' e termina com ' +
      x / 3 +
      '. B começa com ' +
      x +
      ', fica com ' +
      (2 * x) / 3 +
      ' e termina com ' +
      x / 3 +
      '. Nos dois casos sobra um terço do total. Trocar a ordem dos fatores ½ e ⅔ não muda o produto.'
  if (i === 100)
    why =
      'Começando com 100, você ganha 20 e chega a 120. Agora 20% de 120 são 24. Ao retirar 24, fica com 96. Os fatores confirmam a queda de 4% porque 1,2 × 0,8 = 0,96.'
  if (i >= 109 && i <= 112)
    why =
      'Coloque ' +
      w +
      ' pessoas no centro. Ficam ' +
      (y - w) +
      ' só em A e ' +
      (z - w) +
      ' só em B. São ' +
      (y + z - w) +
      ' pessoas nos círculos. Das ' +
      x +
      ' pessoas do grupo, ' +
      (x - y - z + w) +
      ' estão fora dos dois.'
  if (i >= 121 && i <= 124)
    why =
      'O novo valor entra inteiro na soma da média. Para a mediana, olhe os dois lugares do meio e encontre o ponto entre eles. ' +
      why
        .replace(/(\d+)\.0\b/g, '$1')
        .replace(/(\d)\.(\d)/g, '$1,$2')
        .replaceAll(';', ',')
  if (i >= 136 && i <= 139)
    why =
      'Com ' +
      (x - 1) +
      ' peças em cada uma das ' +
      y +
      ' caixas, há ' +
      (x - 1) * y +
      ' peças e nenhuma caixa atingiu ' +
      x +
      '. A próxima peça completa uma das caixas, seja qual for a escolha. Por isso o mínimo é ' +
      ((x - 1) * y + 1) +
      '.'
  if (i >= 113 && i <= 116)
    why =
      'Há ' +
      x +
      ' escolhas para a primeira letra e ' +
      (x - 1) +
      ' para a outra. São ' +
      x * (x - 1) +
      ' códigos. Sem ordem, AB e BA contam uma vez só. Cada dupla aparecia duas vezes, então ficam ' +
      (x * (x - 1)) / 2 +
      ' duplas.'
  pose(0)
  stats()
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : oral ? 'Explicar' : 'Conferir'
  bulb.disabled = false
  bulb.setAttribute('aria-pressed', 'false')
  board.inert = false
  answer.inert = false
  target = null
  options = []
  if (!trial && !oral && !sortMode && i !== 141 && i !== 46) {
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
  hint.innerText =
    (!oral && !lab && hints[1] && !hints[1].startsWith('Lembre o que a missão explicou. Na missão')
      ? hints[1].replace(/^Lembre o que a missão explicou. /, '')
      : tip) || tip
  if (oral || i === 141) hint.innerText = tip
  question.innerText = cardMode
    ? 'Cartão de desafio'
    : trial
      ? 'Teste sua ideia'
      : sortMode
        ? 'Organize as etapas'
        : oral
          ? round === 2
            ? 'Cartão de desafio'
            : 'Sua estratégia'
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
  if (options.length && j == null) return msg('Escolha uma resposta antes de conferir.')
  const engano = conferir?.()
  if (engano) return wrong(engano)
  if (oral) return compareIdea()
  if (target != null && options.length && j !== target) return wrong()
  if (
    i === 76 &&
    (preview?.a.length !== 4 ||
      preview.a.filter((t) => t === 0).length !== 2 ||
      preview.a.filter((t) => t === 1).length !== 2)
  ) {
    openTest()
    return msg('Trace o caminho mais curto até a estrela. Depois volte ao cartão para conferir.')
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
  if (oral) {
    const strategies =
      i >= 40 && i <= 54
        ? ['Fiz a experiência', 'Revisei meu registro', 'Expliquei o resultado']
        : ['Mostrei um exemplo', 'Expliquei a regra', 'Comparei duas ideias']
    answer = 'Autoavaliação · ' + strategies[s.strategy] + '. ' + evidence().slice(0, 600)
  }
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
function wrong(message) {
  const j = cardMode ? choice : picked
  attempts++
  remember()
  get('op' + j)?.classList.add('bad')
  pose(1)
  msg(message || hint.innerText)
}
function result({ error, passed, feedback, lab }) {
  get('play').inert = false
  check.innerText = oral ? 'Explicar' : 'Conferir'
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
