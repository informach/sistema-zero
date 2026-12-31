import { ChartColumn } from 'lucide-react'
import { useState } from 'react'
import { avaliar, exibir, letra } from '../pessoal/contas'
import { B, escapar, Modal, usePC } from './ui'
export default function ChartPicker({ insert }) {
  const { files, close } = usePC(),
    sheets = files
      .filter((f) => f.type === 1 && !f.trash)
      .flatMap((f) =>
        f.data.map((page, pos) => ({ ...page, id: f.id + pos, label: `${f.name} · ${page.name}` })),
      )
  const [index, choose] = useState(0),
    [column, select] = useState(-1)
  const tab = sheets[index],
    values = avaliar([[], ...(tab?.rows || [])]).slice(1)
  const columns = Array.from(
    { length: Math.max(0, ...values.map((r) => r.length)) },
    (_, k) => k,
  ).filter((k) => values.some((r) => r[k]?.valor !== undefined))
  const k = columns.includes(column) ? column : columns.at(-1)
  const points = values
    .filter((row) => row[k]?.valor !== undefined && !/^total$/i.test(row[0]?.texto.trim()))
    .slice(0, 10)
  const max = Math.max(...points.map((row) => Math.abs(row[k].valor)), 1)
  const caption = (x) => (x?.texto && x.valor === undefined ? x.texto : `Coluna ${letra(k)}`)
  const title = caption(values[0]?.[k])
  const height = 110 + points.length * 54
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${height}" viewBox="0 0 960 ${height}"><rect width="100%" height="100%" fill="white"/><g font-family="Arial,sans-serif" fill="#0f1a33"><text x="36" y="48" font-weight="bold" font-size="30">${escapar(title.slice(0, 48))}</text>${points
    .map((row, i) => {
      const y = i * 54 + 84
      return `<text font-size="21" x="36" y="${y + 21}">${escapar(((k && row[0]?.texto) || String(i + 1)).slice(0, 18))}</text><rect x="272" width="490" height="26" rx="8" y="${y}" fill="#e9eef6"/><rect x="272" width="${(Math.abs(row[k].valor) / max) * 490}" height="26" rx="8" y="${y}" fill="${['#0b7a54', '#1b5cf3', '#6d3bf5', '#b55a00'][i % 4]}"/><text text-anchor="end" font-size="21" x="922" y="${y + 21}">${exibir(row[k].valor)}</text>`
    })
    .join('')}</g></svg>`
  const data = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  return (
    <Modal title="Gráfico da planilha" close={close}>
      {tab ? (
        <>
          <label>
            Planilha
            <select
              value={index}
              onChange={(e) => {
                choose(+e.target.value)
                select(-1)
              }}
            >
              {sheets.map((t, j) => (
                <option key={t.id} value={j}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          {points.length ? (
            <>
              <label>
                Coluna
                <select value={k} onChange={(e) => select(+e.target.value)}>
                  {columns.map((x) => (
                    <option key={x} value={x}>
                      {letra(x)} · {values[0]?.[x]?.texto}
                    </option>
                  ))}
                </select>
              </label>
              <img style={{ width: '100%' }} alt={title} src={data} />
              <p>O gráfico é uma cópia dos primeiros 10 valores, sem a linha de total.</p>
              <B
                className="kz-suite-primary"
                i={ChartColumn}
                onClick={() => {
                  close()
                  insert(data, title)
                }}
              >
                Inserir gráfico
              </B>
            </>
          ) : (
            <p>Preencha ao menos uma célula com um número.</p>
          )}
        </>
      ) : (
        <p>Crie uma planilha com dados numéricos para inserir um gráfico.</p>
      )}
    </Modal>
  )
}
