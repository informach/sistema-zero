// Matemática · Realizador · Básico
function initialBoard() {
  return structuredClone({})
}
function firstHint() {
  return guidance()[0]
}
const exemploPronto = 'Toque em “Ver exemplo”. Ele resolve um caso parecido, com outros números.'
// As frases já ditas nesta etapa: nem a dica nem o recado de erro repetem o que está na tela.
function dito(x) {
  return (S.ditos || []).some((y) => y.includes(x))
}
function anotar(x) {
  S.ditos = [...(S.ditos || []), x].slice(-9)
  save()
  return x
}
// Primeiro erro: só o engano, com os números da tela. Depois, o próximo passo e o exemplo resolvido.
function recado(engano) {
  const [a, b] = guidance(),
    frase =
      [engano || a, b, exemploPronto].find((x) => !dito(x)) ??
      (S.ditos.at(-1).includes(b) ? exemploPronto : b)
  return anotar(engano || frase === exemploPronto ? frase : 'Ainda não deu certo. ' + frase)
}
function fillAnswer(x) {
  ans = x
  save()
  draw()
}
function evidence() {
  return get('board').querySelector('.meterText')?.innerText || ''
}
function addReadouts() {
  if (review && get('written')) get('written').readOnly = true
}

const numbers = () =>
  D.n?.v || D.q.match(/\d+(?:,\d+)?/g)?.map((x) => Number(x.replace(',', '.'))) || []
const row = (...v) => flex(v.join('')),
  noteV = (t) => '<div class="meterText">' + t + '</div>',
  join = (n, f) => range(n).map(f).join(''),
  cursor = (k, l, v, min, max) => step(k, l, v, min, max)
function tester(title, variable, start, lo, hi, calc, goal = '', inc = 1) {
  const v = S.probeX ?? start,
    z = calc(v)
  return panel(
    title,
    big(z) + noteV(goal),
    row(
      num('probeX', variable, v, lo, hi, inc),
      btn(
        '−',
        'edit({probeX:' + Math.max(lo, v - inc) + '})',
        false,
        'aria-label="Diminuir valor"',
      ),
      btn(
        '+',
        'edit({probeX:' + Math.min(hi, v + inc) + '})',
        false,
        'aria-label="Aumentar valor"',
      ),
    ),
  )
}
function cols(values, labels, active = 0, flag = false) {
  const hi = Math.max(0, ...values),
    lo = Math.min(0, ...values),
    m = Math.max(1, hi - lo),
    w = 336 / values.length,
    zero = lo < 0 ? 37 + (90 * hi) / m : 151
  return svg(
    line(22, zero, 378, zero, '#aab9d6', 2) +
      values
        .map((v, k) => {
          const x = 32 + w * (k + 0.5),
            h = (Math.abs(v) / m) * (lo < 0 ? 90 : 104)
          return (
            box(
              x - w * 0.33,
              v < 0 ? zero : zero - h,
              w * 0.66,
              h,
              k === active ? 'var(--berry)' : flag ? teal : '#b4c9ea',
            ) +
            txt(x, v < 0 ? zero + h + 17 : zero - h - 10, fmt(v)) +
            txt(x, 173, labels[k])
          )
        })
        .join(''),
  )
}
function trend(vals, k, offset = 1) {
  const start = Math.max(0, k - 6),
    a = vals.slice(start, k + 1)
  return cols(
    a,
    a.map((_, i) => start + i + offset),
    a.length - 1,
  )
}

function labs(i) {
  const s = S

  if (D.t === 'semelhanca') {
    const a = numbers()[0],
      b = 2,
      r = s.scale ?? 3,
      m = 140 / (Math.max(a, b) * r)
    return panel(
      'Lados correspondentes',
      svg(
        box(89 - (a * m) / 2, 95 - (b * m) / 2, a * m, b * m, blue) +
          box(275 - (a * r * m) / 2, 95 - (b * r * m) / 2, a * r * m, b * r * m, teal) +
          txt(89, 81 - (b * m) / 2, 'A = ' + a) +
          txt(275, 81 - (b * r * m) / 2, 'A′ = ?') +
          txt(88, 117 + (b * m) / 2, 'B = ' + b) +
          txt(275, 117 + (b * r * m) / 2, 'B′ = ' + b * r) +
          txt(170, 98, '× ' + r),
      ),
      row(step('scale', 'Escala', r, 1, 4), i === 13 ? step('sideA', 'A', a, 1, 5) : ''),
    )
  }

  if (D.t === 'divisibilidade') {
    // As unidades começam soltas: quem forma os grupos é a pessoa.
    const [a, b] = numbers(),
      grupos = s.n ?? 0,
      soltas = a - grupos * b
    return panel(
      'Forme grupos de ' + b,
      flex(
        join(grupos, () => '<span class="bundle">' + dots(b) + '</span>') +
          '<span class="leftover">' +
          dots(soltas, 1) +
          '</span>',
      ) +
        noteV(
          grupos +
            (grupos === 1 ? ' grupo de ' : ' grupos de ') +
            b +
            ' · fora dos grupos: ' +
            soltas,
        ),
      step('n', 'Grupos', grupos, 0, Math.floor(a / b)),
    )
  }
}
const signed = (x) => (x < 0 ? '(' + x + ')' : x),
  sign = (x) => (x < 0 ? '− ' : '+ ') + Math.abs(x)

function revisedTool() {
  const { i, j, t } = D,
    [a, b, c] = D.t === 'coordenadas' ? D.q.match(/[0-9]+/g).map(Number) : numbers(),
    s = S
  if (i === 193) return workshop(j)
  if (t === 'semelhanca' || t === 'divisibilidade') return labs(i)
  if (t === 'decimal' || t === 'extremos') {
    const ds = t === 'decimal' ? [c, a, b] : [a, b, c],
      used = s.used || []
    return panel(
      'Monte o número da esquerda para a direita',
      `<div class="slotsV">${['Centenas', 'Dezenas', 'Unidades'].map((l, k) => '<div class="' + (k < used.length ? 'filled' : '') + '">' + l + '<strong>' + (ds[used[k]] ?? '·') + '</strong><b>× ' + [100, 10, 1][k] + '</b></div>').join('')}</div>` +
        noteV(
          used.length
            ? used.map((n, k) => ds[n] * [100, 10, 1][k]).join(' + ')
            : 'Selecione os algarismos abaixo.',
        ),
      '<div class="slotKeys">' +
        join(3, (k) =>
          btn(
            ds[k],
            'edit({used:[...(S.used||[]),' + k + ']})',
            false,
            used.includes(k) || (!used.length && !ds[k]) ? 'disabled' : '',
          ),
        ) +
        btn('Desfazer', 'edit({used:S.used.slice(0,-1)})', false, used.length ? '' : 'disabled') +
        '</div>',
    )
  }
  if (t === 'fila') {
    const k = s.k ?? -1
    return panel(
      'Selecione uma posição na fila',
      rackV(a, k) +
        noteV(k < 0 ? 'Início à esquerda →' : k + ' antes · ' + (a - k - 1) + ' depois'),
    )
  }
  if (t === 'igualdade' || t === 'quadrados-magicos') {
    const magic = t === 'quadrados-magicos',
      v = s.v ?? 0,
      total = magic ? a : b,
      z = magic ? b + c : a
    return panel(
      magic ? 'Descubra o preço que falta' : 'Descubra o número escondido',
      cols([z + v, total], ['Minha soma', magic ? 'Total da compra' : 'Total'], 0) +
        big((magic ? b + ' + ' + c : a) + ' + ' + v + ' = ' + (z + v)),
      step('v', magic ? 'Terceiro item' : 'Número', v, 0, total),
    )
  }

  if (t === 'divisao-euclidiana') {
    return tester(
      'Teste um número de caixas',
      'Caixas',
      150,
      0,
      250,
      (x) =>
        x +
        ' × 7 = ' +
        x * 7 +
        '<br>' +
        (x * 7 > a ? 'Faltam ' + (x * 7 - a) : 'Sobram ' + (a - x * 7)) +
        ' peças',
      'Encha o maior número de caixas. No fim, sobram menos de 7 peças.',
    )
  }
  if (t === 'calendario') {
    const w = s.w ?? 0
    return panel(
      'Conte as semanas inteiras',
      matrix(7, 7, (k) =>
        btn(
          ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'][k],
          'edit({dia:' + k + '})',
          k === (s.dia ?? 0),
        ),
      ) +
        noteV(
          (w
            ? (w === 1 ? '1 semana = 7' : w + ' semanas = ' + 7 * w) +
              ' dias · Volta a ser segunda-feira'
            : 'Hoje é segunda-feira') +
            '<br>A conta vence daqui a ' +
            a +
            ' dias',
        ),
      row(step('w', 'Semanas', w, 0, 9), btn('Voltar para segunda', 'edit({dia:0})')),
    )
  }
  if (t === 'medidas-unidades' || t === 'fracoes') {
    const m = t === 'fracoes' ? 6 : a,
      k = (s.pa || []).length
    return panel(
      t === 'fracoes' ? 'Marque a parte de cada pessoa' : 'Marque partes da fita',
      big(t === 'fracoes' ? 'R$ ' + a + ' ÷ 6' : a + ' m') +
        strip(m) +
        noteV(
          k +
            ' de ' +
            m +
            ' partes · ' +
            (t === 'fracoes' ? 'R$ ' + fmt((k * a) / m) : k * 100 + ' cm'),
        ),
      btn('Limpar seleção', 'edit({pa:[]})'),
    )
  }
  if (t === 'mdc') {
    const v = s.v ?? 2
    return panel(
      'Compare os dois restos',
      cols([a % v, b % v], ['Resto de ' + a, 'Resto de ' + b], 1) +
        noteV(
          [a, b]
            .map((n) => n + ' = ' + Math.floor(n / v) + ' × ' + v + (n % v ? ' + ' + (n % v) : ''))
            .join(' · '),
        ),
      step('v', 'Divisor', v, 1, a),
    )
  }
  if (
    [
      'combinatoria',
      'contagem',
      'repeticao-combinatoria',
      'caminhos',
      'coordenadas',
      'conjuntos',
      'gavetas',
      'logica',
    ].includes(t)
  )
    return logic(i, j, t, a, b, c)
  if (
    ['ciclo', 'recorrencia', 'inducao', 'proporcao', 'equacao', 'potencias', 'radicais'].includes(t)
  )
    return algebra(i, j, t, a, b, c)
  return space(i, j, t, a, b, c)
}
function rackV(a, k) {
  return flex(join(a, (j) => btn(j + 1, 'edit({k:' + j + '})', j === k)))
}
function logic(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 0
  if (t === 'combinatoria' || t === 'contagem') {
    const pair = t === 'combinatoria',
      marks = s.marks || [],
      n = pair ? a : b
    return panel(
      pair ? 'Registre as duplas sem repetir' : 'Tecidos (letras) e cores (números)',
      matrix(
        n,
        n * a,
        (h) => {
          const x = h % n,
            y = Math.floor(h / n),
            label = letters[y] + (pair ? letters[x] : x + 1)
          return pair && y >= x
            ? '<span class="mutedV">' + (y === x ? '—' : '·') + '</span>'
            : select('marks', h, label)
        },
        48,
      ) + noteV((pair ? 'Duplas marcadas · ' : 'Camisetas marcadas · ') + marks.length),
      btn('Limpar seleção', 'edit({marks:[]})'),
    )
  }
  if (i === 105) {
    const u = s.used || [],
      w = u.map((x) => 'AAB'[x]).join(''),
      words = s.words || []
    return panel(
      'Use cada ficha uma vez',
      big((w + '□□□').slice(0, 3)) +
        row(
          join(3, (k) =>
            btn(
              'AAB'[k],
              'edit({used:[...(S.used||[]),' + k + ']})',
              false,
              u.includes(k) ? 'disabled' : '',
            ),
          ),
        ) +
        noteV(words.length ? 'Registradas · ' + words.join(', ') : 'Ainda sem registros'),
      row(
        btn(
          'Registrar palavra',
          "edit({words:[...new Set([...(S.words||[]),'" + w + "'])],used:[]})",
          false,
          w.length < 3 ? 'disabled' : '',
        ),
        btn('Limpar', 'edit({used:[]})'),
      ),
    )
  }
  if (t === 'caminhos') {
    let p = s.path || '',
      x = 0,
      y = 0,
      path = '',
      X = (x) => 70 + (260 * x) / a,
      Y = (y) => 157 - 62 * y
    for (const l of p) {
      const u = x,
        v = y
      l === 'R' ? x++ : y++
      path += line(X(u), Y(v), X(x), Y(y), teal, 6)
    }
    return panel(
      'Trace o percurso até o alvo',
      svg(
        join(a + 1, (n) => line(X(n), 33, X(n), 157, '#bacbe2', 2)) +
          join(3, (n) => line(70, Y(n), 330, Y(n), '#bacbe2', 2)) +
          point(330, 33, 12, gold) +
          path +
          point(X(x), Y(y), 9) +
          txt(70, 181, 'Início') +
          txt(330, 17, 'Alvo'),
      ) + noteV(x + ' à direita · ' + y + ' para cima'),
      row(
        btn('Direita →', "edit({path:'" + p + "R'})", false, x >= a ? 'disabled' : ''),
        btn('Subir ↑', "edit({path:'" + p + "U'})", false, y === 2 ? 'disabled' : ''),
        btn('Desfazer', "edit({path:'" + p.slice(0, -1) + "'})"),
      ),
    )
  }
  if (t === 'coordenadas') {
    return panel(
      'Deslocamento horizontal',
      svg(
        join(
          12,
          (k) => line(30 + 31 * k, 34, 30 + 31 * k, 145, '#dce2ee', 2) + txt(30 + 31 * k, 168, k),
        ) +
          line(30, 90, 371, 90) +
          point(30 + a * 31, 90, 9, pink) +
          line(30 + a * 31, 90, 30 + (a + k) * 31, 90, teal, 6) +
          point(30 + (a + k) * 31, 90, 6) +
          txt(30 + (a + k) * 31, 67, 'x = ' + (a + k)),
      ) + noteV('A (' + a + ', ' + b + ') · só o x muda'),
      step('k', 'Avanço', k, 0, 5),
    )
  }
  if (t === 'conjuntos') {
    return panel(
      'Marque quem usa o aplicativo A',
      strip(a) + noteV('Usam o A · ' + (s.pa || []).length + ' de ' + a),
      btn('Limpar', 'edit({pa:[]})'),
    )
  }
  if (t === 'gavetas') {
    const bins = s.bins || Array(b).fill(0),
      left = a - sum(bins)
    return panel(
      'Distribua todas as peças nas caixas',
      row(
        join(b, (k) =>
          btn(
            'Caixa ' + (k + 1) + '<br>' + bins[k],
            'placeBin(' + k + ',' + b + ')',
            !!bins[k],
            left ? '' : 'disabled',
          ),
        ),
      ) + noteV('Peças para guardar · ' + left + ' | Caixa mais cheia · ' + Math.max(...bins)),
      btn('Redistribuir', 'edit({bins:null})'),
    )
  }

  if (i === 92)
    return panel(
      'Teste a regra dos cartões',
      svg(
        '<defs><pattern id="stripe" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="' +
          teal +
          '"/></pattern></defs>' +
          (k === 2
            ? '<rect x="125" y="22" width="150" height="150"'
            : '<polygon points="200,20 103,166 297,166"') +
          ' fill="' +
          (k === 1 ? '#e3ebf5' : 'url(#stripe)') +
          '" stroke="' +
          blue +
          '" stroke-width="4"/>',
      ) + noteV('Este cartão respeita a regra?'),
      toggleRow('k', ['Triângulo listrado', 'Triângulo liso', 'Quadrado listrado'], k),
    )
}
function placeBin(k, n) {
  const bins = S.bins || Array(n).fill(0)
  bins[k]++
  edit({ bins })
}
function sampleV(count = 10) {
  const [a, b] = numbers(),
    dado = D.t === 'condicional',
    casos = dado
      ? S.even
        ? [2, 4, 6]
        : [1, 2, 3, 4, 5, 6]
      : [...Array(a).fill(1), ...Array(b).fill(0)]
  let hits = S.hits || 0
  for (let k = 0; k < count; k++)
    if (casos[Math.floor(Math.random() * casos.length)] === (dado ? 6 : 1)) hits++
  edit({ hits, draws: (S.draws || 0) + count })
}
function algebra(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 1

  if (t === 'equacao')
    return tester(
      'Teste um valor para x',
      'x',
      1,
      -10,
      30,
      (x) => a + ' × ' + x + ' + ' + b + ' = ' + (a * x + b),
      'Precisa dar ' + c,
    )

  if (t === 'potencias' || t === 'radicais') {
    const r = t === 'radicais'
    return panel(
      r ? 'Ajuste o lado do quadrado' : 'Multiplique pela mesma base',
      r
        ? matrix(k, k * k, () => '<i class="sqV"></i>', 29)
        : cols(
            range(k).map((h) => 2 ** (h + 1)),
            range(k).map((h) => '2^' + (h + 1)),
            k - 1,
          ),
      step('k', r ? 'Lado' : 'Expoente', k, 1, 8),
    )
  }
  if (t === 'proporcao') {
    return panel(
      'Repita o mesmo lote',
      cols([a * k, b * k], ['Claras', 'Escuras'], 1) +
        noteV('Cada lote · ' + a + ' claras e ' + b + ' escuras'),
      step('k', 'Lotes', k, 1, 4),
    )
  }

  const seq = range(12).map((k) => a + 3 * k),
    start = 1,
    x = s.pos ?? 2

  return panel(
    'Avance pela sequência',
    trend(seq, x, start) +
      noteV(
        'Valor · ' +
          fmt(seq[x]) +
          ((i === 8 || i === 9) && !j ? '   |   Acumulado · ' + fmt(sum(seq.slice(0, x + 1))) : ''),
      ),
    row(
      btn('−', 'edit({pos:' + (x - 1) + '})', false, x ? '' : 'disabled'),
      '<b>' + (start ? 'Termo ' : 'Etapa ') + (x + start) + '</b>',
      btn('+', 'edit({pos:' + (x + 1) + '})', false, x >= seq.length - 1 ? 'disabled' : ''),
    ),
  )
}

