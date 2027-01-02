/** Exporta as 62 cenas do "Agora e depois" em PNG, com as doze pessoas, pra servir de guia de pose e de cena.
    node ferramentas/guias.mjs <pasta de saída> [m2,f3] [banho,dentes]   Sem lista, saem todas (744 arquivos, perto de um minuto). */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { MOMENTOS } from '../gen/figuras.mjs'
import { QUEM, ROT } from '../gen/rotina.mjs'

const [saida, pessoas, cenas] = process.argv.slice(2)
if (!saida) throw Error('Diga a pasta de saída.')
const sharp = createRequire(new URL('../../../../packages/admin/package.json', import.meta.url))(
  'sharp',
)
const ids = cenas?.split(',') ?? MOMENTOS.flatMap(([, l]) => l)
let n = 0
for (const p of pessoas?.split(',') ?? Object.keys(QUEM)) {
  mkdirSync(resolve(saida, p), { recursive: true })
  for (let i = 0; i < ids.length; i += 8)
    await Promise.all(
      ids.slice(i, i + 8).map(async (id) => {
        const svg = ROT[id](p)
          .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
          .replace(/ style="[^"]*"/, '')
        await sharp(Buffer.from(svg), { density: 130 })
          .resize(1000, 800)
          .png({ compressionLevel: 8 })
          .toFile(resolve(saida, p, `${id}.png`))
        n++
      }),
    )
}
console.log(n + ' guias')
