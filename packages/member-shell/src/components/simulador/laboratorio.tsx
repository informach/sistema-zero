import { useState } from 'react'
import type { App, Tela } from './index'

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const reais = (n: number) => `R$ ${fmt(n)}`
export function Laboratorio({ c, s, act, app }: Tela & { app: App }) {
  const [filter, set] = useState(''),
    [sort, order] = useState(false)
  const v = s.values,
    d = c.data,
    labels = c.labels
  const [a = 0, b = 0, e = 0, f = 0, g = 0] = d
  const val = (key: string) => Number(v[key] ?? 0)
  function choices(key: string, options: string[], base = 0) {
    return (
      <div className="sv-row">
        {options.map((x, i) => (
          <button
            key={x}
            type="button"
            aria-pressed={v[key] === String(i + base)}
            onClick={() => act(key, i + base)}
          >
            {x}
          </button>
        ))}
      </div>
    )
  }
  function num(key: string, label: string, min: number, max: number, initial = min) {
    const n = Number(v[key] ?? initial)
    return (
      <div className="sv-row">
        <strong>{label}</strong>
        <button
          type="button"
          aria-label={`Diminuir ${label}`}
          disabled={n <= min}
          onClick={() => act(key, n - 1)}
        >
          −
        </button>
        <output>{n}</output>
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          disabled={n >= max}
          onClick={() => act(key, n + 1)}
        >
          +
        </button>
      </div>
    )
  }
  function bars(names: string[], values: number[]) {
    const max = Math.max(1, ...values.map(Math.abs))
    return names.map((x, i) => (
      <div className="sv-bar" key={x}>
        <span>{x}</span>
        <span>
          <i style={{ width: `${(Math.abs(values[i] ?? 0) * 100) / max}%` }} />
        </span>
        <strong>{fmt(values[i] ?? 0)}</strong>
      </div>
    ))
  }
  if (c.model === 'loja') {
    const n = Number(v.quantidade ?? 1),
      total = a * n + b - g,
      outra = e * n + f
    return (
      <div>
        <strong>Mesma compra · lojas fictícias</strong>
        {num('quantidade', 'Caixas', 1, 5, 1)}
        <p>
          A · {reais(a)} cada + {reais(b)} de entrega {g > 0 ? `− ${reais(g)} de desconto` : ''}
        </p>
        <p>
          B · {reais(e)} cada + {reais(f)} de entrega
        </p>
        {choices('produto', ['Carrinho A', 'Carrinho B'])}
        {v.produto && (
          <div className="sv-note">Total com entrega · {reais(val('produto') ? outra : total)}</div>
        )}
      </div>
    )
  }
  if (c.model === 'banco')
    return (
      <div>
        <strong>Conta de treino · saldo {reais(a - val('pix'))}</strong>
        <p>Pix de brincadeira para a feira da reserva. Não use dados pessoais.</p>
        {v.pix ? (
          <p>✓ Feira da reserva · − {reais(val('pix'))}</p>
        ) : (
          <div className="sv-row">
            <label>
              Valor em reais{' '}
              <input
                type="number"
                min={1}
                max={a}
                value={v.pago ?? ''}
                onChange={(ev) => {
                  if (ev.target.value) act('pago', ev.target.value)
                }}
              />
            </label>
            <button type="button" disabled={!v.pago} onClick={() => act('pix', v.pago!)}>
              Confirmar Pix simulado
            </button>
          </div>
        )}
      </div>
    )
  if (c.model === 'juros' || c.model === 'orcamento') {
    const n = val('periodos'),
      simple = a + (n * a * b) / 100,
      compound = a * (1 + b / 100) ** n
    return (
      <div>
        <strong>Começo · {reais(a)}</strong>
        {num('periodos', c.model === 'juros' ? 'Períodos' : 'Semanas', 0, 8)}
        {c.model === 'juros' ? (
          <>
            <p>Taxa de {b}% por período. Na segunda linha, o rendimento também passa a render.</p>
            {bars(['Base inicial', 'Base atual'], [simple, compound])}
          </>
        ) : (
          <>
            <p>Entrada de {reais(b)} por semana.</p>
            {bars(['Já havia', 'Depósitos', 'Total'], [a, n * b, a + n * b])}
          </>
        )}
      </div>
    )
  }
  if (c.model === 'bolsa') {
    const n = val('mes')
    return (
      <div>
        <strong>Feira fictícia · uma ação</strong>
        {choices('mes', ['Compra', 'Dividendo', 'Venda'], 1)}
        {n > 0 && (
          <>
            <p>Compra · − {reais(a)}</p>
            {n >= 2 && <p>Dividendo recebido · + {reais(b)}</p>}
            {n >= 3 && <p>Venda · + {reais(e)}</p>}
            {bars(['Variação no caixa'], [-a + (n >= 2 ? b : 0) + (n >= 3 ? e : 0)])}
          </>
        )}
      </div>
    )
  }
  if (c.model === 'jornal')
    return (
      <div>
        <strong>Jornal da reserva · simulação</strong>
        {choices(
          'linha',
          labels.map((_, i) => `Edição ${i + 1}`),
        )}
        <article>{labels[val('linha')]}</article>
      </div>
    )
  if (c.model === 'geometria') {
    const w = Number(v.lado ?? 1),
      h = Number(v.altura ?? 1)
    return (
      <div>
        {num('lado', 'Largura', 1, 10)}
        {num('altura', 'Altura', 1, 10)}
        <div className="sv-grid">
          {Array.from({ length: 100 }, (_, i) => (
            <span key={String(i + 1)} data-on={i % 10 < w && Math.floor(i / 10) < h} />
          ))}
        </div>
        <p>
          Área de {w * h} quadradinhos · contorno de {2 * (w + h)} lados de quadradinho
        </p>
      </div>
    )
  }
  if (c.model === 'votos') {
    const i = val('total')
    return (
      <div>
        <strong>
          {i === d.length
            ? 'Todos os votos registrados.'
            : `Resposta ${i + 1} de ${d.length} · ${labels[d[i]!]}`}
        </strong>
        {i < d.length && choices('voto', labels)}
        {bars(
          labels,
          labels.map((_, n) => d.slice(0, i).filter((k) => k === n).length),
        )}
      </div>
    )
  }
  if (c.model === 'temperatura') {
    const day = val('linha')
    return (
      <div>
        {choices('linha', labels)}
        {bars(['Mínima °C', 'Máxima °C'], [d[day * 2]!, d[day * 2 + 1]!])}
        <strong>Variação · {d[day * 2 + 1]! - d[day * 2]!} °C</strong>
      </div>
    )
  }
  const rows = labels
    .map((x, i) => ({ x, i, y: val(`cel:${i}`) }))
    .filter((r) => r.x.toLowerCase().includes(filter.toLowerCase()))
  if (sort) rows.sort((x, y) => y.y - x.y)
  return (
    <div>
      <strong>{app} · copie os dados da ficha para a coluna B</strong>
      <div className="sv-row">
        <input
          aria-label="Filtrar"
          placeholder="Filtrar linhas"
          value={filter}
          onChange={(ev) => set(ev.target.value)}
        />
        <button type="button" aria-pressed={sort} onClick={() => order(!sort)}>
          Maior primeiro
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>A</th>
            <th>Ficha</th>
            <th>B</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.i}>
              <th>{r.x}</th>
              <td>{d[r.i]}</td>
              <td>
                <input
                  inputMode="decimal"
                  aria-label={r.x}
                  value={v[`cel:${r.i}`] ?? ''}
                  onChange={(ev) => act(`cel:${r.i}`, ev.target.value)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {choices('grafico', ['Somar coluna', 'Gráfico de barras', 'Média'], 1)}
      {v.grafico === '2'
        ? bars(
            rows.map((r) => r.x),
            rows.map((r) => r.y),
          )
        : v.grafico && (
            <output>
              {fmt(
                rows.reduce((t, r) => t + r.y, 0) /
                  (v.grafico === '3' ? Math.max(rows.length, 1) : 1),
              )}
            </output>
          )}
      <button
        type="button"
        onClick={() =>
          act(
            'salvar:pc',
            `tabela|Dados|${rows.map((r) => `${r.x} ${r.y}`).join(', ')}`,
            'Tabela salva em Arquivos.',
          )
        }
      >
        Salvar tabela
      </button>
    </div>
  )
}