function triangleV(x, y, labels = ['a', 'b', 'c']) {
  const f = Math.min(128 / y, 244 / x),
    w = x * f,
    h = y * f,
    X = 200 - w / 2,
    Y = 94 + h / 2
  return svg(
    '<path fill="#dfeafc" d="M' +
      X +
      ' ' +
      Y +
      'h' +
      w +
      'v-' +
      h +
      'Z"/>' +
      line(X, Y, X + w, Y) +
      line(X + w, Y, X + w, Y - h, teal) +
      line(X, Y, X + w, Y - h, blue) +
      line(X + w - 10, Y - 10, X + w, Y - 10, teal, 2) +
      line(X + w - 10, Y - 10, X + w - 10, Y, teal, 2) +
      txt(200, Y + 24, labels[0]) +
      txt(X + w + 26, Y - h / 2 + 5, labels[1]) +
      txt(175, Y - h / 2 - 12, labels[2]),
  )
}
function space(i, j, t, a, b, c) {
  const s = S,
    k = s.k ?? 0

  if (t === 'area') {
    return panel(
      'Marque linhas da malha',
      matrix(
        b,
        b * a,
        (k) =>
          btn(
            '',
            "mark('rows'," + Math.floor(k / b) + ')',
            s.rows?.includes(Math.floor(k / b)),
            'aria-label="Linha ' + (1 + Math.floor(k / b)) + '"',
          ),
        37,
      ) +
        noteV(
          'Linhas marcadas · ' + (s.rows || []).length + ' de ' + a + '   |   ' + b + ' colunas',
        ),
      btn('Limpar', 'edit({rows:[]})'),
    )
  }

  if (t === 'circulo' || i === 4 || i === 5) {
    const ring = i === 5,
      sector = i === 4,
      r = s.r ?? (ring ? 3 : sector ? 6 : a),
      outer = ring ? 8 : r,
      deg = sector ? (s.deg ?? 120) : 360,
      rad = (deg * Math.PI) / 180,
      R = outer * 9
    return panel(
      ring ? 'Coroa circular' : sector ? 'Fração do círculo' : 'Raio e área',
      svg(
        point(200, 95, R, '#dee8f8') +
          (deg === 360
            ? point(200, 95, R, blue)
            : '<path d="M200 95v-' +
              R +
              'A' +
              R +
              ' ' +
              R +
              ' 0 ' +
              (deg > 180 ? 1 : 0) +
              ' 1 ' +
              (200 + R * Math.sin(rad)) +
              ' ' +
              (95 - R * Math.cos(rad)) +
              'Z" fill="' +
              blue +
              '"/>') +
          (ring ? point(200, 95, r * 9, 'white') : '') +
          line(200, 95, 200 + 9 * r, 95, gold, 4) +
          point(200, 95, 4, teal) +
          txt(316, 101, 'r = ' + r),
      ) + big(ring ? 'π × (8² − ' + r + '²)' : sector ? deg + '/360 × π × 6²' : 'π × ' + r + '²'),
      sector
        ? step('deg', 'Setor (°)', deg, 30, 360, 30)
        : step('r', ring ? 'Raio interno' : 'Raio', r, 1, ring ? 7 : 9),
    )
  }

  if (i === 1 || i === 86) {
    const [x, y, z] = i === 1 ? [4, 4, 7] : [2, 3, 6],
      p = Math.sqrt(x * x + y * y)
    return panel(
      'A distância em duas etapas',
      k ? triangleV(p, z, ['d', z, 'D']) : triangleV(x, y, [x, y, 'd']),
      noteV(k ? 'D² = d² + ' + z + '²' : 'd² = ' + x + '² + ' + y + '²') +
        toggleRow('k', ['Base', 'Corte diagonal'], k),
    )
  }
  if (t === 'espacial' || t === 'cubos') {
    const h = s.h ?? 1
    return panel(
      'Monte por camadas',
      blocks(a, b, h) + noteV(a + ' × ' + b + ' cubos por camada'),
      step('h', 'Camadas', h, 1, 4),
    )
  }
  throw Error('Painel ' + i + ' ' + j)
}

function brief() {
  return (
    '<div class="briefV"><b>Aplicação prática</b><br>' +
    esc(bridges[game][0]) +
    '<br>Use as rodadas para testar uma ideia antes de decidir.</div>'
  )
}
function reportLink() {
  return '<button class="memoLink" onclick="makeReport()">Revisar meu registro</button>'
}
function makeReport() {
  const n = book.notes[game],
    a = reportV(n)
  const end = !!get('claim')
  library.innerHTML =
    '<div class="panel"><button class="dismiss" aria-label="Fechar" onclick="library.close()">×</button><h2>Registro de estratégias</h2><p>Revise as evidências e explique a decisão com suas palavras. Este registro fica no navegador.</p><div class="memoV">' +
    esc(a.join('\n\n')) +
    '</div>' +
    flex(btn('Voltar ao diário', 'diary(' + end + ')') + btn('Salvar texto', 'exportMemo()')) +
    '</div>'
  library.scrollTop = 0
}
function exportMemo() {
  send({ type: 'exportDiary', game: game + 1, text: library.querySelector('.memoV').innerText })
}

// Nas perguntas abertas, a tela confere respostas curtas (itens a, b…) antes de pedir a explicação.
// p: pergunta · r: resposta · o: alternativas · v: recado de cada engano previsto
// g: recado de qualquer outro engano · d: primeira dica (nas de escolha; nas de número é o g)
// n: próximo passo, na segunda dica e a partir do segundo erro · c: frase do acerto
const simNao = ['Sim', 'Não'],
  letraItem = (k) => 'abcd'[k] + ') '
