import { lerLaboratorioProprio } from '@sistemazero/core/activity-games/laboratorios-proprios'
import { escalaDoDinheiro } from './escala-do-dinheiro'

const percent = (x, y) => num(100 * (x / y - 1)) + '%'
// O "+ 0" tira o sinal do zero: sem ele, a tela mostrava "-0%".
const roundedVI = (x) =>
  (Math.sign(x) * Math.round((Math.abs(x) + Number.EPSILON * Math.max(1, Math.abs(x)) * 4) * 100)) /
    100 +
  0
export const M = (x) =>
  roundedVI(x * escalaDoDinheiro())
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/,00$/, '')
    .replace(/\u00a0/g, ' ')
export const num = (x) => roundedVI(x).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
export const pct = (x) => num(x) + '%'
export const mil = (x) => (x ? (M(x) + ' mil').replace(/^R\$ 1\.000 mil$/, 'R$ 1 milhão') : M(0))
const diff = (x) =>
  Math.abs(x) < 0.001 ? 'Valor exato' : (x < 0 ? 'Faltam ' : 'Sobram ') + M(Math.abs(x))
const interest = (p, i, x) => [p * (1 + i * x), p * (1 + i) ** x]
function calculate(n, r, x, y, vision = false, opening = undefined) {
  const two = (a, b) => (r ? b : a)
  const data = (out, caption, name, a, label, b, fmt = M, extra = []) => [
    out,
    caption,
    [name, a, fmt(a)],
    [label, b, fmt(b)],
    extra,
  ]
  const amount = two(100, 200)
  switch (n) {
    case 1: {
      const price = two(30, 36),
        start = two(0, 6)

      const t = start + 18 * x + 6 * y,
        d = t - price
      return data(
        d < 0 ? 'Faltam ' + M(-d) : 'Depois da compra · ' + M(d),
        x +
          y +
          (x + y === 1 ? ' item vendido' : ' itens vendidos') +
          '  ·  Caixa antes da compra ' +
          M(t),
        'Caixa',
        t,
        'Livro',
        price,
        M,
        [
          ['Saldo inicial', M(start)],
          ['Venda de jogos', M(x * 18)],
          ['Venda de gibis', M(y * 6)],
        ],
      )
    }
    case 4: {
      const init = opening ?? (vision ? two(1020, 1040) : two(520, 540))
      return data(
        'Saldo · ' + M(init + y - x),
        M(init) + ' − ' + M(x) + ' + ' + M(y),
        'Entradas',
        init + y,
        'Saídas',
        x,
      )
    }
    case 5: {
      const p = two(35, 40),
        fre = two(9, 10),
        B = p + fre + 2
      return data(
        p + x === B - y
          ? 'Preços iguais'
          : (p + x < B - y ? 'A' : 'B') + ' economiza ' + M(Math.abs(p + x - B + y)),
        'A · ' + M(p) + ' + ' + M(x) + '   /   B · ' + M(B) + ' − ' + M(y),
        'Total A',
        p + x,
        'Total B',
        B - y,
      )
    }
    case 6: {
      const goal = two(100, 110)
      return data(
        'Guardado · ' + M(20 + x * y),
        diff(20 + x * y - goal),
        'Saldo',
        20 + x * y,
        'Meta',
        goal,
        M,
        [
          ['Já havia', M(20)],
          ['Novos aportes', M(x * y)],
        ],
      )
    }
    case 7: {
      return data(
        'Oficina · ' + num((x * y) / 100) + ' peças',
        pct(y) + ' de ' + x + ' = ' + num(y / 100) + ' × ' + x,
        'Oficina',
        (x * y) / 100,
        'Mural',
        (x * (100 - y)) / 100,
        num,
      )
    }
    case 8: {
      const p = amount
      const t = p * (1 + x / 100)
      return data(
        'Preço final · ' + M(t * (1 - y / 100)),
        'Aumento de ' + M(t - p) + '  ·  Desconto de ' + M((t * y) / 100),
        'Original',
        p,
        'Após a alta',
        t,
        M,
        [
          ['Base do desconto', M(t)],
          ['Desconto', M((t * y) / 100)],
        ],
      )
    }
    case 9:
    case 10:
    case 44: {
      const k = n === 44,
        p = k ? two(1000, 1500) : amount,
        simple = n === 9
      const [s, c] = interest(p, x / 100, y),
        t = simple ? s : c,
        base = simple ? p : p * (1 + x / 100) ** Math.max(0, y - 1)
      return data(
        'Montante · ' + M(t),
        y
          ? 'Base do mês ' + y + ' · ' + M(base) + '  /  Juros do mês · ' + M((base * x) / 100)
          : 'A taxa só atua depois do primeiro período.',
        'Capital',
        p,
        'Saldo',
        t,
        M,
        [['Juros acumulados', M(t - p)]],
      )
    }
    case 11: {
      const p = two(180, 200)
      return data(
        'Total · ' + M(x * y),
        x * y >= p
          ? 'Acréscimo nominal · ' + M(x * y - p)
          : 'Abaixo do preço à vista · ' + M(p - x * y),
        'À vista',
        p,
        'Parcelado',
        x * y,
      )
    }
    case 12:
    case 25: {
      const fee = n === 25 && r ? 6 : 0
      return data(
        n === 25
          ? 'Variação real · ' + percent(100 + x - fee, 100 + y)
          : 'Poder de compra · ' + (x - fee === y ? 'igual' : x - fee > y ? 'maior' : 'menor'),
        'Saldo bruto ' + M(100 + x) + '  /  Tarifa ' + M(fee),
        'Líquido',
        100 + x - fee,
        'Cesta',
        100 + y,
        M,
        [['Fator real', num((100 + x - fee) / (100 + y)) + ' ×']],
      )
    }
    case 18: {
      return data(
        'Taxa do contrato · ' + pct((x * y) / 100),
        pct(x) + ' × ' + num(y / 100),
        'CDI',
        x,
        'Contrato',
        (x * y) / 100,
        pct,
      )
    }
    case 23:
    case 40: {
      const p = n === 23 ? two(50, 60) : two(40, 80)
      return data(
        'Resultado bruto · ' + M(x + y - p),
        M(x) + ' + ' + M(y) + ' − ' + M(p),
        'Investido',
        p,
        'Recebido',
        x + y,
      )
    }
    case 26: {
      const end = two(121, 242)
      return data(
        'Na data · ' + M(x * 1.1 ** y),
        diff(x * 1.1 ** y - end),
        'Saldo',
        x * 1.1 ** y,
        'Meta',
        end,
        M,
        [['Fator por mês', '1,10']],
      )
    }
    case 28: {
      const p = two(200, 300),
        end = p + two(24, 36)
      return data('Montante · ' + M(x + y), diff(x + y - end), 'Capital', x, 'Juros', y)
    }
    case 41: {
      return data(
        'Referência · ' + pct((x * y) / 100) + ' ao ano',
        'Etapa anterior à conversão mensal e à TR.',
        'Meta anual',
        x,
        'Adicional anual',
        (x * y) / 100,
        pct,
      )
    }
    case 42: {
      const cap = two(250, 200)
      return data(
        'Dentro dos limites · ' + mil(Math.min(cap, x + y)),
        'Excedente · ' + mil(Math.max(0, x + y - cap)),
        'Grupo',
        x + y,
        'Limite útil',
        cap,
        mil,
        [
          ['Teto ordinário', 'R$ 250 mil'],
          ['Janela restante', r ? 'R$ 200 mil' : 'R$ 1 milhão'],
        ],
      )
    }
    case 43: {
      const p = 200,
        goal = two(1200, 1800)
      return data(
        'Acumulado · ' + M(p + x * y),
        diff(p + x * y - goal),
        'Saldo',
        p + x * y,
        'Meta',
        goal,
        M,
        [
          ['Falta no início', M(goal - p)],
          ['Aportes somados', M(x * y)],
        ],
      )
    }
    case 45: {
      const rate0 = two(1, 1.5)
      const a = (1 + rate0 / 100) ** x,
        b = (1 + y / 100) ** x
      return data(
        'Variação real · ' + percent(a, b),
        'Base 100 · arredondamento só na exibição',
        'Saldo',
        100 * a,
        'Preços',
        100 * b,
        num,
        [
          ['Alta nominal', pct(100 * (a - 1))],
          ['Inflação acumulada', pct(100 * (b - 1))],
        ],
      )
    }
    case 46: {
      return data(
        x <= y ? 'Chega a tempo' : 'Chega depois',
        x === y ? 'Mesmo dia' : (x > y ? 'Atraso' : 'Folga') + ' em meses · ' + Math.abs(x - y),
        'Liberação',
        x,
        'Uso',
        y,
        (z) => 'Mês ' + z,
      )
    }
    case 47: {
      const need = two(1600, 2200),
        p = two(12, 15)
      return data(
        'Pedido · ' + M(x ? p * x + y : 0),
        x === 0
          ? 'Sem pacotes, o frete ainda não é cobrado.'
          : (x * 750 >= need ? 'Sobram ' : 'Faltam ') + num(Math.abs(x * 750 - need)) + ' g',
        'Pedido',
        750 * x,
        'Necessário',
        need,
        (z) => num(z) + ' g',
        [
          ['Produtos', M(x * p)],
          ['Frete cobrado', M(x ? y : 0)],
        ],
      )
    }
    case 48: {
      return data(
        'Retorno · ' + percent(y, x),
        'Variação em reais · ' + M(y - x),
        'Compra',
        x,
        'Venda',
        y,
        M,
        [
          ['Variação', M(y - x)],
          ['Base', M(x)],
        ],
      )
    }
    default:
      throw Error('Simulação desconhecida.')
  }
}

