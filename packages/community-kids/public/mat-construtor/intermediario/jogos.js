function render() {
  let [q, v, exp, hints, opts, feedbacks, kind, title, rubric] = data[i],
    nums = (q.replace(/(\d)\.(\d{3})/g, '$1$2').match(/\d+/g) || []).map(Number),
    [x, y, z] = nums
  let { n, m, a, b, k, l } = s,
    L = a.length,
    H = '',
    ins = '',
    tip = questions[game],
    g = game,
    lab = kind === 'lab',
    test = round !== 2 || trial
  correct = null
  why = ''
  need = ''
  oral = kind === 'justification'
  sortMode = kind === 'ordering'
  cardMode = round === 2 && !trial && !oral && !sortMode
  let requireAct = (ok, t) => {
    if (test && !ok) need = t
  }
  function info(t) {
    ins = t
    return t
  }
  function markers(steps) {
    return mat(
      cap('Pistas do problema') + selectMark(steps) + note('Marque os dados que você vai usar.'),
    )
  }
  if (sortMode) {
    H = chooseSteps(opts)
    ins = 'Toque nas etapas na ordem que você usaria. Toque de novo para retirar uma etapa.'
    need = L !== opts.length ? 'Inclua todas as etapas.' : ''
    opts = []
    why = exp
  } else if (oral && !(i >= 301 && i <= 304)) {
    let home = i >= 128 && i <= 136
    const steps = home
      ? ['Separei o material', 'Fiz a experiência', 'Registrei o que observei']
      : ['Escolhi um exemplo', 'Expliquei minha estratégia', 'Conferi minha ideia']
    if (home) {
      let parts = q.split('\n\n')
      q = parts.at(-1)
      tip = parts[0]
      ins = tip
    }
    H = mat(
      cap(home ? 'Investigação em casa' : 'Explique do seu jeito') +
        note(
          home
            ? 'Faça a experiência fora da tela e marque o que já fez.'
            : 'Você pode falar, desenhar ou mostrar com objetos.',
        ) +
        chooseSteps(steps),
    )
    ins = home
      ? tip
      : 'Marque cada etapa quando terminar. Compare sua ideia com ' +
        (home ? 'os critérios da investigação.' : 'um exemplo de resposta.')
    why = home
      ? rubric
          .slice(0, 2)
          .join(' · ')
          .replace(/ \(0–\d\)/g, '')
      : exp
    need = L < 3 ? 'Marque só as etapas que você já realizou.' : ''
  } else if (g === 0) {
    let [labels, weights, unit] = {
      0: [['Pera', 'Pera', 'Maçã'], [2, 2, 3], 'ameixas'],
      1: [['Cubo', 'Cubo'], [4, 4], 'bolinhas'],
      2: [['Abacaxi', 'Abacaxi'], [3, 3], 'laranjas'],
      3: [['Pera', 'Ameixa'], [2, 1], 'ameixas'],
      4: [['Caixa', 'Caixa', 'Caixa'], [5, 5, 5], 'latas'],
      5: [['Gato', 'Gato', 'Gato'], [8, 8, 8], 'hamsters'],
      6: [['Grande', 'Grande', 'Pequeno'], [3, 3, 1], 'pequenos'],
      7: [['Dado', 'Dado', 'Dado'], [2, 2, 2], 'botões'],
      29: [['Melão', 'Melão', 'Melão'], [2, 2, 2], 'maçãs'],
      32: [Array(4).fill('B'), Array(4).fill(5), 'kg'],
    }[i]
    let art = labels
      .map((t, j) => {
        let X = (j - (labels.length - 1) / 2) * 30
        return a.includes(j)
          ? rep(weights[j], (u) =>
              i === 0 ? fruit(2, X, -12 - u * 18, 0.36) : pt(X, -6 - u * 8, 4, mint),
            )
          : i === 0
            ? fruit(j === 2 ? 1 : 0, X, -15, 0.65)
            : rect(X - 12, -26, 24, 25, mint) + tx(X, -8, t[0], 16)
      })
      .join('')
    H =
      beam(
        weights.reduce((p, t) => p + t),
        n,
        art,
        i === 0 && n <= 10
          ? rep(n, (j) => fruit(2, ((j % 5) - 2) * 19, -10 - Math.floor(j / 5) * 23, 0.44))
          : n + '',
      ) +
      cards(
        labels
          .map((t, j) =>
            btn(
              (i === 0 ? svg(52, 64, fruit(j === 2 ? 1 : 0, 26, 31)) : '') +
                (a.includes(j) ? weights[j] + ' ' + unit : t),
              'toggle(' + j + ')',
              a.includes(j),
            ),
          )
          .join(''),
      ) +
      counter(unit, 'n', 30)
    ins = 'Troque os objetos e ajuste o outro prato com + e −.'
    if (i === 0) {
      tip = 'Troque primeiro as duas peras e depois a maçã. Cada toque mantém o peso do prato.'
      requireAct(L === 3, 'Troque as duas peras e a maçã pelas ameixas antes de conferir.')
    }
  } else if (g === 1 || g === 2) {
    let fields = {
      8: [1, 300, 0, 700],
      9: [2, 0, 0, 900],
      10: [3, 0, 1, 800],
      11: [1, 200, 2, 0],
      12: [6, 200, 0, 1400],
      14: [2, 300, 1, 900],
      28: [1, 3, 0, 11],
      31: [2, 0, 0, 18],
      18: [1, 7, 0, 15],
      19: [3, 0, 0, 24],
      20: [4, 0, 0, 36],
      21: [2, 5, 1, 12],
      22: [3, 0, 1, 10],
      24: [1, -6, 0, 9],
      282: [2, 3, 0, 11],
      283: [2, 3, 0, 11],
    }
    let f = i >= 297 ? [2, x, 0, y] : fields[i]
    if (!f) {
      H = markers(
        {
          13: ['Abacaxi + maçã', 'Abacaxi + 3 maçãs'],
          23: ['Sol + 4 = 11', 'Lua = Sol + 3'],
          30: ['Verde > azul', 'Azul > amarelo'],
          33: ['R < S', 'T > S'],
        }[i] || ['Prato esquerdo', 'Prato direito'],
      )
      ins = 'Compare os dois lados antes de escolher.'
    } else {
      let [u, r, w, t] = f,
        unit = i <= 14 ? 50 : 1,
        left = (u - m) * n + r,
        right = (w - m) * n + t
      if (lab) {
        q = 'Duas caixas iguais e mais 3 unidades equilibram 11 unidades. Quanto vale cada caixa?'
        correct = 4
        why = 'Tire 3 dos dois lados e divida 8 em duas partes iguais.'
      }
      let expr = (a, b) =>
        [
          a ? (a > 1 ? a + ' × ' : '') + '□' : '',
          b ? (b < 0 ? '− ' + -b : (a ? '+ ' : '') + b) : '',
        ].join(' ')
      H =
        cap(expr(u - m, r) + '　=　' + expr(w - m, t)) +
        beam(left / unit, right / unit, tx(0, -15, left, 25), right) +
        counter(i <= 14 ? 'g por peça' : 'por peça', 'n', unit * 35, unit) +
        (w ? cards(tap(m ? 'Repor as peças' : 'Tirar uma de cada lado', 's.m=1-s.m')) : '')
      ins = 'Mude o valor do quadrado e observe os pratos. O que faz a barra ficar reta?'
      if (lab) {
        const weight = i === 283,
          unit = weight ? 100 : 1,
          add = weight ? 200 : 3,
          total = weight ? 1200 : 11
        correct = (total - add) / 2
        q = weight
          ? 'Duas caixas iguais e um peso de 200 g equilibram 1.200 g. Quantos gramas pesa uma caixa?'
          : 'Duas caixas iguais mais 3 unidades equilibram 11. Quanto vale cada caixa?'
        H =
          cap(['2 × □ + ' + add + ' = ' + total, '2 × □ = ' + (total - add), '□ = ' + correct][k]) +
          beam(
            ((k === 2 ? 1 : 2) * n + (k ? 0 : add)) / unit,
            (k === 2 ? correct : k ? total - add : total) / unit,
            tx(0, -12, (k === 2 ? 1 : 2) * n + (k ? 0 : add), 24),
            k === 2 ? correct : k ? total - add : total,
          ) +
          cards(
            tap('− ' + add + ' dos dois lados', 's.k=1', k > 0, k ? 'disabled' : '') +
              tap('÷ 2', 's.k=2', k === 2, k === 1 ? '' : 'disabled'),
          ) +
          counter(weight ? 'g por caixa' : 'por caixa', 'n', 15 * unit, unit)
        ins = 'Faça a mesma operação nos dois lados. Teste o valor da caixa na balança.'
        why =
          'Tire ' +
          add +
          ' dos dois lados e divida ' +
          (total - add) +
          ' por dois. Cada caixa vale ' +
          correct +
          (weight ? ' g.' : '.')
      }
      requireAct(n > 0, 'Teste um valor para a peça usando +.')
    }
  } else if (g === 3 || g === 5 || i === 65) {
    let [r, c] =
      {
        118: [2, 3],
        119: [3, 2],
        120: [3, 3],
        121: [3, 3],
        122: [2, 4],
        123: [4, 4],
        124: [3, 2],
        125: [3, 3],
        37: [3, 1],
        54: [3, 2],
        80: [2, 5],
        82: [4, 2],
        83: [3, 3],
        65: [3, 2],
        56: [2, 1],
        38: [3, 3],
      }[i] || (g === 3 ? [x, y] : [2, 3])
    if (!r || !c) {
      r = 2
      c = 3
    }
    let pair = {
      118: [
        ['Azul', 'Verde'],
        ['Preta', 'Cinza', 'Branca'],
      ],
      120: [
        ['🔴', '🔵', '🟡'],
        ['🔴', '🔵', '🟡'],
      ],
      121: [
        ['Ana', 'Bia', 'Caio'],
        ['Ana', 'Bia', 'Caio'],
      ],
      124: [
        ['Gato', 'Cão', 'Peixe'],
        ['Azul', 'Rosa'],
      ],
      125: [
        ['1', '2', '3'],
        ['1', '2', '3'],
      ],
    }[i]
    let head = pair?.[0] || ['A', 'B', 'C', 'D', 'E', 'F'],
      symbols = ['★', '●', '◆', '▲', '♥']
    let cells = rep(
      r,
      (j) =>
        '<b>' +
        (g === 3 && i >= 349 ? symbols[j] : head[j]) +
        '</b>' +
        rep(c, (k) => {
          let id = j * c + k,
            blocked =
              (i >= 349 && i <= 352 && id === 0) ||
              (i === 53 && k === 2) ||
              (i === 82 && j === 3) ||
              (i === 38 && j < 2 && k === 2) ||
              ([120, 125].includes(i) && k === j) ||
              ([121, 123].includes(i) && j >= k)
          return btn(
            blocked ? '×' : a.includes(id) ? '✓' : '·',
            'toggle(' + id + ')',
            a.includes(id),
            blocked ? 'disabled' : 'aria-label="Par ' + head[j] + (k + 1) + '"',
          )
        }),
    )
    H = mat(
      cap(
        {
          118: 'Camisetas × bermudas',
          38: 'A e B pela pedra · C pelo galho',
          53: 'A última rua está em obras',
          65: 'Saídas × bifurcações',
          121: 'Um aperto por dupla',
        }[i] || (g === 3 ? 'Forme os pares' : '1º trecho × 2º trecho'),
      ) +
        grid(
          c + 1,
          '<b></b>' + rep(c, (j) => '<b>' + (pair?.[1][j] ?? j + 1) + '</b>') + cells,
          pair ? 76 : 58,
        ) +
        note(L + ' combinações marcadas'),
    )
    ins = 'Toque em cada encontro possível. Uma casa com × não vale.'
    requireAct(L > 0, 'Registre ao menos uma possibilidade na tabela.')
  } else if (g === 4) {
    let [total, size] = {
      110: [17, 5],
      111: [23, 4],
      112: [30, 6],
      113: [15, 7],
      114: [26, 8],
      115: [20, 5],
      116: [40, 9],
      117: [18, 3],
    }[i] || [x, y]
    let left = Math.max(0, total - n * size)
    if (i === 117) size = m ? 6 : 3
    if (i === 115) {
      H = mat(
        cap('20 flores em 4 vasos') +
          cards(rep(4, (j) => box('Vaso ' + (j + 1), dots(n)))) +
          cards(
            tap('Recolher', 's.n=Math.max(0,s.n-1)') +
              tap('Uma em cada vaso', 's.n=Math.min(5,s.n+1)'),
          ) +
          note('Flores fora dos vasos · ' + (20 - 4 * n)),
      )
      ins = 'Distribua por igual até usar todas as flores.'
    } else if (i >= 373) {
      H = mat(
        cap(total + ' ÷ 7') +
          counter('grupos de 7', 'n', 200, 10) +
          counter('grupos extras', 'm', 10) +
          num('Restam ' + (total - 7 * (n + m))),
      )
      ins = 'Aproxime-se de zero sem deixar uma sobra negativa.'
    } else {
      H = mat(
        cap('Organize em grupos de ' + size) +
          cards(
            rep(n, (j) => box('Grupo ' + (j + 1), dots(Math.min(size, total - j * size)))) ||
              note('Os grupos vão aparecer aqui.'),
          ) +
          cards(
            tap('Desfazer', 's.n=Math.max(0,s.n-1)') +
              tap('Formar grupo', 's.n++', false, left ? '' : 'disabled'),
          ) +
          cap('Fora dos grupos · ' + left) +
          cards(dots(left)),
      )
      ins = 'Faça um grupo por vez. Observe o que acontece com as últimas peças.'
      if (i === 117) H += tap('Trocar para grupos de ' + (m ? 3 : 6), 's.m=1-s.m;s.n=0')
      requireAct(n > 0, 'Forme o primeiro grupo para investigar.')
    }
  } else if (g === 6 || g === 9 || (i >= 278 && i <= 281)) {
    let [w, h] =
      {
        39: [3, 1],
        55: [2, 1],
        46: [4, 3],
        81: [5, 3],
        84: [7, 2],
        145: [5, 4],
        146: [3, 3],
        147: [4, 3],
        148: [6, 1],
        150: [4, 3],
        151: [2, 4],
        163: [8, 1],
        166: [7, 1],
      }[i] || (i >= 353 && i <= 355 ? [x, 2] : [2, 2])
    H = lineGrid(w, h, g === 9 && i !== 279)
    ins =
      g === 6
        ? 'Use as setas até a estrela. Guarde cada rota diferente.'
        : i === 280
          ? 'Contorne as pedras escuras. Use ↶ para voltar.'
          : 'Use as setas para traçar o caminho. Use ↶ para voltar.'
    if (i === 50) ins = 'Passe pelo ponto rosa e guarde cada caminho diferente.'
    if (i === 55) ins = 'Evite o ponto escuro. Guarde os caminhos que chegam à estrela.'
    if (i === 278) q += ' Cada passo mede 2 m.'
    if (g === 6) requireAct(b.length, 'Chegue à estrela e guarde um percurso.')
  } else if (g === 7) {
    if (i === 66) {
      H = mat(
        cap('Decisões no caminho') +
          cards(rep(3, (j) => num(['←', '→'][a[j]] || '?', j === L))) +
          cards(
            tap('← Esquerda', 's.a.push(0)', false, L === 3 ? 'disabled' : '') +
              tap('Direita →', 's.a.push(1)', false, L === 3 ? 'disabled' : '') +
              tap('↶', 's.a.pop()'),
          ),
      )
      ins = 'Registre uma seta a cada bifurcação.'
    } else if (i === 85) {
      H = mat(
        cap('Caminhos para a escola') +
          cards(
            rep(5, (j) =>
              btn(
                j < 3 ? 'Ponte ' + (j + 1) : 'Rua ' + (j - 2),
                'toggle(' + j + ')',
                a.includes(j),
                j < 3 ? 'disabled' : '',
              ),
            ),
          ),
      )
      ins = 'Marque os caminhos que continuam abertos.'
    } else if (i === 61) {
      let code = a.join('')
      H = mat(
        cap('Três bifurcações') +
          cards(rep(3, (j) => num(['←', '→'][a[j]] || '?', j === L))) +
          cards(
            tap('← Esquerda', 's.a.push(0)', false, L === 3 ? 'disabled' : '') +
              tap('Direita →', 's.a.push(1)', false, L === 3 ? 'disabled' : '') +
              tap('↶', 's.a.pop()'),
          ) +
          tap(
            'Guardar rota',
            "s.b.push(s.a.join(''));s.a=[]",
            false,
            L === 3 && !b.includes(code) ? '' : 'disabled',
          ) +
          cards(b.map((t) => num([...t].map((v) => '←→'[v]).join(''))).join('')),
      )
      ins = 'Escolha uma direção em cada bifurcação. Guarde cada sequência uma vez.'
    } else if (i === 63) {
      H = mat(
        cap('Distância percorrida') +
          cards(
            ['Até o beco · 5', 'Volta · 5', 'Até a saída · 8']
              .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
              .join(''),
          ) +
          tape(
            [5, 5, 8].map((v, j) => [v, a.includes(j) ? [mint, gold, '#accbff'][j] : '#edf2f9', v]),
            18,
          ),
      )
      ins = 'Marque os trechos percorridos, mesmo quando a criança volta pelo mesmo caminho.'
    } else {
      let code = a.join(''),
        stuck = code === '0' || code === '11',
        done = code === '10'
      H =
        svg(
          324,
          176,
          path('M162 160V109H60V60M162 109H245V52H178V23M245 52H302V23') +
            tx(60, 43, 'Beco') +
            tx(178, 16, 'Saída', 16) +
            tx(302, 16, 'Beco', 16) +
            pt(
              ...{ '': [162, 160], 0: [60, 60], 1: [245, 52], 10: [178, 23], 11: [302, 23] }[code],
              11,
              gold,
            ),
        ) +
        cards(
          (stuck || done
            ? ''
            : tap('← Esquerda', 's.a.push(0)') + tap('Direita →', 's.a.push(1)')) +
            tap('Voltar', 's.a.pop()'),
        ) +
        cap(stuck ? 'Beco! Volte uma escolha.' : done ? 'Chegou à saída!' : 'Escolhas · ' + L)
      ins = 'Teste uma rota no labirinto e compare com a situação da pergunta.'
    }
  } else if (g === 8) {
    let routes = {
      42: [
        [300, 200],
        [150, 150, 250],
      ],
      44: [[400, 300], [600]],
      45: [[500], [200, 200, 200]],
      47: [[4, 5], [10]],
      48: [[2, 3, 4]],
      70: [[600], [500]],
      71: [[400, 300], [500]],
      73: [[1200], [900], [1500]],
      74: [[4], [3]],
      75: [[2, 1, 1, 2]],
    }[i]
    if (routes) {
      let max = Math.max(...routes.map((r) => r.reduce((a, b) => a + b)))
      H = mat(
        routes
          .map(
            (r, j) =>
              cap(
                'Rota ' +
                  'ABC'[j] +
                  (i === 73 && j === 1
                    ? ' · fechada'
                    : i === 70
                      ? ' · ' + [10, 12][j] + ' min'
                      : ''),
              ) +
              tape(
                r.map((v, k) => [v, [mint, gold, '#a6ceff', red][k], v]),
                max,
              ) +
              cards(
                r
                  .map((v, k) =>
                    btn('+' + v, 'toggle(' + (j * 10 + k) + ')', a.includes(j * 10 + k)),
                  )
                  .join('') +
                  num('Σ ' + r.reduce((p, t, k) => p + (a.includes(j * 10 + k) ? t : 0), 0)),
              ),
          )
          .join(''),
      )
    } else H = markers(['Distância', 'Tempo', 'Parada obrigatória'])
    ins = 'Marque os trechos que entram na conta. Compare as rotas.'
  } else if (g === 10) {
    let size =
      i === 138
        ? 9
        : i === 143
          ? 12
          : i === 137
            ? 4
            : i === 144
              ? 6
              : i === 141
                ? 5
                : i === 140
                  ? 3
                  : x || 8
    let p = i === 138 ? 4 : i === 143 ? 5 : y,
      r = i === 143 ? 9 : size - z + 1
    H = mat(
      cap('Esquerda　→　Direita') +
        cards(
          rep(size, (j) => {
            let t = j + 1
            return btn(
              i === 137
                ? ['Urso', 'Boneca', 'Carro', 'Bola'][j]
                : t === p
                  ? 'A'
                  : t === r
                    ? 'B'
                    : m
                      ? size - j
                      : t,
              'toggle(' + j + ')',
              a.includes(j),
            )
          }),
        ) +
        cards(tap('Inverter a contagem', 's.m=1-s.m')) +
        note(L + ' posições marcadas'),
    )
    ins = 'Marque as posições que você quer contar. Experimente começar do outro lado.'
    if (i === 140 || i === 141) {
      H = mat(
        grid(
          1,
          rep(size, (j) =>
            btn(
              i === 140
                ? ['Pratos', 'Copos', 'Panelas'][j]
                : 5 - j + 'º ' + (j === 3 ? '· Jogos' : ''),
              'toggle(' + j + ')',
              a.includes(j),
            ),
          ),
          198,
        ),
      )
      ins = 'Observe a estante de baixo para cima. Toque nas prateleiras para marcá-las.'
    }
    if (i === 144) {
      H =
        svg(
          300,
          245,
          pt(150, 122, 78, '#dce9ff') +
            rep(6, (j) => {
              let u = 150 + 105 * Math.sin((j * Math.PI) / 3),
                v = 122 - 100 * Math.cos((j * Math.PI) / 3)
              return (
                pt(u, v, 20, a.includes(j) ? gold : mint) +
                tx(u, v + 5, j === 0 ? 'Bia' : j === 3 ? 'Caio' : j, 14)
              )
            }),
        ) + selectMark(['Bia', 1, 2, 'Caio', 4, 5])
      ins = 'Marque as cadeiras entre Bia e Caio de um lado da mesa. Depois compare com o outro.'
    }
  } else if (g === 11) {
    let start = { 155: 1, 164: 2, 167: 3 }[i] || 0
    H =
      svg(
        256,
        240,
        pt(128, 120, 90, '#e1ebff') +
          tx(128, 21, 'Norte') +
          tx(128, 235, 'Sul') +
          tx(232, 126, 'Leste', 15) +
          tx(23, 126, 'Oeste', 15) +
          '<g transform="rotate(' +
          90 * (start + n) +
          ' 128 120)">' +
          path('M128 44L158 142L128 127L98 142Z', red) +
          pt(128, 120, 7, gold) +
          '</g>',
      ) + cards(tap('↶ ¼', 's.n--;s.l++') + num(l + ' giros') + tap('¼ ↷', 's.n++;s.l++'))
    ins = 'Cada toque gira a seta um quarto de volta. Observe a direção final.'
    if (i === 139 || i === 142) {
      let labels = i === 139 ? ['Esquerda', 'Ana', 'Direita'] : ['Azul', 'Porta', 'Verde']
      H = mat(
        cap(m ? 'Do lado oposto' : 'Vista inicial') +
          cards((m ? labels.reverse() : labels).map((t) => num(t)).join('')) +
          tap('Trocar de lado', 's.m=1-s.m;s.l++'),
      )
      ins = 'Observe o que muda de lugar ao olhar do lado oposto.'
    } else if (i === 159)
      H =
        svg(
          220,
          220,
          '<g transform="rotate(' +
            90 * n +
            ' 110 110)">' +
            path('M58 32H94V152H165V188H58Z', blue) +
            '</g>',
        ) + cards(tap('↶ ¼', 's.n--;s.l++') + num(l + ' giros') + tap('¼ ↷', 's.n++;s.l++'))
    requireAct(
      l,
      i === 139 || i === 142
        ? 'Troque de lado para comparar as vistas.'
        : 'Gire a seta para testar sua ideia.',
    )
  } else if (g === 12) {
    if (i >= 333 && i <= 336) {
      H = mat(cap(x + ' × ' + y) + paint(x, y, 36) + note(L + ' peças retiradas'))
      ins = 'Marque o retângulo de 3 por 2 que vai sair.'
    } else if (i >= 104 && i <= 109 && ![105, 108].includes(i)) {
      H = markers(nums)
      ins = 'Separe os dados do problema em partes.'
    } else {
      let size =
        { 86: 2, 87: 3, 88: 4, 89: 4, 90: 3, 91: 2, 92: 10, 93: 6, 105: 3, 108: 4, 385: 12 }[i] || 2
      let widths = range(size)
        .map((j) => j + 1)
        .filter((j) => size % j === 0 && j >= Math.sqrt(size))
        .reverse()
      let w = widths[m % widths.length],
        h = size / w,
        side = i >= 329 && i <= 332 ? x : 1
      if ([88, 92, 108].includes(i)) {
        w = widths.at(-1)
        h = size / w
      }
      let pts = rep(i === 90 ? 3 : size, (j) =>
        rect(
          10 + (j % (i === 90 ? 2 : w)) * 32,
          10 + Math.floor(j / (i === 90 ? 2 : w)) * 32,
          32,
          32,
          a.includes(j) ? gold : '#b7d3ff',
          0,
        ),
      )
      let rim = (u, v) =>
        '<path d="M' +
        (10 + 32 * u[0]) +
        ' ' +
        (10 + 32 * u[1]) +
        'L' +
        (10 + 32 * v[0]) +
        ' ' +
        (10 + 32 * v[1]) +
        '" stroke="#bf2265" stroke-width="4"/>'
      H = mat(
        svg(
          20 + (i === 90 ? 2 : w) * 32,
          20 + (i === 90 ? 2 : h) * 32,
          pts +
            (i === 90
              ? ''
              : [
                  [
                    [0, 0],
                    [w, 0],
                  ],
                  [
                    [w, 0],
                    [w, h],
                  ],
                  [
                    [w, h],
                    [0, h],
                  ],
                  [
                    [0, h],
                    [0, 0],
                  ],
                ]
                  .map(([p, q], j) => (a.includes(j) ? rim(p, q) : ''))
                  .join('')),
        ) +
          cap(i === 90 ? 'Cada quadrado tem lado 1.' : w * side + ' × ' + h * side) +
          cards(
            i === 90
              ? btn('Marcar uma peça', 'toggle(1)')
              : ['Topo', 'Direita', 'Base', 'Esquerda']
                  .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
                  .join(''),
          ) +
          (widths.length > 1 && ![88, 92, 108].includes(i)
            ? tap('Mudar formato', 's.m++;s.a=[]')
            : ''),
      )
      ins =
        i === 90
          ? 'Conte os lados de fora, incluindo a parte que entra no L.'
          : 'Marque os trechos da borda. Conte cada lado externo uma vez.'
    }
  } else if (g === 13) {
    if (i >= 386) {
      let p = range(x).map((j) => [
        131 + 108 * Math.sin((j * 2 * Math.PI) / x),
        125 - 108 * Math.cos((j * 2 * Math.PI) / x),
      ])
      H =
        svg(
          262,
          252,
          '<polygon points="' +
            p.map((t) => t.join(',')).join(' ') +
            '" fill="#d1e6ff"/>' +
            rep(n, (j) => path('M' + p[0] + ' L' + p[j + 2])) +
            pt(...p[0], 7, gold),
        ) +
        cards(
          tap('Traçar diagonal', 's.n=Math.min(' + (x - 3) + ',s.n+1)') +
            tap('↶', 's.n=Math.max(0,s.n-1)'),
        ) +
        note('Cada triângulo soma 180°.')
      ins = 'Separe o polígono em triângulos a partir do ponto amarelo.'
    } else {
      let folds = { 95: 2, 97: 3, 99: 2 }[i] || 1
      if (lab) {
        correct = 2
        q = 'Dobre a folha uma vez, marque um ponto fora da dobra e abra. Quantas marcas aparecem?'
        why = 'Os dois pontos estão à mesma distância da dobra.'
      }
      let width = 304 / 2 ** n
      H =
        svg(
          338,
          155,
          rect(17, 13, width, 128, '#dbeaff', 2) +
            rep(2 ** (folds - n), (j) =>
              m ? pt(17 + ((j + 0.5) * 304) / 2 ** folds, 65, 6, red) : '',
            ) +
            (!n ? '<path d="M169 13V141" stroke-dasharray="6 5"/>' : '') +
            (i === 101 ? path('M17 13L' + (17 + width) + ' 141') : ''),
        ) +
        cards(
          tap('Dobrar', 's.n=Math.min(' + folds + ',s.n+1)', false, n === folds ? 'disabled' : '') +
            tap('Marcar', 's.m=1', m, n < folds ? 'disabled' : '') +
            tap('Abrir', 's.n=Math.max(0,s.n-1)', false, n ? '' : 'disabled'),
        ) +
        note('Dobras · ' + n + ' de ' + folds)
      ins = 'Dobre, marque e abra aos poucos. Imagine onde ficará cada marca.'
      if (i === 100 || i === 96) {
        H =
          svg(
            330,
            158,
            rect(15, 9, n ? 150 : 300, 140, '#dbeaff', 1) +
              '<path d="M165 9V149" stroke-dasharray="5 4"/>' +
              (m
                ? path(
                    i === 100
                      ? n
                        ? 'M165 58C128 12 85 69 165 123Z'
                        : 'M165 58C128 12 85 69 165 123C245 69 202 12 165 58Z'
                      : n
                        ? 'M165 49A30 30 0 0 0 165 109Z'
                        : 'M165 49A30 30 0 1 0 165 109A30 30 0 1 0 165 49Z',
                    'white',
                  )
                : ''),
          ) +
          cards(
            tap(n ? 'Abrir' : 'Dobrar', 's.n=1-s.n') +
              tap('Recortar', 's.m=1', m, n ? '' : 'disabled'),
          )
        ins = 'Dobre, recorte na dobra e abra. Compare as duas metades.'
      }
      if (i === 101 || i === 98) {
        let lines = ['M25 25L185 185', 'M185 25L25 185', 'M105 25V185', 'M25 105H185']
        H =
          svg(
            210,
            210,
            i === 101 && n
              ? path('M25 25V185H185Z', '#91ccff')
              : rect(25, 25, 160, 160, '#dbeaff', 1) +
                  lines
                    .map((t, j) =>
                      (i === 101 && j === 0) || (i === 98 && a.includes(j))
                        ? '<path d="' +
                          t +
                          '" stroke="#b21f60" stroke-dasharray="6 4" stroke-width="4"/>'
                        : '',
                    )
                    .join(''),
          ) +
          cards(
            i === 101
              ? tap(n ? 'Abrir' : 'Dobrar na diagonal', 's.n=1-s.n')
              : ['↘', '↙', '↕', '↔']
                  .map((t, j) => btn(t, 'toggle(' + j + ')', a.includes(j)))
                  .join(''),
          )
        ins =
          i === 101
            ? 'Dobre o quadrado e observe o contorno.'
            : 'Experimente cada eixo. Quais metades ficam sobrepostas?'
      }
      if (lab) requireAct(m && n === 0, 'Faça a marca na folha dobrada e depois abra.')
    }
  } else if (g === 14) {
    if (i === 395) {
      const shape = [[3, 1, 4], [0, 3, 4, 8, 5, 11], [0, 1], [0]]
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
                : 'style="background:' + ['#88dfca', '#a6c3ff', '#ffac92', '#d7bcff'][t] + '"',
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
        s.pick = range(4).find((j) => !s.pieces[j]) ?? s.pick
        change()
      }
      H =
        cards(
          rep(4, (j) =>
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
      tip = 'A peça 2 ocupa as duas camadas. Comece no canto superior esquerdo da base.'
      need =
        s.pieces.flat().filter((j) => j != null).length === 12
          ? ''
          : 'Cubra as duas camadas sem sobrepor peças.'
      why = 'As quatro peças preenchem 3 × 2 × 2 cubinhos.'
    } else if (i >= 369 && i <= 372) {
      let w = (310 * 20) / x,
        h = (202 * 10) / y,
        areas = [200, 10 * (x - 20), 20 * (y - 10), (x - 20) * (y - 10)]
      H =
        svg(
          360,
          242,
          [
            [0, 0, w, h],
            [w, 0, 310 - w, h],
            [0, h, w, 202 - h],
            [w, h, 310 - w, 202 - h],
          ]
            .map(
              ([X, Y, W, D], j) =>
                rect(30 + X, 24 + Y, W, D, [mint, gold, red, '#bcc9ff'][j], 0) +
                tx(30 + X + W / 2, 30 + Y + D / 2, a.includes(j) ? areas[j] : 'ABCD'[j], 15),
            )
            .join('') +
            tx(30 + w / 2, 18, 20) +
            tx(185 + w / 2, 18, x - 20) +
            tx(14, 24 + h / 2, 10) +
            tx(14, 125 + h / 2, y - 10),
        ) + selectMark(['A', 'B', 'C', 'D'])
      ins = 'Calcule uma região por vez. Toque nas letras para comparar os produtos.'
    } else if (lab) {
      let u = s.stack,
        r = range(3).map((j) =>
          Math.max(...range(3).map((t) => u[k === 1 ? j * 3 + t : t * 3 + j])),
        )
      correct =
        i === 291
          ? u.reduce((a, b) => a + b)
          : k === 2
            ? u.filter(Boolean).length
            : r.reduce((a, b) => a + b)
      H =
        cards(
          box(
            'Altura de cada pilha',
            grid(
              3,
              rep(9, (j) => tap(u[j], 's.stack[' + j + ']=(s.stack[' + j + ']+1)%5', u[j] > 0)),
            ),
          ) +
            box(
              ['Frente', 'Lado', 'Cima'][k],
              k === 2 ? grid(3, u.map((t) => num(t ? '■' : '·')).join('')) : cubes(r),
            ),
        ) + cards(tap('Mudar vista', 's.k=(s.k+1)%3'))
      ins = 'Toque nas pilhas para mudar a altura. Compare as vistas.'
      why =
        i === 291
          ? 'Some as alturas de todas as pilhas.'
          : 'Na vista escolhida, conte apenas os quadrados visíveis.'
    } else {
      let piles =
        i === 165
          ? [1, 4, 2]
          : i === 168
            ? [2, 2, 2, 2]
            : i === 394
              ? [3, 6, 2, 1]
              : nums.slice(0, 3)
      H =
        cubes(piles.map((t, j) => (a.includes(j) ? 0 : t))) +
        cards(
          piles
            .map((t, j) =>
              btn((a.includes(j) ? 'Repor ' : 'Separar ') + t, 'toggle(' + j + ')', a.includes(j)),
            )
            .join(''),
        )
      ins = 'Separe as colunas para contar sem repetir.'
      if (i === 165) {
        H =
          (m
            ? grid(
                3,
                rep(3, (j) => num('■', true)),
              )
            : cubes(piles)) + tap(m ? 'Ver de frente' : 'Ver de cima', 's.m=1-s.m')
        ins = 'Mude o ponto de vista. Quantas pilhas continuam visíveis?'
      }
    }
  } else if (g === 15) {
    if (i >= 301 && i <= 304) {
      oral = false
      cardMode = !trial
      opts = ['Estrela', 'Círculo', 'Quadrado', 'Triângulo', 'Losango']
      correct = (x - 1) % 3
      why = exp
    }
    if (i === 287) {
      correct = 38
      q = 'A figura tem um quadrado de n por n e 2 peças fixas. Quantas peças há na posição 6?'
      let side = 4 + n
      H = mat(
        paint(side, side, 34) +
          cards(num('+ 2 fixas', true)) +
          counter('avanços', 'n', 2) +
          note('Posição ' + side),
      )
      ins = 'Compare as posições 4, 5 e 6. O que fica igual?'
      why = 'Seis fileiras de seis peças e mais duas fixas dão 38.'
    } else if ((i >= 179 && i <= 184 && ![180, 183].includes(i)) || lab) {
      let start = i === 179 ? 8 : i === 182 ? 3 : i === 181 || i === 184 ? 1 : 2,
        step = i === 179 ? 4 : i === 182 ? 7 : 2
      if (lab) {
        let pos
        ;[start, step, pos] = { 284: [20, -3, 6], 285: [3, 4, 7], 286: [5, 3, 8], 288: [2, 2, 6] }[
          i
        ]
        correct = start + step * (pos - 1)
        q =
          'Comece em ' +
          start +
          ' e ' +
          (step > 0 ? 'some ' : 'tire ') +
          Math.abs(step) +
          ' a cada passo. Qual é o termo da ' +
          pos +
          'ª posição?' +
          (i === 286 ? ' Explique como previu.' : '')
        why =
          'São ' +
          (pos - 1) +
          ' mudanças a partir de ' +
          start +
          '. A posição inicial já conta. O resultado é ' +
          correct +
          '.'
      }
      H = [181, 184].includes(i)
        ? mat(
            counter('na entrada', 'n', 25) +
              cap((i === 181 ? '× 3' : '+ 9') + '　→　' + (i === 181 ? n * 3 : n + 9)),
          )
        : mat(
            cap('Posição ' + (n + 1) + ' · Regra ' + (step > 0 ? '+' : '') + step) +
              cards(rep(n + 1, (j) => num(start + step * j))) +
              cards(
                tap('Anterior', 's.n=Math.max(0,s.n-1)') + tap('Próximo', 's.n=Math.min(8,s.n+1)'),
              ),
          )
      ins = 'Avance um termo por vez. A primeira posição já está ocupada.'
    } else {
      let seq = {
        176: ['A', 'B', 'C', 'D'],
        169: ['🔴', '🟡', '🟢', '🔵'],
        171: ['◼', '◼', '□'],
        172: ['1', '2', '3', '4', '5'],
        174: ['○', '○', '●'],
        175: ['3h', '6h', '9h', '12h'],
        180: ['✿', '❧', '❧'],
        183: ['🔵', '🟢', '🟡', '🔴'],
      }[i] || ['★', '●', '■']
      H = mat(
        cap('Bloco que se repete') +
          cards(seq.map((t, j) => num(t, n % seq.length === j)).join('')) +
          cap('Posição ' + (n + 1)) +
          cards(
            tap('−1', 's.n=Math.max(0,s.n-1)') +
              tap('+1', 's.n++') +
              tap('Pular um bloco', 's.n+=' + seq.length),
          ),
      )
      ins = 'Compare o salto de um bloco com o avanço de uma posição.'
    }
  } else if (g === 16 || g === 17) {
    const tbl = {
      189: [
        ['Período', 'Graus'],
        [
          ['Manhã', 18],
          ['Tarde', 27],
          ['Noite', 21],
        ],
      ],
      199: [
        ['Mês', 'Chuva (mm)'],
        [
          ['Jan', 120],
          ['Fev', 90],
          ['Mar', 60],
        ],
      ],
      202: [
        ['Pacotes', 'Preço (R$)'],
        [
          [1, 3],
          [2, 6],
          [3, 9],
          [5, '?'],
        ],
      ],
      205: [
        ['Bicicletas', 'Rodas'],
        [
          [1, 2],
          [2, 4],
          [3, 6],
          [8, '?'],
        ],
      ],
      207: [
        ['Dia', 'Minutos'],
        [
          ['Seg', 20],
          ['Ter', 25],
          ['Qua', 15],
          ['Qui', '?'],
          ['Total', 80],
        ],
      ],
      212: [
        ['Período', 'Sorvetes'],
        [
          ['Manhã', 40],
          ['Tarde', 95],
          ['Noite', 65],
        ],
      ],
      215: [
        ['Material', 'Preço (R$)'],
        [
          ['Caderno', 8],
          ['Lápis', 2],
          ['Borracha', 1],
        ],
      ],
      216: [
        ['Nome', 'Hoje', 'Em 3 anos'],
        [
          ['Ana', 9, '?'],
          ['Bia', 11, '?'],
          ['Caio', 8, '?'],
          ['Duda', 12, '?'],
        ],
      ],
      217: [
        ['Dia', 'Alunos'],
        [
          ['Seg', 80],
          ['Ter', 75],
          ['Qua', 90],
          ['Qui', 85],
          ['Sex', 60],
        ],
      ],
      185: [
        ['Dia', 'Maçãs', 'Peras'],
        [
          ['Seg', 12, 8],
          ['Ter', 15, 10],
          ['Qua', 9, 14],
        ],
      ],
      187: [
        ['Ônibus', 'Saída', 'Chegada'],
        [
          ['1', '7h', '8h'],
          ['2', '9h', '10h30'],
          ['3', '13h', '14h'],
        ],
      ],
      188: [
        ['Time', '1º', '2º'],
        [
          ['Azul', 3, 1],
          ['Verde', 0, 3],
          ['Amarelo', 1, 1],
        ],
      ],
      190: [['Turma', 'Meninas', 'Meninos', 'Total'], [...'ABCD'].map((t) => [t, '·', '·', '·'])],
      193: [
        ['Dia', 'Pipocas', 'Sucos'],
        [
          ['Sex', 20, 15],
          ['Sáb', 35, 25],
          ['Dom', 30, 20],
        ],
      ],
      195: [
        ['Nome', '1ª', '2ª', '3ª'],
        [
          ['Ana', 8, 6, 9],
          ['Bia', 7, 10, 5],
        ],
      ],
      196: [
        ['Nome', 'Mar', 'Abr'],
        [
          ['Caio', 4, 6],
          ['Duda', 7, 2],
        ],
      ],
      197: [
        ['Cercado', 'Galinhas', 'Patos'],
        [
          ['1', 12, 3],
          ['2', 8, 9],
        ],
      ],
      201: [['Turma', 'Meninas', 'Meninos', 'Total'], [['A', 14, '?', 27]]],
      203: [['Gols', '1º', '2º', 'Total'], [['Time', 2, '?', 5]]],
      204: [['Dia', 1, 2, 3], [['Vendas', 10, 12, '?']]],
      206: [
        ['Turma', 'A', 'B', 'Total'],
        [
          ['Meninas', 6, '?', 15],
          ['Meninos', '–', 11, '–'],
          ['Total', '–', 20, '–'],
        ],
      ],
      211: [
        ['Nome', 'Antes', 'Agora'],
        [
          ['Ana', 128, 135],
          ['Beto', 131, 136],
        ],
      ],
      213: [
        ['Turma', 'Mar', 'Abr'],
        [
          ['A', 3, 9],
          ['B', 6, 6],
        ],
      ],
      214: [
        ['Equipe', '1ª', '2ª', '3ª'],
        [
          ['Sol', 15, 20, 10],
          ['Lua', 12, 18, 21],
        ],
      ],
      289: [
        ['Livros', '1ª', '2ª'],
        [
          ['A', 8, '?'],
          ['B', 6, 9],
          ['C', 14, 10],
        ],
      ],
    }
    if (i === 290) {
      q = 'Quantos livros há nas duas barras da linha A?'
      let extra = trial ? n : preview?.n || 0
      correct = 20 + extra
      why = 'A linha A reúne 8 + ' + (12 + extra) + ' livros.'
      let values = [8, 12 + extra, 6, 9, 14, 10]
      H =
        svg(
          342,
          183,
          values
            .map(
              (v, j) =>
                rect(14 + j * 54, 144 - v * 9, 38, v * 9, a.includes(j) ? gold : blue) +
                tx(33 + j * 54, 140 - v * 9, v, 14) +
                tx(33 + j * 54, 167, 'AABBCC'[j] + ((j % 2) + 1), 16),
            )
            .join(''),
        ) +
        selectMark(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) +
        counter('extras em A2', 'n', 2)
    } else {
      let t = tbl[{ 186: 185, 194: 193, 198: 197 }[i] || i]
      if (i === 289) {
        q = 'A linha A soma 20 livros. São 8 na primeira coluna. Quantos faltam na segunda?'
        correct = 12
        why = 'Na linha A, 8 + 12 = 20.'
      }
      H = t
        ? mat(table(...t) + note(L + ' células selecionadas'))
        : markers(nums.length ? nums : ['Linha', 'Coluna', 'Total'])
    }
    ins = 'Marque os dados que respondem à pergunta. Deixe de fora os outros.'
    requireAct(L, 'Toque em um dado que ajuda a responder.')
  } else if (g === 18) {
    if (i >= 390) {
      let u = range(x).map((j) => a.filter((t) => t === j).length)
      H = mat(
        cards(
          u
            .map((t, j) => tap('Caixa ' + (j + 1) + '<br>' + t, 's.a.push(' + j + ')', t >= 4))
            .join(''),
        ) + cards(tap('↶', 's.a.pop()') + num(L + ' peças')),
      )
      ins = 'Toque nas caixas. Tente deixar todas com menos de quatro pelo maior tempo possível.'
    } else if (i >= 357) {
      H = mat(
        cap('Do menor para o maior') +
          cards([z, x, y].map((t) => btn(t, 'toggle(' + t + ')', a.includes(t))).join('')) +
          cards(rep(3, (j) => num(a[j] ?? '?', j === 1))),
      )
      ins = 'Toque nos números em ordem crescente e observe o lugar do meio.'
      requireAct(a.join() === [x, y, z].join(), 'Organize os três números do menor para o maior.')
    } else {
      H =
        svg(
          320,
          181,
          pt(110, 90, 78, '#8dc1ff') +
            '<g opacity=".65">' +
            pt(210, 90, 78, mint) +
            '</g>' +
            tx(78, 65, 'A') +
            tx(246, 65, 'B') +
            tx(79, 107, x - n, 26) +
            tx(243, 107, y - n, 26) +
            tx(160, 101, n, 24),
        ) + counter('nos dois', 'n', Math.min(x, y))
      ins = 'Passe as pessoas em comum para o centro. Confira o total de cada círculo.'
      requireAct(n === z, 'Coloque no centro as pessoas que usam os dois.')
    }
  } else if (g === 19) {
    if (i < 297) {
      H = mat(
        cap('Centena　 Dezena　 Unidade') +
          cards(rep(3, (j) => num(a[j] ?? '□'))) +
          cards(nums.map((t) => btn(t, 'toggle(' + t + ')', a.includes(t))).join('')),
      )
      ins = 'Toque nas cartas na ordem desejada. Toque de novo para retirar.'
      if (test) {
        opts = []
        need = L < 3 ? 'Use as três cartas.' : ''
      }
    } else {
      H = mat(
        cap('Confira pela adição') +
          cards([1000, 100, 10, 1].map((t) => tap('+' + t, 's.n+=' + t)).join('')) +
          cap(n + ' + ' + y + ' = ' + (n + y)) +
          cards(
            [1000, 100, 10, 1].map((t) => tap('−' + t, 's.n=Math.max(0,s.n-' + t + ')')).join(''),
          ),
      )
      ins = 'Monte a diferença e some com o número retirado. A soma precisa voltar a ' + x + '.'
    }
  } else if (g === 20 || i === 258) {
    let start =
      {
        221: 480,
        222: 900,
        223: 460,
        224: 705,
        225: 980,
        226: 180,
        227: 0,
        228: 650,
        276: 465,
        258: 360,
        261: 540,
        267: 875,
        270: 600,
      }[i] ?? (i >= 381 ? 585 : 480 + y)
    let time = (t) => Math.floor(t / 60) + 'h' + String(t % 60).padStart(2, '0')
    if (lab) {
      q = 'Saída às 7h45. Chegada às 9h10. Quantos minutos se passaram?'
      correct = 85
      why = 'Há 15 minutos até as 8h e mais 70 até as 9h10.'
    }
    H =
      clockAt(start + n) +
      cards(num(time(start)) + ' → ' + num(time(start + n), true)) +
      cards(
        tap('−5', 's.n=Math.max(0,s.n-5)') +
          [5, 15, 60].map((t) => tap('+' + t + ' min', 's.n+=' + t)).join(''),
      ) +
      note(n + ' minutos percorridos')
    ins = 'Avance os ponteiros até o horário desejado. Você pode voltar cinco minutos.'
    if (i === 276) {
      let from = 465 + m * 5,
        to = 550 + k * 5
      q = 'Saída às ' + time(from) + ' e chegada às ' + time(to) + '. Quantos minutos se passaram?'
      correct = to - from
      why =
        'Até 8h são ' +
        (480 - from) +
        ' minutos. Depois são mais ' +
        (to - 480) +
        '. Total de ' +
        correct +
        ' minutos.'
      H =
        cards(
          tap('Saída ' + time(from), 's.m=(s.m+1)%4;s.n=0') +
            tap('Chegada ' + time(to), 's.k=(s.k+1)%5;s.n=0'),
        ) +
        clockAt(from + n) +
        cap(time(from + n) + ' · ' + n + ' min') +
        cards(
          tap('−5', 's.n=Math.max(0,s.n-5)') +
            tap('+5', 's.n+=5') +
            tap('+15', 's.n+=15') +
            tap('+60', 's.n+=60'),
        )
      ins = 'Toque nos horários para mudá-los. Avance o relógio da saída até a chegada.'
    }
    if (i === 258) {
      H += cards(tap('+20 min', 's.n+=20'))
      ins = 'Faça saltos de 20 minutos. Conte também o ônibus das 6h.'
    }
    requireAct(n > 0, 'Mova o relógio para testar a duração.')
  } else if (g === 21) {
    if (i === 273) {
      q = 'Hoje é 24 de outubro de 2026. Em que dia do mês você chega depois de 6 dias?'
      correct = 30
      why = 'Comece no dia seguinte ao dia 24 e avance seis casas.'
    }
    let start = { 229: 5, 230: 3, 234: 12, 273: 24, 232: 15, 170: 2, 173: 6 }[i] || 1,
      offset = { 273: 3, 233: 1, 232: 4 }[i] || 0
    let days = i === 231 ? 42 : i === 236 ? 30 : 31
    H = mat(
      grid(
        7,
        ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((t) => '<b>' + t + '</b>').join('') +
          '<b></b>'.repeat(offset) +
          rep(days, (j) =>
            btn(
              j + 1,
              'toggle(' + j + ')',
              a.includes(j),
              j + 1 === start ? 'style="outline:3px solid #ffb900"' : '',
            ),
          ),
        51,
      ) + note('Início em amarelo · ' + L + ' dias marcados'),
    )
    ins = 'Marque as datas no calendário. Toque novamente para desmarcar.'
    if (i === 273) {
      start = 1 + ((23 + n) % 31)
      correct = ((start + 5) % 31) + 1
      q = 'Hoje é ' + start + ' de outubro. Daqui a 6 dias, qual será o dia do mês?'
      H = mat(
        cap('Outubro → novembro · 2026') +
          grid(
            7,
            ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
              .map((t) => '<b>' + t + '</b>')
              .join('') +
              '<b></b>'.repeat(3) +
              rep(39, (j) =>
                btn(
                  (j % 31) + 1,
                  'toggle(' + j + ')',
                  a.includes(j),
                  j + 1 === start
                    ? 'style="outline:3px solid #ffb900"'
                    : j >= 31
                      ? 'style="border:2px dashed #087267"'
                      : '',
                ),
              ),
            49,
          ) +
          tap('Mudar início', 's.n=(s.n+3)%31;s.a=[]'),
      )
      ins = 'Comece depois do dia amarelo. Marque seis dias. Os tracejados são de novembro.'
      why =
        'Depois de ' +
        start +
        ' de outubro, seis saltos levam a ' +
        correct +
        (start > 25 ? ' de novembro.' : ' de outubro.')
    }
    if (i === 231) ins = 'Cada linha mostra uma semana. Marque as segundas e quartas.'
  } else if (g === 22) {
    if (i === 275) {
      q = 'Uma fita começa na marca de 3 cm e termina na de 11 cm. Quanto mede?'
      correct = 8
      why = 'Conte intervalos. A distância é 11 − 3 = 8 cm.'
    }
    let w = i === 275 ? 12 : i >= 325 ? 3 : 10
    H =
      svg(
        350,
        117,
        rect(12, 35, 326, 62, '#ffdc85') +
          rep(
            w + 1,
            (j) => path('M' + (25 + (j * 300) / w) + ' 35v23') + tx(25 + (j * 300) / w, 83, j, 16),
          ) +
          rect(i === 275 ? 100 : 25, 8, Math.max(1, (n * 300) / w), 19, mint),
      ) + counter('intervalos', 'n', i === 275 ? 9 : w)
    if (i >= 325) H += cap('1 cm no mapa = ' + y + ' cm reais')
    else if (i !== 275) H += cards(tap('m ⇄ cm', 's.m=1-s.m') + num(m ? '100 cm' : '1 m'))
    ins = 'Ajuste a faixa verde. Use cada intervalo como uma unidade de medida.'
    if (i === 275) {
      let left = 3 + m,
        right = 11 + n
      q =
        'A fita vai da marca ' +
        left +
        ' à marca ' +
        right +
        ' da régua. Quanto ela mede em centímetros?'
      correct = right - left
      why =
        'Conte os intervalos entre as pontas. ' + right + ' − ' + left + ' = ' + correct + ' cm.'
      H =
        svg(
          350,
          108,
          rect(12, 35, 326, 60, '#ffdc85') +
            rep(13, (j) => path('M' + (25 + j * 25) + ' 35v23') + tx(25 + j * 25, 81, j, 15)) +
            rect(25 + 25 * left, 9, 25 * correct, 18, mint) +
            pt(25 + 25 * left, 18, 7, blue) +
            pt(25 + 25 * right, 18, 7, red),
        ) +
        cards(
          tap('Início −', 's.m--', false, left ? '' : 'disabled') +
            tap('Início +', 's.m++', false, left + 1 < right ? '' : 'disabled'),
        ) +
        cards(
          tap('Fim −', 's.n--', false, left + 1 < right ? '' : 'disabled') +
            tap('Fim +', 's.n++', false, right < 12 ? '' : 'disabled'),
        )
      ins = 'Mova as pontas. O que acontece se as duas andarem uma casa para o mesmo lado?'
    }
    if ([239, 240, 242, 263].includes(i)) {
      let [total, part, unit] = {
        239: [120, 40, 'cm'],
        240: [600, 150, 'cm'],
        242: [12, 4, 'cm'],
        263: [300, 50, 'cm'],
      }[i]
      H = mat(
        cap(i === 239 ? 'Tábuas em fila' : 'Comprimento · ' + total + ' ' + unit) +
          tape(
            range(n).map((j) => [part, j % 2 ? gold : mint, part]),
            total,
          ) +
          counter('peças', 'n', total / part) +
          note('Cada peça mede ' + part + ' ' + unit + '.'),
      )
      ins = 'Monte a fila, sem deixar espaços entre as peças.'
    }
    if (i === 241 || i === 243 || i === 268 || i === 271) {
      let [total, lengths, unit] = {
        241: [100, [25, 35], 'cm'],
        243: [1000, [400], 'm'],
        268: [200, [35], 'cm'],
        271: [200, [125, 75], 'cm'],
      }[i]
      H = mat(
        cap(i === 271 ? 'Dois caminhos' : total + ' ' + unit) +
          tape(
            lengths.map((t, j) => [a.includes(j) ? t : 0, j ? gold : mint, '']),
            total,
          ) +
          selectMark(lengths.map((t) => t + ' ' + unit)) +
          note(unit === 'm' ? '1 km = 1.000 m' : '1 m = 100 cm'),
      )
      ins = 'Marque os trechos indicados e compare com a barra inteira.'
    }
    if (i === 238 || (i >= 313 && i <= 316)) {
      let values = i === 238 ? [15, 50, 3] : [x * 100, y],
        names = i === 238 ? ['Lápis', 'Barbante', 'Clipe'] : ['Fita A', 'Fita B']
      H = mat(
        cap('Compare em centímetros') +
          values
            .map(
              (v, j) =>
                btn(
                  names[j] + (a.includes(j) ? ' · ' + v + ' cm' : ''),
                  'toggle(' + j + ')',
                  a.includes(j),
                ) + tape([[a.includes(j) ? v : 0, j ? gold : mint, '']], Math.max(...values)),
            )
            .join('') +
          note('1 m = 100 cm'),
      )
      ins = 'Toque nos objetos. Compare as pontas das barras alinhadas.'
    }
    if (i === 237) {
      H = mat(
        cap('2 m · 20 trechos de 10 cm') +
          tape(
            range(20).map((j) => [1, j < n ? '#ffb9ae' : mint, '']),
            20,
          ) +
          counter('trechos cortados', 'n', 20) +
          note('Corte · ' + n * 10 + ' cm'),
      )
      ins = 'Corte a fita até chegar a 60 cm. Quantos trechos verdes sobraram?'
    }
  } else if (g === 23) {
    if (lab) {
      q = 'Encha quatro copos com 250 mL cada. Quantos litros há ao todo?'
      correct = 1
      why = 'Quatro vezes 250 mL formam 1.000 mL, ou 1 litro.'
    }
    const volume = [248, 251, 253, 254, 259, 269, 272, 274].includes(i)
    let step =
      {
        248: 250,
        251: 500,
        253: 500,
        254: 100,
        269: 200,
        272: 150,
        274: 250,
        247: 500,
        249: 200,
        257: 250,
        259: 30,
      }[i] || 50
    let total =
      {
        248: 2000,
        251: 1500,
        253: 10000,
        254: 500,
        269: 2000,
        272: 1000,
        274: 1000,
        247: 1500,
        249: 1500,
        257: 1000,
        259: 600,
      }[i] || (i >= 377 ? x * 1000 : 2000)
    let amount = (i >= 377 ? y : i === 249 ? 300 : 0) + n * step,
      u = i === 259 ? 'L' : volume ? 'mL' : 'g'
    H = mat(
      cap(volume ? 'Medidor de capacidade' : 'Carga da caixa') +
        tape([[Math.min(total, amount), volume ? '#7ed6fa' : gold, '']], total) +
        cap(amount + ' ' + u + ' / ' + total + ' ' + u) +
        cards(
          tap('−' + step, 's.n=Math.max(0,s.n-1)') +
            tap('+' + step + ' ' + u, 's.n++', false, amount >= total ? 'disabled' : ''),
        ) +
        note(
          i === 259
            ? n + ' min de enchimento'
            : i === 249
              ? n + ' lata(s) de 200 g'
              : volume
                ? '1 L = 1.000 mL'
                : '1 kg = 1.000 g',
        ),
    )
    ins = 'Adicione uma porção por vez. Observe o que ainda cabe.'
    if (i === 272) {
      H = mat(
        cap('Garrafa de 1 L') +
          tape(
            [
              [1000 - 150 * n, '#7ed6fa', ''],
              [150 * n, gold, ''],
            ],
            1000,
          ) +
          counter('copos servidos', 'n', 3) +
          note('Cada copo retira 150 mL.'),
      )
      ins = 'Sirva os copos. A parte azul representa o que ficou na garrafa.'
    }
    if (i === 250 || i === 252 || i === 260) {
      let parts = i === 250 ? [1] : i === 252 ? [2000, 2000, 500] : [4, 4, 4],
        targetMass = i === 250 ? 1 : i === 252 ? 4500 : 12
      H =
        beam(
          targetMass / (i === 252 ? 500 : 1),
          parts.slice(0, n).reduce((p, v) => p + v, 0) / (i === 252 ? 500 : 1),
          tx(0, -12, i === 250 ? 'Algodão' : i === 252 ? 'Melancia' : 'Cão', 19),
          n ? (i === 250 ? 'Pregos' : n + ' pesos') : '0',
        ) +
        cards(
          parts
            .map((v, j) =>
              tap(
                i === 250 ? '1 kg de pregos' : v + (i === 252 ? ' g' : ' kg'),
                's.n=' + (j + 1),
                j < n,
              ),
            )
            .join(''),
        )
      ins = 'Toque no último peso que quer incluir. Observe a inclinação da balança.'
    }
    if (lab) requireAct(n === 4, 'Coloque quatro porções de 250 mL.')
  } else {
    let pct = i >= 321,
      parts = pct ? 5 : 2,
      second = pct ? 4 : 3,
      base = pct ? x * 1.2 : x / 2
    H = mat(
      cap('Início · ' + x) +
        tape(
          range(parts).map((j) => [1, j % 2 ? gold : mint, x / parts]),
          parts,
        ) +
        tap(pct ? 'Acrescentar 20%' : 'Usar metade', 's.n=1', n) +
        (n
          ? cap('Novo inteiro · ' + base) +
            tape(
              range(second).map((j) => [
                1,
                j === 0 && m ? '#ef9b9b' : '#a3d2ff',
                j === 0 && m ? '×' : base / second,
              ]),
              second,
            ) +
            tap(pct ? 'Retirar 25%' : 'Usar um terço', 's.m=1-s.m', m)
          : ''),
    )
    ins = 'Faça as mudanças na ordem indicada. A segunda parte é calculada sobre a nova quantidade.'
    requireAct(n && m, 'Faça também a segunda mudança para conferir.')
  }
  pose(0)
  stats()
  check.classList.remove('passed')
  check.innerText = trial ? 'Voltar ao cartão' : oral ? 'Comparar' : 'Conferir'
  bulb.disabled = false
  bulb.setAttribute('aria-pressed', 'false')
  board.inert = false
  answer.inert = false
  target = null
  options = []
  if (!trial && !oral && !sortMode && i !== 395 && !(game === 19 && i < 297 && !cardMode)) {
    if (kind === 'numeric') options = v
    else if (opts.length) {
      options = opts
      target = correct
    } else {
      let step = correct >= 1000 ? 10 : correct >= 100 ? 10 : 1,
        count = cardMode ? 5 : 3
      let pool = i === 274 ? [0.25, 0.5, 4] : []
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
  if (i === 0 || i === 395) hint.innerText = tip
  question.innerText = cardMode
    ? 'Cartão de desafio'
    : trial
      ? 'Teste sua ideia'
      : sortMode
        ? 'Organize as etapas'
        : oral
          ? 'Sua estratégia'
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
      cap(title.startsWith('Intermediário') ? games[game][0] : title) +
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
  if (cardMode && preview && i === 290)
    instruction.innerText = 'Some as duas barras A da sua montagem. Você pode voltar a testar.'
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
  if (target != null && options.length && j !== target) return wrong()
  let answer = options[j]
  if (sortMode) answer = JSON.stringify(s.a)
  if (i === 395) answer = ''
  if (i === 293 || i === 294) answer = s.a.join('')
  if (oral)
    answer =
      i >= 128 && i <= 136
        ? 'Registro pessoal de investigação fora da tela. Material separado, experiência realizada e observações registradas.'
        : 'Autoavaliação oral. Escolhi um exemplo, expliquei minha estratégia e conferi minha ideia.'
  get('play').inert = true
  check.innerText = 'Conferindo…'
  send({
    type: 'submit',
    id: i,
    answer: String(answer),
    helped,
    pieces: s.pieces,
    model: i === 290 ? preview || s : s,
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
  check.innerText = oral ? 'Comparar' : 'Conferir'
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
