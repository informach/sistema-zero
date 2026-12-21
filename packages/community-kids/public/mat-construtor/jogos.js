function render() {
  let [q, alternatives, , h, opts] = data[i],
    nums = (q.match(/\d+/g) || []).map(Number),
    [x, y] = nums,
    n = s.n,
    m = s.m,
    a = s.a,
    b = s.b,
    L = a.length,
    B = b.length,
    html = '',
    ins = '',
    tip = h,
    unit = '',
    old = document.querySelector('#num')?.value || ''
  correct = null
  why = ''
  need = ''
  stats()
  board.className = 'board'
  const inc = (t, max, key = 'n', step = 1) =>
    row(
      btn(
        '−',
        's.' + key + '-=' + step + ';change()',
        false,
        'aria-label="Diminuir ' + t + '" ' + (s[key] <= 0 ? 'disabled' : ''),
      ) +
        tag(t + ' ' + s[key]) +
        btn(
          '+',
          's.' + key + '+=' + step + ';change()',
          false,
          'aria-label="Aumentar ' + t + '" ' + (s[key] >= max ? 'disabled' : ''),
        ),
    )
  const mark = (j, t, key = 'a') =>
    btn(
      t,
      'toggle(' + j + ",'" + key + "')",
      s[key].includes(j),
      'aria-pressed="' + s[key].includes(j) + '" aria-label="Posição ' + (j + 1) + ' ' + key + '"',
    )
  const grid = (cols, count, fn) =>
    '<div class=grid style="grid-template-columns:repeat(' +
    cols +
    ',auto)">' +
    range(count).map(fn).join('') +
    '</div>'
  const cells = (c, r, key = 'a') =>
    grid(c, c * r, (j) => mark(j, s[key].includes(j) ? '✓' : '', key))
  const list = (count, fn) => range(count).map(fn).join('')
  if (!i) {
    board.className += ' sky'
    ins = 'Toque em cada par de meias para marcar a ordem da sua contagem.'
    unit = 'meias'
    tip = 'Comece por uma ponta da fileira. A cada par, avance duas unidades.'
    html =
      '<svg viewBox="0 0 960 270" preserveAspectRatio="none"><circle cx="873" cy="46" r="29" fill="#ffda73"/><path fill="white" opacity=".8" d="M16 48q0-18 24-17q20-40 49-8q32-3 35 25ZM648 38q4-12 16-11q14-29 35-6q27 0 25 17Z"/><path fill="#a4e2cc" d="M0 211Q150 156 360 265Q750 236 960 181V270H0"/><path fill="#6acabb" d="M0 223Q146 264 384 247T960 220V270H0"/><path d="M0 48Q480 83 960 48" fill="none" stroke="#846042" stroke-width="4"/></svg><div class=socks>' +
      list(6, (j) => {
        const color = ['#7261de', '#f57550', '#0aafa4', '#f8b52d', '#418bea', '#ef658d'][j]
        return (
          '<button aria-label="Par ' +
          (j + 1) +
          '" aria-pressed="' +
          a.includes(j) +
          '" class="sock ' +
          (a.includes(j) ? 'hit' : '') +
          '" onclick="toggle(' +
          j +
          ')" style="top:' +
          ([0, 9, 14, 14, 9, 0][j] - 9) +
          'px"><svg viewBox="0 0 140 132">' +
          list(
            2,
            (k) =>
              '<g transform="translate(' +
              (k * 61 + 8) +
              ' 9) rotate(7 35 15)"><path d="M24 12H61V84Q61 95 52 101L27 115C4 127 -12 97 8 83L24 71Z" fill="' +
              color +
              '" stroke="#23315e" stroke-width="3"/><path d="M26 39H59M26 51H59" stroke="white" stroke-width="6"/><path d="M6 87Q23 86 26 113Q1 123 6 87M59 71Q40 72 46 102Q62 95 59 71" fill="white" opacity=".75"/><rect x="19" y="10" width="47" height="18" rx="6" fill="' +
              color +
              '" stroke="#23315e" stroke-width="3"/><rect x="37" y="-7" width="10" height="27" rx="3" fill="#ffcf7e" stroke="#83472b" stroke-width="2"/></g>',
          ) +
          '</svg><i>' +
          (a.includes(j) ? a.indexOf(j) + 1 : '') +
          '</i></button>'
        )
      }) +
      '</div>' +
      tag(L + ' de 6 pares marcados')
  } else if ([1, 2, 3, 4, 5, 7, 8, 11].includes(i) || (i >= 98 && i < 102)) {
    const [r, c, t] = {
      1: [4, 5, 'Mão'],
      2: [3, 10, 'Prateleira'],
      3: [3, 4, 'Fileira'],
      4: [5, 3, 'Triciclo'],
      5: [4, 4, 'Cachorro'],
      7: [2, 12, 'Dúzia'],
      8: [7, 2, 'Bicicleta'],
      11: [5, 4, 'Fileira'],
    }[i] || [x, y, 'Caixa']
    ins = 'Marque um grupo de cada vez. Observe quanto se soma a cada toque.'
    tip = 'Conte os pontos de um grupo e repita esse salto para cada grupo.'
    html =
      row(list(r, (j) => mark(j, t + ' ' + (j + 1) + '<br>' + dots(c)))) +
      tag(L + ' × ' + c + ' = ' + L * c)
  } else if (i === 6 || (i >= 45 && i <= 48)) {
    const r = i === 6 ? 7 : x
    ins =
      i === 6
        ? 'Marque os espaços entre os vizinhos.'
        : 'Marque quem vem antes da pessoa com a estrela, começando pela esquerda.'
    tip =
      i === 6
        ? 'O último da fila tem alguém depois dele?'
        : 'A pessoa marcada não entra na contagem.'
    html =
      '<div class=strip>' +
      list(r, (j) => (i === 6 ? '<b>●</b>' + mark(j, '↔') : mark(j, j === 2 ? '★' : '●'))) +
      (i === 6 ? '●' : '') +
      '</div>' +
      tag(L + ' marcações')
  } else if ([10, 13].includes(i) || (i >= 86 && i <= 89)) {
    const [r, c, t, w] =
      i === 10
        ? [3, 3, 'Pães', 'recheios']
        : i === 13
          ? [4, 2, 'Cores', 'desenhos']
          : [x, y, 'Símbolos', 'molduras']
    ins = 'Cada cruzamento forma um par. Toque nas casas para registrar combinações.'
    tip = 'Complete uma linha por vez. Uma casa só vale uma vez.'
    html =
      tag(t + ' nas linhas • ' + w + ' nas colunas') +
      grid(c + 1, (r + 1) * (c + 1), (j) =>
        !j
          ? ''
          : j <= c
            ? '<b>' + j + '</b>'
            : j % (c + 1)
              ? mark(j, a.includes(j) ? '✓' : '·')
              : '<b>' + 'ABCDE'[j / (c + 1) - 1] + '</b>',
      ) +
      tag(L + ' pares')
  } else if ([9, 12, 20, 21, 22, 24].includes(i)) {
    const all = i === 9 ? 27 : i === 12 ? 40 : 17,
      g = i === 9 ? 3 : i === 12 ? 8 : 4
    ins = [20, 22, 24].includes(i)
      ? 'Separe 17 fichas em grupos de 4. Veja se sobra alguma.'
      : 'Distribua ' + all + ' itens entre ' + g + ' destinos, um para cada por rodada.'
    tip = 'Se restarem menos de ' + g + ', não dá para fazer outra rodada completa.'
    html =
      tag('Reserva • ' + (all - n * g)) +
      row(
        list([20, 22, 24].includes(i) ? n : g, (j) =>
          box(
            (i === 21 || i === 9 ? 'Pessoa ' : i === 12 ? 'Saco ' : 'Grupo ') + (j + 1),
            dots([20, 22, 24].includes(i) ? g : n),
          ),
        ),
      ) +
      inc('Rodadas', Math.floor(all / g))
    if (i >= 20) {
      correct = i === 24 ? 1 : 4
      why = '4 × 4 + 1 = 17. A ficha que sobra não fecha mais um grupo.'
    }
  } else if ((i >= 14 && i <= 19) || (i >= 94 && i < 98)) {
    const [labs, values] = [
      ['Seg Ter Qua', [13, 21, 16]],
      ['Gato Cão Peixe', [12, 17, 5]],
      ['Maçãs Peras Total', [15, '?', 37]],
      ['Suco Água Leite', [8, 14, 6]],
      ['Manhã Tarde', [23, 18]],
      ['Sábado Domingo Total', [26, '?', 60]],
    ][i - 14] || ['A B C', nums]
    ins = 'Toque nas colunas para somar os valores conhecidos. Toque outra vez para retirar.'
    tip = values.includes('?')
      ? 'Tire do total a parte que conhece.'
      : 'A legenda diz o que cada valor representa. A pergunta pede uma coluna ou várias?'
    html =
      row(
        labs
          .split(' ')
          .map((t, j) =>
            mark(
              j,
              t +
                '<span class=bar style="width:' +
                Math.min(110, values[j] * 3 || 0) +
                'px"></span>' +
                values[j],
            ),
          )
          .join(''),
      ) + tag('Soma marcada • ' + a.reduce((u, j) => u + (+values[j] || 0), 0))
  } else if (i === 23 || (i >= 41 && i <= 44)) {
    const start = i === 23 ? 2 + m : x,
      steps = i === 23 ? 4 : 3
    if (i === 23) {
      correct = start + 12
      why = start + ' + 4 × 3 = ' + correct
      html = inc('Avançar o início', 4)
    }
    ins = 'Comece em ' + start + ' e dê ' + steps + ' saltos de 3. O início já é o primeiro termo.'
    tip = 'Marque a chegada de cada salto na reta.'
    html += big(list(n + 1, (j) => (j ? ' → ' : '') + (start + 3 * j))) + inc('Saltos', steps)
  } else if (i === 25 || i === 26) {
    ins =
      i === 25
        ? 'Compare o que cada instrumento mede. Qual deles serve para a sala?'
        : 'Mude a unidade do visor. A massa do pacote fica igual.'
    tip = i === 25 ? 'Use uma medida de comprimento.' : 'Um quilograma tem 1.000 gramas.'
    if (i === 25) {
      opts = ['Litro', 'Metro', 'Quilograma']
      correct = 1
      html =
        row(
          ['Jarra', 'Trena', 'Balança']
            .map((t, j) => btn(t, 's.n=' + j + ';change()', n === j))
            .join(''),
        ) + big(['▥ Capacidade', '↔ Comprimento', '⚖ Massa'][n])
      why = 'A trena mede comprimentos em metros.'
    } else {
      correct = n ? 250 : 0.25
      unit = n ? 'g' : 'kg'
      html =
        box('Massa do pacote', big(n ? '0,25 kg' : '250 g')) +
        btn('Trocar unidade', 's.n=1-s.n;change()')
      why = '250 g equivalem a um quarto de quilo, ou 0,25 kg.'
    }
  } else if (i === 27) {
    ins = 'Crie uma figura na malha. Toque de novo para apagar uma peça.'
    tip = 'Conte por linhas e some. Cada quadrado vale uma unidade de área.'
    html = cells(6, 6)
    correct = L
    need = !L ? 'Monte uma figura primeiro.' : ''
    why = 'Sua figura cobre ' + L + ' quadradinhos.'
  } else if (i === 28 || i === 81) {
    ins = 'Gire a seta no sentido do relógio. Compare com a posição inicial ↑.'
    tip = 'Meia volta equivale a dois quartos de volta.'
    html =
      '<div style="font-size:72px;line-height:1;transform:rotate(' +
      n * 90 +
      'deg);transition:transform .3s">⬆</div>' +
      btn('↻ Girar ¼', 's.n++;change()') +
      tag(n + ' giros')
    if (i === 28) {
      correct = n
      why = n + ' quartos de volta correspondem a ' + n * 90 + ' graus.'
      need = n ? '' : 'Gire a seta para começar.'
    }
  } else if (i === 29 || (i >= 90 && i <= 92)) {
    const w = i === 29 ? 5 : x + 1
    ins =
      i === 29
        ? 'Toque em uma casa e procure o número no alto da coluna.'
        : 'Leve o ponto até a estrela. Os números no alto indicam as colunas.'
    tip =
      i === 29
        ? 'Siga para cima, sem mudar de coluna.'
        : 'Cada toque em uma seta conta como um passo.'
    html = grid(w, 4 * w, (j) =>
      j < w
        ? '<b>' + (j + 1) + '</b>'
        : i === 29
          ? btn(j === n + 3 * w ? '●' : '·', 's.n=' + (j - 3 * w) + ';change()', j === n + 3 * w)
          : '<div class=cell>' +
            (j === 3 * w + n - m * w ? '●' : j === 2 * w - 1 ? '★' : '·') +
            '</div>',
    )
    if (i === 29) {
      correct = ((n + 3 * w) % w) + 1
      why = 'A coluna é ' + correct + ', mesmo se você mudar de linha.'
    } else
      html += row(
        btn('→ Direita', 's.n=Math.min(' + x + ',s.n+1);change()') +
          btn('↑ Subir', 's.m=Math.min(2,s.m+1);change()'),
      )
  } else if (i === 30 || i === 31) {
    tip = 'Compare as massas totais. Se os maiores valores forem iguais, há empate.'
    if (i === 30) {
      ins = 'Cada caixa vale 4 unidades de massa. Adicione caixas aos pratos e compare.'
      opts = ['Esquerdo', 'Empate', 'Direito']
      correct = 1 + Math.sign(m - n)
      html = row(
        box('Esquerdo', dots(n) + inc('Caixas', 6)) +
          box('Direito', dots(m) + inc('Caixas', 6, 'm')),
      )
      why = 'À esquerda são ' + n * 4 + ' unidades e à direita, ' + m * 4 + '.'
    } else {
      ins = 'Ajuste a massa de C para comparar os pesos e testar empates.'
      opts = ['A', 'B', 'C', 'Empate']
      const c = 11 - n
      correct = c === 6 ? 3 : c > 6 ? 2 : 1
      html =
        row(
          [4, 6, c]
            .map((v, j) =>
              box('ABC'[j] + ' • ' + v, '<span class=bar style="width:' + v * 10 + 'px"></span>'),
            )
            .join(''),
        ) + inc('Retirar de C', 10)
      why = 'A maior massa é ' + Math.max(c, 6) + '.'
    }
  } else if (i === 32) {
    ins = 'Toque em uma célula. A letra indica a linha e o número indica a coluna.'
    tip = 'Siga a linha até encontrar a coluna escolhida.'
    const vals = [8, 12, 6, 9, 14, 10]
    correct = vals[n]
    html =
      grid(4, 12, (j) =>
        j < 4
          ? '<b>' + ' 123'[j] + '</b>'
          : j % 4 === 0
            ? '<b>' + (j === 4 ? 'A' : 'B') + '</b>'
            : btn(
                vals[j - (j < 8 ? 5 : 6)],
                's.n=' + (j - (j < 8 ? 5 : 6)) + ';change()',
                j - (j < 8 ? 5 : 6) === n,
              ),
      ) + tag('Linha ' + 'AB'[Math.floor(n / 3)] + ' • Coluna ' + (1 + (n % 3)))
    why = 'Você localizou a célula com ' + correct + ' livros.'
  } else if (i <= 36) {
    ins = 'Monte o número. Uma centena vale 100, uma dezena vale 10 e uma unidade vale 1.'
    html =
      row(
        ['Centenas', 'Dezenas', 'Unidades']
          .map((t, j) =>
            box(t, dots([n, m, s.k][j]) + inc('× ' + [100, 10, 1][j] + ' →', 9, 'nmk'[j])),
          )
          .join(''),
      ) + tag(n * 100 + ' + ' + m * 10 + ' + ' + s.k)
  } else if (i <= 40) {
    ins = 'Complete a fileira até os dois lados terem a mesma quantidade.'
    html =
      row(
        box('Já tenho', dots(x)) + box('Acrescentar', dots(n)) + big('=') + box('Meta', dots(y)),
      ) + inc('Adicionar', 10)
  } else if (i <= 52) {
    ins = 'Avance o relógio de cinco em cinco minutos até o fim da tarefa.'
    html =
      big('09 : ' + String(n).padStart(2, '0')) +
      row(
        list(
          12,
          (j) =>
            '<span class=tile style="background:' +
            (j * 5 < n ? '#10b4a2' : '#c3dce6') +
            '"></span>',
        ),
      ) +
      inc('Minutos', 55, 'n', 5)
    unit = 'min'
  } else if (i <= 56) {
    ins = 'Marque os intervalos cobertos pela fita. Cada trecho mede 1 cm.'
    tip = 'A fita não começa no zero. Conte os espaços entre as marcas.'
    html =
      '<div class=strip>' +
      list(10, (j) => mark(j, j + '–' + (j + 1))) +
      '</div>' +
      tag(L + ' cm marcados')
    unit = 'cm'
  } else if (i <= 64) {
    const r = i < 61 ? 6 : 4,
      all = i < 61 ? x : y
    ins = 'Ajuste o tamanho de cada parte até completar ' + all + '.'
    tip =
      r === 4
        ? '25% é uma das quatro partes iguais.'
        : 'As seis partes juntas precisam ter o comprimento da fita.'
    html =
      '<div class=strip>' +
      list(
        r,
        (j) =>
          '<div class=box style="flex:1;background:' +
          (j ? 'white' : '#ffda76') +
          '">' +
          n +
          '</div>',
      ) +
      '</div>' +
      inc('Por parte', all / r + 3) +
      tag('Total montado • ' + r * n)
  } else if (i <= 68) {
    ins = 'Repita o conjunto até obter a quantidade de peças claras pedida.'
    html =
      row(list(n, (j) => box('Conjunto ' + (j + 1), '○ '.repeat(x) + '<br>' + '● '.repeat(y)))) +
      inc('Conjuntos', 3) +
      tag(n * x + ' claras')
  } else if (i <= 72) {
    ins = 'Toque em cada lado para percorrer o contorno. Some os comprimentos.'
    tip = 'Inclua os lados opostos, mesmo quando têm a mesma medida.'
    html =
      mark(0, y + ' cm') +
      row(
        mark(1, x + ' cm') +
          '<div style="width:' +
          y * 23 +
          'px;height:' +
          x * 23 +
          'px;background:#9ee3da;border:3px solid #18847e"></div>' +
          mark(3, x + ' cm'),
      ) +
      mark(2, y + ' cm') +
      tag('Percurso • ' + a.reduce((u, j) => u + (j % 2 ? x : y), 0) + ' cm')
  } else if (i <= 80) {
    ins =
      i < 77
        ? 'Pinte o interior por fileiras. Cada casa vale uma unidade de área.'
        : 'Marque os cubos das duas camadas. Cada casa representa um cubo.'
    html =
      (i < 77 ? cells(y, x) : row(box('Base', cells(x, 2)) + box('Topo', cells(x, 2, 'b')))) +
      tag(L + B + ' casas marcadas')
  } else if (i <= 85) {
    ins = 'Toque em quem usa A. Os outros ficam no grupo B.'
    html = row(list(x, (j) => mark(j, a.includes(j) ? 'A' : 'B'))) + tag('Grupo A • ' + L)
  } else if (i === 93) {
    ins = 'Teste estampas no cartão triangular. Qual respeita a regra?'
    opts = ['É liso', 'É listrado', 'É de bolinhas']
    correct = 1
    tip = 'A regra vale para todos os triângulos.'
    html =
      '<div style="width:130px;height:110px;clip-path:polygon(50% 0,100% 100%,0 100%);background:' +
      [
        '#5658d8',
        'repeating-linear-gradient(45deg,#5658d8 0 10px,#ffcd65 10px 20px)',
        'radial-gradient(#ffcd65 4px,#5658d8 5px) 0 0/20px 20px',
      ][n] +
      '"></div>' +
      btn('Trocar estampa', 's.n=(s.n+1)%3;change()')
    why = 'O cartão é triangular, então a regra garante as listras.'
  } else if (i <= 105) {
    ins = 'Troque 10 unidades por 1 dezena e, se precisar, 10 dezenas por 1 centena.'
    const cols = [...String(x)].map(
      (t, j) => +t + Number(String(y)[j]) + [0, m, n - m * 10, -10 * n][j],
    )
    html = row(
      cols
        .map((t, j) =>
          box(
            ['Milhar', 'Centena', 'Dezena', 'Unidade'][j],
            big(t) +
              (t >= 10 ? btn('Trocar 10', 's.' + (j === 3 ? 'n' : 'm') + '++;change()') : ''),
          ),
        )
        .join(''),
    )
    need = cols.some((t) => t >= 10)
      ? 'Ainda há uma coluna com 10 ou mais. Faça a troca antes de conferir.'
      : ''
  } else if (i <= 109) {
    ins = 'Abra as duas partes do retângulo. Some os produtos de cada parte.'
    const r = y - 10
    html =
      big(x + ' × (' + 10 + ' + ' + r + ')') +
      row(
        [10, r]
          .map((t, j) =>
            mark(
              j,
              '<div style="width:' +
                t * 14 +
                'px;padding:25px 0">' +
                (a.includes(j) ? x * t : x + ' × ' + t) +
                '</div>',
            ),
          )
          .join(''),
      )
  } else if (i <= 113) {
    ins = 'Separe lotes de 7. Tente deixar menos de 7 unidades na reserva.'
    tip = 'Experimente retirar 100 grupos, depois dezenas e unidades de grupos.'
    html =
      big('Reserva • ' + (x - 7 * n)) +
      row(
        [100, 10, 1]
          .map((t) =>
            btn(
              '+ ' + t + ' grupos',
              's.n+=' + t + ';change()',
              false,
              7 * (n + t) > x ? 'disabled' : '',
            ),
          )
          .join(''),
      ) +
      tag(n + ' × 7 = ' + 7 * n)
  } else if (i <= 117) {
    ins = 'Marque as barras de um metro. Cada barra tem 100 centímetros.'
    html = row(list(x, (j) => mark(j, '⟷ 100 cm'))) + tag(L + ' m marcados')
  } else if (i <= 121) {
    ins = 'Avance dias ou semanas. Veja onde cai o último dia. Se for segunda, conte zero.'
    tip = 'Uma semana tem sete dias.'
    html =
      row(
        ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
          .map((t, j) => '<b class="box ' + (j === n % 7 ? 'on' : '') + '">' + t + '</b>')
          .join(''),
      ) +
      row(
        [1, 7]
          .map((t) =>
            btn(
              '+' + t + (t === 1 ? ' dia' : ' dias'),
              's.n+=' + t + ';change()',
              false,
              n + t > x ? 'disabled' : '',
            ),
          )
          .join(''),
      ) +
      tag(n + ' de ' + x + ' dias')
  } else if (i <= 125) {
    ins = 'Escolha os algarismos na ordem desejada. Toque de novo para retirar.'
    html = big(a.join(' ') + ' _'.repeat(3 - L)) + row(nums.map((j) => mark(j, j)).join(''))
    tip = 'O maior algarismo vale mais na casa das centenas.'
  } else if (i <= 129) {
    ins = 'Ligue o ponto dourado aos vértices que não são vizinhos. Conte as regiões.'
    const pts = range(x).map((j) => [
      120 + 99 * Math.sin((2 * Math.PI * j) / x),
      120 - 99 * Math.cos((2 * Math.PI * j) / x),
    ])
    html =
      '<svg width="230" height="230" viewBox="0 0 240 240"><polygon points="' +
      pts.join(' ') +
      '" stroke="#273965" stroke-width="3" fill="#a0e6d9"/>' +
      a
        .map((j) => '<path d="M120 21L' + pts[j] + '" stroke="#5053cc" stroke-width="3"/>')
        .join('') +
      pts
        .map(
          ([u, v], j) =>
            '<circle cx="' +
            u +
            '" cy="' +
            v +
            '" r="15" fill="' +
            (j ? '#263767' : '#ffc445') +
            '"/><text x="' +
            u +
            '" y="' +
            (v + 5) +
            '" text-anchor="middle" fill="white">' +
            (j || '') +
            '</text>',
        )
        .join('') +
      '</svg>' +
      row(list(x - 3, (j) => mark(j + 2, 'Ligar ' + (j + 2))))
  } else if (i <= 133) {
    ins = 'Toque nas caixas para distribuir as peças. Tente deixar o menor máximo possível.'
    tip = 'Ponha uma em cada caixa. Ainda sobrou alguma?'
    html =
      row(
        list(y, (j) =>
          btn(
            'Caixa ' + (j + 1) + '<br>' + dots(a.filter((t) => t === j).length),
            'if(s.a.length<' + x + ')s.a.push(' + j + ');change()',
          ),
        ),
      ) +
      tag('Restam ' + (x - L)) +
      btn('Desfazer', 's.a.pop();change()')
  } else if (i === 134) {
    ins = 'Marque as três peças para reunir todas as unidades.'
    html = row([5, 1, 6].map((t, j) => mark(j, dots(t))).join('')) + tag(L + ' de 3 peças')
  } else if (i === 135) {
    ins =
      'Escolha uma peça e toque onde colocar seu primeiro cubo (★). As duas grades mostram a base e o topo.'
    tip =
      'As peças maiores ocupam as duas camadas. Comece a peça 1 no canto superior esquerdo da base.'
    const shape = [[0, 1, 3, 4, 10], [0], [2, 5, 6, 7, 8, 11]],
      color = ['#128879', '#4757cd', '#cd6431']
    const layer = (arr, off, preview = false) =>
      grid(3, 6, (j) => {
        const id = j + off,
          t = arr.findIndex((p) => p?.includes(id))
        return preview
          ? '<span class=cell style="width:24px;height:24px;background:' +
              (t < 0 ? '#dae6ed' : color[s.pick]) +
              '">' +
              (shape[s.pick][0] === id ? '★' : '') +
              '</span>'
          : btn(
              t >= 0 ? t + 1 : '·',
              'place(' + id + ')',
              false,
              t < 0 ? '' : 'style="background:' + color[t] + ';color:white"',
            )
      })
    window.place = (id) => {
      const p = shape[s.pick],
        delta = id - p[0],
        cells = p.map((j) => j + delta)
      if (
        cells.some(
          (j, k) =>
            j < 0 ||
            j >= 12 ||
            (j % 3) - (p[k] % 3) !== (id % 3) - (p[0] % 3) ||
            (Math.floor(j / 3) % 2) - (Math.floor(p[k] / 3) % 2) !==
              (Math.floor(id / 3) % 2) - (Math.floor(p[0] / 3) % 2) ||
            s.pieces.some((u, l) => l !== s.pick && u.includes(j)),
        )
      )
        return msg('A peça ficou fora da grade ou bateu em outra. Tente uma casa diferente.')
      s.pieces[s.pick] = cells
      s.pick = range(3).find((j) => !s.pieces[j]) ?? s.pick
      change()
    }
    html =
      row(
        list(3, (j) =>
          btn(
            'Peça ' + (j + 1) + (s.pieces[j] ? ' ✓' : ''),
            's.pick=' + j + ';change()',
            j === s.pick,
          ),
        ),
      ) +
      row(
        box(
          'Peça ' + (s.pick + 1),
          row(layer([shape[s.pick]], 0, true) + layer([shape[s.pick]], 6, true)),
        ) +
          box('Base', layer(s.pieces, 0)) +
          box('Topo', layer(s.pieces, 6)),
      ) +
      btn('Retirar peça selecionada', 'delete s.pieces[s.pick];change()')
    correct = chosen = 0
    need = s.pieces.flat().length === 12 ? '' : 'Preencha as duas camadas com as três peças.'
    why = 'As duas camadas têm 6 unidades cada. Você preencheu o bloco de 3 × 2 × 2.'
  } else {
    ins =
      'Monte duas figuras diferentes vistas de cima. A faixa abaixo de cada uma mostra a frente. Que vista distingue as duas?'
    tip = 'Esconda um cubo atrás de outro. O que muda na frente?'
    const front = (t) =>
      range(3)
        .map((j) => (t.some((k) => k % 3 === j) ? '■' : '□'))
        .join(' ')
    html = row(
      box('A • de cima', cells(3, 2) + big(front(a))) +
        box('B • de cima', cells(3, 2, 'b') + big(front(b))),
    )
    need =
      !L || !B
        ? 'Monte as duas figuras.'
        : front(a) !== front(b)
          ? 'As frentes ainda são diferentes. Compare as colunas ocupadas.'
          : L === B && a.every((t) => b.includes(t))
            ? 'Mude uma das figuras sem mudar sua frente.'
            : ''
    opts = ['Vista de frente', 'Vista de cima']
    correct = 1
    why = 'As frentes coincidem, mas a vista de cima mostra onde os cubos estão escondidos.'
  }
  normal.innerText =
    i === 0
      ? 'Cada par tem duas meias. Comece por uma ponta e siga até a outra.'
      : i === 135
        ? 'O alvo mede 3 × 2 × 2. Use as três peças sem deixar buracos.'
        : i === 136
          ? 'Você pode esconder um cubo atrás de outro.'
          : i === 23
            ? 'O início vale 2 mais o avanço que você escolher.'
            : i === 26
              ? 'O visor mostra uma unidade. Registre a massa na outra unidade.'
              : i >= 130
                ? 'Experimente mais de uma distribuição antes de decidir.'
                : i >= 126
                  ? 'As diagonais precisam sair do mesmo vértice.'
                  : i >= 122
                    ? 'Compare o valor de cada posição.'
                    : i >= 118
                      ? 'Você pode avançar uma semana inteira com um toque.'
                      : i >= 110 && i < 114
                        ? 'O que sobra precisa ser menor que 7.'
                        : i >= 102 && i < 106
                          ? 'Comece pelas unidades e siga para a esquerda.'
                          : i >= 69 && i <= 76
                            ? 'Pense se você precisa medir a borda ou o interior.'
                            : i >= 20 && i <= 32
                              ? 'Mude uma coisa de cada vez. O que mudou na sua resposta?'
                              : i >= 14 && i <= 19
                                ? 'Qual informação você precisa encontrar primeiro?'
                                : 'Faça uma previsão e use a montagem para conferir.'
  if (i === 118 || i === 119 || i === 120 || i === 121)
    q =
      'Hoje é segunda-feira. Daqui a ' +
      x +
      ' dias, quantos dias terão passado desde a segunda-feira mais recente?'
  if (i === 20 || i === 22 || i === 24)
    q =
      i === 24
        ? 'Separe 17 fichas em grupos de 4. Quantas sobram?'
        : 'Com 17 fichas, quantos grupos completos de 4 você forma?'
  if (i === 21) q = 'Divida 17 fichas entre 4 pessoas. Quantas fichas inteiras cada uma recebe?'
  if (i === 23) q = 'Escolha onde começar e dê quatro pulos de 3. Aonde você chega?'
  if (i === 26) q = 'Quanto vale a massa do pacote em ' + (n ? 'gramas' : 'quilogramas') + '?'
  if (i === 31) q = 'Qual é a caixa mais pesada? Se duas tiverem a maior massa, escolha empate.'
  if (i === 30) q = 'Qual prato pesa mais na sua montagem?'
  if (i >= 130 && i <= 133)
    q =
      'Distribua ' +
      x +
      ' peças em ' +
      y +
      ' caixas. Qual é o menor número possível de peças na caixa mais cheia?'
  if (i === 135) q = 'Cubra o bloco de 3 × 2 × 2 sem deixar espaços nem sobrepor peças.'
  model = ''
  const direct = (ok, message) => {
    model = 'direct'
    need = ok ? '' : message
  }
  if (i === 0) {
    q = 'Há 6 pares de meias na caixa. Quantas meias há ao todo?'
    ins = 'Separe os pares em uma ordem que ajude você a contar.'
    html = html.replace(/<div class=tag>[^<]+<\/div>$/, tag(L + ' de 6 pares separados'))
    need = L < 6 ? 'Ainda há ' + (6 - L) + ' par(es) sem marca. Toque em cada par que falta.' : ''
  }
  if (i === 2) {
    html =
      svg(
        390,
        212,
        rep(
          3,
          (j) =>
            '<g transform="translate(12 ' +
            (5 + j * 68) +
            ')">' +
            rect(0, 53, 365, 10, '#d4935a') +
            rep(
              10,
              (k) =>
                rect(
                  22 + k * 32,
                  53 - ((k % 3) + 4) * 8,
                  29,
                  ((k % 3) + 4) * 8,
                  a.includes(j) ? mint : [gold, blue, red][k % 3],
                  3,
                ) + path('M' + (28 + k * 32) + ' 36h15'),
            ) +
            '</g>',
        ),
      ) + row(rep(3, (j) => mark(j, 'Estante ' + (j + 1))))
    ins = 'Marque uma prateleira por vez. Cada fileira tem 10 livros.'
    need = L === 3 ? '' : 'Marque as três prateleiras para organizar a sua contagem.'
  }
  if (i >= 49 && i <= 52) {
    html = clock(n) + inc('Minutos', 55, 'n', 5)
    tip = 'Cada número do relógio marca cinco minutos para o ponteiro longo.'
    if (round === 0)
      direct(n === y, 'O ponteiro avançou ' + n + ' minutos. Compare com a duração da tarefa.')
  }
  if (i === 23 || (i >= 41 && i <= 44)) {
    const start = i === 23 ? 2 + m : x,
      count = i === 23 ? 4 : 3
    if (i === 23) html = inc('Avançar o início', 4)
    else html = ''
    html +=
      svg(
        360,
        108,
        path('M22 71H338') +
          rep(
            count + 1,
            (j) =>
              pt(24 + (j * 310) / count, 71, 7, j === n ? red : blue) +
              tx(24 + (j * 310) / count, 99, j <= n ? start + 3 * j : '?'),
          ) +
          rep(n, (j) =>
            path(
              'M' + (24 + (j * 310) / count) + ' 64q' + 155 / count + ' -95 ' + 310 / count + ' 0',
            ),
          ),
      ) + inc('Saltos', count)
    if (round === 0) need = n === count ? '' : 'Faltam ' + (count - n) + ' saltos do mesmo tamanho.'
  }
  if (i >= 57 && i <= 64) {
    const r = i < 61 ? 6 : 4,
      all = i < 61 ? x : y
    if (i < 61 || round === 1) {
      html =
        svg(
          370,
          122,
          rect(5, 12, 360, 39, '#e4edf8') +
            tx(185, 38, 'Total • ' + all + (r === 6 ? ' cm' : ''), 21) +
            rep(
              r,
              (j) =>
                rect(5 + (j * 360) / r, 62, 360 / r - 1, 46, j ? '#b5efe2' : gold, 4) +
                tx(5 + ((j + 0.5) * 360) / r, 93, n, 24),
            ),
        ) +
        inc('Por parte', all / r + 3) +
        tag('Total montado • ' + r * n)
    } else
      html =
        grid(
          2,
          4,
          (j) =>
            '<div class=box style="max-width:140px;background:' +
            (j ? 'white' : '#fff1c2') +
            '">' +
            (n ? dots(n) : 'Grupo ' + (j + 1)) +
            '</div>',
        ) +
        inc('Por grupo', 13) +
        tag('Distribuídos • ' + 4 * n + ' de 40')
    if (round === 0)
      direct(
        r * n === all,
        r * n < all
          ? 'Ainda faltam ' + (all - r * n) + ' para completar o total.'
          : 'Você passou do total em ' + (r * n - all) + '. Diminua as partes.',
      )
    tip =
      r === 4 ? 'Separe o total em quatro grupos iguais.' : 'Repita o mesmo comprimento seis vezes.'
  }
  if (i === 30 || (i >= 37 && i <= 40)) {
    const l = i === 30 ? n : x + n,
      r = i === 30 ? m : y,
      dy = 16 * Math.sign(l - r)
    html = svg(
      380,
      174,
      path('M190 58 155 158H225Z', gold) +
        path('M84 ' + (45 + dy) + 'L296 ' + (45 - dy)) +
        pt(190, 45, 9, red) +
        [l, r]
          .map(
            (v, j) =>
              '<g transform="translate(' +
              (j ? 296 : 84) +
              ' ' +
              (45 + (j ? -dy : dy)) +
              ')">' +
              path('M0 0 -66 75H66Z') +
              rect(-69, 73, 138, 10, mint) +
              rep(v, (k) =>
                rect(-49 + (k % 5) * 20, 54 - Math.floor(k / 5) * 20, 18, 18, j ? gold : blue, 3),
              ) +
              '</g>',
          )
          .join(''),
    )
    html += i === 30 ? row(inc('Esquerda', 6) + inc('Direita', 6, 'm')) : inc('Acrescentar', 10)
    if (i !== 30) {
      tip = 'A quantidade acrescentada deve completar o total da direita.'
      ins = 'Ajuste as peças azuis até equilibrar os pratos.'
    }
  }
  if (i === 28 || i === 81) {
    html =
      svg(
        220,
        220,
        pt(110, 110, 103, '#f1f6ff') +
          rep(4, (j) =>
            pt(
              110 + 89 * Math.sin((j * Math.PI) / 2),
              110 - 89 * Math.cos((j * Math.PI) / 2),
              8,
              j ? blue : gold,
            ),
          ) +
          '<g transform="rotate(' +
          90 * n +
          ' 110 110)">' +
          path('M110 38 154 95H129V174H91V95H66Z', mint) +
          '</g>',
      ) +
      btn('↻ Girar ¼', 's.n++;change()') +
      tag(n + ' quartos de volta')
    if (i === 28) {
      q =
        'A seta começou para cima. Faça mais um giro. Quantos quartos de volta ela percorreu ao todo?'
      ins = 'Já foi dado um quarto de volta. Complete meia volta.'
      correct = 2
      need =
        n === 2
          ? ''
          : n > 2
            ? 'Você passou da meia volta. Recomece e pare quando a seta estiver para baixo.'
            : 'Gire mais um quarto.'
      why = 'Dois quartos de volta formam meia volta.'
    }
  }
  if (i === 27) {
    q = 'Mude o desenho. Quantos quadrados tem a sua nova figura?'
    ins = 'Toque para acrescentar ou retirar ladrilhos. Conte a nova área.'
    if (L === 9 && [0, 1, 2, 6, 7, 8, 12, 13, 14].every((t) => a.includes(t)))
      need = 'Mude pelo menos um ladrilho.'
  }
  if (i >= 69 && i <= 72) {
    html =
      mark(0, y + ' cm') +
      row(
        mark(1, x + ' cm') +
          svg(
            146,
            112,
            rect(5, 5, 136, 102, '#d2f5eb') +
              rep(4, (j) =>
                a.includes(j)
                  ? '<g stroke="#e54c32" stroke-width="8">' +
                    path(['M5 5H141', 'M5 5V107', 'M5 107H141', 'M141 5V107'][j]) +
                    '</g>'
                  : '',
              ),
          ).replace('class=art', 'style="width:35%;max-height:145px"') +
          mark(3, x + ' cm'),
      ) +
      mark(2, y + ' cm') +
      tag(L ? a.map((j) => (j % 2 ? x : y)).join(' + ') : 'Percorra a borda')
    if (round === 1)
      need = L === 4 ? '' : 'O contorno precisa dos quatro lados. Ainda faltam ' + (4 - L) + '.'
  }
  if (i >= 77 && i <= 80) {
    html =
      block(x, n ? 1 : 2) +
      btn(n ? 'Juntar camadas' : 'Retirar o topo', 's.n=1-s.n;change()') +
      tag(n ? 'Base • ' + x + ' por 2' : 'Bloco • duas camadas')
    ins = 'Separe o topo para ver a base. Conte os cubos das duas camadas.'
    tip = 'Uma camada tem duas fileiras. Multiplique o resultado por dois.'
  }
  if (i === 10 || i === 13) {
    const r = i === 10 ? 3 : 4,
      c = i === 10 ? 3 : 2
    const t = i === 10 ? ['Integral', 'Francês', 'Sírio'] : ['Azul', 'Verde', 'Rosa', 'Amarelo'],
      w = i === 10 ? ['Queijo', 'Ovo', 'Tomate'] : ['Estrela', 'Lua']
    html =
      row(t.map((v, j) => btn(v, 's.n=' + j + ';change()', n === j)).join('')) +
      row(w.map((v, j) => btn(v, 's.m=' + j + ';change()', m === j)).join('')) +
      btn(
        'Guardar combinação',
        'if(!s.a.includes(s.n*' +
          c +
          '+s.m)){s.a.push(s.n*' +
          c +
          "+s.m);change()}else msg('Essa combinação já foi guardada. Troque um item.')",
        true,
      ) +
      grid(
        c,
        c * r,
        (j) =>
          '<div class=cell style="width:65px;font-size:15px;background:' +
          (a.includes(j) ? '#b8f2de' : '#e4ebf6') +
          '">' +
          (a.includes(j) ? t[Math.floor(j / c)][0] + ' + ' + w[j % c][0] : '·') +
          '</div>',
      )
    ins = 'Escolha um item de cada linha. Guarde todos os pares sem repetir.'
    direct(L === r * c, 'Você guardou ' + L + ' combinações. Procure as casas vazias na tabela.')
  }
  if (i >= 90 && i <= 92) {
    let trail = s.v,
      px = 0,
      py = 0,
      visited = [0]
    for (const t of trail) {
      if (t === '→') px++
      else py++
      visited.push(px + py * (x + 1))
    }
    html =
      grid(x + 1, (x + 1) * 3, (j) => {
        const pos = (j % (x + 1)) + (2 - Math.floor(j / (x + 1))) * (x + 1)
        return (
          '<div class=cell style="background:' +
          (visited.includes(pos) ? '#9be5cc' : '#e6edf6') +
          '">' +
          (visited.at(-1) === pos
            ? '●'
            : pos === 3 * x + 2
              ? '★'
              : visited.includes(pos)
                ? '✓'
                : '') +
          '</div>'
        )
      }) +
      row(
        btn('→ Direita', "if(s.v.filter(t=>t==='→').length<" + x + "){s.v.push('→');change()}") +
          btn('↑ Subir', "if(s.v.filter(t=>t==='↑').length<2){s.v.push('↑');change()}") +
          btn('↶', 's.v.pop();change()'),
      ) +
      tag(trail.join(' ') || 'Saída • canto inferior esquerdo')
    if (round === 1)
      need =
        px === x && py === 2
          ? ''
          : 'Ainda faltam ' + (x - px) + ' para a direita e ' + (2 - py) + ' para cima.'
  }
  if (i >= 33 && i <= 36) {
    html =
      svg(
        364,
        178,
        rep(
          3,
          (j) =>
            rect(4 + 120 * j, 5, 116, 165, '#f0f6ff') +
            tx(62 + j * 120, 29, ['Centenas', 'Dezenas', 'Unidades'][j], 17) +
            rep([n, m, s.k][j], (k) =>
              j === 0
                ? rect(20 + (k % 3) * 30, 45 + Math.floor(k / 3) * 33, 28, 28, blue, 3)
                : j === 1
                  ? rect(133 + 11 * k, 46, 9, 89, mint, 2)
                  : rect(264 + 26 * (k % 3), 45 + Math.floor(k / 3) * 33, 20, 20, gold, 3),
            ) +
            tx(62 + j * 120, 160, [n, m, s.k][j], 22),
        ),
      ) +
      row(
        ['100', '10', '1']
          .map((t, j) => btn('+ ' + t, 's.' + 'nmk'[j] + '=(s.' + 'nmk'[j] + '+1)%10;change()'))
          .join(''),
      )
    if (round === 0)
      direct(
        n === x && m === y && s.k === 2,
        'Confira ' +
          (n !== x
            ? 'as placas de centena.'
            : m !== y
              ? 'as barras de dezena.'
              : 'os cubinhos de unidade.'),
      )
  }
  if (i >= 102 && i <= 105 && round === 0) model = 'direct'
  if (i >= 106 && i <= 109) {
    const r = y - 10
    html =
      svg(
        345,
        190,
        rect(8, 32, 201, 149, a.includes(0) ? mint : '#dae6ff') +
          rect(209, 32, 128, 149, a.includes(1) ? gold : '#fff3c3') +
          tx(109, 24, '10') +
          tx(273, 24, r) +
          tx(107, 113, a.includes(0) ? 10 * x : x + ' × 10', 25) +
          tx(273, 113, a.includes(1) ? x * r : x + ' × ' + r, 25),
      ) + row(mark(0, 'Parte de 10') + mark(1, 'Parte de ' + r))
    tip = 'Somar os dois produtos conta o painel inteiro.'
  }
  if (i >= 122 && i <= 125) {
    html =
      row(rep(3, (j) => box(['Centena', 'Dezena', 'Unidade'][j], big(a[j] ?? '–')))) +
      row(nums.map((j) => mark(j, big(j))).join(''))
    if (!trial)
      direct(
        a.join('') ===
          nums
            .slice(0, 3)
            .sort((a, b) => b - a)
            .join(''),
        L < 3
          ? 'Use as três cartas.'
          : a[0] !== nums[2]
            ? 'Experimente a maior carta na centena.'
            : 'Compare as duas últimas cartas. Onde a maior delas vale mais?',
      )
  }
  if (i >= 126 && i <= 129) {
    html = poly(x, a) + row(list(x - 3, (j) => mark(j + 2, 'Ligar ' + (j + 2))))
    if (!trial) need = L === x - 3 ? '' : 'Ainda há um vértice que não é vizinho do ponto dourado.'
  }
  if (i >= 130 && i <= 133) {
    html =
      tag('Peças disponíveis • ' + (x - L)) +
      row(
        list(y, (j) =>
          btn(
            '<div style="min-height:54px">' +
              rep(a.filter((t) => t === j).length, () => '<span class=tile></span>') +
              '</div>Caixa ' +
              (j + 1),
            'if(s.a.length<' + x + ')s.a.push(' + j + ');change()',
          ),
        ),
      ) +
      btn('↶ Desfazer', 's.a.pop();change()')
    ins = 'Distribua todas as peças. Tente manter a pilha mais alta o mais baixa possível.'
    if (!trial)
      direct(
        L === x && Math.max(...range(y).map((j) => a.filter((t) => t === j).length)) === 2,
        L < x
          ? 'Ainda há peças para distribuir.'
          : 'Uma caixa tem mais de duas peças. Passe uma para uma caixa menos cheia.',
      )
  }
  if (i === 93)
    tip = 'Aplique a regra ao cartão triangular. Ela não fala dos cartões de outros formatos.'
  const person = (j, c, letter = '') =>
    svg(
      60,
      85,
      rect(6, 43, 48, 38, c, 12) +
        pt(30, 27, 21, ['#ffc99d', '#c47f51', '#875034', '#fed5b2'][j % 4]) +
        path(
          'M10 27Q6 4 30 4T50 27L40 15Q24 24 10 20Z',
          ['#4b302b', '#54342c', '#211c28', '#9a532d'][j % 4],
        ) +
        pt(23, 30, 1, 'black') +
        pt(37, 30, 1, 'black') +
        path('M26 37q4 4 8 0') +
        tx(30, 70, letter, 22),
    ).replace('class=art', 'style="width:100%;max-width:66px;display:block;margin:auto"')
  if (i === 6 || (i >= 45 && i <= 48)) {
    const r = i === 6 ? 8 : x
    html =
      '<div class="people ' +
      (i === 6 ? 'gaps' : '') +
      '">' +
      rep(r, (j) =>
        i === 6
          ? '<div>' +
            person(j, [blue, mint, gold, red][j % 4]) +
            '</div>' +
            (j < 7 ? mark(j, a.includes(j) ? '✓' : '+') : '')
          : mark(j, person(j, j === 2 ? gold : blue, j === 2 ? '★' : '')),
      ) +
      '</div>' +
      tag(L + ' marcações')
    if (i === 6) {
      ins = 'Toque no sinal de mais entre cada dupla de vizinhos.'
      need = L < 7 ? 'Siga da esquerda para a direita. Ainda há espaço sem marcar.' : ''
    } else
      need = a.some((j) => j > 1)
        ? 'A estrela e quem vem depois dela não entram na conta.'
        : L < 2
          ? 'Marque as pessoas antes da estrela.'
          : ''
  }
  if (i >= 82 && i <= 85) {
    html =
      '<div class=members>' +
      rep(x, (j) => mark(j, person(j, a.includes(j) ? gold : mint, a.includes(j) ? 'A' : 'B'))) +
      '</div>' +
      tag('Grupo A • ' + L)
    need = L === y ? '' : 'Você colocou ' + L + ' no grupo A. A regra pede ' + y + '.'
  }
  if (i === 10 || i === 13) {
    const bread = ['#f6c47d', '#fbdb9e', '#dfa76e'][n]
    html =
      (i === 10
        ? svg(
            256,
            128,
            path('M36 81H218Q228 119 198 119H55Q26 119 36 81Z', bread) +
              rect(26, 72, 201, 22, [gold, '#fff7cd', red][m], 10) +
              path('M27 71Q36 26 123 15Q216 16 226 71Z', bread) +
              path('M60 37l17 18M101 22l21 24M156 22l24 24'),
          )
        : svg(
            210,
            120,
            rect(22, 8, 166, 106, [blue, mint, red, gold][n], 9) +
              tx(105, 86, m ? '☾' : '★', 70, 'white'),
          )
      ).replace('class=art', 'style="height:clamp(55px,12vh,108px)"') + html
  }
  if (i === 29) {
    html = grid(5, 20, (j) =>
      j < 5
        ? '<b>' + (j + 1) + '</b>'
        : btn(j === n + 15 ? '●' : '·', 's.n=' + (j - 15) + ';change()', j === n + 15),
    )
    opts = [1, 2, 3, 4, 5]
    correct = (n + 15) % 5
    why = 'Você encontrou a coluna ' + (correct + 1) + '. Mudar de linha não muda a coluna.'
    ins = 'Mova o ponto e escolha o número da coluna onde ele ficou.'
  }
  if (i === 32) {
    html = tag('Livros por prateleira') + html
    opts = [6, 8, 9, 10, 12, 14]
    correct = opts.indexOf(correct)
  }
  if (i === 29 || i === 32) html = '<div class="tabletop">' + html + '</div>'
  if (i === 21 || i === 20 || i === 22 || i === 24) {
    html =
      box('Reserva • ' + (17 - 4 * n), dots(17 - 4 * n)) +
      grid(2, 4, (j) =>
        box(
          (i === 21 ? 'Pessoa ' : i === 22 ? 'Caixa ' : 'Grupo ') + (j + 1),
          rep(
            4,
            (k) => '<span class="tile ' + ((i === 21 ? k : j) < n ? '' : 'empty') + '"></span>',
          ),
        ),
      ) +
      inc('Rodadas', 4)
    need =
      n === 4
        ? ''
        : i === 21
          ? 'Ainda dá para entregar uma ficha a cada pessoa.'
          : 'A reserva ainda tem fichas para outro grupo.'
  }
  if (i >= 65 && i <= 68) {
    const motif = () =>
      svg(
        260,
        108,
        rep(x, (j) => pt(30 + j * 40, 28, 15, 'white')) +
          rep(y, (j) => pt(30 + j * 40, 77, 15, '#374668')),
      )
    html =
      box('Modelo', motif()) +
      row(
        rep(n, (j) => box('Cópia ' + (j + 1), motif().replace('class=art', 'style="width:110px"'))),
      ) +
      inc('Cópias', 3)
    ins = 'Faça cópias inteiras até obter ' + 2 * x + ' peças claras. Conte as escuras nas cópias.'
    if (!trial)
      need = n === 2 ? '' : 'Há ' + n * x + ' peças claras nas cópias. A meta é ' + 2 * x + '.'
  }
  if (i >= 130 && i <= 133) {
    html =
      box('Peças disponíveis', dots(x - L) || 'Todas distribuídas') +
      row(
        rep(y, (j) => {
          const count = a.filter((k) => k === j).length
          return btn(
            svg(
              96,
              125,
              rect(4, 44, 88, 76, '#fff0c9') +
                rect(4, 44, 88, 17, gold) +
                rep(count, (k) => pt(21 + (k % 3) * 27, 76 + Math.floor(k / 3) * 26, 11, blue)) +
                tx(48, 29, count, 26),
            ).replace('class=art', 'style="width:74px;display:block"') +
              'Caixa ' +
              (j + 1),
            'if(s.a.length<' + x + ')s.a.push(' + j + ');change()',
          )
        }),
      ) +
      btn('↶ Desfazer', 's.a.pop();change()')
  }
  if (i >= 118 && i <= 121) {
    const total = x,
      days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
    html =
      svg(
        350,
        206,
        rect(3, 6, 344, 196, '#f8faff', 14) +
          rep(7, (k) => rect(9 + k * 48, 12, 44, 26, blue) + tx(31 + k * 48, 31, days[k], 14)) +
          rep(
            total + 1,
            (j) =>
              rect(
                9 + (j % 7) * 48,
                42 + Math.floor(j / 7) * 26,
                44,
                23,
                j === n ? gold : j < n ? '#bff3dc' : 'white',
              ) +
              tx(31 + (j % 7) * 48, 60 + Math.floor(j / 7) * 26, j === 0 ? 'Hoje' : '+' + j, 13),
          ),
      ) +
      row(
        [1, 7]
          .map((t) =>
            btn(
              '+' + t + (t === 1 ? ' dia' : ' dias'),
              's.n+=' + t + ';change()',
              false,
              n + t > x ? 'disabled' : '',
            ),
          )
          .join(''),
      ) +
      tag(n + ' de ' + x + ' dias')
    if (!trial) need = n === x ? '' : 'A marca amarela ainda precisa avançar ' + (x - n) + ' dias.'
  }
  if (i === 25) {
    html =
      [
        svg(
          280,
          180,
          path('M95 16H184L170 160H110Z', '#b3ecff') +
            path('M185 40Q255 41 178 126') +
            rep(4, (j) => path('M112 ' + (46 + j * 24) + 'h22')),
        ),
        svg(
          310,
          182,
          rect(9, 77, 289, 53, gold) +
            rep(19, (j) => path('M' + (20 + 14 * j) + ' 78v' + (j % 5 ? 18 : 30))) +
            rect(4, 47, 104, 108, blue, 25) +
            pt(56, 101, 28, 'white') +
            tx(56, 108, '5 m'),
        ),
        svg(
          310,
          182,
          rect(65, 50, 180, 120, mint, 14) +
            rect(78, 30, 154, 22, gold) +
            pt(155, 109, 46, 'white') +
            path('M155 109l18-29') +
            tx(155, 136, 'kg'),
        ),
      ][n] + html
  }
  if (i >= 53 && i <= 56) {
    html =
      svg(
        354,
        130,
        rect(10 + 33 * x, 8, 33 * (y - x), 37, red) +
          rect(5, 51, 344, 70, gold) +
          rep(11, (j) => path('M' + (10 + j * 33) + ' 52v28') + tx(12 + j * 33, 104, j, 15)),
      ) +
      '<div class=strip>' +
      rep(10, (j) => mark(j, a.includes(j) ? '✓' : '·')) +
      '</div>' +
      tag(L + ' cm marcados')
    need = a.some((j) => j < x || j >= y)
      ? 'Você marcou um trecho fora da fita.'
      : L !== y - x
        ? 'Marque os trechos abaixo da fita vermelha.'
        : ''
  }
  if (i === 1 || i === 3 || i === 5 || i === 7) {
    ins = 'Toque em cada grupo para conferir a contagem. Depois escolha uma resposta.'
  }
  if (i === 18 || i === 15 || (i >= 94 && i <= 97)) {
    ins = 'Marque os valores que fazem parte do total. Cada barra representa uma categoria.'
  }
  if (i === 0) opts = []
  if (i === 2) ins = 'Marque as fileiras e descubra o total de livros.'
  if (i === 27 && L === 0) need = 'Monte uma figura com pelo menos uma peça.'
  if (i === 77 || i === 78) tip = 'Olhe por baixo do topo. Cada camada tem duas fileiras iguais.'
  if (i === 23) ins = 'Escolha a partida e dê quatro saltos iguais.'
  if (i === 7) tip = 'Uma dúzia é um grupo de 12.'

  if (i === 30)
    tip = 'O prato com maior massa desce. Se os pratos estiverem alinhados, as massas são iguais.'
  if (i === 31) tip = 'Compare as massas das três caixas. As duas maiores podem empatar.'
  if (i === 25) q = 'Qual unidade é mais prática para medir o comprimento de uma sala?'
  if (i === 32) q = 'Escolha uma célula da tabela. Quantos livros há nela?'
  if (i === 29) q = 'Mova o ponto no mapa. Em que coluna ele ficou?'
  if (i === 136)
    q =
      'Construa duas figuras diferentes com a mesma vista de frente. Que outra vista mostra a diferença?'
  if (i === 10 || i === 13)
    q =
      i === 10
        ? 'Combine três tipos de pão e três recheios. Encontre todos os sanduíches diferentes.'
        : 'Combine quatro cores e dois desenhos. Monte todos os convites diferentes.'
  if (i === 134) tip = 'Reúna as três peças. Conte cada quadradinho uma única vez.'
  if (i === 1 || i === 3 || i === 5 || i === 7) ins = 'Marque os grupos e escolha uma resposta.'
  if (i >= 130 && i <= 133 && round === 0)
    q = 'Distribua as ' + x + ' peças em ' + y + ' caixas. Faça a menor pilha máxima possível.'
  if (i === 130) q = 'Distribua 3 peças em 2 caixas. Tente deixar no máximo 2 peças em cada caixa.'

  if (i === 23) q = 'Comece em ' + (2 + m) + ' e dê quatro saltos de 3. Aonde você chega?'
  if (i === 6) tip = 'Não conte a borda antes da primeira criança nem depois da última.'
  if (i === 0) tip = 'Cada par tem duas meias. Avance de dois em dois.'
  if (i === 136)
    ins =
      'As grades mostram a vista de cima. A faixa de baixo mostra a frente. Que vista distingue as duas?'
  if (i === 0) {
    const colors = ['#7656e4', '#f56b46', '#06ac92', '#ffad22', '#368aff', '#ee5591']
    const patterns = ['duas listras', 'bolinhas', 'estrela', 'raios', 'zigue-zague', 'quadrados']
    const shapes = [
      '<path stroke="white" stroke-width="5" d="M25 38h35M25 49h35"/>',
      rep(
        5,
        (k) =>
          '<circle cx="' +
          (k === 4 ? 42 : 34 + (k % 2) * 16) +
          '" cy="' +
          (k === 4 ? 51 : k < 2 ? 38 : 64) +
          '" r="4" fill="white"/>',
      ),
      '<path fill="white" d="m42 31 5 12 12 1-10 9 3 12-10-7-11 7 3-12-9-9 12-1z"/>',
      '<path d="M43 30 29 51H41L35 70 56 44H44L54 30Z" fill="#fff"/>',
      '<path d="M25 40 34 46 42 40 51 46 60 40M25 54 34 60 42 54 51 60 60 54" fill="none" stroke="white" stroke-width="4"/>',
      rep(
        3,
        (k) =>
          '<rect x="' +
          (31 + 12 * (k % 2)) +
          '" y="' +
          (32 + k * 12) +
          '" width="9" height="9" rx="2" fill="white"/>',
      ),
    ]
    const sock = (j) =>
      '<svg viewBox="0 0 75 123" aria-hidden="true"><path d="M24 12H61V84Q61 95 52 101L27 115C4 127 -12 97 8 83L24 71Z" fill="' +
      colors[j] +
      '" stroke="#192852" stroke-width="3"/>' +
      shapes[j] +
      '<path d="M6 87Q23 86 26 113Q1 123 6 87M59 71Q40 72 46 102Q62 95 59 71" fill="white" opacity=".82"/><rect x="19" y="6" width="47" height="18" rx="6" fill="' +
      colors[j] +
      '" stroke="#192852" stroke-width="3"/><path d="M25 10h35" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/></svg>'
    html =
      '<div class="drawer ' +
      (s.k ? 'twoRows' : '') +
      '"><div class=drawerGrid>' +
      rep(
        6,
        (j) =>
          '<button class="sock ' +
          (a.includes(j) ? 'hit' : '') +
          '" aria-label="Par com ' +
          patterns[j] +
          '" aria-pressed="' +
          a.includes(j) +
          '" onclick="toggle(' +
          j +
          ')">' +
          sock(j) +
          sock(j) +
          '<i>' +
          (a.includes(j) ? '✓' : '') +
          '</i></button>',
      ) +
      '</div><div class=handle></div></div>' +
      row(btn('Por pares', 's.k=0;change()', !s.k) + btn('Em duas filas', 's.k=1;change()', !!s.k))
    ins = s.k
      ? 'Cada par tem uma meia em cada fila. Toque nas colunas e compare as duas filas.'
      : 'Marque os pares na caixa. Você também pode contar em duas filas.'
    html +=
      '<div class=pairCount>' +
      rep(6, (j) => '<i class="' + (j < L ? 'lit' : '') + '"></i>') +
      '<span>' +
      L +
      ' de 6 pares</span></div>'
    need =
      L < 6
        ? L === 5
          ? 'Falta marcar um par.'
          : 'Ainda faltam ' + (6 - L) + ' pares. Marque os que estão sem o sinal de conferido.'
        : ''
    why = s.k
      ? 'Uma meia de cada par em cada fila. São 6 + 6 = 12 meias.'
      : 'Você contou 6 grupos de 2. Também dá para conferir com duas filas de 6.'
  }
  if (i === 2) {
    html = html.replaceAll('Estante ', 'Fileira ')
    tip = 'Há dez livros em cada fileira. Avance de dez em dez.'
  }
  if (i === 6) {
    html =
      '<div class=queue>' +
      rep(8, (j) => '<div>' + person(j, [blue, mint, gold, red][j % 4]) + '</div>') +
      '</div><div class=between>' +
      rep(7, (j) => mark(j, a.includes(j) ? '✓' : '+')) +
      '</div>' +
      tag(L + ' espaços marcados')
    ins = 'Os sinais de mais ficam entre vizinhos. Marque cada espaço uma vez.'
  }
  if (
    i === 14 ||
    i === 17 ||
    i === 15 ||
    i === 16 ||
    i === 18 ||
    i === 19 ||
    (i >= 94 && i <= 97)
  ) {
    const [title, labs, amounts] = [
      ['Empréstimos', ['Segunda', 'Terça', 'Quarta'], [13, 21, 16]],
      ['Votos', ['Gato', 'Cão', 'Peixe'], [12, 17, 5]],
      ['Frutas', ['Maçãs', 'Peras', 'Total'], [15, null, 37]],
      ['Copos', ['Suco', 'Água', 'Leite'], [8, 14, 6]],
      ['Folhas', ['Manhã', 'Tarde'], [23, 18]],
      ['Ingressos', ['Sábado', 'Domingo', 'Total'], [26, null, 60]],
    ][i - 14] || ['Frequência', ['A', 'B', 'C'], nums]
    const scale = Math.max(...amounts)
    html =
      '<div class=dataTable><strong>' +
      title +
      '</strong>' +
      labs
        .map((label, j) =>
          amounts[j] === null
            ? '<div class=missing><b>' + label + '</b><i></i><b>?</b></div>'
            : mark(
                j,
                '<b>' +
                  label +
                  '</b><i><span style="width:' +
                  (100 * amounts[j]) / scale +
                  '%"></span></i><b>' +
                  amounts[j] +
                  '</b>',
              ),
        )
        .join('') +
      '</div>'
    if (amounts.includes(null)) {
      ins = 'Marque o total e a parte conhecida. A diferença é a parte que falta.'
      html += tag(
        L === 2 ? amounts[2] + ' − ' + amounts[0] + ' = ?' : 'Procure o total e a parte conhecida',
      )
    } else
      html += tag(
        L
          ? a.map((j) => amounts[j]).join(' + ') + (L > 1 ? ' = ?' : '')
          : 'Toque nas linhas para comparar',
      )
  }
  if (i === 23) {
    tip = 'Pense em quatro pulos de três. A partida não conta como pulo.'
  }
  if (i === 27) {
    html +=
      '<div class="countByRow">' + btn('Conferir por linhas', 's.m=1-s.m;change()', !!m) + '</div>'
    if (m)
      html += tag(
        range(6)
          .map((j) => a.filter((k) => Math.floor(k / 6) === j).length)
          .join(' + ') + ' = ?',
      )
  }
  if (i === 29) {
    ins = 'Toque em outra casa do mapa. Procure o número no alto da coluna.'
    html = html.replaceAll('s.n=', 's.m=1;s.n=')
    if (!m) need = 'Toque em uma casa para mover o ponto.'
  }
  if (i >= 45 && i <= 48) {
    ins =
      'Leia da esquerda para a direita e continue na linha de baixo. Marque quem vem antes da estrela.'
  }
  if (i >= 53 && i <= 56) {
    html =
      svg(
        360,
        132,
        rect(20 + 32 * x, 6, 32 * (y - x), 38, red) +
          rect(10, 50, 340, 75, gold) +
          rep(11, (j) => path('M' + (20 + j * 32) + ' 50v32') + tx(20 + j * 32, 108, j, 16)),
      ) +
      '<div class="strip measures">' +
      rep(10, (j) => mark(j, a.includes(j) ? '✓' : '·')) +
      '</div>' +
      tag(L + ' cm marcados')
  }
  if (i >= 69 && i <= 72) {
    html = html
      .replace('width:35%;max-height:145px', 'width:38%;max-height:158px')
      .replace('0 0 146 112', '0 0 146 112')
    const xw = y * 21,
      yh = x * 21
    const drawing = svg(
      xw + 12,
      yh + 12,
      rect(6, 6, xw, yh, '#def6ed', 0) +
        rep(4, (j) =>
          a.includes(j)
            ? '<g stroke="#db4e24" stroke-width="7">' +
              path(
                [
                  'M6 6h' + xw,
                  'M6 6v' + yh,
                  'M6 ' + (yh + 6) + 'h' + xw,
                  'M' + (xw + 6) + ' 6v' + yh,
                ][j],
              ) +
              '</g>'
            : '',
        ),
    ).replace('class=art', 'style="width:37%;max-height:160px"')
    html = html.replace(/<svg.*?<\/svg>/, drawing)
  }
  if (i >= 73 && i <= 76) {
    html =
      cells(y, x) +
      row(
        btn('Por quadrado', 's.m=0;change()', m === 0) +
          btn('Por fileira', 's.m=1;change()', m === 1),
      ) +
      tag(L + ' quadradinhos pintados')
    if (m)
      html = html.replace(
        /onclick="toggle\((\d+),'a'\)"/g,
        (_, j) => 'onclick="paintRow(' + Math.floor(Number(j) / y) + ',' + y + ')"',
      )
    ins = 'Cubra a superfície. Pinte uma casa por vez ou uma fileira inteira.'
    need =
      L === x * y
        ? ''
        : 'Há ' + (x * y - L) + ' casas descobertas. Complete o interior do retângulo.'
  }
  if (i >= 102 && i <= 105) {
    const names = ['Milhar', 'Centena', 'Dezena', 'Unidade']
    const cols = Array.from(
      String(x),
      (d, j) => +d + Number(String(y)[j]) + [0, m, n - m * 10, -10 * n][j],
    )
    html =
      '<div class=orders>' +
      rep(
        4,
        (j) =>
          '<div><b>' +
          names[j] +
          '</b><small>' +
          String(x)[j] +
          ' + ' +
          String(y)[j] +
          '</small><span>' +
          ((j === 2 && n) || (j === 1 && m) ? '+1' : '') +
          '</span><strong>' +
          cols[j] +
          '</strong>' +
          (cols[j] >= 10 ? btn('Trocar 10', 's.' + (j === 3 ? 'n' : 'm') + '++;change()') : '') +
          '</div>',
      ) +
      '</div>'
    tip = 'Comece pela direita. A cada dez unidades, envie uma dezena para a coluna vizinha.'
    if (i === 105)
      why =
        'Troque 15 unidades por 1 dezena e 5 unidades. Das 11 dezenas, 10 formam 1 centena. O total é 3.615.'
  }
  if (i >= 106 && i <= 109) {
    const r = y - 10,
      w = (320 * 10) / y
    html =
      svg(
        340,
        185,
        rect(10, 27, w, 149, a.includes(0) ? mint : '#dae6ff', 0) +
          rect(10 + w, 27, 320 - w, 149, a.includes(1) ? gold : '#fff3c3', 0) +
          tx(10 + w / 2, 20, 10) +
          tx(170 + w / 2, 20, r) +
          tx(10 + w / 2, 111, a.includes(0) ? 10 * x : x + ' × 10', 24) +
          tx(170 + w / 2, 111, a.includes(1) ? x * r : x + ' × ' + r, 17),
      ) + row(mark(0, 'Parte de 10') + mark(1, 'Parte de ' + r))
    ins = 'Revele os dois produtos. Junte as partes para obter o total.'
  }
  if (i >= 110 && i <= 113) {
    html =
      tag('Unidades restantes • ' + (x - 7 * n)) +
      '<div class=lots>' +
      [100, 10, 1]
        .map(
          (t, j) =>
            '<div><strong>' +
            (Math.floor(n / t) % 10) +
            '</strong><span>× ' +
            t +
            (t === 1 ? ' grupo' : ' grupos') +
            '</span>' +
            btn('+ ' + t, 's.n+=' + t + ';change()', false, 7 * (n + t) > x ? 'disabled' : '') +
            btn('− ' + t, 's.n-=' + t + ';change()', false, n < t ? 'disabled' : '') +
            '</div>',
        )
        .join('') +
      '</div>' +
      tag(n + ' × 7 + ' + (x - 7 * n) + ' = ' + x)
    ins = 'Faça grupos de sete. Quando não couber mais nenhum, confira o resto.'
    if (!trial)
      need = x - 7 * n >= 7 ? 'Ainda cabem grupos de sete. Tente retirar um lote menor.' : ''
  }
  if (i === 130 || i === 131) {
    q =
      'Distribua ' +
      x +
      ' peças em ' +
      y +
      ' caixas. Como deixar a caixa mais cheia com o menor número de peças possível?'
    ins = 'Toque nas caixas para colocar as peças. Se precisar, desfaça a última jogada.'
  }
  if (i === 135) {
    html = html.replace(
      '<b>Peça ' + (s.pick + 1) + '</b>',
      '<b>Peça ' + (s.pick + 1) + ' · Base e topo</b>',
    )
  }
  if (i >= 86 && i <= 89) {
    const shapes = ['★', '◆', '●', '▲', '■']
    html =
      tag('Símbolos nas linhas · Molduras nas colunas') +
      '<div class=pairGrid>' +
      grid(y + 1, (x + 1) * (y + 1), (j) => {
        const r = Math.floor(j / (y + 1)) - 1,
          c = (j % (y + 1)) - 1
        if (j === 0) return '<span></span>'
        if (r < 0) return '<b class="frameShape f' + c + '">' + (c + 1) + '</b>'
        if (c < 0) return '<b>' + shapes[r] + '</b>'
        return btn(
          a.includes(j) ? shapes[r] : '·',
          'toggle(' + j + ')',
          a.includes(j),
          'aria-label="Linha ' +
            (r + 1) +
            ', moldura ' +
            (c + 1) +
            '" aria-pressed="' +
            a.includes(j) +
            '"',
        )
      }) +
      '</div>' +
      tag(L + ' de suas combinações marcadas'.replace('de suas combinações', 'combinações'))
    ins = 'Toque nos cruzamentos. Complete cada linha sem repetir nenhuma combinação.'
    if (!trial)
      need =
        L === x * y
          ? ''
          : 'Faltam casas na tabela. Compare as linhas e procure os pares que ainda não marcou.'
  }
  if (i === 9 || i === 12) {
    const recipients = i === 9 ? 3 : 8,
      all = i === 9 ? 27 : 40
    html =
      tag('Ainda sem distribuir • ' + (all - recipients * n)) +
      grid(i === 9 ? 3 : 4, recipients, (j) =>
        box(
          (i === 9 ? 'Pessoa ' : 'Saco ') + (j + 1),
          '<div class=shares>' + (n ? dots(n) : '–') + '</div>',
        ),
      ) +
      inc('Por ' + (i === 9 ? 'pessoa' : 'saco'), all / recipients)
    ins = 'A cada toque em +, todos recebem um item. Distribua o total em partes iguais.'
    need =
      n * recipients === all ? '' : 'Ainda há itens para distribuir. Dê a mesma quantidade a todos.'
  }
  if (i === 50) {
    ins = 'Cada trecho representa cinco minutos. Marque a duração da tarefa a partir das 9h.'
    html =
      svg(
        370,
        142,
        path('M17 76H353') +
          rep(
            13,
            (j) =>
              path('M' + (17 + j * 28) + ' 64v24') +
              (j % 3 === 0
                ? tx(17 + j * 28, 109, j === 12 ? '10h' : '9h' + (j ? ' ' + j * 5 : ''), 14)
                : '') +
              (j < n / 5 ? rect(18 + j * 28, 60, 26, 32, mint, 4) : ''),
          ) +
          pt(17 + (n / 5) * 28, 76, 7, red),
      ) + inc('Minutos', 60, 'n', 5)
    tip =
      'Cada três trechos correspondem a quinze minutos. Veja quanto falta para a duração pedida.'
  }
  if (i === 32) {
    q = 'Escolha uma casa da tabela. Quantos livros há no encontro da linha com a coluna?'
    ins = 'Experimente B2 ou escolha outra casa. A letra indica a linha e o número indica a coluna.'
    html = html.replaceAll('s.n=', 's.m=1;s.n=')
    need = m ? '' : 'Toque em uma casa da tabela antes de responder.'
    correct = opts.indexOf([8, 12, 6, 9, 14, 10][n])
    why =
      'Na casa ' +
      'AB'[Math.floor(n / 3)] +
      (1 + (n % 3)) +
      ' há ' +
      opts[correct] +
      ' livros. Compare com as casas vizinhas.'
  }
  if (i === 30) {
    ins = 'Cada caixa pesa 4 unidades. Acrescente ou retire caixas e compare os pratos.'
  }
  if (i === 29) {
    ins = 'Mova o ponto para outra casa. Depois siga a coluna até o alto.'
  }
  if (i >= 90 && i <= 92) {
    ins = 'O ponto sai do canto inferior esquerdo. As setas registram o trajeto até a estrela.'
    html = '<div class=route>' + html + '</div>'
  }
  if (i === 23 || (i >= 41 && i <= 44)) {
    tip = 'Um pulo leva de uma marca à próxima. A partida já conta como primeira marca.'
  }
  if (i === 106 || i === 107)
    need = L === 2 ? '' : 'Abra as duas partes para comparar os produtos antes de somar.'
  if (i === 19 || i === 16)
    tip = 'O total já inclui a parte conhecida. Subtraia essa parte para descobrir o que falta.'
  if (i === 29 || i === 32) html = html.replaceAll('>·</button>', '>·</button>')
  if (i === 136) {
    ins =
      'Pinte um bloco em cada grade e acrescente outro atrás de um deles. As frentes devem coincidir. Qual vista revela a diferença?'
  }

  frame(q, ins, tip, html, opts, unit)
}
window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed, stored } = event.data
  narracao = event.data.narracao === true
  get('audio').hidden = !narracao
  canSave = stored
  for (const id of event.data.labs ?? []) activeLabs.add(id)
  if (progress?.cases && progress.last) Object.assign(book, progress)
  for (const id of completed) book.cases[id] = { ...book.cases[id], complete: true }
  port.onmessage = (event) => result(event.data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
