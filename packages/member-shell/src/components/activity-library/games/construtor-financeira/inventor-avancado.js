const M = (x) =>
    (Math.abs(x) < 0.005 ? 0 : x)
      .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      .replace(/,00$/, '')
      .replace(/\u00a0/g, ' '),
  num = (x) => (Math.abs(x) < 0.005 ? 0 : x).toLocaleString('pt-BR', { maximumFractionDigits: 2 }),
  pct = (x) => num(x) + '%',
  mil = (x) => (x ? M(x) + ' mil' : M(0))
const diff = (x) =>
  Math.abs(x) < 0.001 ? 'Valor exato' : (x < 0 ? 'Faltam ' : 'Sobram ') + M(Math.abs(x))
const interest = (p, i, x) => [p * (1 + i * x), p * (1 + i) ** x]
// Imposto de renda da renda fixa, só sobre o ganho: 22,5% até 180 dias e 20% de 181 a 360. Seis meses de
// calendário já têm de 181 a 184 dias. O jogo 44 vai até o mês 10.
const incomeTax = (month) => (month < 6 ? 0.225 : 0.2)
const months = (k) => k + (k === 1 ? ' mês' : ' meses')
// Os números de cada simulador na 1ª e na 2ª rodada. São os mesmos do enunciado e do gabarito.
const CASOS = {
  40: [{ usado: 620 }, { usado: 800 }],
  42: [
    { p: 2000, i: 0.02 },
    { p: 3000, i: 0.01 },
  ],
  43: [
    { p: 1000, a: 10, b: -5 },
    { p: 2000, a: 7, b: -3 },
  ],
  45: [
    { a: 12, b: 13, meta: 3500 },
    { a: 14, b: 15, meta: 4000 },
  ],
}
function read(n, r, [x, y]) {
  switch (n) {
    case 1: {
      // A 1ª rodada compara dólares e euros. A 2ª monta notas.
      if (!r)
        return [
          'Dólares · ' + M(5 * x) + '   /   Euros · ' + M(6 * y),
          x + ' × R$ 5   •   ' + y + ' × R$ 6',
          5 * x,
          6 * y,
        ]
      const budget = 55
      return [
        M(5 * x + 10 * y) +
          ' · ' +
          (5 * x + 10 * y > budget
            ? M(5 * x + 10 * y - budget) + ' a mais'
            : diff(x * 5 + y * 10 - budget)),
        x + ' × R$ 5 + ' + y + ' × R$ 10  •  ' + (x + y) + (x + y === 1 ? ' nota' : ' notas'),
        x * 5,
        y * 10,
      ]
    }
    case 3: {
      const funds = r ? 45 : 40
      return [
        diff(funds - [0, 36, 44][x] - 12 * y),
        'Kits · ' + +!!x + '   •   Estojos · ' + (+(x === 2) + y),
        [0, 36, 44][x],
        12 * y,
      ]
    }
    case 4:
      return [
        diff(110 - (r ? 115 - x : x)),
        'R$ 220 − R$ 110 − ' + M(r ? 115 - x : x),
        110,
        r ? 115 - x : x,
      ]
    case 5: {
      const need = 1 + r
      return [
        M(35 * x + 69 * y) + ' · ' + (x + 2 * y) + (x + 2 * y === 1 ? ' unidade' : ' unidades'),
        x + 2 * y < need
          ? 'Pedido incompleto'
          : x +
            2 * y -
            need +
            ' sem uso  •  ' +
            M((35 * x + 69 * y) / (x + 2 * y)) +
            ' por unidade',
        35 * x,
        69 * y,
      ]
    }
    case 6:
      return [
        M(20 + x * y) + ' · ' + diff(20 + x * y - 120),
        'R$ 20 + ' + x + ' × ' + M(y),
        20 + x * y,
        120,
      ]
    case 7:
      return [
        'A · ' + x * 0.8 + ' peças   /   B · ' + num(y * 1.6) + ' peças',
        pct(x) + ' de 80   •   ' + pct(y) + ' de 160',
        0.8 * x,
        1.6 * y,
      ]
    case 8:
      return [
        'Preço final · ' + M((100 + x) * (1 - y / 100)),
        M(100 + x) + ' − ' + M(((100 + x) * y) / 100),
        100 + x,
        (100 + x) * (1 - y / 100),
      ]
    case 9:
    case 10: {
      const compound = n === 10
      return [
        'Montante · ' + M(interest(x, 0.1, y)[+compound]),
        'Ganho inicial · ' +
          M(0.1 * x) +
          '   •   Último · ' +
          M(x * 0.1 * (compound ? 1.1 ** (y - 1) : 1)),
        x,
        interest(x, 0.1, y)[+compound],
      ]
    }
    case 11:
      return [
        'No fim · ' + M(70 - [0, 85, 90, 0][x] + 25 * r),
        'Após a despesa · ' +
          M(70 - [0, 85, 45, 0][x]) +
          (r ? '   •   Depois entra R$ 25' : '   •   Sem nova entrada'),
        [0, 85, 45, 0][x],
        x === 2 ? 45 : 0,
      ]
    case 12:
      return [
        'Ganho real · ' + pct(((x - y) * 100) / (100 + y)),
        M(100 + x) +
          ' ÷ ' +
          M(100 + y) +
          ' = ' +
          ((100 + x) / (100 + y)).toFixed(4).replace('.', ',') +
          ' cesta',
        100 + x,
        100 + y,
      ]
    case 14:
      return [
        'Produção · ' + M(x * y),
        'Quantidade · ' + pct((x - 10) * 10) + '   •   Preço · ' + pct((y - 5) * 20),
        x * y,
        50,
      ]
    case 18:
    case 28: {
      return [
        'Saldo bruto · ' + M(100 + (x * y) / 100),
        pct(y) + ' de ' + pct(x) + ' = ' + pct((y * x) / 100),
        x,
        (x * y) / 100,
      ]
    }
    case 22:
    case 35:
    case 40: {
      const global = n === 40,
        used = CASOS[40][r].usado,
        owed = global ? 250 : r ? 350 : 300
      if (global)
        return [
          'Em quatro anos · ' + mil(used + x),
          used + x <= 1000
            ? 'Espaço restante · ' + mil(1000 - used - x)
            : 'Excesso · ' + mil(used + x - 1000),
          used,
          x,
        ]

      return [
        'Classificado · ' + mil(x + y) + ' de ' + mil(owed),
        'Limites aplicáveis · ' + (r ? '2 grupos' : '1 grupo'),
        x,
        y,
      ]
    }
    case 23:
    case 38: {
      const start = n === 23 ? 80 : 50
      return ['Resultado · ' + M(x + y - start), M(x) + ' + ' + M(y) + ' − ' + M(start), x, y]
    }
    case 29:
      return [
        'Saldo final · ' + M(200 + x + y),
        'Aumento · ' + M(x + y) + '   •   Só juros · ' + M(y),
        x,
        y,
      ]
    case 31:
      return [
        'Rendimento · ' + M(x * (120 - y)),
        'Recebido · ' + M(120 * x) + '   •   Capital · ' + M(x * y),
        x * y,
        x * (120 - y),
      ]
    case 39:
      return r
        ? [
            'Equivalente anual · ' + pct(100 * ((1 + x / 100) ** 12 - 1)),
            'Meta · 5,6% ao ano  •  Já chegou?',
            100 * ((1 + x / 100) ** 12 - 1),
            5.6,
          ]
        : [
            'A · ' +
              pct(100 * (1.005 ** x - 1)) +
              '   /   B · ' +
              pct(100 * (1.056 ** (x / 12) - 1)),
            'Capitalização por ' + months(x),
            100 * (1.005 ** x - 1),
            100 * (1.056 ** (x / 12) - 1),
          ]

    case 41: {
      const total = r ? 1800 : 1200,
        free = r ? 570 : 400
      return [
        'Meta · ' + M(200 + x * (r ? 10 : 8)) + ' de ' + M(total),
        'Livre por mês · ' + M(free - x - y),
        x,
        y,
      ]
    }
    case 42: {
      const { p, i } = CASOS[42][r]
      const [a, b] = interest(p, i, x)
      return ['Compostos · ' + M(b), 'Simples · ' + M(a) + '  •  Diferença · ' + M(b - a), a, b]
    }
    case 43: {
      const { p, a, b } = CASOS[43][r]
      const w = (a * x + b * (100 - x)) / 100
      return [
        'Cesta · ' + M(p * (1 + w / 100)) + '  •  ' + pct(w),
        'Comida +' + M((p * x * a) / 10000) + '  •  Transporte −' + M((-p * (100 - x) * b) / 10000),
        x,
        100 - x,
      ]
    }
    case 44: {
      const p = r ? 1500 : 1000,
        i = r ? 0.015 : 0.01,
        due = r ? 9 : 4,
        access = r ? 8 : 6,
        goal = r ? 1600 : 1020
      const gain = p * ((1 + i) ** x - 1),
        net = p + (1 - incomeTax(x)) * gain - y
      return [
        'Líquido · ' + M(net),
        x < access
          ? 'Ainda bloqueado'
          : x <= due
            ? 'Disponível no prazo'
            : 'Disponível após a data',
        net,
        goal,
      ]
    }
    case 45: {
      const { a, b } = CASOS[45][r]
      return [
        'A · ' + M(x ? a * x + 4 : 0) + '   /   B · ' + M(y ? b * y + 8 : 0),
        'A · ' + num(760 * x) + ' g úteis   /   B · ' + num(900 * y) + ' g úteis',
        760 * x,
        900 * y,
      ]
    }
    case 46: {
      const p = r ? 1500 : 1000
      const z = p * (1 + x / 100),
        end = z * (1 - y / 100)
      return [
        'Retorno · ' + pct(x - y - (x * y) / 100),
        'Após a alta · ' + M(z) + '  →  Final · ' + M(end),
        z,
        end,
      ]
    }
    default:
      throw Error('Simulador desconhecido')
  }
}

