#!/usr/bin/env bun
/**
 * `bun run pecas:amostra`: escreve a página de amostra em `.cache/pecas/index.html`.
 * `bun run pecas:amostra --conferir [Peça...]`: mede as peças no navegador, compara altura, letra,
 * canto e cor com as fichas do design system e fotografa cada uma em `.cache/pecas/`.
 */
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Amostra } from '../playground/pecas'

const UI = join(import.meta.dir, '..')
const SAIDA = join(UI, '.cache/pecas')
const ler = (caminho: string) => Bun.file(join(UI, 'src', caminho)).text()

const css = (
  await Promise.all([
    ler('styles/palettes/community.css'),
    ler('kids/regua.css'),
    ler('kids/pecas.css'),
    ler('kids/computador/moldura.css'),
    ler('kids/computador/programas.css'),
  ])
).join('\n')
const pagina = renderToStaticMarkup(createElement(Amostra))
await Bun.write(
  join(SAIDA, 'index.html'),
  `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>As peças do Kids</title>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Nunito:wght@700;800;900&display=swap" rel="stylesheet" />
<style>
${css}
*, ::before, ::after { box-sizing: border-box }
body { margin: 0; padding: 32px; background: var(--sz-ground); color: var(--sz-ink); font-family: Nunito, sans-serif }
h1, h2, h3, p { margin: 0 }
main { display: grid; gap: 48px }
.grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(560px, 1fr)); gap: 20px; margin-top: 12px }
.cel { min-width: 0; padding: 20px; border: 1px dashed #b9c6d9; border-radius: 12px }
.exemplos { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: 12px }
.exemplos > :is(section, fieldset, header, article, .kz-campo, .kz-carta:not(.kz-parada, .kz-convite), .kz-barra, .kz-resposta, .kz-falta, .kz-computador) { flex: 1 1 100% }
</style>
</head>
<body>${pagina}</body>
</html>
`,
)
console.log(join(SAIDA, 'index.html'))
const pedido = process.argv.slice(2)
if (pedido.includes('--conferir')) {
  // O Playwright não roda dentro do Bun no Windows: a medição é um script de Node.
  const { status } = spawnSync(
    'node',
    [join(import.meta.dir, 'pecas-conferir.mjs'), ...pedido.filter((p) => p !== '--conferir')],
    { stdio: 'inherit' },
  )
  process.exit(status ?? 1)
}