function itemAtual() {
  if (!openQ() || win) return null
  const k = S.feitas || 0,
    item = itens()[k]
  return item ? { ...item, k } : null
}
function itensFeitos() {
  return itens()
    .slice(0, S.feitas || 0)
    .map((x, k) => letraItem(k) + x.p + '\u00a0' + qMilhar(S.valores?.[k]))
}
function listaFeitos() {
  return itensFeitos()
    .map((t) => '<strong class="ok">✓ ' + esc(t) + '</strong>')
    .join('')
}
function feitosAcima() {
  return itensFeitos()
    .map((t) => '<span class="good">✓ ' + esc(t) + '</span><br>')
    .join('')
}
function campoItem(item) {
  if (item.o)
    return item.o
      .map(
        (x, j) =>
          '<button type="button" class="' +
          (S.item === x ? 'on' : '') +
          '" aria-pressed="' +
          (S.item === x) +
          '" onclick="marcarItem(' +
          j +
          ')">' +
          esc(x) +
          '</button>',
      )
      .join('')
  return (
    '<input id="num" autocomplete="off" inputmode="text" maxlength="40" placeholder="Sua resposta" aria-label="' +
    esc(item.p) +
    '" value="' +
    esc(S.item) +
    '" oninput="S.item=this.value;save()" onkeydown="if(event.key===\'Enter\')verify()">'
  )
}
function marcarItem(j) {
  S.item = itemAtual().o[j]
  repeatQ()
  save()
  draw()
  get('answer').querySelectorAll('button')[j]?.focus({ preventScroll: true })
}
// A unidade escrita junto do número (90°, 36 segundos) não atrapalha a resposta.
function lerItem(x) {
  return number(
    String(x)
      .trim()
      .replace(/^[-−–]\s*/, '-')
      .replace(/\s*(?:°|graus?|cm[²2]?|segundos?|s|peças?|pessoas?|vezes)\.?$/i, ''),
  )
}
function conferirItem(item) {
  const dito = String(S.item ?? '').trim()
  if (!dito) {
    get('answer').scrollIntoView({ block: 'nearest' })
    get('num')?.focus()
    return msg(item.o ? 'Toque em uma das respostas.' : 'Escreva sua resposta no campo.')
  }
  const valor = item.o ? dito : lerItem(dito)
  if (!item.o && !Number.isFinite(valor))
    return msg('Escreva só o número. Pode usar vírgula ou fração, como 3/2.')
  if (item.o ? valor !== item.r : Math.abs(valor - item.r) > 1e-9) {
    return msg(recado(item.v?.[valor]))
  }
  S.valores = [...(S.valores || []), dito]
  S.feitas = item.k + 1
  S.ditos = []
  S.item = ''
  save()
  draw()
  msg('Certo! ' + item.c, 2)
  get('answer').scrollIntoView({ block: 'nearest' })
  mobileCheck()
}
function perguntaAtual() {
  const item = itemAtual()
  return item
    ? letraItem(item.k) + item.p
    : letraItem(itens().length) + 'Explique com as suas palavras, se quiser.'
}
// O registro leva as respostas curtas junto da explicação.
function textoEnviado() {
  return [...itensFeitos(), String(ans).trim()]
    .filter(Boolean)
    .join('\n')
    .replaceAll('\u00a0', ' ')
    .slice(0, D.limit ?? 4000)
}
function itens() {
  if (D.t === 'logica')
    return [
      {
        p: 'Este cartão tem listras?',
        o: ['Sim', 'Não', 'Não dá para saber'],
        r: 'Sim',
        v: {
          Não: 'A regra diz que todos os triangulares têm listras.',
          'Não dá para saber': 'Dá, sim: a pergunta conta que ele é triangular.',
        },
        d: 'Procure na regra o que ela diz dos cartões triangulares.',
        n: 'A regra vale para todos os triangulares. Este cartão faz parte deles?',
        c: 'A regra vale para todos os triangulares, e este é um deles.',
      },
    ]
  if (D.t === 'invariante')
    return [
      {
        p: 'Comece com 13 peças e retire 2. A quantidade que fica é par ou ímpar?',
        o: ['Par', 'Ímpar'],
        r: 'Ímpar',
        v: { Par: 'Ficam 11 peças. Tente separar todas em pares.' },
        d: 'Faça 13 − 2 e separe as peças que ficaram em pares.',
        n: 'Com 11 peças dá para fazer 5 pares. Alguma fica sozinha?',
        c: '13 − 2 = 11, e 11 também é ímpar.',
      },
      {
        p: 'Retirar 2 peças pode transformar uma quantidade par em ímpar?',
        o: simNao,
        r: 'Não',
        v: { Sim: 'Teste com 12: ficam 10. Com 10, ficam 8. As duas são pares.' },
        d: 'Comece com 12 peças e retire 2 de cada vez. Aparece algum número ímpar?',
        n: 'Em 12 peças, cada uma tem o seu par. Ao retirar um par inteiro, alguma fica sozinha?',
        c: 'Sai um par inteiro, e as outras peças continuam em pares.',
      },
    ]
  return [
    {
      p: 'Duas construções diferentes podem ter a mesma vista de frente?',
      o: simNao,
      r: 'Sim',
      v: { Não: 'Acrescente uma fileira atrás. Olhando de frente, ela fica escondida.' },
      d: 'De frente, você vê a largura e a altura. Você vê quantas fileiras existem atrás?',
      n: 'Mude o número de fileiras no painel e olhe de frente. A vista mudou?',
      c: 'As fileiras de trás ficam escondidas na vista de frente.',
    },
    {
      p: 'Qual informação mostraria a diferença entre elas?',
      o: ['Outra foto de frente', 'A vista de cima ou de lado', 'A cor dos cubos'],
      r: 'A vista de cima ou de lado',
      v: {
        'Outra foto de frente': 'De frente as duas continuam iguais.',
        'A cor dos cubos': 'A cor não diz quantas fileiras existem.',
      },
      d: 'As construções mudam no número de fileiras. Procure uma informação que mostre isso.',
      n: 'De onde dá para ver quantas fileiras há, uma atrás da outra?',
      c: 'De cima ou de lado dá para contar as fileiras.',
    },
  ]
}
// Duas dicas por pergunta, com os números dela. A primeira começa a conta; a segunda dá mais um passo.
// Nenhuma entrega a resposta.
function guidance() {
  const item = !review && itemAtual()
  if (item) return [item.d || item.g, item.n]
  if (D.n) return D.n.d
  const { j, t } = D,
    [a, b, c, d] = numbers(),
    vezes = (n, k) => Array(k).fill(n).join(' + ')
  switch (t) {
    case 'decimal':
      return [
        `Cada centena vale 100 e cada dezena vale 10. Quanto valem as ${a} centenas?`,
        `${a} centenas valem ${a * 100}. Acrescente as dezenas e as unidades.`,
      ]
    case 'extremos':
      return [
        'A centena é a posição que mais vale. Qual dos três algarismos é o maior?',
        `Ponha ${c} na centena. Qual deve ficar na dezena: ${a} ou ${b}?`,
      ]
    case 'fila':
      return [
        'A contagem começa na esquerda: primeiro, segundo, terceiro. A pessoa está no terceiro lugar.',
        'Quem está antes ocupa o primeiro e o segundo lugar. Quantas pessoas são?',
      ]
    case 'igualdade':
      return [
        `Quanto falta para sair do ${a} e chegar a ${b}?`,
        `Parta de ${b} e tire ${a}. O que sobra é o número escondido.`,
      ]
    case 'trocas-posicionais': {
      const [u, v, x, y] = [a % 10, b % 10, Math.floor(a / 10) % 10, Math.floor(b / 10) % 10]
      return [
        `Comece pelas unidades: ${u} + ${v}. Escreva só o último algarismo e leve 1 para as dezenas.`,
        `Nas dezenas, some ${x} + ${y} e mais o 1 que veio das unidades. Siga para as centenas e os milhares.`,
      ]
    }
    case 'quadrados-magicos':
      return [
        `Some os dois preços que você já sabe: ${b} + ${c}.`,
        `Os dois juntos custaram R$ ${b + c}. Quanto falta para chegar a R$ ${a}?`,
      ]
    case 'operacoes':
      return [
        `Cada caixa tem ${b} peças, e são ${a} caixas iguais. Que conta junta grupos iguais?`,
        `Some ${b} uma vez por caixa: ${vezes(b, a)}.`,
      ]
    case 'multiplicar-decompor':
      return [
        `Faça primeiro ${a} × 10.`,
        `${a} × 10 dá ${a * 10}. Agora faça ${a} × ${b - 10} e some os dois resultados.`,
      ]
    case 'divisao-euclidiana':
      return [
        `100 caixas levam 700 peças. Quantas sobram das ${a}?`,
        `140 caixas levam 980 peças. Restam ${a - 980}. Quantas caixas de 7 elas ainda enchem?`,
      ]
    case 'divisibilidade': {
      const k = Math.floor(a / b)
      return [
        `Quantos grupos de ${b} cabem em ${a}?`,
        `${k} grupos de ${b} usam ${k * b}. Quanto falta para ${a}?`,
      ]
    }
    case 'paridade': {
      const k = Math.floor(a / 2)
      return [
        `Quantos pares completos dá para fazer com ${a}?`,
        `${k} pares usam ${2 * k} unidades. Quantas ficam sem par?`,
      ]
    }
    case 'relogio':
      return [
        `Das ${a}h${b} até as ${d}h são quantos minutos?`,
        `Até as ${d}h passam ${60 - b} minutos. Tire esses minutos dos ${c}.`,
      ]
    case 'calendario':
      return [
        `A cada 7 dias volta a ser segunda-feira. Quantas semanas inteiras cabem em ${a} dias?`,
        'Conte só os dias que sobram depois das semanas inteiras. Hoje é segunda: daqui a 1 dia já é terça.',
      ]
    case 'ciclo':
      return [
        `O primeiro termo é ${a}. Qual é o segundo?`,
        `${a}, ${a + 3}, ${a + 6}... Qual vem depois?`,
      ]
    case 'regua':
      return [
        `A fita começa na marca ${a}. Conte os centímetros a partir dela.`,
        `Faça a marca final menos a inicial: ${b} − ${a}.`,
      ]
    case 'medidas-unidades':
      return [`Um metro tem 100 centímetros. Aqui são ${a} metros.`, `Faça ${a} × 100.`]
    case 'mdc': {
      const divide = range(a)
        .map((k) => k + 1)
        .filter((k) => a % k === 0)
      return [
        `Liste os números que dividem ${a} sem deixar resto.`,
        `Dividem ${a} sem resto: ${divide.join(', ')}. Qual é o maior deles que também divide ${b}?`,
      ]
    }
    case 'fracoes':
      return [`Que número, multiplicado por 6, dá ${a}?`, `Faça ${a} ÷ 6.`]
    case 'porcentagem':
      return ['25% é o mesmo que um quarto do total.', `Divida ${b} por 4.`]
    case 'proporcao':
      return [
        `De ${a} para ${c} claras, por quanto a quantidade foi multiplicada?`,
        `Faça a mesma multiplicação com as ${b} escuras.`,
      ]
    case 'semelhanca':
      return ['Ampliar por fator 3 é fazer cada lado ficar 3 vezes maior.', `Faça ${a} × 3.`]
    case 'perimetro':
      return [
        `O retângulo tem quatro lados: dois de ${a} cm e dois de ${b} cm.`,
        `Some os quatro: ${a} + ${b} + ${a} + ${b}.`,
      ]
    case 'area':
      return [
        'Quantos quadradinhos há em uma linha?',
        `São ${a} linhas de ${b} quadradinhos. Faça ${a} × ${b}.`,
      ]
    case 'dados':
      return [
        'Cada voto aparece em uma opção só. Junte os votos das três.',
        `Comece por ${a} + ${b}. Depois some os ${c} de C.`,
      ]
    case 'conjuntos':
      return [
        `Os ${b} do aplicativo A já fazem parte dos ${a} colegas.`,
        `Tire dos ${a} colegas os ${b} que usam o A.`,
      ]
    case 'contagem':
      return [
        `Com um só tecido dá para fazer ${b} camisetas, uma de cada cor.`,
        `São ${a} tecidos, com ${b} cores em cada um. Faça ${a} × ${b}.`,
      ]
    case 'combinatoria':
      return [
        `Uma pessoa pode formar dupla com as outras ${a - 1}.`,
        `Faça ${a} × ${a - 1}. Cada dupla apareceu duas vezes: divida por 2.`,
      ]
    case 'repeticao-combinatoria':
      return [
        'Escreva uma palavra e mude só o lugar do B.',
        'O B pode ficar em quantos lugares diferentes?',
      ]
    case 'gavetas':
      return [
        `Ponha 1 peça em cada uma das ${b} caixas. Quantas peças sobram?`,
        'Sobra 1 peça, e toda caixa já tem uma. Com quantas fica a caixa que receber essa peça?',
      ]
    case 'probabilidade':
      return [
        `Conte todos os cupons: ${a} + ${b}.`,
        `São ${a + b} cupons, e ${a} têm prêmio. Escreva os com prêmio sobre o total.`,
      ]
    case 'condicional':
      return [
        'Saiu um número par. Quais números do dado ainda podem ter saído?',
        'Podem ter saído 2, 4 ou 6. Quantos desses são o 6?',
      ]
    case 'algoritmos':
      return [`O primeiro passo é dobrar o ${b}.`, `O dobro de ${b} é ${2 * b}. Agora some ${a}.`]
    case 'caminhos':
      return [
        'Conte os passos para a direita. Depois continue a contagem nos passos para cima.',
        `Some os dois trechos: ${a} + ${b}.`,
      ]
    case 'coordenadas': {
      const [x, y] = D.q.match(/\d+/g)
      return [
        `No par (${x},${y}), o primeiro número diz a posição na horizontal.`,
        `Ande 3 casas para a direita a partir do ${x}.`,
      ]
    }
    case 'transformacoes':
      return [
        'Uma volta inteira tem 360°. Um quarto de volta tem 90°.',
        'Some 90° até chegar a 360°. Quantas vezes você somou?',
      ]
    case 'funcional':
      return [`Ponha ${b} no lugar do x.`, `3x quer dizer 3 vezes o x. Faça 3 × ${b}.`]
    case 'funcao':
      return [
        `Ponha ${c} no lugar do x: 2 × ${c} + ${b}.`,
        `2 × ${c} dá ${2 * c}. Agora some ${b}.`,
      ]
    case 'equacao':
      return [
        `Tire ${b} dos dois lados. Quanto vale ${a}x?`,
        `${a}x vale ${c - b}. Divida por ${a}.`,
      ]
    case 'sistemas':
      return [
        'Some as duas contas: o y desaparece e fica 2x.',
        `2x = ${a} + ${b}. Depois divida por 2.`,
      ]
    case 'potencias':
      return [
        `O ${b} diz quantas vezes o 2 aparece na multiplicação.`,
        `Faça ${Array(b).fill(2).join(' × ')}, uma multiplicação de cada vez.`,
      ]
    case 'radicais':
      return [
        `Escolha um número e multiplique por ele mesmo. Deu mais ou menos que ${a}?`,
        `1 × 1 dá 1, menos que ${a}. Aumente de um em um até chegar em ${a}.`,
      ]
    case 'polinomio':
      return [
        `Ponha ${c} no lugar de cada x: ${c}² − ${a} × ${c} + ${b}.`,
        `${c}² é ${c * c} e ${a} × ${c} é ${a * c}. Faça ${c * c} − ${a * c} e depois some ${b}.`,
      ]
    case 'recorrencia':
      return [
        'Do primeiro ao décimo termo são 9 aumentos de 3.',
        `Faça 9 × 3 e some o ${a} do começo.`,
      ]
    case 'inducao':
      return [`São ${a} números ímpares, então n vale ${a}.`, `Faça ${a} × ${a}.`]
    case 'angulos':
      return ['Os três ângulos de um triângulo somam 180°.', `Some ${a} + ${b} e tire de 180.`]
    case 'poligonos':
      return [
        'Do canto escolhido, as retas até os dois vizinhos já são lados. Elas não cortam a figura.',
        `São ${a - 3} cortes. O primeiro faz 2 partes, e cada novo corte faz mais uma.`,
      ]
    case 'circulo':
      return [
        'Na conta da área, o raio aparece duas vezes na multiplicação.',
        `Faça ${a} × ${a}. O π fica de fora.`,
      ]
    case 'pitagoras':
      return [
        'O poste, o chão e o cabo formam um triângulo com um ângulo reto. O cabo é o lado maior.',
        `Some ${a} × ${a} e ${b} × ${b}. Depois tire a raiz quadrada.`,
      ]
    case 'trigonometria': {
      const h = Math.hypot(a, b)
      return [
        `Ache o lado maior: some ${a} × ${a} e ${b} × ${b} e tire a raiz quadrada.`,
        `O lado maior mede ${h}. O seno é o lado oposto dividido por ele. Aqui o lado oposto é ${c}.`,
      ]
    }
    case 'cubos':
      return [`Uma camada tem ${a} × ${b} cubinhos.`, `Uma camada tem ${a * b}. São ${c} camadas.`]
    case 'espacial':
      return [
        `Comece pela base: ${a} × ${b}.`,
        `A base dá ${a * b}. Multiplique pela altura, ${c}.`,
      ]
    case 'analitica3d':
      return [
        'Faça 2 × 2, 3 × 3 e 6 × 6.',
        'Some 4 + 9 + 36. Que número, vezes ele mesmo, dá esse total?',
      ]
    case 'invariante':
      return [
        'Pense em 13 peças arrumadas em pares. Uma fica sem par.',
        'Sai um par inteiro. A peça que estava sem par ganhou companhia?',
      ]
    case 'logica':
      return [
        'Procure na regra o que ela diz dos cartões triangulares.',
        'A regra vale para todos os triangulares. Este cartão é um deles.',
      ]
    default:
      if (j === 1)
        return [
          'Confira o comprimento e a profundidade antes de encaixar cada peça.',
          'Encaixe a peça de cinco cubos ao longo de uma fileira. Veja as posições livres nas duas camadas.',
        ]
      if (j === 2)
        return [
          'Compare uma fileira com duas alinhadas atrás dela. Alterne entre frente e topo.',
          'Descreva o que a vista de frente esconde e qual vista mostra isso.',
        ]
      return ['Some os cubinhos das três peças.', `Comece por ${a} + ${b}. Depois some ${c}.`]
  }
}
function desk() {
  if (D.n?.p) return quadro()
  const custom = practical()
  if (custom != null) return custom
  const { i, j, t } = D,
    [a, b, c] = numbers()
  if (t === 'trocas-posicionais') return addition(a, b)
  if (t === 'dados') return frequencies([a, b, c])
  if (['probabilidade', 'condicional'].includes(t)) return experiments(t === 'condicional', a, b)
  if (['funcao', 'algoritmos', 'funcional', 'polinomio'].includes(t)) return machine(t, a, b, c)
  if (t === 'sistemas') return systemPlot(a, b)
  if (t === 'angulos' || (i === 3 && !j)) return sumTriangle(a, b)
  if (t === 'trigonometria' || t === 'pitagoras') return triangleLab(a, b, t === 'trigonometria')

  if (i === 91) return pairsLeft()
  return revisedTool()
}
function addition(a, b) {
  const A = String(a),
    B = String(b),
    l = 4,
    done = S.colDone || [],
    p = l - 1 - done.length,
    carry = done.at(-1)?.carry || 0
  const labels = ['Milhar', 'Centena', 'Dezena', 'Unidade']
  const rows = [
    labels,
    range(l).map((k) => (done[2 - k]?.carry ? '＋1' : '')),
    A.split(''),
    B.split(''),
    range(l).map((k) => done[3 - k]?.digit ?? (p === k ? '?' : '·')),
  ]
  const cells = rows
    .map(
      (r, n) =>
        '<div class="arow">' +
        r.map((x, k) => '<span class="' + (p === k ? 'here' : '') + '">' + x + '</span>').join('') +
        '</div>',
    )
    .join('')
  const controls =
    p >= 0
      ? row(
          join(10, (k) =>
            btn(
              k,
              'tryColumn(' + k + ')',
              false,
              'aria-label="Escrever ' + k + ' na coluna de ' + labels[p].toLowerCase() + '"',
            ),
          ),
        )
      : row(
          btn(
            'Usar soma',
            'fillAnswer(S.colDone.slice().reverse().map(v=>v.digit).join(""))'.replaceAll('"', "'"),
            true,
          ),
        )
  return panel(
    p < 0 ? 'Soma montada' : 'Qual algarismo fica na coluna destacada?',
    '<div class="additionV">' +
      cells +
      '</div>' +
      noteV(
        p >= 0
          ? A[p] + ' + ' + B[p] + (carry ? ' + 1 do transporte' : '')
          : 'Confira a soma da direita para a esquerda.',
      ),
    '<div class="digitPad">' +
      controls +
      '</div>' +
      (done.length ? btn('Desfazer coluna', 'edit({colDone:S.colDone.slice(0,-1)})') : ''),
  )
}
function tryColumn(x) {
  const [a, b] = numbers().map(String),
    d = S.colDone || [],
    k = 3 - d.length,
    n = +a[k] + +b[k] + (d.at(-1)?.carry || 0)
  if (n % 10 !== x)
    return msg(
      'A soma da coluna é ' +
        n +
        '. Qual algarismo fica nesta casa?' +
        (n >= 10 ? ' Leve a dezena à próxima.' : ''),
    )
  edit({ colDone: [...d, { carry: Math.floor(n / 10), digit: x }] })
}
function frequencies(v) {
  const inc = S.inc || [0, 0, 0],
    a = v.map((x, k) => x + inc[k]),
    view = S.vw || 0
  return panel(
    'Veja os votos no gráfico ou na tabela',
    view
      ? '<table class="freq"><thead><tr><th>Opção</th><th>Votos</th></tr></thead><tbody>' +
          a.map((n, k) => '<tr><th>' + letters[k] + '</th><td>' + n + '</td></tr>').join('') +
          '</tbody></table>'
      : cols(a, ['A', 'B', 'C'], S.k ?? 0, true),
    toggleRow('vw', ['Gráfico', 'Tabela'], view) +
      row(
        ...['A', 'B', 'C'].map((label, k) => btn('Voto em ' + label, 'addEntry(' + k + ')')),
        btn('Restaurar', 'edit({inc:null})', false, S.inc ? '' : 'disabled'),
      ) +
      noteV(
        S.inc
          ? 'Teste com ' +
              sum(inc) +
              (sum(inc) === 1 ? ' voto a mais' : ' votos a mais') +
              '. Responda com os votos da pergunta.'
          : 'Acrescente um voto e veja o que muda.',
      ),
  )
}
function addEntry(k) {
  const inc = (S.inc || [0, 0, 0]).slice()
  inc[k]++
  edit({ inc, k })
}
function experiments(dice, a, b) {
  const values = dice
    ? S.even
      ? [2, 4, 6]
      : [1, 2, 3, 4, 5, 6]
    : [...Array(a).fill('★'), ...Array(b).fill('–')]
  const count = S.draws || 0,
    hits = S.hits || 0,
    n = values.length,
    event = dice ? '6' : '★',
    percent = count ? (hits / count) * 100 : 0
  const v = row(
    values
      .map(
        (x) => '<span class="tokenV ' + (String(x) === event ? '' : 'dim') + '">' + x + '</span>',
      )
      .join(''),
  )
  const stats =
    '<div class="trialV"><div class="trialLine"><b>' +
    (dice ? 'Vezes que saiu 6' : 'Vezes que saiu com prêmio') +
    '</b><span>' +
    (count ? hits + ' de ' + count + ' · ' + fmt(percent) + '%' : 'Sem sorteios') +
    '</span></div><div class="scaleV"><i style="width:' +
    percent +
    '%"></i></div><div class="trialLine"><small>0%</small><small>100%</small></div></div>'
  return panel(
    dice ? 'Lance o dado muitas vezes' : '★ com prêmio · – sem prêmio',
    v +
      stats +
      noteV(
        count
          ? 'Cada sorteio muda um pouco. A chance vem da conta.'
          : dice
            ? 'Lance duas vezes e compare. O resultado muda?'
            : 'Depois de cada sorteio, o cupom volta para a caixa.',
      ),
    row(
      dice ? btn('Apenas pares', 'edit({even:!S.even,draws:0,hits:0})', S.even) : '',
      btn(dice ? 'Lançar 10 vezes' : 'Sortear 10 vezes', 'sampleV(10)'),
      btn('+ 100', 'sampleV(100)', false, 'aria-label="Mais cem vezes"'),
      btn('Zerar', 'edit({draws:0,hits:0})', false, count ? '' : 'disabled'),
    ),
  )
}
function machine(t, a, b, c) {
  const v = S.v ?? 0,
    m = t === 'funcional' ? 3 : 2,
    l = t === 'funcao' ? b : t === 'algoritmos' ? a : 0,
    pol = t === 'polinomio',
    f = (x) => (pol ? x * x - a * x + b : m * x + l),
    mode = S.vw ?? 0
  const math = pol ? v + '² − ' + a + ' × ' + v + ' + ' + b : m + ' × ' + v + (l ? ' + ' + l : '')
  const inputs = [v, v + 1, v + 2]
  const content =
    mode === 0
      ? '<div class="machineV">' +
        [
          ['Entrada', v],
          [pol ? 'Quadrado' : '× ' + m, pol ? v * v : m * v],
          [pol ? '− ' + a + 'x + ' + b : l ? '+ ' + l : 'Saída', f(v)],
        ]
          .map(([key, value]) => '<div><span>' + key + '</span><b>' + value + '</b></div>')
          .join('<span>→</span>') +
        '</div>'
      : mode === 1
        ? '<table class="freq"><tbody><tr><th>x</th>' +
          inputs.map((x) => '<td>' + x + '</td>').join('') +
          '</tr><tr><th>f(x)</th>' +
          inputs.map((x) => '<td>' + f(x) + '</td>').join('') +
          '</tr></tbody></table>'
        : cols(
            inputs.map(f),
            inputs.map((x) => 'x = ' + x),
          )
  return panel(
    'Da entrada à saída',
    content + noteV(math + ' = ' + f(v)),
    row(step('v', 'Entrada', v, 0, 10), toggleRow('vw', ['Etapas', 'Tabela', 'Gráfico'], mode)),
  )
}
function systemPlot(a, b) {
  const x = S.x ?? 1,
    y = S.y ?? 1,
    eq1 = x + y === a,
    eq2 = x - y === b
  const X = (n) => 68 + n * 12.5,
    Y = (n) => 166 - n * 7.2
  const grid = join(
    11,
    (k) =>
      line(X(k * 2), Y(0), X(k * 2), Y(20), '#dce2ee', 1) +
      line(X(0), Y(k * 2), X(20), Y(k * 2), '#dce2ee', 1),
  )
  const paths = line(X(0), Y(a), X(a), Y(0), blue, 3) + line(X(b), Y(0), X(20), Y(20 - b), pink, 3)
  const plot = svg(
    grid +
      line(X(0), Y(0), X(21), Y(0), '#7585a3', 2) +
      line(X(0), Y(0), X(0), Y(21), '#7585a3', 2) +
      paths +
      point(X(x), Y(y), 9, '#141b2d') +
      point(X(x), Y(y), 5, gold) +
      txt(54, 180, '0') +
      txt(341, 172, 'x') +
      txt(80, 14, 'y') +
      txt(317, 185, '20') +
      txt(40, 28, '20'),
  )
  return panel(
    'Ache o ponto onde as retas se cruzam',
    plot +
      row(
        '<span class="slopeV">x + y = ' + (x + y) + (eq1 ? ' ✓' : ' ≠ ' + a) + '</span>',
        '<span class="slopeV diff">x − y = ' + (x - y) + (eq2 ? ' ✓' : ' ≠ ' + b) + '</span>',
      ),
    row(step('x', 'x', x, 0, 20), step('y', 'y', y, 0, 20)),
  )
}
function sumTriangle(a, b) {
  const c = S.guess ?? 45,
    deg = Math.PI / 180,
    h = Math.min(118, 265 / (1 / Math.tan(a * deg) + 1 / Math.tan(b * deg))),
    l = h / Math.tan(a * deg),
    r = h / Math.tan(b * deg),
    x = 200 - (l + r) / 2,
    y = 161
  const art =
    '<path d="M' +
    x +
    ' ' +
    y +
    'L' +
    (x + l) +
    ' ' +
    (y - h) +
    'L' +
    (x + l + r) +
    ' ' +
    y +
    'Z" stroke="' +
    blue +
    '" stroke-width="3" fill="#e7effc"/>' +
    txt(x + 1, 184, a + '°') +
    txt(x + l + r, 184, b + '°') +
    txt(x + l, y - h - 10, '?')
  const total = a + b + c
  return panel(
    'Teste uma medida para o ângulo desconhecido',
    svg(art) +
      noteV(
        a +
          '° + ' +
          b +
          '° + ' +
          c +
          '° = ' +
          total +
          '° · ' +
          (total === 180
            ? 'Fecha o triângulo'
            : total > 180
              ? 'Passou de 180°'
              : 'Ainda falta para 180°'),
      ),
    row(
      step('guess', 'Teste (°)', c, 1, 179),
      btn('−10', 'edit({guess:' + Math.max(1, c - 10) + '})'),
      btn('+10', 'edit({guess:' + Math.min(179, c + 10) + '})'),
    ),
  )
}
function triangleLab(a, b, trig) {
  const mode = S.k ?? 0,
    r = !!S.reverse,
    opp = r ? b : a,
    adj = r ? a : b,
    labels =
      mode === 1
        ? [b * b, a * a, 'c²']
        : mode === 2
          ? r
            ? ['Op.', 'Adj.', 'Hip.']
            : ['Adj.', 'Op.', 'Hip.']
          : [b, a, 'c']
  let art = triangleV(b, a, labels)
  const f = Math.min(128 / a, 244 / b),
    w = b * f,
    h = a * f,
    X = 200 - w / 2,
    Y = 94 + h / 2
  const arc = r
    ? 'M' + (X + w) + ' ' + (Y - h + 33) + 'a33 33 0 0 1 -26.4 -13.2'
    : 'M' + (X + 37) + ' ' + Y + 'a37 37 0 0 0 -7.4 -22.2'
  if (trig)
    art = art.replace(
      '</svg>',
      '<path fill="none" stroke="' +
        pink +
        '" stroke-width="4" d="' +
        arc +
        '"/>' +
        txt(r ? X + w - 18 : X + 52, r ? Y - h + 49 : Y - 10, 'θ') +
        '</svg>',
    )
  const caption =
    mode === 2
      ? 'sen θ = ' + opp + ' / c · cos θ = ' + adj + ' / c'
      : mode === 1
        ? 'c² = ' + a * a + ' + ' + b * b
        : 'c² = ' + a + '² + ' + b + '²'
  return panel(
    trig ? 'Qual lado fica oposto a θ?' : 'O cabo é o lado c',
    art + noteV(caption),
    toggleRow('k', trig ? ['Medidas', 'Quadrados', 'Razões'] : ['Medidas', 'Quadrados'], mode) +
      (trig
        ? row(
            btn(r ? 'Voltar ao ângulo inicial' : 'Trocar ângulo', 'edit({reverse:!S.reverse})', r),
          )
        : '') +
      (r
        ? noteV('Outro ângulo em teste. A pergunta original usa o lado ' + a + ' como oposto.')
        : ''),
  )
}

