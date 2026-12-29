/** Serve `.cache/computador` numa porta livre e abre o navegador: as fotos e a medição usam isto. */
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const { chromium } = createRequire(join(aqui, '../../community-kids/package.json'))(
  '@playwright/test',
)
const PASTA = resolve(aqui, '../.cache/computador')
const TIPOS = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.json': 'application/json',
}

export async function abrir(raiz = PASTA) {
  const servidor = createServer((q, r) => {
    const nome = normalize(new URL(q.url, 'http://x').pathname).replace(/^[\\/]+/, '')
    // As figuras vêm do Kids. As do Zappy animado são copiadas para lá só no build: aqui saem da origem.
    const arquivo = [
      join(raiz, nome || 'index.html'),
      join(resolve(aqui, '../../community-kids/public'), nome),
      join(resolve(aqui, '../../edisvg/assets'), nome.replace(/^edisvg[\\/]/, '')),
    ].find((a) => existsSync(a) && statSync(a).isFile())
    if (!arquivo) return r.writeHead(404).end()
    r.writeHead(200, {
      'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream',
      // A porta é nova a cada vez: numa corrida o navegador não relê o pacote a cada página. Sem o
      // tamanho, ele guardaria pela metade o arquivo de uma página fechada cedo.
      'content-length': statSync(arquivo).size,
      'cache-control': 'max-age=3600',
    })
    createReadStream(arquivo).pipe(r)
  })
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok))
  const chrome = await chromium.launch()
  return {
    chrome,
    base: `http://127.0.0.1:${servidor.address().port}/`,
    fechar: async () => {
      await chrome.close()
      servidor.close()
    },
  }
}

/** Quem toca: o nome do botão, ou um seletor começado por `.`, `[`, `#` ou `:`. */
export const tocar = (p, t) =>
  (/^[.[#:]/.test(t) ? p.locator(t).first() : p.getByRole('button', { name: t }).first()).click({
    timeout: 1500,
  })

export const emLotes = async (lista, quantos, fazer) => {
  const fila = lista.entries()
  await Promise.all(
    Array.from({ length: quantos }, async () => {
      for (const [i, x] of fila) await fazer(x, i)
    }),
  )
}