const range = (k) => Array.from({ length: k }, (_, i) => i)
// O simulador mostra o efeito da montagem. A solução fica no avaliador.
export function labModel(scene, n, r) {
  const v = scene.visual
  const controls = v.controls.map((c) => ({ ...c, show: (x) => c.labels[c.values.indexOf(x)] }))
  const values = (s) => s.map((index, i) => controls[i].values[index])
  const result = (s) => read(n, r, values(s))
  const rates = (capital, t) =>
    n === 42 ? interest(CASOS[42][r].p, CASOS[42][r].i, t) : interest(capital, 0.1, t)
  return { ...scene, ...v, controls, values, rates, read: result, calc: (s) => result(s)[0] }
}
export function labSpeech(m, n, s) {
  return [
    ...(m.hear || []),
    ...m.controls.map((c, i) => c.label + '. ' + c.labels[s[i]] + '.'),
    m.calc(s),
    ...([11, 41, 42, 45].includes(n) ? [m.read(s)[1]] : []),
  ]
}
export function ledgerView({ m, S, n, r, $, btn }) {
  let current
  const vals = m.values(S),
    [x, y] = vals
  let head = ['Dado', 'Valor'],
    rows = [],
    note = '',
    caption = 'Confira os dados'
  if (m.curve) {
    const end = n === 42 ? x : y
    caption = 'Mês a mês'
    head = ['Mês', 'Simples', 'Compostos', 'Diferença']
    rows = range(n === 42 ? 11 : 6).map((i) => {
      const [a, b] = m.rates(x, i)
      return [i, M(a), M(b), M(b - a)]
    })
    note =
      'Os valores da tabela são arredondados só na exibição. O cálculo do próximo mês usa o valor completo.'
    current = end
  } else if (n === 41) {
    const available = r ? 1800 : 1500,
      w = r ? 120 : 100,
      e = r ? 50 : 0
    caption = 'O orçamento de um mês'
    rows = [
      ['Renda', M(available)],
      ['Fixos', M(600)],
      ['Quatro semanas de ' + M(w), M(w * 4)],
      ['Conta anual · R$ 1.200 ÷ 12', M(100)],
      ['Imprevisto', M(e)],
      ['Lazer', M(y)],
      ['Para a meta', M(x)],
      ['Sobra mensal', M(available - 700 - w * 4 - e - x - y)],
    ]
    note =
      'No modelo, o mês tem quatro semanas. Já há R$ 200 guardados. Mais lazer reduz o dinheiro que fica livre para a meta ou imprevistos.'
  } else if (n === 43) {
    const { p, a, b } = CASOS[43][r]
    head = ['Grupo', 'Peso', 'Antes', 'Depois']
    rows = [
      ['Comida', pct(x), M((p * x) / 100), M(((p * x) / 100) * (1 + a / 100))],
      [
        'Transporte',
        pct(100 - x),
        M((p * (100 - x)) / 100),
        M(((p * (100 - x)) / 100) * (1 + b / 100)),
      ],
      ['Total', '100%', M(p), M(p * (1 + (a * x + b * (100 - x)) / 10000))],
    ]
    note = 'Multiplique cada taxa pela fração inicial do grupo. Depois some as duas contribuições.'
  } else if (n === 44) {
    const p = r ? 1500 : 1000,
      g = p * ((1 + (r ? 0.015 : 0.01)) ** x - 1),
      tax = incomeTax(x)
    rows = [
      ['Capital', M(p)],
      ['Ganho bruto em ' + months(x), M(g)],
      ['Imposto de renda · ' + pct(100 * tax) + ' do ganho', M(tax * g)],
      ['Tarifa', M(y)],
      ['Valor líquido', M(p + (1 - tax) * g - y)],
      ['Resgate a partir do mês', r ? 8 : 6],
      ['Prazo da meta', r ? 9 : 4],
    ]
    note =
      'Sem aportes. A taxa de juros e a tarifa são inventadas. O imposto segue a regra: 22,5% do ganho até 180 dias e 20% de 181 a 360 dias. Antes de decidir, confira o risco e o dia em que o dinheiro cai.'
  } else if (n === 45) {
    const { a, b } = CASOS[45][r]
    head = ['Por oferta', 'A', 'B']
    rows = [
      ['Pacote', '800 g', '1.000 g'],
      ['Perda', '5%', '10%'],
      ['Parte útil', '760 g', '900 g'],
      ['Preço', M(a), M(b)],
      ['Frete único', M(4), M(8)],
      ['Pacotes', x, y],
      ['Total', M(x ? x * a + 4 : 0), M(y ? y * b + 8 : 0)],
    ]
    note = 'Os pedidos são alternativas. Não misture as ofertas. Sem pedido, não há frete.'
  } else {
    const p = r ? 1500 : 1000,
      a = p * (1 + x / 100),
      b = a * (1 - y / 100)
    rows = [
      ['Início', M(p)],
      ['Alta de ' + pct(x), M(a - p)],
      ['Após a alta', M(a)],
      ['Queda de ' + pct(y), M(a - b)],
      ['Final', M(b)],
      ['Variação', pct((b / p - 1) * 100)],
    ]
    note = 'Divida o saldo final pelo inicial, subtraia um e converta em percentual.'
  }
  $('library').innerHTML =
    '<h2 autofocus tabindex="-1">' +
    caption +
    '</h2><table class="monthly"><thead><tr>' +
    head.map((l) => '<th>' + l + '</th>').join('') +
    '</tr></thead><tbody>' +
    rows
      .map(
        (row, i) =>
          '<tr ' +
          (current === i ? 'aria-current="true"' : '') +
          '><th scope="row">' +
          row[0] +
          '</th>' +
          row
            .slice(1)
            .map((t) => '<td>' + t + '</td>')
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table><div class="notepad">' +
    note +
    '</div><div class="wordActions single">' +
    btn('close', 'Voltar à atividade', 'primary') +
    '</div>'
  $('library').setAttribute('aria-label', caption)
  $('library').showModal()
  $('library').scrollTop = 0
}
function growthPlot(x, y, m, n) {
  const t = n === 42 ? x : y,
    end = n === 42 ? 10 : 5,
    rows = range(end + 1).map((i) => m.rates(x, i)),
    lo = rows[0][0],
    hi = rows[end][1]
  const X = (i) => 91 + (292 * i) / end,
    Y = (k) => 118 - (104 * (k - lo)) / (hi - lo)
  return (
    '<div class="chartA"><div><b>● Compostos · ' +
    M(rows[t][1]) +
    '</b><b>┄ Simples · ' +
    M(rows[t][0]) +
    '</b></div><svg viewBox="0 0 404 146" role="img" aria-label="Curvas de crescimento desde o mês zero até o mês ' +
    end +
    '. Veja a tabela com os valores.">' +
    [14, 66, 118]
      .map(
        (k) =>
          '<path d="M91 ' +
          k +
          'H384" stroke="#d2d9e8"/><text x="84" y="' +
          (k + 5) +
          '" text-anchor="end" font-size="14" fill="#343b64">' +
          M(lo + ((118 - k) * (hi - lo)) / 104).replace('R$ ', '') +
          '</text>',
      )
      .join('') +
    '<path d="M' +
    X(t) +
    ' 8V120" stroke="#8057c8" stroke-width="2" stroke-dasharray="3 4"/>' +
    [1, 0]
      .map(
        (k) =>
          '<polyline points="' +
          rows.map((p, i) => X(i) + ',' + Y(p[k])).join(' ') +
          '" fill="none" stroke="' +
          (k ? '#6742cf' : '#066c73') +
          '" stroke-width="4" ' +
          (k ? '' : 'stroke-dasharray="8 6"') +
          '/><circle cx="' +
          X(t) +
          '" cy="' +
          Y(rows[t][k]) +
          '" r="' +
          (k ? 8 : 4) +
          '" fill="' +
          (k ? '#6742cf' : '#09cdb5') +
          '"/>',
      )
      .join('') +
    [0, ...(t !== 0 && t !== end ? [t] : []), end]
      .map(
        (i) =>
          '<text text-anchor="middle" x="' +
          X(i) +
          '" y="140" fill="#17264c" font-size="15">' +
          i +
          '</text>',
      )
      .join('') +
    '<text x="84" y="140" text-anchor="end" font-size="14" fill="#17264c">Mês</text></svg><small>Saldo em reais · mês ' +
    t +
    ' de ' +
    end +
    '</small></div>'
  )
}
export function labView({ n, r, m, S, btn, pr, bg, title, pic, ico, demo }) {
  const [x, y] = m.values(S),
    [out, desc, a, b] = m.read(S)
  const cash = m.money
  const titleA = m.curve
    ? 'Mês a mês'
    : n === 41
      ? 'Orçamento'
      : n === 45
        ? 'Ver ofertas'
        : 'Ver cálculo'
  const cards = m.controls
    .map(({ label, values, img, show }, i) => {
      const val = show(values[S[i]])
      const blocks = values
        .map((_, j) => (j === 0 ? '' : '<i class="' + (j <= S[i] ? 'colored' : '') + '"></i>'))
        .join('')
      const note = cash
        ? '<div class="notes">' +
          range(i ? 4 : 6)
            .map(
              (k) =>
                '<i class="billnote ' +
                (k < S[i] ? 'has' : '') +
                '">' +
                (k < S[i] ? (i ? 10 : 5) : '') +
                '</i>',
            )
            .join('') +
          '</div>'
        : nudges()
      function nudges() {
        if (n === 3 || n === 11)
          return (
            '<div class="optionStack">' +
            values
              .map((v, j) =>
                j === 0 && i === 0
                  ? ''
                  : btn('set:' + i + ':' + j, show(v), bg(j === S[i]), pr(j === S[i])),
              )
              .join('') +
            '</div>'
          )
        const count = values.every((v, j) => v === j)
        return (
          '<div class="ticks ' +
          (count ? 'countTicks' : 'scaleTicks') +
          '" aria-hidden="true">' +
          (count
            ? blocks
            : '<small>' + show(values[0]) + '</small><small>' + show(values.at(-1)) + '</small>') +
          '</div>'
        )
      }
      return (
        '<div class="controlA ' +
        (n === 3 || n === 11 ? 'withOptions' : '') +
        '"><div class="headline">' +
        pic(img) +
        '<strong>' +
        label +
        '</strong></div>' +
        note +
        '<div class="moveA">' +
        btn(
          'inc:' + i + ':-1',
          ico('Minus'),
          '',
          title('Diminuir ' + label) + (S[i] ? '' : ' disabled'),
        ) +
        '<b>' +
        val +
        '</b>' +
        btn(
          'inc:' + i + ':1',
          ico('Plus'),
          '',
          title('Aumentar ' + label) + (S[i] === values.length - 1 ? ' disabled' : ''),
        ) +
        '</div>' +
        (values.length >= 5 && !cash
          ? '<input type="range" aria-label="' +
            label +
            '" class="labRange" data-index="' +
            i +
            '" min="0" max="' +
            (values.length - 1) +
            '" value="' +
            S[i] +
            '" aria-valuetext="' +
            val +
            '">'
          : '') +
        '</div>'
      )
    })
    .join('')
  const msgA =
    n === 45
      ? 'A · 800 g, perda de 5%, ' + M(CASOS[45][r].a) + ' + R$ 4 de frete.'
      : n === 44
        ? 'Imposto de renda, só sobre o ganho: 22,5% antes de 6 meses e 20% de 6 a 11 meses.'
        : m.money
          ? 'O banco de troca entrega notas de R$ 5 e R$ 10.'
          : ''
  const tool = m.table || m.curve
  const more =
    (n === 45
      ? '<div class="first">' +
        msgA +
        '<br>B · 1.000 g, perda de 10%, ' +
        M(CASOS[45][r].b) +
        ' + R$ 8 de frete.</div>'
      : msgA
        ? '<div class="first">' + msgA + '</div>'
        : '') + (tool && !demo ? btn('table', ico('BookOpen') + titleA, 'example') : '')
  const weight = m.weights
    ? '<div class="weights"><span style="width:' +
      x +
      '%"></span></div><div class="wtext"><b>Comida ' +
      pct(x) +
      '</b><b>Transporte ' +
      pct(100 - x) +
      '</b></div>'
    : ''
  const detailA =
    n === 42
      ? x <= 1
        ? 'Os dois regimes partem do mesmo capital.'
        : 'Os juros anteriores também renderam nos compostos.'
      : n === 41
        ? x + y > (r ? 570 : 400)
          ? 'Acima do orçamento mensal'
          : 'Orçamento do mês · ' + M(r ? 570 : 400)
        : n === 11
          ? 'Saldo após cada compromisso'
          : n === 45
            ? 'Meta útil por oferta · ' + num(CASOS[45][r].meta) + ' g'
            : n === 46
              ? 'Queda sobre ' + M(a) + ' · ' + M(a - b)
              : n === 8
                ? 'Desconto sobre ' + M(a) + ' · ' + M(a - b)
                : desc
  const body =
    '<div class="controlsA ' +
    (cash ? 'moneyA' : '') +
    '">' +
    cards +
    '</div>' +
    weight +
    visualOutcome(x, y, a, b, n, r, pic, ico) +
    (m.curve ? growthPlot(x, y, m, n) : '') +
    '<div class="readingA">' +
    detailA +
    '</div><div class="sumline">' +
    (n === 42 ? 'Diferença · ' + M(b - a) : out) +
    '</div>'
  return [body, more]
}

function visualOutcome(x, y, a, b, n, r, pic, ico) {
  const ratio = (val, full) => Math.max(0, Math.min(100, (val / full) * 100)) + '%'
  const pair = (l, v, k, w, scale) =>
    '<div class="outbars">' +
    [
      [l, v],
      [k, w],
    ]
      .map(
        ([lab, val]) =>
          '<div><span>' +
          lab +
          '</span><i><b style="width:' +
          ratio(val, scale) +
          '"></b></i></div>',
      )
      .join('') +
    '</div>'
  if (n === 11) {
    const today = 100 - [0, 85, 45, 0][x],
      later = today - 30 + r * 25
    const rows = [
      ['Hoje', today],
      ['Amanhã', today - 30],
      ...(r ? [['Em 14 dias', later]] : []),
      ['Em 1 mês', later - (x === 2 ? 45 : 0)],
    ]
    return (
      '<div class="timeline">' +
      rows
        .map(
          ([label, z]) =>
            '<div class="' +
            (z < 0 ? 'debt' : '') +
            '"><small>' +
            label +
            '</small><b>' +
            M(z) +
            '</b></div>',
        )
        .join('') +
      '</div>'
    )
  }
  if (n === 45) {
    const required = CASOS[45][r].meta
    return (
      '<div class="outbars cargo">' +
      [a, b]
        .map(
          (value, i) =>
            '<div class="' +
            (value >= required ? 'enough' : '') +
            '"><span>' +
            (i ? 'B' : 'A') +
            ' · ' +
            num(value) +
            ' g</span><i><b style="width:' +
            ratio(value, required) +
            '"></b></i><small>' +
            (value === required
              ? 'Exato'
              : (value > required ? '+' : '−') + num(Math.abs(value - required)) + ' g') +
            '</small></div>',
        )
        .join('') +
      '</div>'
    )
  }
  if (n === 41) {
    const cap = r ? 570 : 400
    return (
      '<div class="stack ' +
      (x + y > cap ? 'overBudget' : '') +
      '"><i style="flex:' +
      x +
      '"></i><i style="flex:' +
      y +
      '"></i><i style="flex:' +
      Math.max(0, cap - x - y) +
      '"></i></div><div class="keyStack"><span>Meta ' +
      M(x) +
      '</span><span>Lazer ' +
      M(y) +
      '</span><span>' +
      (cap >= x + y ? 'Livre ' + M(cap - x - y) : 'Faltam ' + M(x + y - cap)) +
      '</span></div>'
    )
  }
  if (n === 1 && !r) return pair('Dólares · ' + M(a), a, 'Euros · ' + M(b), b, 75)
  if (n === 7) return pair('A · ' + a + ' de 80', a, 'B · ' + b + ' de 160', b, 160)
  if (n === 12) return pair('Saldo · ' + M(a), a, 'Cesta · ' + M(b), b, 115)
  if ([8, 46].includes(n)) {
    const start = n === 8 ? 100 : r ? 1500 : 1000
    return (
      '<div class="journey">' +
      [start, a, b]
        .map(
          (v, i) =>
            '<div><small>' +
            ['Início', 'Alta', n === 8 ? 'Desconto' : 'Queda'][i] +
            '</small><b>' +
            M(v) +
            '</b></div>',
        )
        .join(ico('ArrowRight')) +
      '</div>'
    )
  }
  if (n === 44) return pair('Líquido', a, 'Meta', b, Math.max(a, b))
  if (n === 6) return pair('Guardado', a, 'Meta', b, Math.max(a, b))
  if (n === 5)
    return (
      '<div class="orderA">' +
      (x + 2 * y
        ? range(x + 2 * y)
            .map((i) => pic('juice', i >= r + 1 ? 'unused' : ''))
            .join('')
        : '<span>Monte o pedido</span>') +
      '</div>'
    )
  return ''
}

export function resultOf(m, n, t) {
  const [a, b] = m.read(t)
  if (n === 42) return 'Diferença · ' + M(m.read(t)[3] - m.read(t)[2])
  if ([41, 45, 11].includes(n)) return a + ' · ' + b
  return a
}
export function labSnapshot(m, n, state) {
  return (
    m.controls.map((k, i) => k.label + ' · ' + k.labels[state[i]]).join(' / ') +
    ' → ' +
    resultOf(m, n, state)
  )
}
export function pinCard(m, n, S, e, btn, title) {
  const t = e.trials.at(-1)
  if (!e.pin || !t) return ''
  const fields = t
    .map((v, i) =>
      v === S[i] ? '' : m.controls[i].label + ' · ' + m.controls[i].show(m.controls[i].values[v]),
    )
    .filter(Boolean)
  return (
    '<div class="pinCard"><div><b>Teste guardado</b>' +
    btn('unpin', '×', '', title('Ocultar comparação')) +
    '</div><span>' +
    (fields.length
      ? fields.join(' / ') + '<br>' + resultOf(m, n, t)
      : 'Mude um dado e compare os resultados.') +
    '</span></div>'
  )
}
export const labStyles = `
.controlsA{display:flex;gap:clamp(10px,1.2vw,22px);width:100%;justify-content:center;align-items:stretch}
.controlA{display:grid;justify-items:stretch;gap:12px;align-items:center;flex:1;min-width:0;background:var(--paper);border:2px solid var(--edge);border-radius:22px;padding:clamp(11px,1.35vw,22px);box-shadow:0 4px 0 var(--edge);color:var(--dark)}
.controlA:only-child{max-width:540px}
.headline{display:flex;flex-direction:column;align-items:center;gap:7px;justify-content:center}
.headline .pic{height:clamp(54px,8.8vh,98px);width:auto}
.headline strong{font-size:clamp(16px,1.45vw,23px);line-height:1.15}
.moveA{display:flex;align-items:center;justify-content:space-between;gap:4px;min-height:50px}
.moveA button{min-width:44px;min-height:44px;padding:7px;flex:none;color:var(--dark)}
.moveA b{font-size:clamp(16px,1.6vw,24px);font-variant-numeric:tabular-nums;line-height:1.1;overflow-wrap:anywhere}
.ticks{display:flex;gap:4px;height:14px;align-self:end}
.ticks i{flex:1;background:white;border:1px solid var(--edge);border-radius:7px}
.ticks i.colored{background:var(--berry);border-color:transparent}
.controlA:nth-child(even) .ticks i.colored{background:#087b72}
.controlA .labRange{margin:0;max-width:none;width:100%;height:32px;accent-color:var(--berry);cursor:pointer;min-width:0}
.readingA{font-size:clamp(15px,1.32vw,21px);font-weight:850;line-height:1.24;margin-top:6px;color:#17264c;text-wrap:balance}
#work[data-phase=win] .controlA :is(.moveA button,.labRange){display:none}
#work[data-phase=win] .moveA{min-height:24px;justify-content:center}
.moneyA .controlA{background:#e3fcf2;border-color:#70cbb1;box-shadow:0 4px 0 #52ac91;color:#045c46}
.moneyA .controlA+div{background:#fff2d8;border-color:#f4b045;box-shadow:0 4px 0 #e29131;color:#85400a}
.notes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;align-content:center;min-height:88px}
.notes .billnote,.returnedNote{display:grid;place-items:center;width:auto;min-width:0;aspect-ratio:1.65;height:auto;border-radius:7px;border:2px dashed currentColor;opacity:.35;box-shadow:none;margin:0;background:transparent;transform:none;font-weight:1000;font-style:normal;position:relative}
.moneyA .controlA:nth-child(2) .notes{grid-template-columns:repeat(2,minmax(0,1fr));padding:0 15%}
.notes .billnote.has,.returnedNote{background:#a0eada;box-shadow:inset 0 0 0 3px white,0 2px currentColor;border:2px solid;opacity:1}
.notes .billnote:before,.notes .billnote:after{display:none}
.moneyA .controlA+div .billnote.has{background:#ffd893}
.returnedNote{position:fixed;z-index:99;pointer-events:none;font-size:20px}
.chartA{width:min(100%,500px);margin:auto}
.chartA div,.wtext{display:flex;justify-content:space-around;gap:12px;font-size:clamp(14px,1.2vw,18px);color:#5533b5}
.chartA div b+b,.wtext b+b{color:#066c73}
.chartA svg{width:100%;height:clamp(92px,15vh,146px);display:block}
.chartA small{font-size:14px}
.weights{background:#087b72;border-radius:10px;overflow:hidden;height:20px}
.weights span{height:100%;display:block;background:#6742cf}
#work:has(.chartA) .headline{flex-direction:row}
#work:has(.chartA) .headline .pic{height:40px}
#work:has(.chartA) .controlA{gap:5px;padding:9px 14px}
#work:has(.chartA) .ticks{display:none}
#play .side .first{line-height:1.28}
#play .sumline{font-variant-numeric:tabular-nums}
@media (max-width:1100px),(max-height:780px){.controlA{padding:10px;gap:8px}.moveA button{width:44px}.headline .pic{height:54px}.chartA svg{height:97px}.notes{min-height:68px}.moveA{min-height:45px}.readingA{margin-top:4px}.controlA .labRange{height:26px}#work:has(.chartA){gap:7px}}
@media(max-width:800px){.controlA{padding:9px 6px}.moveA button{padding:4px}.moveA b{font-size:16px}.notes{gap:4px}.controlA .headline{flex-direction:column}.notes .billnote.has{font-size:15px}.moneyA .controlA+div .notes{padding:0 9%}.controlA .headline .pic{height:46px}.ticks{gap:2px}.controlA .headline strong{font-size:15px}.controlA .labRange{height:30px}}
@media(max-width:500px){.controlsA{gap:7px}.moveA{gap:2px}.controlA .moveA b{font-size:14px}.controlA .moveA button{min-width:40px;width:40px}.notes .billnote.has{font-size:12px;box-shadow:inset 0 0 0 1px white}.notes{min-height:50px}.controlA .headline strong{font-size:14px}.controlA .headline{min-height:76px}.readingA{font-size:14px}.notes .billnote{border-width:1px}.chartA small{font-size:12px}}
@media(max-width:370px){.controlsA:not(.moneyA){flex-wrap:wrap}.controlsA:not(.moneyA) .controlA{min-width:158px}.controlA .headline{flex-direction:row;min-height:30px}.moveA b{overflow-wrap:anywhere}.controlA .headline .pic{height:32px}}

.outbars{display:grid;gap:6px;text-align:left;width:100%;font-size:clamp(13px,1.22vw,18px);color:var(--dark)}
.outbars>div{display:grid;align-items:center;gap:10px;grid-template-columns:32% auto}
.outbars i,.stack{height:16px;border-radius:9px;overflow:hidden;background:#e8eef8}
.outbars b,.stack i{display:block;height:100%;background:var(--berry);border-radius:8px}
.outbars div+div b,.stack i+i{background:#087b72}
.stack{display:flex;gap:2px}.stack i{border-radius:0}.stack i:last-child{background:#fed344}
.keyStack{display:flex;justify-content:center;gap:20px;font-size:14px}
.keyStack span:before{content:'';display:inline-block;margin-right:6px;background:var(--berry);width:11px;height:11px;border-radius:50%}
.keyStack span+span:before{background:#087b72}.keyStack span:last-child:before{background:#fed344}
.journey,.orderA{display:flex;align-items:center;justify-content:center;margin-top:5px;gap:6px}
.orderA{min-height:39px;color:var(--dark)}.orderA img{width:min(9%,43px);height:auto}.orderA .unused{opacity:.48}
.journey div{flex:1;border-radius:14px;background:var(--paper);padding:8px 2px;font-size:clamp(14px,1.31vw,20px);color:var(--dark)}
.journey small{display:block;color:#424e68;font-size:14px}.journey svg{width:20px}
@media(max-width:620px){.journey{gap:3px}.journey div{font-size:13px}.journey svg{width:13px}.journey small{font-size:12px}.outbars>div{grid-template-columns:42% auto}}
/* Revisão dos controles e leitura de resultados */
#work .controlA .ticks{margin:0;padding:0;display:flex;gap:3px;align-items:stretch;width:100%;height:13px}
#work .controlA .ticks i{margin:0;width:auto;height:100%;border-radius:4px}
#work .controlA .scaleTicks{height:auto;line-height:1.12;font-size:15px;justify-content:space-between;color:#39445f;gap:6px}
#work .controlA .scaleTicks small{font-size:13px}
#work:has(.chartA) .controlA .ticks{display:none}
#work .controlA:has(.labRange) .scaleTicks{order:3}
#work .controlA .labRange{min-height:32px}
#work .controlA:has(.labRange) .moveA{order:1}
#work .controlA:has(.labRange) .ticks{order:3}
#work .controlA:has(.labRange) .countTicks{display:none}
#work .controlA .labRange{order:2}
#work .controlA:has(.labRange) .scaleTicks{margin-top:-7px}
#work .controlA.withOptions{display:flex;flex-direction:column;justify-content:flex-start}
#work .withOptions .moveA{display:none}
#work .optionStack{display:grid;gap:10px}
#work .optionStack button{min-height:44px;font-size:clamp(15px,1.3vw,21px);line-height:1.15;padding:7px;white-space:normal}
#work .withOptions:only-child{max-width:none}
#work .withOptions:only-child .optionStack{grid-template-columns:repeat(3,1fr)}
#work .withOptions:only-child .headline{flex-direction:row}
#work .withOptions:only-child .headline img{height:46px}
.timeline{display:flex;gap:8px;align-items:stretch}
.timeline div{flex:1;background:#ddf8ed;color:#00604e;border-radius:13px;padding:11px 2px;border:1px solid #82d3bb}
.timeline div.debt{background:#fff0e6;color:#9c310a;border-color:#ea845b}
.timeline small,.timeline b{display:block;font-size:clamp(14px,1.27vw,20px);line-height:1.4}
.timeline b{font-weight:1000}
#work .chartA{width:100%;margin:0}
#work .chartA svg{height:clamp(135px,18vh,186px)}
#work .chartA>div{font-size:clamp(14px,1.24vw,19px);gap:8px;justify-content:space-evenly}
#work .chartA small{font-size:14px;color:#344461}
#work .chartA+.readingA{margin:0;font-size:clamp(14px,1.25vw,19px)}
#work .keyStack{justify-content:space-between;gap:7px;line-height:1.2;flex-wrap:wrap;font-weight:900;font-size:clamp(14px,1.26vw,18px)}
#work .overBudget+.keyStack span:last-child{color:#a13000}
#work .overBudget+.keyStack span:last-child:before{background:#b14312}
#work .stack{height:21px}
.pinCard{font-size:clamp(15px,1.3vw,19px);padding:7px 12px 12px;color:#163984;line-height:1.3;border-radius:16px;background:#ebf4ff;border:2px solid #a3c8ff}
.pinCard>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pinCard button{font-size:25px;min-height:36px;width:38px;padding:0;box-shadow:none;color:#183681}
.pinCard span{display:block}
#play .side .pinTest,#play .side .variant{background:#e7f1ff;color:#153b9c;box-shadow:0 3px #9ebefa;border:2px solid #b6d5ff}
#play .side .pinTest,#play .side .variant,#play .side .example{min-height:44px}
#play .side .variant{margin-right:8px}
#play article .side:has(.variant){gap:12px}
#play .revisit{outline:3px dashed #b4470c}
#work .chartA>div b+b{color:#066c73}
#work button:focus-visible,#inside .side button:focus-visible{outline:3px solid #18315b;outline-offset:4px}
@media(min-width:741px) and (max-height:790px){
 #work .chartA svg{height:119px}
 #play #work:has(.chartA){gap:6px}
 #play #work:has(.chartA) .labRange{height:29px;min-height:29px}
 #play .controlA:has(.labRange) .headline{flex-direction:row}
 #play .controlA:has(.labRange) .headline img.pic{height:44px}
}
@media(max-width:900px){
 #play .controlA{gap:8px}
 #work .keyStack{justify-content:space-evenly;font-size:14px}
 #work .keyStack span{white-space:nowrap}
 #work .optionStack button{font-size:15px;padding:6px 3px}
}
@media(max-width:740px){
 #play #inside{gap:9px}
 #play .controlA{padding:8px;gap:5px}
 #play .controlA .headline{gap:4px;min-height:56px}
 #play .controlA .headline .pic{height:39px}
 #play #work{gap:8px}
 #play .controlsA .withOptions:only-child .headline{min-height:28px}
 #play #work .optionStack{gap:6px}
 #play .timeline{gap:4px}
 #play .timeline div{padding:8px 2px}
 #play .timeline small,#play .timeline b{font-size:13px}
 #play .side .first{font-size:14px}
 #play .side h2{line-height:1.2}
 #play #work .chartA svg{height:auto;max-height:150px}
 #play .chartA small{font-size:12px}
 #play .side .example{font-size:14px;min-height:42px}
 #play #inside .side>.predict{align-self:flex-start}
 #play #inside .side .pinCard{font-size:14px;text-align:left}
 #play .keyStack{gap:5px;font-size:13px}
 #play .keyStack span:before{margin-right:3px}
 #play .controlA:has(.labRange) .scaleTicks{margin-top:-2px}
 #play #inside .side .first{order:-1}
 #play article{padding-bottom:16px}
 #play button{scroll-margin-block:12px}
 #play .side #check svg{display:none}
 #play .controlA .moveA b{font-size:15px;word-break:normal;overflow-wrap:normal}
 #play .controlsA:not(.moneyA) .moveA:has(b){display:grid;grid-template-columns:42px 1fr 42px;justify-items:center}
 #play .controlsA:not(.moneyA) .moveA b{grid-area:1/1/2/4}
 #play .controlsA:not(.moneyA) .moveA button:first-child{grid-area:2/1/3/2}
 #play .controlsA:not(.moneyA) .moveA button:last-child{grid-area:2/3/3/4}
 #play .controlsA:not(.moneyA) .withOptions .moveA:has(b){display:none}
 #play .controlsA:not(.moneyA) .controlA:only-child .moveA:has(b){display:flex}
 #play .controlsA:not(.moneyA) .controlA:only-child.withOptions .moveA:has(b){display:none}
 #play .controlsA:not(.moneyA) .controlA:only-child .headline{flex-direction:row;min-height:0}
}
@media(min-width:371px) and (max-width:740px){
 #play .controlsA:not(.moneyA) .moveA:has(b){display:flex}
 #play .controlsA:not(.moneyA) .moveA b{font-size:14px;overflow-wrap:normal}
 #play .controlsA:not(.moneyA) .moveA button{width:37px;min-width:37px}
}
#work .outbars.cargo>div{grid-template-columns:29% 1fr auto;gap:7px}
.cargo small{font-size:clamp(14px,1.1vw,18px);min-width:72px;font-weight:900;text-align:right;color:#9a3800}
.cargo .enough small{color:#00634a}
#play .controlsA .controlA .moveA b{line-height:1.16}
#play .controlsA .controlA .moveA{grid-row:auto}
#play .side>.previous{font-size:14px}
#play #work .optionStack button.active{border-color:var(--dark)}
#play #work .optionStack button.active:before{content:'✓';font-weight:1000}
#play #work .controlA .moveA button,#play .optionStack button{touch-action:manipulation}
#play .pinCard b{color:#174586}
#play .bottom #check{white-space:normal;line-height:1.15}
#play .side:has(.pinCard) .previous{display:none}
@media(max-width:740px){
 #play #inside .side>.predict{order:0}
 #play .side>.previous{max-height:none;line-height:1.2;font-size:13px}
 #play .side>.pinTest,#play .side>.predict{align-self:flex-start}
 #play .side:has(.pinTest) .previous{display:none}
 #play #work .chartA svg{max-height:126px}
 #play .side .example{padding-block:6px}
 #play .outbars.cargo>div{grid-template-columns:30% 1fr auto}
 #play .outbars.cargo small{font-size:13px;min-width:60px}
 #play .timeline div{min-width:0}
 #play .timeline small,#play .timeline b{font-size:clamp(11px,3.2vw,14px)}
 #play .optionStack button.active:before{display:none}
 #play #work .controlA.withOptions .optionStack button{padding:5px 4px;line-height:1.15;font-size:14px}
}
@media(min-width:371px) and (max-width:520px){
 #play .controlsA:not(.moneyA) .controlA:not(:only-child):not(.withOptions) .moveA:has(b){display:grid;grid-template-columns:44px 1fr 44px;gap:0}
 #play .controlsA:not(.moneyA) .moveA button{width:44px;min-width:44px}
 #play .controlsA:not(.moneyA) .moveA b{font-size:16px;line-height:1}
 #play .controlA:not(.withOptions) .headline{min-height:0}
 #play .controlA .headline .pic{height:34px}
}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
 #play #inside:has(.controlsA) .controlA{padding:18px}
 #play #inside:has(.controlsA) .controlA .headline .pic{height:72px}
 #play #inside:has(.controlsA) .controlA .headline strong{font-size:19px}
 #play #inside:has(.controlsA) .controlA .moveA b{font-size:19px}
 #play #inside:has(.controlsA) .side .first{font-size:17px}
 #play #inside:has(.controlsA) .moveA button{width:50px}
 #play #inside:has(.chartA) .controlA{padding:8px 12px}
 #play #inside:has(.chartA) .controlA .headline .pic{height:38px}
}
.labActions{display:flex;gap:11px;align-items:center;justify-content:flex-start;flex-wrap:wrap}
#play .side .labActions .example{align-self:center;min-width:0}
#play #work .controlsA:has(.labRange) .controlA:not(:has(.labRange)) .scaleTicks{order:3}
@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
 #play #inside:has(.cargo) .controlA{padding-block:8px}
 #play #inside:has(.cargo) .headline img.pic{height:54px}
}
@media(max-width:740px){
 #play .labActions{display:grid;grid-template-columns:1fr 1fr;gap:9px}
 #play .labActions .example{gap:4px;padding-inline:4px;width:100%;font-size:14px;line-height:1.1;min-height:44px}
 #play .labActions .example svg{width:17px;min-width:17px}
 #play #work .controlA:has(.labRange) .scaleTicks{font-size:12px}
 #play .bottom{flex-wrap:nowrap}
}
`
export const mug =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" stroke="#141d35" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"><path d="M82 37 H98 C121 37 115 77 87 77 H80 V65 H87 C101 64 106 48 96 48 H82Z" fill="#ffba31"/><path d="M14 29 Q14 22 21 22 H82 Q88 22 88 29 L83 87 Q81 99 70 99 H32 Q21 99 19 87Z" fill="#ffbf41"/><path d="M26 39 L29 78" stroke="#fff3cc" stroke-width="7"/><path d="M53 42 L59 52 L71 54 L62 63 L64 76 L53 69 L42 76 L44 63 L35 54 L47 52Z" fill="#fff8ce" stroke-width="3"/></svg>'
