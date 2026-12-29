import { expect, test } from 'bun:test'
import { readdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const pasta = resolve(
  import.meta.dirname,
  '../src/components/activity-library/games/construtor-financeira',
)

// O nome solto ("font: 800 20px Baloo") não existe na página: o navegador troca por uma letra com
// serifa. A família vem sempre da variável do app, com uma reserva sem serifa.
test('a letra das Finanças vem da variável do app', async () => {
  const soltas: string[] = []
  for (const nome of await readdir(pasta)) {
    if (!/\.(?:js|ts|tsx)$/.test(nome)) continue
    const texto = await readFile(resolve(pasta, nome), 'utf8')
    for (const [regra] of texto.matchAll(
      /(?<![\w-])font(?:-family)?\s*:[^;}]*\b(?:Baloo|Nunito)\b[^;}]*/g,
    ))
      if (!/var\(--font-(?:baloo|nunito)\b/.test(regra)) soltas.push(`${nome}: ${regra}`)
  }
  expect(soltas).toEqual([])
})
