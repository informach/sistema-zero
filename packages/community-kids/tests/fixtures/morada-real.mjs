import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pecas3dDeMentira } from './pecas-3d.mjs'

/**
 * Para conferir o Quarto com a biblioteca privada, use MORADA_QA_DIR apontando para
 * a saída local de scripts/morada/migrar.ts. Sem a pasta o CI continua com os cubos.
 * Não substitua um arquivo ausente ou de outro catálogo por um cubo na prova real.
 */
export function arquivosDoQuarto(dir) {
  if (!dir) return pecas3dDeMentira
  const tipos = { glb: 'model/gltf-binary', webp: 'image/webp', png: 'image/png' }
  const files = new Set(JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8')).files)
  return (req, url, send) => {
    if (!url.pathname.startsWith('/api/morada3d/')) return pecas3dDeMentira(req, url, send)
    const path = url.pathname.slice('/api/morada3d/'.length)
    const match = /^(?:models|thumbs|textures)\/([a-f0-9]{24})\.(glb|webp|png)$/.exec(path)
    if (!match || !files.has(path)) return send({ error: { code: 'UNKNOWN_FILE' } }, 404)
    const data = readFileSync(join(dir, 'morada', path))
    if (!createHash('sha256').update(data).digest('hex').startsWith(match[1])) {
      return send({ error: { code: 'WRONG_FILE' } }, 500)
    }
    return send(data, 200, {
      'content-type': tipos[match[2]],
      'cache-control': 'private, max-age=3600',
    })
  }
}
