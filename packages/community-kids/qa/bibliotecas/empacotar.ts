import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

/**
 * A página da bancada e o estilo dela, prontos numa pasta. Roda num processo à parte, aberto pelo
 * `servidor.ts`: empacotar usa uns 2,5 GB, e dentro do servidor essa memória não voltava mais.
 */
const kids = resolve(import.meta.dir, '../..')
const pasta = process.argv[2]
if (!pasta) throw Error('Falta a pasta de saída.')
rmSync(pasta, { recursive: true, force: true })
mkdirSync(pasta, { recursive: true })
const daqui = createRequire(join(kids, 'package.json'))
const postcss = createRequire(daqui.resolve('@tailwindcss/postcss'))('postcss')
const cssPath = join(kids, 'src/app/globals.css')
const [css, pacote] = await Promise.all([
  postcss([daqui('@tailwindcss/postcss')({ base: kids })])
    .process(readFileSync(cssPath, 'utf8'), { from: cssPath })
    .then((r: { css: string }) => r.css),
  Bun.build({
    entrypoints: [join(import.meta.dir, 'pagina.tsx')],
    outdir: pasta,
    target: 'browser',
    minify: true,
    // Sem dividir, o Estúdio e o Molda vêm juntos (81 MB) e cada rodada os lê de novo.
    splitting: true,
    define: { 'process.env': '{"NODE_ENV":"production"}' },
    naming: { entry: 'pagina.[ext]', asset: '[name]-[hash].[ext]', chunk: '[name]-[hash].[ext]' },
  }),
])
if (!pacote.success) {
  for (const log of pacote.logs) console.error(log)
  process.exit(1)
}
await Bun.write(join(pasta, 'estilo-do-app.css'), css)
