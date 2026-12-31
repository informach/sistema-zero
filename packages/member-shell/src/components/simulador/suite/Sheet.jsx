import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpAZ,
  Bold,
  ChartColumn,
  Copy,
  Download,
  FileUp,
  Filter,
  Italic,
  PaintBucket,
  Pencil,
  Percent,
  Plus,
  Printer,
  Redo2,
  Sigma,
  Table2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { avaliar, csv, endereco, exibir, importarCSV, letra } from '../pessoal/contas'
import { sheet } from './data'
import { useHistory } from './hooks'
import { Title } from './main'
import { B, download, escapar, Menu, pickFile, printable, Swatches, usePC, Zoom } from './ui'

const currency = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const key = (r, c) => endereco(r + 1, c)
const grid = (rows, n = 1, m = 1) =>
  Array.from({ length: Math.max(n, rows.length) }, (_, r) =>
    Array.from({ length: Math.max(m, ...rows.map((x) => x.length)) }, (_, c) => rows[r]?.[c] ?? ''),
  )
const focar = (input) => {
  input?.focus()
}
const compute = (rows) => avaliar([[], ...rows]).slice(1)
function Chart({ points, close, title }) {
  const max = Math.max(...points.map((x) => Math.abs(x[1])), 1),
    total = points.reduce((t, x) => t + x[1], 0)
  return (
    <aside className="kz-suite-chart">
      <div className="kz-suite-row">
        <ChartColumn size={20} />
        <h3>Gráfico</h3>
        <div className="kz-suite-flex" />
        <B i={X} t="Fechar gráfico" onClick={close} />
      </div>
      <h4>{title}</h4>
      {points.length ? (
        <>
          {points.map(([label, n], i) => (
            <div key={String(i + 1)} className="kz-suite-bar">
              <div className="kz-suite-row">
                {label}
                <div className="kz-suite-flex" />
                {exibir(n)}
              </div>
              <div>
                <div
                  style={{
                    width: `${(Math.abs(n) / max) * 100}%`,
                    background: ['#138964', '#487cf6', '#a783f6', '#ffae34', '#ef7878', '#31b9c5'][
                      i % 6
                    ],
                  }}
                />
              </div>
            </div>
          ))}
          <div className="kz-suite-sum">
            Soma dos valores <h2>{total.toLocaleString('pt-BR')}</h2>
          </div>
        </>
      ) : (
        <p>Selecione as células com valores numéricos para montar o gráfico.</p>
      )}
    </aside>
  )
}
export default function Sheet() {
  const { doc, notify, ask, create, positions, command } = usePC(),
    [tabs, update, undo, redo] = useHistory()
  const [idx, choose] = useState(positions.get(doc.id) || 0),
    i = Math.min(idx, tabs.length - 1),
    tab = tabs[i],
    rows = tab.rows,
    format = tab.format
  const [start, sel] = useState(command?.column ? [1, command.column] : [0, 0]),
    [end, extend] = useState(command?.column ? [1, command.column] : [0, 0]),
    [edit, setEdit] = useState(null),
    [z, zoom] = useState(100),
    [chart, draw] = useState(globalThis.innerWidth > 920 && tab.budget ? [1, 6, 3] : null),
    [dims, dimsSet] = useState([35, 14])
  const [filter, search] = useState('')
  const board = useRef(),
    formula = useRef()
  const [r, c] = start,
    at = key(r, c),
    val = rows[r]?.[c] || '',
    style = format[at] || {}
  const nr = Math.max(rows.length, dims[0]),
    nc = Math.max(dims[1], ...rows.map((row) => row.length))
  const values = useMemo(() => compute(rows), [rows])
  const range = [Math.min(r, end[0]), Math.max(r, end[0]), Math.min(c, end[1]), Math.max(c, end[1])]
  const [top, bottom, left, right] = range,
    inside = (y, x) => y >= top && y <= bottom && x >= left && x <= right
  useEffect(() => {
    positions.set(doc.id, i)
  }, [i, positions, doc.id])
  function save(obj) {
    update(tabs.map((t, n) => (n === i ? { ...t, ...obj } : t)))
  }
  function write(str, y = r, x = c) {
    if (str === (rows[y]?.[x] || '')) return
    const next = grid(rows, y + 1, x + 1)
    next[y][x] = str
    save({ rows: next })
  }
  function select(y, x, scroll = false) {
    const next = [Math.max(0, Math.min(nr - 1, y)), Math.max(0, Math.min(nc - 1, x))]
    sel(next)
    extend(next)
    setEdit(null)
    board.current.focus({ preventScroll: true })
    if (scroll)
      board.current
        .querySelector(`[data-id="${key(...next)}"]`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function switchTo(n) {
    search('')
    choose(n)
    select(0, 0)
    draw(null)
  }
  function apply(props) {
    const next = { ...format }
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const k = key(y, x)
        next[k] = { ...next[k], ...props }
      }
    save({ format: next })
  }
  function clear() {
    const next = grid(rows, bottom + 1, right + 1)
    next.forEach((row, y) => {
      row.forEach((_, x) => {
        if (inside(y, x)) row[x] = ''
      })
    })
    save({ rows: next })
  }
  function inputKeys(e) {
    if (['Enter', 'Tab', 'Escape'].includes(e.key)) {
      e.preventDefault()
      e.stopPropagation()
      const d = e.shiftKey ? -1 : 1
      if (e.key === 'Escape') {
        e.currentTarget.value = val
        select(r, c)
      } else {
        write(e.target.value)
        select(r + (e.key === 'Enter' ? d : 0), c + (e.key === 'Tab' ? d : 0), true)
      }
    }
  }
  function keydown(e) {
    if (e.target !== board.current || e.ctrlKey || e.altKey || e.metaKey) return
    const move = {
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      Tab: [0, e.shiftKey ? -1 : 1],
      Enter: [1, 0],
    }[e.key]
    if (move) {
      e.preventDefault()
      select(r + move[0], c + move[1], true)
    } else if (['Delete', 'Backspace'].includes(e.key)) clear()
    else if (e.key === 'F2') setEdit(val)
    else if (e.key.length === 1) {
      e.preventDefault()
      setEdit(e.key)
    }
  }
  function copy(e) {
    if (e.target !== board.current) return
    e.preventDefault()
    e.clipboardData.setData(
      'text/plain',
      values
        .slice(top, bottom + 1)
        .map((row) =>
          row
            .slice(left, right + 1)
            .map((v) => v.texto)
            .join('\t'),
        )
        .join('\n'),
    )
  }
  function paste(e) {
    if (e.target !== board.current) return
    e.preventDefault()
    const cells = e.clipboardData
      .getData('text/plain')
      .trimEnd()
      .split(/\r?\n/)
      .map((l) => l.split('\t'))
    const h = cells.length,
      w = Math.max(...cells.map((row) => row.length))
    if (h + r > 200 || w + c > 26) return notify('Limite de 200 linhas e 26 colunas.')
    const next = grid(rows, r + h, c + w)
    cells.forEach((row, y) => {
      row.forEach((s, x) => {
        next[y + r][x + c] = s
      })
    })
    save({ rows: next })
    extend([r + h - 1, c + w - 1])
  }
  function add() {
    update([...tabs, sheet([], `Página ${tabs.length + 1}`)])
    switchTo(tabs.length)
  }
  function addDim(k) {
    const d = [nr, nc]
    if (d[k] >= (k ? 26 : 200)) return notify('Tamanho máximo atingido')
    d[k]++
    dimsSet(d)
    setTimeout(() => {
      const node = board.current?.parentElement
      if (node) node[k ? 'scrollLeft' : 'scrollTop'] = k ? node.scrollWidth : node.scrollHeight
    }, 10)
  }
  function importCsv() {
    pickFile('.csv', (text, name) => create(1, [sheet(importarCSV(text))], name), notify)
  }
  function display(y, x) {
    const out = values[y]?.[x],
      fmt = format[key(y, x)]?.number ?? (tab.budget && x >= 2 && x <= 3 ? 'currency' : '')
    return out?.valor !== undefined
      ? fmt === 'currency'
        ? currency(out.valor)
        : fmt === 'percent'
          ? `${exibir(out.valor * 100)}%`
          : out.texto
      : out?.texto || ''
  }
  const downloads = [
    [
      'Exportar CSV',
      () =>
        download(
          `${doc.name}.csv`,
          '\uFEFF' +
            csv([[], ...rows])
              .split('\r\n')
              .slice(1)
              .join('\r\n'),
          'text/csv',
        ),
      Download,
    ],
    [
      'Imprimir ou salvar em PDF',
      () =>
        printable(
          '<style>body{font-family:Arial}td{border:1px solid #abc;padding:10px}table{border-collapse:collapse}tr:first-child{background:#e0f4eb}</style><h2>' +
            escapar(doc.name) +
            '</h2><table>' +
            rows
              .map(
                (row, y) =>
                  '<tr>' +
                  row.map((_, x) => `<td>${escapar(display(y, x))}</td>`).join('') +
                  '</tr>',
              )
              .join('') +
            '</table>',
        ),
      Printer,
    ],
  ]
  function graph() {
    command?.chart?.(!chart)
    if (chart) {
      draw(null)
      return
    }
    draw(top !== bottom ? [top, bottom, right] : [0, rows.length - 1, command?.column ?? c])
  }
  function sort(dir) {
    if (!rows.length) return
    let a = top === bottom ? 1 : top,
      b = top === bottom ? rows.length - 1 : bottom
    if (top === bottom && /total/i.test(rows[b]?.[0])) b--
    const order = rows.map((_, y) => y)
    order.splice(
      a,
      b - a + 1,
      ...order
        .slice(a, b + 1)
        .sort(
          (u, v) =>
            dir *
            ((values[u]?.[c]?.valor ?? NaN) - (values[v]?.[c]?.valor ?? NaN) ||
              String(rows[u][c] || '').localeCompare(rows[v][c] || '', 'pt-BR')),
        ),
    )
    const fmt = { ...format }
    const next = order.map((old, y) =>
      rows[old].map((val, x) => {
        fmt[key(y, x)] = format[key(old, x)]
        return val.startsWith('=')
          ? val.replace(/([A-Z])(\d+)/g, (m, l, n) => (+n === old + 1 ? l + (y + 1) : m))
          : val
      }),
    )
    save({ rows: next, format: fmt })
  }
  function func(name) {
    const y = bottom === top ? r : bottom + 1,
      x = c
    if (y >= nr) return notify('Adicione outra linha.')
    if (top === bottom && !y)
      return notify('Selecione os valores ou escolha uma célula abaixo deles.')
    if (top !== bottom && rows[y]?.[x])
      return notify('Libere a célula abaixo da seleção para inserir o resultado.')
    select(y, x, true)
    const s =
      '=' +
      name +
      '(' +
      key(top === bottom ? (values[0]?.[c]?.valor === undefined && r > 1 ? 1 : 0) : top, c) +
      ':' +
      key(Math.max(0, y - 1), c) +
      ')'
    if (top === bottom) setEdit(s)
    else write(s, y, x)
  }
  const funcs = ['SOMA', 'MÉDIA', 'MÍNIMO', 'MÁXIMO'].map((f) => [f, () => func(f)])
  const dataMenu = [
    [
      'Filtrar linhas',
      () => ask('Filtrar linhas', 'Mostrar linhas que contêm', filter, search, 'Filtrar'),
      Filter,
    ],
    filter && ['Remover filtro', () => search(''), X],
    ['Importar CSV', importCsv, FileUp],
    ['Ordenar crescente', () => sort(1), ArrowUpAZ],
    ['Ordenar decrescente', () => sort(-1), ArrowDownAZ],
    [
      'Novo fluxo de caixa',
      () =>
        create(
          1,
          [
            sheet([
              ['Período', 'Receitas', 'Despesas', 'Saldo'],
              ['Janeiro', '0', '0', '=B2-C2'],
              ['Fevereiro', '0', '0', '=D2+B3-C3'],
            ]),
          ],
          'Fluxo de caixa',
        ),
      Table2,
    ],
  ]
  const tabMenu = [
    [
      'Renomear página',
      () => ask('Renomear página', 'Nome', tab.name, (name) => save({ name })),
      Pencil,
    ],
    [
      'Duplicar página',
      () => {
        update([...tabs, { ...tab, name: `${tab.name} (cópia)` }])
        switchTo(tabs.length)
      },
      Copy,
    ],
    [
      'Excluir página',
      tabs.length > 1
        ? () => {
            update(tabs.filter((_, n) => n !== i))
            switchTo(0)
          }
        : null,
      Trash2,
    ],
  ]
  let pts = [],
    sum = 0
  values.forEach((row, y) => {
    row.forEach(({ valor }, x) => {
      if (valor === undefined) return
      if (inside(y, x)) sum += valor
      if (
        chart &&
        y >= chart[0] &&
        y <= chart[1] &&
        x === chart[2] &&
        !(x > 0 && /^total$/i.test(row[0]?.texto.trim()))
      )
        pts.push([(x && row[0]?.texto) || key(y, x), valor])
    })
  })
  return (
    <>
      <Title
        menus={[
          [
            'Editar',
            [
              ['Desfazer', undo],
              ['Refazer', redo],
              ['Limpar seleção', clear],
            ],
          ],
          [
            'Inserir',
            [
              ['Nova página', add, Plus],
              ['Linha no final', () => addDim(0)],
              ['Coluna no final', () => addDim(1)],
              ['Gráfico', graph, ChartColumn],
            ],
          ],
          ['Dados', dataMenu],
          ['Fórmulas', funcs],
        ]}
        downloads={downloads}
      />
      <div className="kz-suite-toolbar">
        <B t="Desfazer" i={Undo2} disabled={!undo} onClick={undo} />
        <B t="Refazer" i={Redo2} disabled={!redo} onClick={redo} />
        <B t="Imprimir" i={Printer} onClick={downloads[1][1]} />
        <i className="kz-suite-sep" />
        <Menu
          className="kz-suite-field"
          items={[
            ['Automático', () => apply({ number: 'plain' })],
            ['Moeda', () => apply({ number: 'currency' })],
            ['Percentual', () => apply({ number: 'percent' })],
          ]}
        >
          {{ currency: 'Moeda', percent: 'Percentual' }[style.number] || 'Automático'}
        </Menu>
        <B t="Moeda" onClick={() => apply({ number: 'currency' })}>
          R$
        </B>
        <B t="Percentual" i={Percent} onClick={() => apply({ number: 'percent' })} />
        <i className="kz-suite-sep" />
        <B i={Bold} t="Negrito" active={style.bold} onClick={() => apply({ bold: !style.bold })} />
        <B
          i={Italic}
          t="Itálico"
          active={style.italic}
          onClick={() => apply({ italic: !style.italic })}
        />
        {['color', 'background'].map((name, j) => (
          <Menu
            key={name}
            i={j ? PaintBucket : null}
            t={j ? 'Preenchimento' : 'Cor do texto'}
            arrow={false}
            items={(done) => (
              <Swatches
                pick={(col) => {
                  apply({ [name]: col })
                  done()
                }}
                clear={() => {
                  apply({ [name]: '' })
                  done()
                }}
              />
            )}
          >
            {!j && (
              <span
                className="kz-suite-ink"
                style={{ borderColor: style.color || 'var(--kz-verde)' }}
              >
                A
              </span>
            )}
          </Menu>
        ))}
        <i className="kz-suite-sep" />
        {[AlignLeft, AlignCenter, AlignRight].map((I, n) => (
          <B
            key={['left', 'center', 'right'][n]}
            i={I}
            t={['Esquerda', 'Centro', 'Direita'][n]}
            onClick={() => apply({ textAlign: ['left', 'center', 'right'][n] })}
          />
        ))}
        <i className="kz-suite-sep" />
        <Menu i={Sigma} items={funcs}>
          Funções
        </Menu>
        <B i={ChartColumn} active={!!chart} onClick={graph}>
          Gráfico
        </B>
        <B i={FileUp} onClick={importCsv}>
          Importar CSV
        </B>
      </div>
      <div className="kz-suite-formula kz-suite-row">
        {filter && (
          <B i={X} t="Remover filtro" onClick={() => search('')}>
            {filter}
          </B>
        )}
        <strong>
          {at}
          {start.join() !== end.join() ? `:${key(...end)}` : ''}
        </strong>
        <i>ƒx</i>
        <input
          key={at + val}
          aria-label="Fórmula ou valor"
          ref={formula}
          defaultValue={val}
          onKeyDown={inputKeys}
          onBlur={(e) => write(e.target.value)}
        />
        {values[r]?.[c]?.erro}
      </div>
      <div className="kz-suite-sheetarea">
        <div className="kz-suite-board">
          <table
            style={{ zoom: z / 100 }}
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: grade editável com navegação por setas, seleção e colagem (ARIA grid).
            role="grid"
            aria-label="Células da planilha"
            ref={board}
            tabIndex={0}
            onKeyDown={keydown}
            onCopy={copy}
            onPaste={paste}
          >
            <thead>
              <tr>
                <th> Nº </th>
                {Array.from({ length: nc }, (_, x) => (
                  <th
                    key={letra(x)}
                    className={x === c ? 'kz-suite-chosen' : ''}
                    onClick={() => {
                      select(0, x)
                      extend([Math.max(0, rows.length - 1), x])
                    }}
                  >
                    {letra(x)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: nr }, (_, y) => (
                <tr
                  key={String(y + 1)}
                  hidden={
                    !!filter &&
                    y > 0 &&
                    !values[y]?.some((v) => v.texto.toLowerCase().includes(filter.toLowerCase()))
                  }
                >
                  <th
                    className={r === y ? 'kz-suite-chosen' : ''}
                    onClick={() => {
                      select(y, 0)
                      extend([y, nc - 1])
                    }}
                  >
                    {y + 1}
                  </th>
                  {Array.from({ length: nc }, (_, x) => {
                    const id = key(y, x),
                      f = format[id] || {},
                      value = display(y, x),
                      sel = id === at
                    return (
                      <td
                        data-id={id}
                        key={id}
                        title={values[y]?.[x]?.erro || (val && rows[y]?.[x]) || value}
                        className={[
                          tab.budget && y === 7 && x < 5 ? 'kz-suite-total' : '',
                          y === 0 && value ? 'kz-suite-thead' : '',
                          sel ? 'kz-suite-cell' : inside(y, x) ? 'kz-suite-range' : '',
                        ].join(' ')}
                        style={{
                          textAlign:
                            f.textAlign || (values[y]?.[x]?.valor !== undefined ? 'right' : ''),
                          background: f.background,
                          color: f.color,
                          fontWeight: f.bold ? 950 : undefined,
                          fontStyle: f.italic ? 'italic' : '',
                        }}
                        onPointerDown={(e) => {
                          if (e.target.tagName === 'INPUT') return
                          if (e.shiftKey) extend([y, x])
                          else select(y, x)
                        }}
                        onPointerEnter={(e) => {
                          if (e.buttons === 1) extend([y, x])
                        }}
                        onDoubleClick={() => setEdit(rows[y]?.[x] || '')}
                      >
                        {sel && edit != null ? (
                          <input
                            ref={focar}
                            defaultValue={edit}
                            onBlur={(e) => {
                              write(e.target.value)
                              setEdit(null)
                            }}
                            onKeyDown={inputKeys}
                          />
                        ) : tab.budget && x === 4 && y > 0 && value ? (
                          <span className={`kz-suite-tag kz-suite-tag${value}`}>{value}</span>
                        ) : (
                          value
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {chart && (
          <Chart
            points={pts}
            title={
              tab.budget && chart[2] === 3
                ? 'Despesas por categoria'
                : rows[0]?.[chart[2]] || `Coluna ${letra(chart[2])}`
            }
            close={graph}
          />
        )}
      </div>
      <footer className="kz-suite-tabs">
        <B t="Nova página" i={Plus} onClick={add} />
        {tabs.map((t, k) => (
          <B key={String(k + 1)} active={i === k} onClick={() => switchTo(k)}>
            {t.name}
          </B>
        ))}
        <Menu t="Opções da página" items={tabMenu} />
        <div className="kz-suite-flex" />
        <span>Soma · {exibir(sum)}</span>
        <i className="kz-suite-sep" />
        <Zoom z={z} set={zoom} />
      </footer>
    </>
  )
}