export function model(scene, n, r, simulate = calculate, vision = false) {
  const v = scene.visual
  if (scene.kind === 'pair')
    return {
      ...scene,
      turn: true,
      calc: (s) => s.map((i) => (i < 0 ? '…' : v.cards[i][1])).join('    •    '),
    }
  if (scene.kind === 'review')
    return {
      ...scene,
      calc: (s) =>
        ['Sem evidências', 'Uma de duas', 'Duas evidências', 'Retire uma frase'][
          s.filter(Boolean).length
        ],
    }
  if (scene.kind === 'link') return { ...scene }
  const controls = v.controls.map((c) => ({ ...c, show: (x) => c.labels[c.values.indexOf(x)] }))
  const values = (s) => s.map((j, i) => controls[i].values[j])
  const read = (s) =>
    v.conta
      ? lerLaboratorioProprio(v.conta, v.dados, ...values(s))
      : vision
        ? calculate(n, r, ...values(s), true, scene.visual.opening)
        : simulate(n, r, ...values(s))
  const advanced = simulate !== calculate
  const comparison = n === 44
  const advancedSeries = (x, j) =>
    interest(comparison ? v.capital : x, comparison ? x / 100 : 0.1, j)[+(n !== 9)]
  return {
    ...scene,
    table: true,
    propria: Boolean(v.conta),
    weights: advanced && n === 45,
    turn: Boolean(scene.evidence),
    id: n,
    price: v.price,
    start: v.start,
    simple: n === 9,
    capital: v.capital,
    series: !v.series
      ? undefined
      : advanced
        ? advancedSeries
        : n === 26
          ? (x, i) => x * 1.1 ** i
          : n === 45
            ? (_, i) => 100 * (1 + (r ? 0.015 : 0.01)) ** i
            : (x, i) => interest(v.capital, x / 100, i)[+(n !== 9)],
    cost: advanced
      ? (j, x) => interest(v.capital, x / 100, j)[0]
      : (i, y) => 100 * (1 + y / 100) ** i,
    controls,
    values,
    read,
    calc: (s) => read(s)[0],
    explain: (s) => read(s)[1],
  }
}
export function readData(m, s) {
  const v = m.visual
  if (m.kind === 'link')
    return [...m.facts, ...m.ids.map((k) => m.rows[k][1] + '. ' + m.rows[k][2])]
  if (m.kind === 'pair') return [...v.cards.map((row) => row[1] + '. ' + row[2]), ...v.rows]
  if (m.kind === 'review') return v.items
  return [
    ...(m.hear || []),
    ...m.controls.map((c, i) => c.label + '. ' + c.show(c.values[s[i]]) + '.'),
    m.calc(s),
    m.explain(s),
    ...(m.id === 1 && m.price === 36 && s[0] + s[1] > 3 ? ['Acima do limite de três vendas.'] : []),
  ]
}
