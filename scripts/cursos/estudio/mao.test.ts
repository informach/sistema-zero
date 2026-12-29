import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const receitas = join(import.meta.dir, '../../../art/aulas/receitas')
// As aulas gravadas antes de 24/12/2026. A lista não cresce: vídeo novo usa a explorador-cv-mao.
const COM_A_MAO_ANTIGA = /^criacao-de-jogos-faisca-a0[1-7]-p\d\d\.json$/

test('todo vídeo novo usa a mão nova', () => {
  const erradas = readdirSync(receitas, { recursive: true, encoding: 'utf8' })
    .filter((arquivo) => arquivo.endsWith('.json'))
    .filter((arquivo) => !COM_A_MAO_ANTIGA.test(arquivo.split(/[\\/]/).at(-1)!))
    .filter((arquivo) => readFileSync(join(receitas, arquivo), 'utf8').includes('"faisca-cv-mao"'))
  expect(erradas).toEqual([])
})
