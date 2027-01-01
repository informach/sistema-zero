import { Printer } from 'lucide-react'
import { useState } from 'react'
import { avaliar } from '../pessoal/contas'
import { seguro } from './seguro'
import { B, escapar, Modal, printable, Tile, usePC } from './ui'

const styles = `
body{font:16px/1.5 Arial,sans-serif;color:#0f1a33;margin:0 auto;max-width:760px}
h2{color:#5331b6} section+section{break-before:page}img{display:block;width:100%;max-height:55vh;object-fit:contain}
section{overflow-wrap:anywhere}table{border-collapse:collapse;font-size:13px;table-layout:fixed;width:100%}td,th{border:1px solid #b9c6d9;padding:5px}
tr:first-child{background:#dff3ea}h1,h2{break-after:avoid}.slidePage{margin:24px 0;break-inside:avoid;border:1px solid #d6deea;border-radius:12px;padding:18px}
`
function html({ data, name, type }) {
  let body = ''
  if (type === 0) body = seguro(data)
  if (type === 1)
    body =
      '<h1>' +
      escapar(name) +
      '</h1>' +
      data
        .map(
          (page) =>
            '<h2>' +
            escapar(page.name) +
            '</h2><table>' +
            avaliar([[], ...page.rows])
              .slice(1)
              .map((row) => `<tr>${row.map((v) => `<td>${escapar(v.texto)}</td>`).join('')}</tr>`)
              .join('') +
            '</table>',
        )
        .join('')
  if (type === 2)
    body =
      '<h1>' +
      escapar(name) +
      '</h1>' +
      data
        .map(
          (s) =>
            '<div class="slidePage"><h2>' +
            escapar(s.title) +
            '</h2><p>' +
            escapar(s.body) +
            '</p>' +
            (s.image && s.layout !== 2 ? `<img src="${escapar(s.image)}">` : '') +
            '</div>',
        )
        .join('')
  return `<section>${body}</section>`
}
export default function Delivery() {
  const { files, close } = usePC(),
    [ids, set] = useState([])
  return (
    <Modal close={close} title="Preparar entrega">
      <p>Escolha os trabalhos para reunir em um PDF. Comentários e notas privadas ficam de fora.</p>
      {files
        .filter((f) => !f.trash && f.type < 3)
        .map((f) => (
          <label className="kz-suite-row kz-suite-delivery" key={f.id}>
            <input
              type="checkbox"
              checked={ids.includes(f.id)}
              onChange={(e) =>
                set(e.target.checked ? [...ids, f.id] : ids.filter((n) => n !== f.id))
              }
            />
            <Tile size={30} type={f.type} />
            {f.name}
          </label>
        ))}
      <div className="kz-suite-actions">
        <B
          className="kz-suite-primary"
          disabled={!ids.length}
          i={Printer}
          onClick={() => {
            close()
            printable(
              '<!doctype html><meta charset=utf-8><title>Entrega</title><style>' +
                styles +
                '</style>' +
                ids.map((id) => html(files.find((f) => id === f.id))).join(''),
            )
          }}
        >
          Imprimir ou salvar em PDF
        </B>
      </div>
    </Modal>
  )
}
