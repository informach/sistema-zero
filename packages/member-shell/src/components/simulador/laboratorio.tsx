import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  MessageCircle,
  Newspaper,
  Package,
  PiggyBank,
  ShoppingCart,
  Sprout,
  ThermometerSun,
  TicketPercent,
  Truck,
  Wallet,
} from 'lucide-react'
import { useState } from 'react'
import type { App, Tela } from './index'
import { useGrade } from './use-grade'

const fmt = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const reais = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export function Laboratorio({ c, s, act, app }: Tela & { app: App }) {
  const [filter, set] = useState(''),
    [sort, order] = useState(false)
  const celula = useGrade(10)
  const [scratch, setScratch] = useState(['', '', '', ''])
  const v = s.values,
    d = c.data,
    labels = c.labels
  const [a = 0, b = 0, e = 0, f = 0, g = 0] = d
  const val = (key: string) => Number(v[key] ?? 0)
  function choices(key: string, options: string[], base = 0) {
    return (
      <div className="sv-row" data-choice={key}>
        {options.map((x, i) => (
          <button
            key={x}
            type="button"
            aria-pressed={v[key] === String(i + base)}
            data-visited={!!v[`${key}:${i + base}`]}
            onClick={() => act(key, i + base)}
          >
            {key === 'voto' && <span className="sv-fruit" aria-hidden data-flavor={x} />}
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
    const max = Math.max(1, ...values.map(Math.abs), ...(c.model === 'temperatura' ? d : []))
    return names.map((x, i) => (
      <div className="sv-bar" data-negative={Number(values[i]) < 0} key={x}>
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
        <strong>Quanto custa levar a compra para casa?</strong>
        {num('quantidade', 'Caixas', 1, 5, 1)}
        <div className="sv-receipts">
          {[a, e].map((price, i) => (
            <button
              key={i ? 'b' : 'a'}
              type="button"
              className="sv-receipt"
              aria-label={i ? 'Carrinho B' : 'Carrinho A'}
              aria-pressed={v.produto === String(i)}
              onClick={() => act('produto', i)}
            >
              <b>
                <ShoppingCart />
                {i ? 'Carrinho B' : 'Carrinho A'}
              </b>
              <span>
                <Package />
                {n} × {reais(price)}
              </span>
              <span>
                <Truck /> + {reais(i ? f : b)}
              </span>
              {!!g && (
                <span>
                  <TicketPercent /> − {reais(i ? 0 : g)}
                </span>
              )}
              <strong>
                {v[`comparou:${i}`] || v.produto === String(i)
                  ? `Total · ${reais(i ? outra : total)}`
                  : 'Ver total'}
              </strong>
            </button>
          ))}
        </div>
        <p>
          Some a entrega uma vez por compra.{' '}
          {g > 0 && 'Retire o desconto do carrinho que tem cupom.'}
        </p>
      </div>
    )
  }
  if (c.model === 'banco')
    return (
      <div>
        <div className="sv-summary">
          <Wallet />
          Saldo de treino <strong>{reais(a - val('pix'))}</strong>
        </div>
        <p>Pix de brincadeira para a feira da reserva. Não use dados pessoais.</p>
        {v.pix ? (
          <div className="sv-note">
            ✓ Feira da reserva · − {reais(val('pix'))}
            <p>
              {reais(a)} − {reais(val('pix'))} = {reais(a - val('pix'))}
            </p>
            Use Desfazer para testar outro valor.
          </div>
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
                  act('pago', ev.target.value)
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
        <div className="sv-summary">
          <PiggyBank />
          Você começou com {reais(a)}
        </div>
        {num('periodos', c.model === 'juros' ? 'Períodos' : 'Semanas', 0, 8)}
        <fieldset className="sv-calendar" aria-label="Explore o tempo">
          {Array.from({ length: 9 }, (_, i) => (
            <button
              type="button"
              key={String(i + 1)}
              data-on={i <= n}
              aria-label={`${c.model === 'juros' ? 'Período' : 'Semana'} ${i}`}
              aria-pressed={i === n}
              onClick={() => act('periodos', i)}
            >
              {i === 0 ? <CalendarDays /> : i}
            </button>
          ))}
        </fieldset>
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
        <strong>Uma ação da feira · simulação</strong>
        {choices('mes', ['Compra', 'Dividendo', 'Venda'], 1)}
        {n > 0 && (
          <>
            <p>Compra · − {reais(a)}</p>
            {n >= 2 && <p>Dividendo recebido · + {reais(b)}</p>}
            {n >= 3 && <p>Venda · + {reais(e)}</p>}
            <div className="sv-summary">
              {-a + (n >= 2 ? b : 0) + (n >= 3 ? e : 0) < 0 ? <ArrowDown /> : <ArrowUp />}Mudança no
              caixa <strong>{reais(-a + (n >= 2 ? b : 0) + (n >= 3 ? e : 0))}</strong>
            </div>
          </>
        )}
      </div>
    )
  }
  if (c.model === 'jornal')
    return (
      <div>
        <div className="sv-summary">
          <Newspaper />
          Jornal da reserva · simulação
        </div>
        {choices(
          'linha',
          labels.map((_, i) => `Edição ${i + 1}`),
        )}
        {v.linha === undefined ? (
          <p>Abra uma edição para ler a notícia.</p>
        ) : (
          <article key={v.linha}>
            <strong>Edição {val('linha') + 1}</strong>
            <p>{labels[val('linha')]}</p>
          </article>
        )}
        {labels.every((_, i) => v[`linha:${i}`]) && (
          <p className="sv-note">Compare com a outra edição · {labels[val('linha') ? 0 : 1]}</p>
        )}
      </div>
    )
  if (c.model === 'geometria') {
    const w = Number(v.lado ?? 1),
      h = Number(v.altura ?? 1)
    return (
      <div className="sv-garden">
        <div>
          {num('lado', 'Largura', 1, 10)}
          {num('altura', 'Altura', 1, 10)}
          <p>Conte a partir do alto, à esquerda. Toque no último quadrado do canteiro.</p>
          <div className="sv-note">
            <strong>
              {w} × {h}
            </strong>
            <p>
              {w * h} {w * h === 1 ? 'quadradinho' : 'quadradinhos'} dentro
            </p>
            <p>{2 * (w + h)} lados na volta</p>
          </div>
        </div>
        <div
          className="sv-grid"
          role="group"
          aria-label="Canteiro. Use as setas para escolher e Enter para plantar."
        >
          {Array.from({ length: 100 }, (_, i) => (
            <button
              type="button"
              key={String(i + 1)}
              {...celula(i)}
              aria-pressed={i % 10 === w - 1 && Math.floor(i / 10) === h - 1}
              data-on={i % 10 < w && Math.floor(i / 10) < h}
              aria-label={`Canteiro ${(i % 10) + 1} por ${Math.floor(i / 10) + 1}`}
              onClick={() => act('canteiro', String(i))}
            >
              {i % 10 < w && Math.floor(i / 10) < h && <Sprout />}
            </button>
          ))}
        </div>
      </div>
    )
  }
  if (c.model === 'votos') {
    const i = val('total')
    return (
      <div>
        <div className="sv-summary" key={i} aria-live="polite">
          <MessageCircle />
          <strong>
            {i === d.length
              ? 'Todos os votos registrados.'
              : `Resposta ${i + 1} de ${d.length} · ${labels[d[i]!]}`}
          </strong>
        </div>
        <div className="sv-votes" role="img" aria-label={`${i} de ${d.length} votos registrados`}>
          {d.map((_, k) => (
            <i data-on={k < i} key={String(k + 1)} />
          ))}
        </div>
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
        {v.linha === undefined ? (
          <p>Escolha um dia para abrir o registro do tempo.</p>
        ) : (
          <>
            <div className="sv-summary">
              <ThermometerSun />
              {labels[day]} · {d[day * 2 + 1]} − {d[day * 2]} = {d[day * 2 + 1]! - d[day * 2]!} °C
            </div>
            {bars(['Mínima °C', 'Máxima °C'], [d[day * 2]!, d[day * 2 + 1]!])}
            <strong>Quanto variou em cada dia?</strong>
            <div className="sv-row">
              {labels.map((label, i) => (
                <span key={label} className="sv-note">
                  {label} · {v[`linha:${i}`] ? `${d[i * 2 + 1]! - d[i * 2]!} °C` : '?'}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    )
  }
  if (c.model !== 'tabela')
    return (
      <>
        <strong>Planilha de rascunho</strong>
        <p>Digite os números para somar.</p>
        {scratch.map((value, i) => (
          <label key={String(i + 1)} className="sv-row">
            A{i + 1}
            <input
              inputMode="decimal"
              value={value}
              onChange={(ev) => {
                const num = ev.target.value
                if (/^-?\d{0,6}([.,]\d{0,2})?$/.test(num))
                  setScratch(scratch.map((old, j) => (j === i ? num : old)))
              }}
            />
          </label>
        ))}
        <output className="sv-summary">
          Soma · {fmt(scratch.reduce((t, a) => t + (Number(a.replace(',', '.')) || 0), 0))}
        </output>
        <button
          type="button"
          onClick={() =>
            act(
              'salvar:pc',
              `tabela|Rascunho|${scratch.map((x, i) => `A${i + 1} = ${x || 0}`).join(' · ')}`,
              'Rascunho salvo em Arquivos.',
            )
          }
        >
          Salvar tabela
        </button>
      </>
    )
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
      {!rows.length && (
        <button type="button" onClick={() => set('')}>
          Ver todas as linhas
        </button>
      )}
      {choices('grafico', ['Somar coluna', 'Gráfico de barras', 'Média'], 1)}
      {v.grafico === '2'
        ? bars(
            rows.map((r) => r.x),
            rows.map((r) => r.y),
          )
        : v.grafico &&
          !!rows.length && (
            <output className="sv-summary">
              {v.grafico === '3' ? 'Média' : 'Soma'} {filter ? 'das linhas visíveis' : ''} ·
              {fmt(
                rows.reduce((t, r) => t + r.y, 0) /
                  (v.grafico === '3' ? Math.max(rows.length, 1) : 1),
              )}
            </output>
          )}
      {c.apps.includes('Arquivos') && (
        <button
          type="button"
          disabled={!rows.length}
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
      )}
    </div>
  )
}
