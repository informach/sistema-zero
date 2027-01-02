/** Exporta as cenas das atividades em PNG, pra servir de guia de pose e de cena, e escreve a lista.
    node atividades/guias.mjs <pasta de saída>
    Os balões de fala saem do guia: na tela, quem desenha o balão é a página. */
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { CENA } from '../gen/arte-ativ.mjs'
import { CENAS, ONDE } from './cenas.mjs'

const saida = process.argv[2]
if (!saida) throw Error('Diga a pasta de saída.')
const sharp = createRequire(new URL('../../../../packages/admin/package.json', import.meta.url))(
  'sharp',
)
const lista = Object.entries(CENAS)
for (let i = 0; i < lista.length; i += 8)
  await Promise.all(
    lista.slice(i, i + 8).map(async ([nome, [q, { fala, ...o }]]) => {
      const para = resolve(saida, `${nome}.png`)
      mkdirSync(dirname(para), { recursive: true })
      const svg = CENA[q](o)
        .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
        .replace(/ style="[^"]*"/, '')
      await sharp(Buffer.from(svg), { density: 130 })
        .resize(1280, 720)
        .png({ compressionLevel: 8 })
        .toFile(para)
    }),
  )
writeFileSync(
  new URL('desenhos.txt', import.meta.url),
  `# As cenas das quatro atividades. arquivo | o que mostra | balão que a página desenha por cima | onde mais aparece\n${lista
    .map(([n, [, o]]) =>
      [
        n,
        o.alt,
        o.fala ?? '',
        Object.keys(ONDE)
          .filter((k) => k !== n && ONDE[k] === n)
          .join(', '),
      ].join(' | '),
    )
    .join('\n')}\n`,
)
console.log(`${lista.length} cenas`)