function pairsLeft() {
  const n = S.n ?? 13,
    r = S.r ?? 0,
    u = n - r,
    v = u % 2
  return panel(
    'Retire sempre duas peças',
    '<div class="pairV">' +
      (join(Math.floor(u / 2), () => '<span class="bundle">' + dots(2) + '</span>') +
        (v ? '<span class="leftover">' + dots(1) + '</span>' : '') || 'Nenhuma peça') +
      '</div>' +
      noteV('Início ' + n + ' · agora ' + u + ' · ' + (v ? 'ímpar' : 'par')),
    row(
      btn('Retirar duas', 'edit({r:' + (r + 2) + '})', false, u < 2 ? 'disabled' : ''),
      btn('Começar com 12', 'edit({n:12,r:0})'),
      btn('Começar com 13', 'edit({n:13,r:0})'),
    ),
  )
}
function boardText() {
  const b = get('board'),
    selector =
      '.meterText,.formula,.slopeV,.machineV>div,.trialLine,.truthV button.on,.freq tr,.arow:last-child,.flex>b,.slotsV .filled'
  const text = [...b.querySelectorAll(selector)]
    .map((el) => el.innerText.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
  if (D.kind === 'pieces') {
    const arr = S.ar || Array(12).fill(0)
    return ['Base', 'Topo']
      .map(
        (label, k) =>
          label +
          ' · ' +
          arr
            .slice(k * 6, k * 6 + 6)
            .map((x) => x || '–')
            .join(' '),
      )
      .join('\n')
  }

  // Caso novo: o quadro dele já disse tudo.
  if (D.n?.p)
    return [...new Set(text)].join(' · ') || b.querySelector('.cap')?.innerText || 'Estado inicial'
  if (D.i === 193 && !D.j)
    text.push('Peça ' + ((S.v || 0) + 1) + ' com ' + pieces[S.v || 0].celulas.length + ' cubos')
  if (D.t === 'dados')
    text.push(
      'Votos · ' +
        numbers()
          .map((v, k) => letters[k] + ' ' + (v + (S.inc?.[k] || 0)))
          .join(', '),
    )
  if (D.t === 'gavetas') text.push('Caixas · ' + (S.bins || Array(numbers()[1]).fill(0)).join(', '))
  if (D.t === 'contagem' || D.t === 'combinatoria')
    text.push([...b.querySelectorAll('.matrix .on')].map((x) => x.innerText).join(', '))
  if (D.t === 'mdc')
    text.push(
      'Restos · ' +
        numbers()
          .map((x) => x % (S.v ?? 2))
          .join(' e '),
    )
  if (D.t === 'trigonometria') text.push(S.reverse ? 'Ângulo superior' : 'Ângulo inicial')
  if (D.t === 'multiplicar-decompor') {
    const [a, v] = numbers(),
      m = S.m ?? 5
    text.push(a + ' × ' + m + ' + ' + a + ' × ' + (v - m))
  }
  if (D.t === 'coordenadas') text.push('x = ' + (Math.trunc(numbers()[0]) + (S.k ?? 0)))
  if (D.t === 'potencias') text.push('Produto · ' + 2 ** (S.k ?? 1))
  if (D.t === 'condicional') text.push(S.even ? 'Somente pares' : 'Seis faces possíveis')
  if (D.t === 'probabilidade' || D.t === 'condicional') text.push('Sorteios · ' + (S.draws || 0))
  if (S.path) text.push([...S.path].map((x) => (x === 'R' ? '→' : '↑')).join(' '))
  for (const x of b.querySelectorAll('input'))
    text.push(x.parentElement.innerText.trim() + ' ' + x.value)
  return (
    [...new Set(text.filter(Boolean))].join(' · ') ||
    b.querySelector('.cap')?.innerText ||
    'Estado inicial'
  )
}
function speakBoard() {
  if (win && !showDraft) return get('instruction').innerText
  return [get('board').querySelector('.cap')?.textContent, boardText()].filter(Boolean).join('. ')
}
function upgrade() {
  solutionLink()
  const board = get('board')
  for (const field of board.querySelectorAll('input[type=number]')) {
    field.title = 'De ' + field.min + ' a ' + field.max
    field.setAttribute(
      'aria-label',
      field.parentElement.innerText.trim() + ', de ' + field.min + ' a ' + field.max,
    )
  }
  const art = board.querySelector('svg.model')
  if (art) {
    const labels = [...art.querySelectorAll('text')].map((t) => t.textContent).join(', ')
    art.removeAttribute('aria-hidden')
    art.setAttribute('role', 'img')
    art.setAttribute(
      'aria-label',
      board.querySelector('.cap').innerText + '. ' + (labels || boardText()),
    )
  }
  for (const b of board.querySelectorAll('button')) {
    const glyph = b.textContent.trim()
    if ((glyph === '−' || glyph === '+') && !b.hasAttribute('aria-label'))
      b.setAttribute('aria-label', glyph === '+' ? 'Aumentar valor' : 'Diminuir valor')
    if (b.closest('.slotKeys') && glyph !== 'Desfazer')
      b.setAttribute(
        'aria-pressed',
        String((S.used || []).includes([...b.parentNode.children].indexOf(b))),
      )
    if (b.closest('.strip2,.matrix,.truthV'))
      b.setAttribute('aria-pressed', String(b.classList.contains('on')))
  }
  if (win || review) return
  let input = get('num'),
    mode = D.t,
    v = null
  if (input && !openQ() && !D.n?.p) {
    if (mode === 'decimal' || mode === 'extremos') {
      const [a, b, c] = numbers(),
        digits = mode === 'decimal' ? [c, a, b] : [a, b, c]
      if (S.used?.length === 3) v = S.used.map((k) => digits[k]).join('')
    }
    if (mode === 'repeticao-combinatoria' && S.words?.length) v = S.words.length
    if (['combinatoria', 'contagem'].includes(mode) && S.marks?.length) v = S.marks.length
    if (mode === 'caminhos' && S.path?.length) v = S.path.length
    if (mode === 'fila' && S.k != null) v = S.k
    if ((mode === 'igualdade' || mode === 'quadrados-magicos') && S.v != null) v = S.v
    if (mode === 'mdc' && S.v != null) v = S.v
    if (mode === 'sistemas' && S.x != null) v = S.x
    if (mode === 'equacao' && S.probeX != null) v = S.probeX
    if ((mode === 'angulos' || (D.i === 3 && !D.j)) && S.guess) v = S.guess
    if (mode === 'radicais' && S.k) v = S.k
    if (v !== null && String(v) !== String(ans))
      input.insertAdjacentHTML(
        'afterend',
        '<button type="button" class="fromPanel" onclick="useModel(this)" data-v="' +
          esc(v) +
          '">Usar ' +
          esc(v) +
          '</button>',
      )
    if (D.i === 15) input.placeholder = 'Ex. 1;5 ou 4'
    if (D.i === 16) input.placeholder = 'Grau ou indefinido'
    if (D.i === 11 && !D.j) input.placeholder = 'Fração exata'
    if (mode === 'probabilidade' || mode === 'condicional') input.placeholder = 'Ex. 2/5'
  }
}
function useModel(el) {
  const n = get('num')
  ans = n.value = el.dataset.v
  el.remove()
  save()
  repeatQ()
  mobileCheck()
  get('check').focus({ preventScroll: true })
}
function journalRecord() {
  book.notes[game] ??= {}
  const n = book.notes[game],
    tests = n.tests || [],
    last = tests.at(-1)
  if (
    last &&
    last.id === id &&
    last.ans === ans &&
    last.strategy === n.strategy &&
    JSON.stringify(last.S) === JSON.stringify(S)
  ) {
    if (library.open && get('records'))
      announce('Este teste já está guardado. Mude um valor para comparar.')
    else msg('Este teste já está guardado. Mude um valor para comparar.')
    return false
  }
  delete n.pick
  n.tests = [
    ...tests,
    structuredClone({ id, S, ans, evidence: boardText(), strategy: n.strategy }),
  ].slice(-2)
  save()
  if (library.open && get('records')) {
    get('records').innerHTML = snapshots()
    announce('Teste guardado no diário.')
  }
  return true
}
function announce(text) {
  let node = get('journalStatus')
  if (!node) {
    node = document.createElement('span')
    node.id = 'journalStatus'
    node.className = 'saveStatus'
    node.setAttribute('role', 'status')
    get('records').appendChild(node)
  }
  node.innerText = text
}
function reportV(n) {
  const lines = [
    'Matemática · Realizador · Básico',
    games[game][0],
    'Aplicação prática · ' + bridges[game][0],
  ]
  if (n.strategy != null) lines.push('Estratégia escolhida · ' + strategyNames[n.strategy])
  if (n[0]) lines.push('Previsão\n' + n[0])
  for (const [j, x] of (n.tests || []).entries())
    lines.push(
      [
        'Teste ' + letters[j] + ' · ' + data[x.id].q,
        x.strategy != null ? 'Estratégia · ' + strategyNames[x.strategy] : '',
        x.evidence,
        x.ans ? 'Resposta · ' + x.ans : '',
      ]
        .filter(Boolean)
        .join('\n'),
    )
  if (n[1]) lines.push('O que mudei\n' + n[1])
  if (n.pick != null)
    lines.push('Evidência escolhida · ' + ['Teste A', 'Teste B', 'Os dois testes'][n.pick])
  if (n[2]) lines.push('Minha análise e os apoios que usei\n' + n[2])
  if (n.solved)
    lines.push('Decisão · ' + bridges[game][1] + '\nArgumento selecionado · ' + reasons[game][0])
  if (n.final) lines.push('Minha explicação\n' + n.final)
  return lines
}

const walkR = {
  decimal: [
    'Número formado',
    'No depósito há 7 caixas de 100, 8 pacotes de 10 e 4 peças soltas. Quantas peças são?',
    '7 × 100 + 8 × 10 + 4 = 784',
    'O valor do algarismo depende da posição: o 7 vale 700, o 8 vale 80 e o 4 vale 4.',
  ],
  extremos: [
    'Maior número',
    'Qual é o maior número de três algarismos com 0, 1 e 9, sem repetir?',
    '910 > 901 > 190 > 109',
    'O maior algarismo vai na centena. O maior dos que sobraram vai na dezena.',
  ],
  fila: [
    'Pessoas à frente',
    'Uma senha é a sexta da fila. Quantas vêm antes dela?',
    '6 − 1 = 5',
    'A sexta posição conta a própria senha. Tire essa uma e ficam só as que vêm antes.',
  ],
  igualdade: [
    'Valor que falta',
    'De uma compra de R$ 27, já foram pagos R$ 18. Quanto falta?',
    '27 − 18 = 9',
    'Ainda faltam R$ 9. Confira somando 18 + 9.',
  ],
  'trocas-posicionais': [
    'Soma dos valores',
    'Um pedido tem 176 unidades e outro tem 248. Quantas são ao todo?',
    '6 + 8 = 14 → 7 + 4 + 1 = 12 → 1 + 2 + 1 = 4',
    'Escreva 4 nas unidades, 2 nas dezenas e 4 nas centenas. O total é 424.',
  ],
  'quadrados-magicos': [
    'Preço do terceiro item (R$)',
    'Três itens custaram R$ 32 ao todo. Dois deles custaram R$ 15 e R$ 8. Quanto custou o terceiro?',
    '15 + 8 = 23 → 32 − 23 = 9',
    'O terceiro custou R$ 9. Confira somando 15 + 8 + 9.',
  ],
  operacoes: [
    'Total de peças',
    'Há 4 estantes, com 8 caixas em cada uma. Quantas caixas são?',
    '8 + 8 + 8 + 8 = 4 × 8 = 32',
    'Os grupos têm o mesmo tamanho. Então, em vez de somar, dá para multiplicar.',
  ],
  'multiplicar-decompor': [
    'Resultado da multiplicação',
    'Uma gráfica faz 18 cópias de um documento de 14 páginas. Quantas páginas são?',
    '18 × (10 + 4) = 180 + 72 = 252',
    'Separe 14 em 10 e 4. Faça as duas multiplicações e some.',
  ],
  'divisao-euclidiana': [
    'Caixas cheias',
    'Há 83 peças. Cada pacote fechado leva 9. Quantos pacotes ficam cheios?',
    '83 = 9 × 9 + 2',
    'Cabem 9 pacotes completos. As 2 peças restantes não fecham outro pacote.',
  ],
  divisibilidade: [
    'Resto da divisão',
    'Para servir 26 refeições em mesas de 4, quantos lugares ficam ocupados na mesa incompleta?',
    '26 = 6 × 4 + 2',
    'As 6 mesas cheias ocupam 24 lugares. Na última ficam 2 pessoas.',
  ],
  paridade: [
    'Resto da divisão',
    'Onze luvas iguais serão vendidas aos pares. Quantas ficam sem par?',
    '11 = 5 × 2 + 1',
    'Uma luva fica sem par. O resto da divisão por 2 indica se o número é par ou ímpar.',
  ],
  relogio: [
    'Minutos depois da hora cheia',
    'Uma consulta começa às 8h50 e dura 30 minutos. Quantos minutos depois das 9h ela termina?',
    '60 − 50 = 10 → 30 − 10 = 20',
    'Dez minutos levam até as 9h. Os outros 20 passam das 9h: termina às 9h20.',
  ],
  calendario: [
    'Dia do vencimento',
    'Hoje é segunda-feira. Uma feira acontece daqui a 17 dias. Em que dia da semana ela cai?',
    '17 = 2 × 7 + 3',
    'Duas semanas completas levam a outra segunda. Três dias depois é quinta.',
  ],
  ciclo: [
    'Quarto termo',
    'O estoque começa com 7 itens. Entram 4 por dia, a partir do segundo dia. Quantos há no quarto dia?',
    '7 → 11 → 15 → 19',
    'Do primeiro ao quarto dia são três aumentos de 4.',
  ],
  regua: [
    'Comprimento (cm)',
    'Uma etiqueta vai da marca 2 à marca 10 de uma régua. Quantos centímetros ela tem?',
    '10 − 2 = 8 cm',
    'O que vale é a distância entre as marcas. A etiqueta não começa no zero.',
  ],
  'medidas-unidades': [
    'Comprimento (cm)',
    'Uma peça de tecido tem 8 metros. Quantos centímetros são?',
    '8 × 100 = 800 cm',
    'Cada metro tem 100 centímetros. O comprimento é o mesmo: só muda a unidade.',
  ],
  mdc: [
    'Maior divisor comum',
    'Duas ripas de 24 cm e 40 cm serão cortadas em pedaços iguais, sem sobra. Qual é o maior pedaço possível?',
    '24 = 3 × 8 e 40 = 5 × 8',
    'Os números que dividem os dois são 1, 2, 4 e 8. O maior pedaço mede 8 cm.',
  ],
  fracoes: [
    'Quanto cada pessoa paga (R$)',
    'Um presente de R$ 48 foi dividido igualmente entre 4 pessoas. Quanto cada uma paga?',
    '48 ÷ 4 = 12',
    'Cada pessoa paga R$ 12. Confira: 4 × 12 = 48.',
  ],
  porcentagem: [
    'Valor do desconto (R$)',
    'Um produto de R$ 80 tem 50% de desconto. De quantos reais é o desconto?',
    '80 ÷ 2 = 40',
    '50% é metade. O desconto é de R$ 40.',
  ],
  proporcao: [
    'Quantidade pedida',
    'Cada conjunto usa 3 parafusos e 7 arruelas. Com 12 parafusos, quantas arruelas são?',
    '12 ÷ 3 = 4 → 4 × 7 = 28',
    'Os parafusos foram multiplicados por 4. As arruelas também são.',
  ],
  semelhanca: [
    'Novo comprimento (cm)',
    'Uma imagem de 8 cm de largura é ampliada com fator 2. Quanto ela passa a medir?',
    '8 × 2 = 16 cm',
    'Fator 2 quer dizer que cada medida é multiplicada por 2.',
  ],
  perimetro: [
    'Perímetro (cm)',
    'Uma moldura retangular mede 12 cm por 9 cm. Qual é o comprimento da borda?',
    '12 + 9 + 12 + 9 = 42 cm',
    'Cada medida aparece duas vezes ao dar a volta completa.',
  ],
  area: [
    'Área em unidades quadradas',
    'Um painel tem 4 linhas de 9 placas quadradas. Qual é a área, contada em placas?',
    '4 × 9 = 36',
    'São 36 placas ao todo.',
  ],
  dados: [
    'Total',
    'Uma pesquisa teve 8 respostas pela manhã, 9 à tarde e 2 à noite. Cada pessoa respondeu uma vez. Quantas pessoas responderam?',
    '8 + 9 + 2 = 19',
    'Some os três horários. Ninguém foi contado duas vezes.',
  ],
  conjuntos: [
    'Pessoas no outro grupo',
    'De 20 participantes, 8 foram de carro e todos os outros, de ônibus. Quantos foram de ônibus?',
    '20 − 8 = 12',
    'Ninguém foi dos dois jeitos. Juntos, os grupos somam 20.',
  ],
  contagem: [
    'Combinações possíveis',
    'Há 3 planos e 4 formas de pagar cada um. Quantas escolhas diferentes dá para fazer?',
    '3 × 4 = 12',
    'Cada plano combina com as 4 formas de pagamento.',
  ],
  combinatoria: [
    'Pares sem repetição',
    'Quantas duplas diferentes dá para formar com quatro colegas?',
    '4 × 3 ÷ 2 = 6',
    'Cada pessoa faz par com outras 3, e assim cada dupla é contada duas vezes. Helena com Júlio é a mesma dupla que Júlio com Helena.',
  ],
  'repeticao-combinatoria': [
    'Palavras diferentes',
    'Quantos códigos diferentes se formam com as letras A, A, A e B?',
    'BAAA · ABAA · AABA · AAAB',
    'Mudar o lugar do B cria outro código. Trocar os três A entre si não muda nada. São 4 códigos.',
  ],
  gavetas: [
    'Quantidade mínima',
    '17 encomendas vão para 5 armários. Em pelo menos um armário ficam quantas, no mínimo?',
    '5 × 3 = 15 → 17 − 15 = 2',
    'Com 3 em cada armário cabem 15. Sobram 2, então algum armário fica com 4 ou mais.',
  ],
  probabilidade: [
    'Chance em fração',
    'Uma caixa tem 7 canetas verdes e 8 azuis. Qual é a chance de sair uma verde?',
    '7 + 8 = 15 → 7/15',
    'Em cima vão as canetas verdes. Embaixo vão todas as canetas.',
  ],
  condicional: [
    'Chance em fração',
    'Um dado comum mostrou um número menor que 5. Qual é a chance de ter saído o 2?',
    '1, 2, 3, 4 → 1/4',
    'A informação elimina 5 e 6. Só 1, 2, 3 e 4 continuam possíveis.',
  ],
  logica: [
    'Sua conclusão',
    'Todo cliente cadastrado recebe um código. Júlio está cadastrado. O que se pode concluir?',
    'Cadastrado → recebe código',
    'Júlio recebe um código. A regra não diz se só os cadastrados recebem códigos.',
  ],
  invariante: [
    'Sua conclusão',
    'Uma máquina retira 4 peças por vez de um lote com 19. A quantidade que fica pode ser par?',
    '19 → 15 → 11 → 7 → 3',
    'Não pode. Saem dois pares de cada vez, e a peça que estava sem par continua sem par.',
  ],
  algoritmos: [
    'Valor de saída',
    'Um serviço triplica o número de horas e soma uma taxa de 8. Foram usadas 4 horas. Quanto custa?',
    '3 × 4 + 8 = 20',
    'Primeiro multiplique, depois some a taxa. Ela entra uma vez só.',
  ],
  caminhos: [
    'Total de passos',
    'Um caminho tem 4 quadras para a direita e 3 para cima. Quantas quadras são?',
    '4 + 3 = 7',
    'Mudar a ordem não muda o número de quadras.',
  ],
  coordenadas: [
    'Coordenada horizontal (x)',
    'Em um mapa, o ponto (4, 8) anda 2 unidades para a direita. Onde ele para?',
    '(4 + 2, 8) = (6, 8)',
    'Andar para a direita só muda o primeiro número. O segundo continua 8.',
  ],
  transformacoes: [
    'Giros',
    'Uma placa precisa dar meia volta, em giros de 90°. Quantos giros são?',
    '180° ÷ 90° = 2',
    'Meia volta tem 180°. Cada giro de 90° é um quarto de volta.',
  ],
  funcional: [
    'Valor de f(x)',
    'Uma cópia de um cartaz custa R$ 4. A função f(x) = 4x dá o custo de x cópias. Quanto custam 7?',
    'f(7) = 4 × 7 = 28',
    'Ponha 7 no lugar do x e multiplique.',
  ],
  funcao: [
    'Valor de f(x)',
    'Uma entrega custa f(x) = 3x + 7 reais, com x em quilômetros. Quanto custa a de 4 km?',
    'f(4) = 3 × 4 + 7 = 19',
    'Ponha 4 no lugar do x. Primeiro multiplique, depois some.',
  ],
  equacao: [
    'Valor de x',
    'Quatro pacotes iguais e uma taxa de R$ 6 custaram R$ 42. Quanto custa um pacote?',
    '4x + 6 = 42 → 4x = 36 → x = 9',
    'Um pacote custa R$ 9. Confira: 4 × 9 + 6 = 42.',
  ],
  sistemas: [
    'Valor de x',
    'Dois lotes somam 30 peças. O maior tem 8 a mais que o menor. Quantas tem o maior?',
    'x + y = 30 e x − y = 8 → 2x = 38 → x = 19',
    'O maior tem 19 e o menor tem 11. Confira: 19 + 11 = 30 e 19 − 11 = 8.',
  ],
  potencias: [
    'Resultado da potência',
    'Uma equipe começa com 1 pasta e o total triplica a cada semana. Quantas são depois de 3 semanas?',
    '3³ = 3 × 3 × 3 = 27',
    'O número pequeno, no alto, diz quantas vezes o outro aparece na multiplicação.',
  ],
  radicais: [
    'Raiz quadrada',
    'Um piso quadrado tem 81 placas iguais. Quantas há em cada lado?',
    '√81 = 9, pois 9 × 9 = 81',
    'Procure o número que, multiplicado por ele mesmo, dá 81.',
  ],
  polinomio: [
    'Valor de P(x)',
    'P(x) = x² − 3x + 8. Quanto vale P(2)?',
    '2² = 4 e 3 × 2 = 6 → 4 − 6 + 8 = 6',
    'Ponha 2 no lugar de cada x. Faça primeiro o quadrado e a multiplicação.',
  ],
  recorrencia: [
    'Décimo termo',
    'Um teatro tem 10 cadeiras na primeira fila e ganha 2 a cada fila. Quantas há na sexta?',
    '10 + (6 − 1) × 2 = 20',
    'Da primeira à sexta fila são 5 aumentos de 2.',
  ],
  inducao: [
    'Soma dos ímpares',
    'Quanto dá a soma dos 4 primeiros números ímpares?',
    '1 + 3 + 5 + 7 = 16 = 4 × 4',
    'São 4 números ímpares, e a soma forma um quadrado de lado 4.',
  ],
  angulos: [
    'Terceiro ângulo (°)',
    'Dois ângulos de um triângulo medem 65° e 75°. Quanto mede o terceiro?',
    '65° + 75° = 140° → 180° − 140° = 40°',
    'Os três ângulos de um triângulo somam 180°.',
  ],
  poligonos: [
    'Triângulos formados',
    'Um polígono convexo tem 9 lados. De um canto só saem retas até todos os outros cantos. Quantos triângulos aparecem?',
    '9 − 3 = 6 cortes → 6 + 1 = 7 triângulos',
    'Os dois cantos vizinhos já estão ligados por lados. Sobram 6 cortes, que formam 7 triângulos.',
  ],
  circulo: [
    'Número que multiplica o π',
    'Um círculo tem raio 9. Que número multiplica o π na área?',
    '9 × 9 = 81',
    'A área é 81 × π. Não é preciso calcular o valor do π.',
  ],
  pitagoras: [
    'Comprimento (m)',
    'Uma rampa sobe 12 m e avança 5 m no chão. Quantos metros tem a rampa?',
    '5² + 12² = 169 → √169 = 13 m',
    'A rampa fica na frente do ângulo reto. Ela é o maior lado do triângulo.',
  ],
  trigonometria: [
    'Seno do ângulo',
    'Um cabo mede 13 m e sobe 12 m. Qual é o seno do ângulo entre o cabo e o chão?',
    'seno = 12 ÷ 13 = 12/13',
    'A altura é o lado oposto ao ângulo. Divida a altura pelo comprimento do cabo, que é o maior lado.',
  ],
  cubos: [
    'Total de cubos',
    'Uma pilha tem 4 camadas. Cada camada tem 3 caixas por 5 caixas. Quantas caixas são?',
    '3 × 5 × 4 = 60',
    'Uma camada tem 15 caixas. São 4 camadas.',
  ],
  espacial: [
    'Volume do bloco',
    'Uma caixa mede 7 cm por 4 cm por 3 cm. Qual é o volume dela?',
    '7 × 4 = 28 → 28 × 3 = 84 cm³',
    'A base tem 28 cm². Multiplique pela altura.',
  ],
  analitica3d: [
    'Distância até a origem',
    'Saindo do ponto (0,0,0), qual é a distância em linha reta até o ponto (6,8,24)?',
    '36 + 64 + 576 = 676 → √676 = 26',
    'Some os quadrados das três medidas. Depois tire a raiz quadrada: 26 × 26 = 676.',
  ],
  'oficina-pecas': [
    'Total de cubinhos',
    'Um bloco tem 4 cubinhos de largura, 2 de altura e 2 de fundo. Quantos cubinhos são?',
    '4 × 2 = 8 → 8 × 2 = 16',
    'De frente dá para ver 8 cubinhos. Atrás há outra fileira igual, que só aparece de cima ou de lado.',
  ],
}
const heroArt = `<svg class="blueprint" viewBox="0 0 510 176" aria-hidden="true" fill="none">
<defs>
<linearGradient id="plane" x1=".3" y1="0" x2=".75" y2="1"><stop stop-color="#f5fdff"/><stop offset="1" stop-color="#b0dcff"/></linearGradient>
<radialGradient id="ball" cx=".28" cy=".16" r=".86"><stop stop-color="#fff9b2"/><stop offset=".58" stop-color="#ffc24b"/><stop offset="1" stop-color="#fa8317"/></radialGradient>
<linearGradient id="cone" x1="0" y1=".3" x2="1" y2=".7"><stop stop-color="#70ffef"/><stop offset=".48" stop-color="#33d9da"/><stop offset="1" stop-color="#0e9cc9"/></linearGradient>
<pattern id="mesh" width="54" height="28" patternUnits="userSpaceOnUse"><path d="m0 0 54 28m-54 0 54-28" stroke="#d2eeff" stroke-width=".8" opacity=".28"/></pattern>
<linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".36" stop-color="white"/></linearGradient>
<mask id="floor"><rect y="0" width="510" height="180" fill="url(#fade)"/></mask>
</defs>
<path d="M0 135 280 1 510 90V176H0Z" fill="url(#mesh)" mask="url(#floor)"/>
<g stroke="#d9efff" opacity=".7" stroke-dasharray="4 5"><path d="M35 141 324 -5M135 185 479 14M102 40l299 151M388 4v134l78 39M161 30v125"/></g>
<g fill="#d9f7ff"><circle cx="161" cy="77.5" r="3"/><circle cx="388" cy="59" r="3"/><circle cx="455" cy="26" r="3"/><circle cx="84" cy="116" r="3"/></g>
<path d="M144 122 242 72l111 51-101 51Z" fill="#093991" opacity=".33"/>
<g stroke-linejoin="round" stroke-width="1.1"><path d="m195 57 59-30 59 30-59 30Z" fill="#f5fbff" stroke="#fff"/><path d="M195 57v65l59 30V87Z" fill="url(#plane)" stroke="#e7faff"/><path d="m254 87 59-30v65l-59 30Z" fill="#85bafc" stroke="#c6e7ff"/></g>
<path d="M195 122l59-30V27m0 65 59 30" stroke="#306eda" stroke-dasharray="4 4" opacity=".65"/>
<g stroke="#fff" opacity=".76"><path d="m199 44 56-28 58 29m-123 14v57"/><path d="m185 59h10m-10 57h10M195 41l6 7m109 1 6-7"/></g>
<ellipse cx="361" cy="123" rx="60" ry="19" fill="#043490" opacity=".35"/>
<path d="M333 112 378 23l45 89c12 29-100 29-90 0Z" fill="url(#cone)"/>
<path d="M333 112c10-19 81-19 90 0M378 23v92h46" stroke="#f0ffff" stroke-dasharray="4 3" opacity=".72"/>
<path d="M333 112c-10 29 102 29 90 0" stroke="#49eeeb"/>
<ellipse cx="163" cy="145" rx="49" ry="12" fill="#043490" opacity=".46"/>
<circle cx="178" cy="116" r="33" fill="url(#ball)"/>
<ellipse cx="178" cy="116" rx="33" ry="12" transform="rotate(-20 178 116)" stroke="#fff9d8" stroke-dasharray="3 3" opacity=".83"/>
<g stroke="#effbff" stroke-width="2" stroke-linecap="round"><path d="M105 52h17m-8.5-8.5v17M437 75l11 11m0-11-11 11M304 148h12m-6-6v12"/></g>
</svg>`
const areaArt = [
  '<rect x="5" y="7" width="38" height="34" rx="7" fill="currentColor"/><path d="M24 7v34M5 24h38" opacity=".4"/><path d="M10 16h9m-4.5-4.5v9M29 16h9M11 29l7 7m0-7-7 7m18-5h9m-9 4h9"/>',
  '<g transform="rotate(-42 24 26)"><rect x="3" y="16" width="43" height="18" rx="3" fill="currentColor"/><path d="M10 16v9m6-9v5m6-5v9m6-9v5m6-5v9m6-9v5"/></g><path d="M9 37h32V12Z" fill="currentColor" stroke="currentColor"/><path d="M24 33h12V23Z"/>',
  '<path d="M9 34V21c0-6 7-6 10-3l10 10c4 4 10 2 10-4V10" stroke="currentColor" stroke-dasharray="3 4" stroke-width="3"/><g fill="currentColor"><circle cx="9" cy="36" r="6"/><path d="M29 13a10 10 0 0 1 20 0q0 6-10 17-10-11-10-17Z" transform="translate(-3)"/><circle cx="36" cy="13" r="3.5" fill="white"/></g>',
  '<path d="M6 5v36h37M16 6v34m10-34v34m10-34v34M6 10h35M6 20h35M6 30h35" stroke="currentColor" opacity=".25"/><path d="m6 34 12-13 9 5L41 8" stroke="currentColor" stroke-width="3"/><g fill="currentColor"><circle cx="6" cy="34" r="4"/><circle cx="18" cy="21" r="4"/><circle cx="27" cy="26" r="4"/><circle cx="41" cy="8" r="4"/></g>',
  '<g fill="currentColor"><path d="M4 14 23 4l19 10-19 10Z" opacity=".55"/><path d="M4 14v21l19 10V24Z" opacity=".82"/><path d="M42 14v21L23 45V24Z"/></g>',
].map(
  (x) =>
    '<svg class="artR" viewBox="0 0 48 48" fill="none" stroke="white" stroke-linecap="round" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">' +
    x +
    '</svg>',
)
const purpose = [
  'Ordenar códigos de estoque e localizar posições em uma fila.',
  'Conferir um saldo por dois caminhos antes de fechar as contas.',
  'Estimar quantas unidades serão necessárias para atender a um pedido.',
  'Distribuir unidades em lotes completos e identificar a sobra.',
  'Planejar a duração de tarefas e a repetição de turnos.',
  'Usar a mesma unidade para medir e cortar materiais sem desperdício.',
  'Comparar o preço inicial, o desconto e o valor que será pago.',
  'Passar das medidas no papel às dimensões reais de uma planta.',
  'Calcular separadamente o rodapé e as placas para cobrir um piso.',
  'Ler um levantamento sem contar a mesma pessoa duas vezes.',
  'Distinguir pares, códigos e escolhas em que a ordem importa.',
  'Prever qual é a ocupação mínima inevitável numa distribuição.',
  'Interpretar uma chance quando já há informação sobre o resultado.',
  'Testar se uma regra sempre funciona e reconhecer o que ela permite concluir.',
  'Dar instruções de deslocamento e verificar onde um percurso termina.',
  'Ver como o custo final muda conforme a quantidade de usos.',
  'Recuperar duas quantidades a partir da soma e da diferença.',
  'Estimar o efeito de ampliar uma imagem sobre a quantidade de pixels.',
  'Testar valores de entrada para atingir uma meta de produção.',
  'Projetar o número de lugares em filas de tamanho crescente.',
  'Planejar cortes de uma chapa em triângulos a partir de um vértice.',
  'Medir a área útil entre dois círculos de raios diferentes.',
  'Estimar o alcance horizontal de um cabo de comprimento conhecido.',
  'Comparar o volume de uma caixa com o comprimento de sua diagonal.',
  'Montar um bloco e verificar o que uma vista frontal deixa escondido.',
]
const filter = '',
  pendingOnly = false
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
function filterMap() {
  const search = fold(filter).trim().split(/\s+/)
  let n = 0
  document.querySelectorAll('.stop').forEach((el, i) => {
    const keywords = fold(
      [
        String(i + 1).padStart(2, '0'),
        contextIndex[i],
        games[i][0],
        islands[Math.floor(i / 5)],
        purpose[i],
        ...all(i).map((k) => data[k].t + ' ' + data[k].q),
      ].join(' '),
    )
    el.hidden =
      !(/^\d{1,2}$/.test(filter.trim())
        ? Number(filter) === i + 1
        : search.every((s) => keywords.includes(s))) ||
      (pendingOnly && !isActive(i))
    if (!el.hidden) n++
  })
  document.querySelectorAll('.areaR').forEach((s) => {
    s.hidden = !s.querySelector('.stop:not([hidden])')
  })
  get('nothing').hidden = n !== 0
  document.querySelector('.rAreas').classList.toggle('filtered', !!(filter || pendingOnly))
  get('resetSearch').hidden = !filter
  get('nothing').firstChild.textContent =
    pendingOnly && !games.some((_, i) => isActive(i))
      ? 'Você concluiu todos os jogos. '
      : 'Nenhum jogo encontrado. '
  get('pending').setAttribute('aria-pressed', pendingOnly)
  get('found').textContent = filter || pendingOnly ? n + ' de 25 jogos' : '25 jogos'
}
function menu() {
  closeCalculator()
  send({ type: 'stopNarration' })
  library.close()
  get('play').hidden = true
  const home = get('trail')
  home.hidden = false
  const finals = games.filter((_, i) => book.notes[i]?.solved).length,
    total = games.reduce((s, _, g) => s + totalDone(g), 0),
    recent = book.recent?.[0]
  const next = recent != null && isActive(recent) ? recent : games.findIndex((_, j) => isActive(j))
  const focus = next < 0 ? (recent ?? 24) : next,
    start =
      next < 0
        ? 'Rever'
        : book.retests[focus]
          ? 'Retomar revisão'
          : totalDone(focus) === 3
            ? 'Desafio final'
            : book.last[focus]
              ? 'Continuar'
              : 'Começar'
  if (location.hash)
    try {
      history.replaceState(null, '', location.pathname + location.search)
    } catch {}
  home.innerHTML = `<div class="rWrap">
 <div class="rHead"><div class="eyebrow"><div class="bookR">${ui['book-open']}</div>Matemática <i>${ui['chevron-right']}</i> Realizador <i>${ui['chevron-right']}</i> <b>Básico</b></div>
 <div class="tallyR"><div class="rProgress"><div>Rodadas <strong class="score">${total} / 75</strong></div><progress max="75" value="${total}" aria-label="Rodadas concluídas"></progress></div><div class="rProgress"><div>Desafios finais<strong class="score">${finals} / 25</strong></div><progress aria-label="Desafios concluídos" max="25" value="${finals}"></progress></div></div></div>
 <div class="feature">${heroArt}<div class="nextR"><div class="kicker"><b>Jogo ${String(focus + 1).padStart(2, '0')}</b> ${islands[Math.floor(focus / 5)]}</div>
 <div class="nextTitle">${games[focus][0]}</div><div class="purposeR">${purpose[focus]}</div>
 <button id="goMap" onclick="resumeGame(${focus})">${start} ${ui['arrow-right']}</button></div></div>
 <div class="toolsR"><div class="titleR"><h1>Mapa de atividades</h1><span id="found" aria-live="polite"></span></div>
 <div class="findR">${ui.search}<input id="searchR" type="search" value="${esc(filter)}" oninput="filter=this.value;filterMap()" placeholder="Buscar assunto ou aplicação" aria-label="Buscar por assunto ou aplicação"><button id="resetSearch" aria-label="Limpar busca" onclick="filter=get('searchR').value='';filterMap()">${ui.x}</button></div>
 <button id="pending" onclick="pendingOnly=!pendingOnly;filterMap()">${ui['circle-check']}Pendentes</button><button onclick="mapHelp()">${ui.compass}Como usar</button></div>
 <div class="rAreas">${islands
   .map(
     (name, k) =>
       `<div class="areaR a${k}"><div class="areaName">${areaArt[k]}<h2>${name}</h2></div><div class="areaGroup">${range(
         5,
       )
         .map((j) => {
           const g = k * 5 + j,
             res = totalDone(g),
             done = !isActive(g),
             status = goalText(g) || 'Não iniciado'
           const started = book.last[g] || res > 0,
             num = String(g + 1).padStart(2, '0')
           return `<button title="${purpose[g]}" aria-label="${g + 1}. ${games[g][0]}. ${status}. ${purpose[g]}" class="stop" ${g === next ? 'aria-current="step"' : ''} onclick="resumeGame(${g})"><span class="numR${done ? ' completeR' : ''}">${done ? ui.check : num}</span><span class="topicR"><strong>${games[g][0]}</strong>${
             book.retests[g]
               ? '<em>Em revisão</em>'
               : res === 3 && !done
                 ? '<em>Desafio final</em>'
                 : started && !done
                   ? '<span class="trackR">' +
                     rounds(g)
                       .map(
                         (a) =>
                           '<i><u style="width:' +
                           (100 * a.filter(complete).length) / a.length +
                           '%"></u></i>',
                       )
                       .join('') +
                     '</span>'
                   : ''
           }</span>${g === next ? ui.play : ui['chevron-right']}</button>`
         })
         .join('')}</div></div>`,
   )
   .join('')}</div>
 <div id="nothing" hidden>Nenhum jogo encontrado. <button onclick="filter='';pendingOnly=false;menu()">Ver todos</button></div>
 <div class="rFoot">${ui['circle-check']}<div id="storageStatus">Diário e rascunhos neste navegador</div><span></span><button class="voiceR" onclick="guideGame()">${ui['volume-2']}Ouvir</button></div></div>`
  if (!stored) storageUnavailable()
  filterMap()
  home.scrollTop = mapY
  if (game >= 0) home.querySelectorAll('.stop')[game]?.focus({ preventScroll: true })
}
function mapHelp() {
  openBox(
    '<h2>Como usar o mapa</h2><p>Escolha um assunto ou procure uma aplicação, como “desconto”, “estoque” ou “piso”. Você pode começar por qualquer jogo.</p><p>Ao iniciar um jogo, três barras abaixo do título mostram o progresso das rodadas. Ao concluir uma etapa, use <b>Continuar</b> para chegar à próxima. Você pode interromper e voltar quando quiser.</p><p>Use a calculadora e as dicas quando quiser. Em cada etapa, abra um exemplo resolvido com outros números para conhecer o método. Guarde dois testes no diário para comparar estratégias. As explicações podem ser escritas ou orais. Não há gravação de voz.</p><p>No desafio final, escolha uma conclusão e o argumento que a sustenta.</p><button onclick="library.close()">Voltar ao mapa</button>',
  )
}
function practical() {
  const [a, b] = numbers(),
    t = D.t,
    n = S.n ?? 0
  if (t === 'operacoes') {
    const count = S.cnt ?? 1
    return panel(
      'Organize as peças em caixas',
      '<div class="boxgroups">' +
        join(
          a,
          (k) =>
            '<div class="' +
            (k < count ? 'active' : '') +
            '">' +
            join(b, () => '<i></i>') +
            '</div>',
        ) +
        '</div>' +
        noteV(count + ' × ' + b + ' = ' + count * b + ' peças'),
      step('cnt', 'Caixas', count, 1, a),
    )
  }
  if (t === 'multiplicar-decompor') {
    // Abre em 5: quem corta no 10 é a pessoa.
    const split = S.m ?? 5
    return panel(
      'Divida a multiplicação em duas partes',
      '<div class="splitR"><b style="flex:' +
        split +
        '">' +
        split +
        '</b><b style="flex:' +
        (b - split) +
        '">' +
        (b - split) +
        '</b></div><div class="productsR"><span>' +
        a +
        ' × ' +
        split +
        ' = <b>' +
        a * split +
        '</b></span><span>' +
        a +
        ' × ' +
        (b - split) +
        ' = <b>' +
        a * (b - split) +
        '</b></span></div>' +
        noteV('Some os dois produtos para obter o total.'),
      step('m', 'Primeira parte', split, 1, b - 1),
    )
  }
  if (t === 'potencias') {
    const k = S.k ?? 1
    return panel(
      'Observe como o valor dobra',
      cols(
        range(k).map((h) => 2 ** (h + 1)),
        range(k).map((h) => '2' + '¹²³⁴⁵⁶⁷⁸'[h]),
        k - 1,
      ) + noteV(Array(k).fill('2').join(' × ') + ' = ' + 2 ** k),
      step('k', 'Expoente', k, 1, 8),
    )
  }
  if (t === 'inducao') {
    const k = S.k ?? 1
    return panel(
      'Acrescente uma borda de cada vez',
      matrix(
        k,
        k * k,
        (h) => '<i class="sqV ' + (h % k === k - 1 || h >= k * (k - 1) ? 'hot' : '') + '"></i>',
        25,
      ) +
        noteV(
          range(k)
            .map((x) => 2 * x + 1)
            .join(' + ') +
            ' = ' +
            k * k,
        ) +
        noteV('Quadrado de lado ' + k + ' · ' + k + '²'),
      step('k', 'Lado', k, 1, Math.max(8, a)),
    )
  }
  if (t === 'relogio') {
    const pointAt = (a, d) => [200 + Math.sin(a) * d, 96 - Math.cos(a) * d]
    const dial = svg(
      join(60, (j) =>
        line(
          ...pointAt((j * Math.PI) / 30, 75),
          ...pointAt((j * Math.PI) / 30, j % 5 ? 79 : 85),
          j % 5 ? '#bdcada' : blue,
          2,
        ),
      ) +
        join(12, (j) => txt(...pointAt((j * Math.PI) / 6, 58).map((z, k) => z + 5 * k), j || 12)) +
        line(200, 96, ...pointAt(((a + (b + n) / 60) * Math.PI) / 6, 37), blue, 6) +
        line(200, 96, ...pointAt(((b + n) * Math.PI) / 30, 69), teal, 4) +
        point(200, 96),
    )
    return panel(
      'Começa às ' + a + 'h' + b + ' · avance os minutos',
      dial +
        noteV(
          'O relógio marca ' +
            (a + Math.floor((b + n) / 60)) +
            'h' +
            String((b + n) % 60).padStart(2, '0'),
        ),
      step('n', 'Minutos', n, 0, 60, 5),
    )
  }
  if (t === 'regua') {
    const u = S.u ?? 0,
      v = S.v ?? b
    return panel(
      'Régua em centímetros · alinhe as duas pontas',
      svg(
        box(20, 97, 360, 52, '#eaf1fd') +
          join(
            16,
            (j) => line(20 + 24 * j, 97, 20 + 24 * j, 115, blue, 1.6) + txt(20 + 24 * j, 138, j),
          ) +
          box(20 + 24 * a, 45, 24 * (b - a), 24, teal) +
          txt(20 + 12 * (a + b), 33, 'Fita') +
          line(20 + u * 24, 73, 20 + u * 24, 99, pink) +
          line(20 + v * 24, 73, 20 + v * 24, 99, pink) +
          line(20 + u * 24, 85, 20 + v * 24, 85, pink),
      ) + noteV('Intervalo marcado · ' + (v - u) + ' cm'),
      row(step('u', 'Início', u, 0, v - 1), step('v', 'Fim', v, u + 1, 15)),
    )
  }
  if (t === 'porcentagem') {
    const chosen = S.parts || []
    return panel(
      'Divida o total em quatro partes iguais',
      big('Total · ' + b) +
        '<div class="shares">' +
        join(4, (k) => btn('25%', "mark('parts'," + k + ')', chosen.includes(k))) +
        '</div>' +
        noteV('Seleção · ' + chosen.length * 25 + '% do total') +
        noteV(
          chosen.length
            ? b + ' ÷ 4 × ' + chosen.length + ' = ' + (b * chosen.length) / 4
            : 'Selecione uma ou mais partes.',
        ),
    )
  }
  if (t === 'perimetro') {
    const x = 200 - (65 * a) / Math.max(a, b),
      y = 95 - (65 * b) / Math.max(a, b),
      w = 400 - 2 * x,
      h = 190 - 2 * y
    const H = [
      [x, y, x + w, y],
      [x + w, y, x + w, y + h],
      [x + w, y + h, x, y + h],
      [x, y + h, x, y],
    ]
    return panel(
      'Percorra a borda em sentido horário',
      svg(
        box(x, y, w, h, '#edf4fd') +
          H.map((v, k) => line(...v, n > k ? teal : '#aec5e6', 5)).join('') +
          point(x, y, 5, pink) +
          txt(200, y - 10, a + ' cm') +
          txt(x + w + 33, 100, b + ' cm'),
      ) + noteV(n ? [a, b, a, b].slice(0, n).join(' + ') + ' cm' : 'Comece no ponto destacado.'),
      step('n', 'Lados marcados', n, 0, 4),
    )
  }
  if (t === 'paridade') {
    return panel(
      'Forme grupos de dois',
      '<div class="pairR">' +
        join(n, () => '<b>● ●</b>') +
        join(a - 2 * n, () => '<i>●</i>') +
        '</div>' +
        noteV('Ainda sem par · ' + (a - 2 * n)),
      step('n', 'Pares', n, 0, Math.floor(a / 2)),
    )
  }
  if (t === 'transformacoes') {
    return panel(
      'Gire a seta em sentido horário',
      svg(
        join(4, (k) =>
          point(
            200 + 78 * Math.sin((k * Math.PI) / 2),
            95 - 78 * Math.cos((k * Math.PI) / 2),
            5,
            '#b6c9e1',
          ),
        ) +
          '<g transform="rotate(' +
          90 * n +
          ' 200 95)">' +
          line(200, 132, 200, 40, blue, 8) +
          line(176, 65, 200, 40, blue, 8) +
          line(200, 40, 224, 65, blue, 8) +
          '</g>',
      ) + noteV('Já girou ' + 90 * n + '°'),
      step('n', 'Quartos de volta', n, 0, 8),
    )
  }
  if (t === 'poligonos') {
    const xy = (k) => [
      200 + 80 * Math.sin((2 * Math.PI * k) / a),
      94 - 80 * Math.cos((2 * Math.PI * k) / a),
    ]
    return panel(
      'Trace diagonais a partir do ponto destacado',
      svg(
        poly(
          range(a)
            .map((k) => xy(k).join(','))
            .join(' '),
          blue,
        ) +
          join(n, (k) => line(...xy(0), ...xy(k + 2), teal)) +
          point(...xy(0), 6, pink),
      ) +
        noteV(
          n === a - 3
            ? 'Todas as diagonais desse vértice foram traçadas.'
            : 'Quantas regiões você vê agora?',
        ),
      step('n', 'Diagonais', n, 0, a - 3),
    )
  }
}
function closeCalculator() {
  get('calcR')?.remove()
}
function calculator() {
  if (get('calcR')) return closeCalculator()
  const el = document.createElement('dialog')
  el.id = 'calcR'
  el.setAttribute('aria-label', 'Calculadora')
  let v = '0',
    left = null,
    op = '',
    fresh = true,
    trace = ''
  const ops = ['+', '−', '×', '÷']
  el.innerHTML =
    '<div class="calcTop"><b>Calculadora</b><button aria-label="Fechar">' +
    ui.x +
    '</button></div><div class="readCalc"><span></span><output aria-live="polite">0</output></div><div class="keysCalc">' +
    [
      'C',
      '±',
      '%',
      '÷',
      '7',
      '8',
      '9',
      '×',
      '4',
      '5',
      '6',
      '−',
      '1',
      '2',
      '3',
      '+',
      '0',
      ',',
      '⌫',
      '=',
    ]
      .map(
        (k) =>
          '<button type="button" class="' +
          (k === '=' ? 'eq' : ops.includes(k) ? 'op' : '') +
          '">' +
          k +
          '</button>',
      )
      .join('') +
    '</div>' +
    (get('num') && !win && !library.open ? '<button id="insertCalc">Usar na resposta</button>' : '')
  document.body.append(el)
  const display = () => {
    el.querySelector('output').textContent = v.replace('.', ',')
    el.querySelector('.readCalc span').textContent = trace.replaceAll('.', ',')
    if (get('insertCalc')) get('insertCalc').disabled = !Number.isFinite(+v) || !!op
  }
  function press(k) {
    if (k === 'C' || !Number.isFinite(+v)) {
      left = null
      op = trace = ''
      v = '0'
      fresh = true
      if (k === 'C') return display()
    }
    if (/^[0-9]$/.test(k) || k === ',') {
      if (fresh) {
        v = '0'
        fresh = false
        if (!op) trace = ''
      }
      if (k === ',') {
        if (!v.includes('.')) v += '.'
      } else if (v.length < 13) v = v === '0' ? k : v + k
    } else if (k === '±') v = String(-Number(v))
    else if (k === '%') {
      v = String((Number(v) * (op === '+' || op === '−' ? left : 1)) / 100)
      fresh = false
    } else if (k === '⌫') {
      v = v.slice(0, -1)
      if (!v || v === '-') v = '0'
      fresh = false
    } else if (ops.includes(k) || k === '=') {
      if (op && (!fresh || k === '=')) {
        const n = Number(v),
          val = op === '+' ? left + n : op === '−' ? left - n : op === '×' ? left * n : left / n
        trace = left + ' ' + op + ' ' + v + ' ='
        v = Number.isFinite(val) ? String(+val.toPrecision(12)) : 'Divisão inválida'
      }
      op = k === '=' || !Number.isFinite(+v) ? '' : k
      left = Number(v)
      fresh = true
      if (op) trace = v + ' ' + op
    }
    display()
  }
  el.querySelector('.calcTop button').onclick = () => el.close()
  el.querySelector('.keysCalc').onclick = (e) => {
    if (e.target.tagName === 'BUTTON') press(e.target.textContent)
  }
  el.onkeydown = (e) => {
    if (e.key === 'Escape') return
    const key =
      { '/': '÷', '*': '×', '-': '−', '.': ',', Enter: '=', Backspace: '⌫', Delete: 'C' }[e.key] ||
      e.key
    if (
      /^[0-9+×÷=−%,⌫C]$/.test(key) &&
      !(e.key === 'Enter' && e.target.matches('#insertCalc,.calcTop button'))
    ) {
      e.preventDefault()
      press(key)
    }
  }
  if (get('insertCalc'))
    get('insertCalc').onclick = () => {
      get('num').value = v.replace('.', ',')
      get('num').dispatchEvent(new Event('input'))
      el.close()
      get('num').focus()
    }
  el.onclose = () => el.remove()
  el.showModal()
  el.tabIndex = -1
  el.focus()
}
function pendingGame() {
  for (let i = 1; i < games.length; i++) {
    const g = (game + i) % games.length
    if (isActive(g)) return g
  }
  return -1
}
function nextGame() {
  const g = pendingGame()
  library.close()
  if (g < 0) menu()
  else resumeGame(g)
}
function workedData() {
  if (D.t === 'oficina-pecas' && D.j === 1)
    return [
      'Virar uma peça',
      'Uma peça em L tem dois cubinhos embaixo e um em cima. Como deixar dois em cima e um embaixo?',
      'Tombe duas vezes para o mesmo lado',
      'Duas tombadas dão meia volta: o que estava embaixo vai para cima. Confira o tracejado antes de encaixar.',
    ]
  if (D.t === 'oficina-pecas' && D.j === 2)
    return [
      'O que cada vista mostra',
      'Um bloco tem 4 cubinhos de largura, 3 de altura e 2 de profundidade. O que se vê de frente e de cima?',
      'De frente: 4 × 3 • De cima: 4 × 2',
      'A largura aparece nas duas vistas. A altura só aparece de frente, e a profundidade só aparece de cima.',
    ]
  return D.n?.x ? [D.n.r, ...D.n.x] : walkR[D.t]
}
function worked() {
  book.aid ??= {}
  book.aid[id] = true
  save()
  const [name, q, math, ex] = workedData()
  openBox(`<div class="workedR"><div class="labelR">${ui['book-open']} Exemplo resolvido</div><h2>${name}</h2><p><strong>1. Leia.</strong> ${q}</p><p><strong>2. Resolva.</strong></p><div class="calcExample">${math}</div><p><strong>3. Entenda.</strong> ${ex}</p>
 <div class="taskR"><strong>Agora, na sua atividade</strong><p>${esc(D.q)}</p>${firstHint() || D.hint}</div><div class="flex"><button class="voiceR" onclick="say(this.closest('.workedR').innerText.split('Ouvir exemplo')[0])">${ui['volume-2']} Ouvir exemplo</button><button class="primary" onclick="library.close()">Voltar à atividade</button></div></div>`)
}
function modelValue() {
  if (D.n?.p) return valorDoQuadro()
  const [a, b, c] = numbers()
  if (!S.touched) return null
  switch (D.t) {
    case 'operacoes':
      return a * S.cnt
    case 'coordenadas':
      return Math.trunc(a) + S.k
    case 'regua':
      return (S.v ?? b) - (S.u ?? 0)
    case 'area':
      return (S.rows || []).length * b
    case 'conjuntos':
      return a - (S.pa || []).length
    case 'divisao-euclidiana':
      return S.probeX
    case 'paridade':
      return a - 2 * S.n
    case 'porcentagem':
      return ((S.parts || []).length * b) / 4
    case 'medidas-unidades':
      return (S.pa || []).length * 100
    case 'fracoes':
      return ((S.pa || []).length * a) / 6
    case 'gavetas':
      return S.bins?.reduce((a, b) => Math.max(a, b), 0)
    case 'ciclo':
    case 'recorrencia':
      return a + 3 * S.pos
    case 'poligonos':
      return S.n + 1
    case 'perimetro':
      return [a, b, a, b].slice(0, S.n).reduce((x, y) => x + y, 0)
    case 'potencias':
      return 2 ** S.k
    case 'inducao':
      return S.k * S.k
    case 'espacial':
    case 'cubos':
      return a * b * S.h
    case 'proporcao':
      return b * S.k
    case 'transformacoes':
      return S.n
    default:
      return null
  }
}
function addSupports() {
  const side = get('question').parentElement
  if (!win && !review) {
    const label = D.n?.r ?? walkR[D.t][0]
    const n = get('num')
    if (n && !openQ()) {
      get('instruction').textContent = label
      n.setAttribute('aria-label', label)
      const fraction = D.n
        ? !!D.n.fr
        : ['trigonometria', 'condicional', 'probabilidade'].includes(D.t)
      n.inputMode = fraction ? 'text' : 'decimal'
      n.placeholder =
        !D.n?.p && (D.t === 'probabilidade' || D.t === 'condicional')
          ? 'Fração, ex. 1/2'
          : fraction
            ? 'Fração ou decimal'
            : 'Sua resposta'
      const val = modelValue()
      if (
        Number.isFinite(val) &&
        Number.isInteger(val) &&
        String(val) !== String(ans) &&
        !side.querySelector('.fromPanel')
      )
        n.insertAdjacentHTML(
          'afterend',
          '<button type="button" class="fromPanel" onclick="useModel(this)" data-v="' +
            val +
            '">Usar ' +
            val +
            '</button>',
        )
      n.addEventListener('input', mobileCheck)
    }
  }
  // “Ver exemplo” fica no pé, ao lado da Dica, até a etapa terminar.
  const exemplo = get('exampleButton')
  exemplo.hidden = win || review
  exemplo.onclick = worked
  const icon = get('tray').querySelector('.purple')
  if (icon)
    icon.innerHTML =
      ui['notebook-pen'] +
      ((book.notes[game]?.tests || []).length === 2 ? 'Comparar A e B' : 'Diário de testes')
}
function guideGame() {
  let g = 0,
    txt = ''
  for (let i = 0; i < games.length; i++) if (isActive(i)) g++
  txt =
    g === 0
      ? 'Você concluiu todos os jogos.'
      : g === 1
        ? 'Falta um jogo.'
        : 'Faltam ' + g + ' jogos.'
  say(
    'Matemática, Realizador, básico. ' +
      txt +
      ' ' +
      get('goMap').innerText +
      ' ' +
      document.querySelector('.nextTitle').innerText +
      '. ' +
      document.querySelector('.purposeR').innerText +
      '. ' +
      [...document.querySelectorAll('.stop:not([hidden])')]
        .map((x) => x.innerText.replaceAll('\n', ' '))
        .join('. '),
  )
}
function gameOf(k) {
  return games.findIndex((x, g) => all(g).includes(k))
}
function goalText(g) {
  if (!isActive(g)) return 'Concluído'
  if (book.retests[g]) return 'Revisão'
  if (totalDone(g) === 3) return 'Desafio final'
  if (!book.last[g]) return ''
  const r = rounds(g).findIndex((list) => !list.every(complete))
  return 'Rodada ' + (r + 1) + ' de 3'
}
const contextIndex = [
  'estoque senha fila centena dezenas',
  'dinheiro pagamento compras contas saldo',
  'compras impressão caixas multiplicação',
  'quociente divisão lotes',
  'relógio tempo horário dias semanas plantão',
  'medidas metros centímetros fita cabos',
  'compras preço dinheiro porcentagem desconto',
  'projeto planta desenho escala proporção',
  'obra casa reforma piso área perímetro',
  'pesquisa gráfico inscritos tabela frequência',
  'equipe senhas códigos pares',
  'capacidade organização armários',
  'sorteio chance probabilidade dado',
  'lógica convite condições',
  'mapa viagem percurso trajeto',
  'dinheiro preço taxa entrega função',
  'ingressos preço equação sistema',
  'raiz quadrada potência ampliação',
  'polinômio fórmula função',
  'progressão aritmética sequência filas',
  'chapa ângulo polígono corte',
  'praça raio círculo área',
  'rampa cabo pitágoras seno',
  'caixas volume espaço distância',
  'montagem encaixe blocos peças',
]
function demonstration() {
  if (D.n?.p) return quadroResolvido()
  if (D.n?.f) return D.n.f(ans)
  const [a, b, c] = numbers(),
    v = number(ans),
    t = D.t
  switch (t) {
    case 'decimal':
      return { used: [1, 2, 0] }
    case 'extremos':
      return { used: [2, 1, 0] }
    case 'fila':
      return { k: v }
    case 'igualdade':
    case 'quadrados-magicos':
    case 'mdc':
      return { v }
    case 'trocas-posicionais': {
      const colDone = []
      let carry = 0
      for (let k = 3; k >= 0; k--) {
        const sum = +String(a)[k] + +String(b)[k] + carry
        carry = Math.floor(sum / 10)
        colDone.push({ digit: sum % 10, carry })
      }
      return { colDone }
    }
    case 'operacoes':
      return { cnt: a }
    case 'multiplicar-decompor':
      return { m: 10 }
    case 'divisao-euclidiana':
    case 'equacao':
      return { probeX: v }
    case 'divisibilidade':
      return { n: Math.floor(a / b) }
    case 'paridade':
      return { n: Math.floor(a / 2) }
    case 'relogio':
      return { n: c }
    case 'calendario':
      return { w: Math.floor(a / 7), dia: a % 7 }
    case 'ciclo':
      return { pos: 3 }
    case 'recorrencia':
      return { pos: 9 }
    case 'regua':
      return { u: a, v: b }
    case 'medidas-unidades':
      return { pa: range(a) }
    case 'fracoes':
      return { pa: [0] }
    case 'porcentagem':
      return { parts: [0] }
    case 'proporcao':
      return { k: c / a }
    case 'semelhanca':
      return { scale: 3 }
    case 'perimetro':
      return { n: 4 }
    case 'area':
      return { rows: range(a) }
    case 'dados':
      return { vw: 1 }
    case 'conjuntos':
      return { pa: range(b) }
    case 'contagem':
      return { marks: range(a * b) }
    case 'combinatoria':
      return { marks: range(a * a).filter((k) => Math.floor(k / a) < k % a) }
    case 'repeticao-combinatoria':
      return { words: ['AAB', 'ABA', 'BAA'] }
    case 'gavetas':
      return { bins: range(b).map((k) => Math.floor(a / b) + (k < a % b ? 1 : 0)) }
    case 'condicional':
      return { even: true }
    case 'probabilidade':
      return {}
    case 'algoritmos':
    case 'funcional':
      return { v: b }
    case 'funcao':
    case 'polinomio':
      return { v: c }
    case 'sistemas':
      return { x: v, y: a - v }
    case 'caminhos':
      return { path: 'R'.repeat(a) + 'U'.repeat(b) }
    case 'coordenadas':
      return { k: 3 }
    case 'transformacoes':
      return { n: 4 }
    case 'potencias':
      return { k: b }
    case 'inducao':
      return { k: a }
    case 'radicais':
      return { k: v }
    case 'angulos':
      return { guess: v }
    case 'poligonos':
      return { n: a - 3 }
    case 'circulo':
      return { r: a }
    case 'pitagoras':
      return { k: 1 }
    case 'trigonometria':
      return { k: 2 }
    case 'cubos':
    case 'espacial':
      return { h: c }
    case 'analitica3d':
      return { k: 1 }
    case 'oficina-pecas':
      return D.j === 0 ? {} : null
    default:
      return null
  }
}
let showDraft = false
function solutionPanel() {
  const alt = win && !showDraft && !openQ() && D.kind !== 'pieces' ? demonstration() : null
  const b = get('board')
  b.classList.toggle('solvedR', !!alt)
  if (!alt) return desk()
  const saved = S
  if (D.t === 'oficina-pecas') {
    return panel(
      'Uma forma de resolver',
      '<div class="pieceTotals">' +
        pieces
          .map(
            (p, i) =>
              '<div>' +
              blocks(
                3,
                2,
                2,
                range(12).map((k) =>
                  p.celulas.some(([x, y, z]) => x + 3 * y + 6 * z === k) ? i + 1 : 0,
                ),
              ) +
              '<b>P' +
              (i + 1) +
              ' · ' +
              p.celulas.length +
              '</b></div>',
          )
          .join('') +
        '</div>' +
        noteV('3 + 4 + 5 = 12 cubos'),
    )
  }
  try {
    S = alt
    const art = desk()
    const box = document.createElement('div')
    box.innerHTML = art
    const cap = box.querySelector('.cap')
    if (cap) cap.textContent = 'Uma forma de resolver'
    const viz = box.querySelector('.viz')
    if (!viz) return art
    if (D.n?.p) return viz.outerHTML
    if (D.t === 'condicional' || D.t === 'probabilidade') {
      viz.querySelectorAll('.trialV,.meterText').forEach((el) => {
        el.remove()
      })
      const [a, b] = numbers()
      viz.insertAdjacentHTML(
        'beforeend',
        noteV(
          D.t === 'condicional'
            ? 'O 6 é um dos três pares: 2, 4 e 6.'
            : a + ' cupons com prêmio em ' + (a + b) + ' cupons ao todo.',
        ),
      )
    }
    if (D.t === 'semelhanca')
      viz.querySelectorAll('text').forEach((el) => {
        if (el.textContent.includes('?')) el.textContent = 'A′ = ' + number(ans)
      })
    const [a, b, c] = numbers()
    const notes = {
      divisibilidade: a + ' = ' + Math.floor(a / b) + ' × ' + b + ' + ' + number(ans),
      radicais: number(ans) + ' × ' + number(ans) + ' = ' + a,
      area: a + ' × ' + b + ' = ' + number(ans) + ' unidades quadradas',
      espacial: a + ' × ' + b + ' × ' + c + ' = ' + number(ans) + ' unidades cúbicas',
      cubos: a + ' × ' + b + ' × ' + c + ' = ' + number(ans) + ' cubos',
      caminhos: a + ' + ' + b + ' = ' + number(ans) + ' passos',
      analitica3d: 'D² = 2² + 3² + 6² = 49 → D = 7',
      circulo: 'Área = π × ' + a + ' × ' + a + ' = ' + number(ans) + 'π',
      trigonometria: 'sen θ = ' + a + ' / ' + Math.hypot(a, b) + ' = ' + fmt(number(ans)),
      pitagoras: 'c = √' + (a * a + b * b) + ' = ' + number(ans) + ' m',
      poligonos: a + ' − 2 = ' + number(ans) + ' triângulos',
    }
    if (notes[D.t]) viz.insertAdjacentHTML('beforeend', noteV(notes[D.t]))
    if (D.t === 'angulos')
      for (const text of viz.querySelectorAll('text'))
        if (text.textContent.includes('?')) text.textContent = number(ans) + '°'
    const remove = ['.digitPad']
    for (const el of remove)
      viz.querySelectorAll(el).forEach((k) => {
        k.remove()
      })
    return viz.outerHTML
  } finally {
    S = saved
  }
}
function seeDraft() {
  showDraft = !showDraft
  draw()
  stage.scrollTop = 0
  get('viewTest')?.focus({ preventScroll: true })
}
function solutionLink() {
  const b = get('board')
  if (win && (D.kind === 'numeric' || D.kind === 'choice') && demonstration()) {
    get('tray').insertAdjacentHTML(
      'afterbegin',
      '<button id="viewTest" onclick="seeDraft()">' +
        (showDraft ? 'Ver resolução' : 'Ver meu painel') +
        '</button>',
    )
    if (showDraft) b.querySelector('.cap').textContent = 'Meu painel antes de conferir'
  }
}

window.addEventListener('message', (event) => {
  if (event.source !== parent || port || !event.ports[0]) return
  port = event.ports[0]
  const { progress, completed } = event.data
  stored = event.data.stored === true
  narracao = event.data.narracao === true
  document.body.classList.toggle('noVoice', !narracao)
  get('audio').hidden = get('readagain').hidden = !narracao
  get('zappy').parentElement.remove()
  const calc = get('adultButton')
  calc.onclick = calculator
  calc.title = 'Calculadora'
  calc.setAttribute('aria-label', calc.title)
  calc.innerHTML = ui.calculator + '<span>Calculadora</span>'
  if (stored && progress?.done && progress.draft && progress.notes && progress.last) book = progress
  book.retests ??= {}
  for (const k of completed) book.done[k] = true
  port.onmessage = ({ data }) =>
    data.type === 'storageUnavailable' ? storageUnavailable() : result(data)
  menu()
  // O "Treinar: jogo NN" da correção do simulado do Realizador abre direto no jogo.
  const pedido = event.data.jogo
  if (Number.isInteger(pedido) && pedido >= 1 && pedido <= games.length) resumeGame(pedido - 1)
})
