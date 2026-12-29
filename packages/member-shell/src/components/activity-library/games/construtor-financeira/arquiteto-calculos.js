import { lerLaboratorioProprio } from '@sistemazero/core/activity-games/laboratorios-proprios'
import { escalaDaConta, escalaDoDinheiro } from './escala-do-dinheiro'

export const M = (valor) => {
  const x = valor * escalaDoDinheiro()
  return (Math.abs(x) < 0.005 ? 0 : x)
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/,00$/, '')
    .replace(/\u00a0/g, ' ')
}
export const num = (x) =>
  (Math.abs(x) < 0.005 ? 0 : x).toLocaleString('pt-BR', { maximumFractionDigits: 2 })
export const pct = (x) => num(x) + '%'
export const mil = (x) => (x ? (M(x) + ' mil').replace(/^R\$ 1\.000 mil$/, 'R$ 1 milhão') : M(0))
const diff = (x) =>
  Math.abs(x) < 0.001 ? 'Valor exato' : (x < 0 ? 'Faltam ' : 'Sobram ') + M(Math.abs(x))
const interest = (p, i, x) => [p * (1 + i * x), p * (1 + i) ** x]
function calculate(n, r, x, y) {
  const two = (a, b) => (r ? b : a)
  const data = (out, caption, name, a, label, b, fmt = M, extra = []) => [
    out,
    caption,
    [name, a, fmt(a)],
    [label, b, fmt(b)],
    extra,
  ]
  switch (n) {
    case 1: {
      const limit = r ? 120 : 90,
        cap = r ? 100 : 90
      const v = 15 * x + 30 * y
      return data(
        v > cap ? 'Acima do limite · ' + M(v - cap) : 'Livre para gastar · ' + M(cap - v),
        'Saldo do caixa · ' + M(limit - v) + (r ? '  •  Reserva · ' + M(20) : ''),
        'Cartazes',
        x * 15,
        'Kits',
        y * 30,
        M,
        [
          ['Caixa inicial', M(limit)],
          ['Compra', M(v)],
          ['Limite de compra', M(cap)],
        ],
      )
    }
    case 4:
    case 43: {
      const project = n === 43,
        t = project ? two(450, 390) : two(180, 150)

      return data(
        'Saldo livre · ' + M(t - x - y),
        x + y > t ? 'O plano precisa de ajuste.' : 'Já separado · ' + M(x + y),
        'Disponível',
        t,
        'Destinos',
        x + y,
        M,
        [
          ['Antes das despesas', M(project ? 1200 : 280)],
          ['Despesas', M((project ? 1200 : 280) - t)],
          ['Sobra', M(t - x - y)],
        ],
      )
    }
    case 5:
    case 47: {
      const freight = n === 47,
        need = freight ? two(1500, 1600) : two(6, 11),
        a = freight ? two(750, 675) : 6,
        b = freight ? two(1000, 800) : 10
      const cost = (x, y) =>
        freight ? [12 * x + (r && x ? 4 : 0), 15 * y + (r && y ? 8 : 0)] : [18 * x, 25 * y]
      const units = (u) => num(u) + (freight ? ' g' : ' canetas')

      const [p, q] = cost(x, y)
      return data(
        'A · ' + M(p) + '   /   B · ' + M(q),
        freight
          ? r
            ? 'Peso útil por pacote · A 675 g  /  B 800 g'
            : 'Cada pedido deve atingir 1.500 g sozinho.'
          : 'Por caneta · A ' + M(3) + '  /  B ' + M(2.5),
        'Oferta A',
        x * a,
        'Oferta B',
        y * b,
        units,
        [
          ['Custo A', M(p)],
          ['Custo B', M(q)],
          ['Meta por oferta', units(need)],
        ],
      )
    }
    case 6: {
      const base = r ? 120 : 60
      return data(
        'Acumulado · ' + M(base + x * y),
        diff(base + x * y - 420),
        'Poupado',
        base + x * y,
        'Meta',
        420,
        M,
        [
          ['Saldo inicial', M(base)],
          ['Novos aportes', M(x * y)],
        ],
      )
    }
    case 7: {
      const t = r ? 240 : 160
      return data(
        pct((100 * x) / t) + ' da verba',
        'Fração decimal · ' + (x / t).toLocaleString('pt-BR', { maximumFractionDigits: 5 }),
        'Uso',
        x,
        'Total',
        t,
        M,
        [['Cálculo', num(x * escalaDaConta()) + ' ÷ ' + num(t * escalaDaConta())]],
      )
    }
    case 8: {
      const a = 200 - 2 * x,
        b = a * (1 + y / 100)
      return data(
        'Preço final · ' + M(b),
        'Aumento em reais · ' + M(b - a),
        'Após desconto',
        a,
        'Após alta',
        b,
        M,
        [
          ['Desconto', M(2 * x)],
          ['Variação total', pct((b - 200) / 2)],
        ],
      )
    }
    case 9: {
      const p = r ? 600 : 500,
        goal = r ? 72 : 30
      return data(
        'Montante · ' + M(p + (p * x * y) / 100),
        'Juro por mês · ' + M((p * x) / 100),
        'Juro acumulado',
        (p * x * y) / 100,
        'Alvo de juros',
        goal,
        M,
        [
          ['Capital', M(p)],
          ['Juro mensal', M((p * x) / 100)],
        ],
      )
    }
    case 10: {
      const p = 200
      const base = p * 1.1 ** Math.max(0, x - 1),
        v = p * 1.1 ** x
      return data(
        'Juro do mês · ' + M(v - base),
        'Saldo após ' + x + (x === 1 ? ' mês' : ' meses') + ' · ' + M(v),
        'Base do mês',
        base,
        'Saldo final',
        v,
        M,
        [1, 2, 3, 4, 5, 6].map((k) => ['Juro do mês ' + k, M(20 * 1.1 ** (k - 1))]),
      )
    }
    case 44: {
      const p = 1000,
        i = 0.01
      const rates = (_, k) => interest(p, i, k)
      const [a, b] = rates(0, x)
      return data(
        'Diferença · ' + M(b - a),
        x > 1
          ? 'Nos compostos, os juros anteriores também rendem.'
          : 'Os dois regimes partem do mesmo capital.',
        'Simples',
        a,
        'Compostos',
        b,
      )
    }
    case 12:
    case 25: {
      const cost = n === 25 ? two(2, 4) : 0,
        prices = r ? 10 : 5,
        price = 100 + prices
      return data(
        'Variação real · ' + pct(100 * ((100 + x - cost) / price - 1)),
        (cost ? 'Antes dos custos · ' : 'Renda · ') + M(100 + x),
        cost ? 'Líquido' : 'Renda',
        100 + x - cost,
        'Cesta',
        price,
        M,
        [
          ...(cost ? [['Custo', M(cost)]] : []),
          ['Poder de compra', M(((100 + x - cost) * 100) / price) + ' de hoje'],
        ],
      )
    }
    case 11: {
      const p = r ? 360 : 240,
        count = r ? 6 : 4
      return data(
        'Total · ' + M(x * count),
        'Diferença para o preço à vista · ' + M(x * count - p),
        'À vista',
        p,
        'Parcelado',
        x * count,
        M,
        [
          ['Parcelas', count],
          ['Prestação', M(x)],
        ],
      )
    }
    case 14: {
      const price = r ? 15 : 12
      return data(
        'Valor vendido · ' + M(price * x),
        'Por peça · ' + M(price),
        'Anterior',
        120,
        'Agora',
        price * x,
        M,
        [
          ['Quantidade', x],
          ['Preço por peça', M(price)],
        ],
      )
    }
    case 18: {
      const idx = r ? 8 : 10
      return data(
        'Taxa do contrato · ' + pct((idx * x) / 100),
        'Saldo bruto · ' + M(1000 + (idx * x) / 10),
        'CDI em reais',
        idx * 10,
        'Juros',
        (idx * x) / 10,
        M,
        [
          ['Referência', pct(idx)],
          ['Multiplicador', num(x / 100)],
        ],
      )
    }
    case 40: {
      const cost = r ? 6 : 0,
        units = r ? 5 : 3,
        change = r ? -2 : -4
      return data(
        'Resultado líquido · ' + M(units * (change + x) - cost),
        'Total distribuído · ' + M(units * x),
        'Total pago',
        units * 100 + cost,
        'Total recebido',
        units * (100 + change + x),
        M,
        [
          ['Cotas', units],
          ['Compra', M(units * 100)],
          ['Venda', M(units * (100 + change))],
          ['Distribuições', M(x * units)],
          ['Custos do pedido', M(cost)],
        ],
      )
    }
    case 23: {
      const cost = r ? 2 : 0,
        price = 50
      return data(
        'Resultado líquido · ' + M(x - cost - 6),
        'Venda · ' + M(price - 6) + '   /   Recebimentos · ' + M(x),
        'Total pago',
        price + cost,
        'Total recebido',
        price - 6 + x,
        M,
        [
          ['Compra', M(price)],
          ['Custos', M(cost)],
          ['Venda', M(price - 6)],
          ['Distribuição', M(x)],
        ],
      )
    }
    case 26: {
      const t = r ? 2 : 1
      return data(
        'Diferença na data futura · ' + M(x - 200 * 1.05 ** t),
        'Prazo · ' + t + (r ? ' meses' : ' mês') + '   /   Taxa · 5% ao mês',
        'Hoje → futuro',
        200 * 1.05 ** t,
        'Proposta',
        x,
        M,
        [['Início', M(200)], ['Mês 1', M(210)], ...(r ? [['Mês 2', M(220.5)]] : [])],
      )
    }
    case 42: {
      const global = r ? 180 : 1000,
        cap = Math.min(global, 250)
      return data(
        'Fora da cobertura · ' + mil(Math.max(0, 160 + x - cap)),
        'Pagável no cenário · ' + mil(Math.min(cap, x + 160)),
        'Soma',
        160 + x,
        'Limite efetivo',
        cap,
        mil,
        [
          ['Teto do grupo', mil(250)],
          ['Limite global livre', mil(global)],
        ],
      )
    }
    case 45: {
      const u = r ? 20 : 10,
        v = r ? -10 : 0,
        w = (x) => (u * x + v * (100 - x)) / 100
      return data(
        'Variação da cesta · ' + pct(w(x)),
        'Novo custo · ' + M(100 + w(x)),
        'Alimentos',
        x,
        'Transporte',
        100 - x,
        pct,
        [
          ['Mudança em alimentos', M((u * x) / 100)],
          ['Mudança em transporte', M((v * (100 - x)) / 100)],
        ],
      )
    }
    case 46: {
      const need = r ? 5 : 3,
        delay = r ? 1 : 0
      return data(
        'Crédito · ' + (x + delay ? 'fim do mês ' + (x + delay) : 'hoje'),
        x + delay > need
          ? 'Chega tarde'
          : x + delay === need
            ? 'No limite da data'
            : 'Antes da data',
        'Crédito',
        x + delay,
        'Uso',
        need,
        (k) => 'Mês ' + k,
        [
          ['Carência', x + ' meses'],
          ['Tempo de crédito', delay + (delay === 1 ? ' mês' : ' meses')],
        ],
      )
    }
    default:
      throw Error('Simulação desconhecida.')
  }
}

export function model(scene, n, r) {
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
    v.conta ? lerLaboratorioProprio(v.conta, v.dados, ...values(s)) : calculate(n, r, ...values(s))
  return {
    ...scene,
    table: true,
    propria: Boolean(v.conta),
    turn: Boolean(scene.evidence),
    weights: n === 45,
    curve: v.curve,
    rates: (_, t) => interest(1000, 0.01, t),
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
  ]
}
