/**
 * A página solta do computador das atividades, com o CSS de verdade do Kids.
 * `bun playground/computador.mjs [arquivos.json...]`: escreve `.cache/computador/index.html`. Sem
 * arquivos, usa as bibliotecas do Construtor.
 */
import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Glob } from 'bun'

const pacote = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const kids = resolve(pacote, '../community-kids')
const saida = resolve(pacote, '.cache/computador')
await mkdir(saida, { recursive: true })
const pedidos = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const pasta = resolve(pacote, '../../docs/aulas-interativas/construtor/simuladores/bibliotecas')
const arquivos = pedidos.length
  ? pedidos.map((a) => resolve(a))
  : [...new Glob('*.json').scanSync(pasta)].map((a) => resolve(pasta, a))

const missoes = []
for (const arquivo of arquivos) {
  const { activities } = await Bun.file(arquivo).json()
  for (const a of activities)
    for (const variante of a.content.variants)
      for (const [i, passo] of variante.steps.entries()) {
        const { interaction } = passo.workspace ?? {}
        if (interaction?.config?.mechanic !== 'simulador') continue
        const { prompt, hints, config, solution } = interaction
        missoes.push({
          arquivo: basename(arquivo, '.json'),
          chave: a.key,
          rodada: i + 1,
          prompt,
          hints,
          config,
          solution,
        })
      }
}

/** As aulas que usam o computador: `?aula=computacao/aula-8&parte=3`. */
const cursos = resolve(pacote, '../../docs/aulas-interativas/construtor/simuladores/cursos')
const aulas = []
for (const arquivo of [...new Glob('*/*.manifesto.json').scanSync(cursos)].sort()) {
  const { title, blocks, sections } = await Bun.file(resolve(cursos, arquivo)).json()
  const aula = arquivo.replaceAll('\\', '/').replace('.manifesto.json', '')
  aulas.push({ aula, faixa: 'construtor', title, blocks, sections })
  if (pedidos.length) continue
  let rodada = 0
  for (const b of blocks)
    for (const { interaction } of b.content?.activity?.momentos ?? []) {
      if (interaction.config.mechanic !== 'simulador') continue
      const { prompt, hints, config, solution } = interaction
      rodada += 1
      missoes.push({ arquivo: 'aula', chave: aula, rodada, prompt, hints, config, solution })
    }
}

const visual = async () => {
  const twPath = Bun.resolveSync('@tailwindcss/postcss', kids)
  const postcss = createRequire(twPath)('postcss')
  const tailwind = (await import(twPath)).default
  const fonte = resolve(kids, 'src/app/globals.css')
  const { css } = await postcss([tailwind({ base: kids })]).process(await Bun.file(fonte).text(), {
    from: fonte,
  })
  await Bun.write(resolve(saida, 'kids.css'), css)
}
const codigo = async () => {
  const build = await Bun.build({
    entrypoints: [resolve(pacote, 'playground/computador-entry.tsx')],
    target: 'browser',
    outdir: saida,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  if (!build.success) throw new AggregateError(build.logs, 'A página da amostra não montou')
}
await Promise.all([process.argv.includes('--so-codigo') ? null : visual(), codigo()])
await Bun.write(
  resolve(saida, 'missoes.js'),
  `window.MISSOES=${JSON.stringify(missoes)};window.AULAS=${JSON.stringify(aulas)}`,
)
await Bun.write(
  resolve(saida, 'index.html'),
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width" /><title>O computador das atividades</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Nunito:wght@700;800;900&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="kids.css" />
<style>body{margin:0;font-family:Nunito,sans-serif;--font-display:"Baloo 2"}</style>
<script>window.process={env:{NODE_ENV:"production"}}</script>
</head><body><div id="app" style="display:flex;flex-direction:column;min-height:100dvh"></div>
<script src="missoes.js"></script><script type="module" src="computador-entry.js"></script></body></html>`,
)
console.log(`${missoes.length} rodadas e ${aulas.length} aulas em ${resolve(saida, 'index.html')}`)
