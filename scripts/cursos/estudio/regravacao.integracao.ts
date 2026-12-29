import { expect, test } from 'bun:test'
import { read } from './kit'
import { catalog, inspect, recipe } from './receita'

test('Apenas a própria narradora pode regravar sem trocar a boca da cena', () => {
  const e = catalog().find((item) => item.c.clipe === 'olitef-explorador-fundamentos-a08-p01')!
  const r = recipe.parse(JSON.parse(read(e.file)))
  const helena = r.dialogos.find((d) => d.ator === 'helena')!
  const debinha = r.dialogos.find((d) => d.ator === 'debinha-crianca')!
  expect(helena.regravacao).toBe(true)
  expect(debinha.regravacao).toBeUndefined()
  inspect(e, r)
  delete helena.regravacao
  expect(() => inspect(e, r)).toThrow('Confira o elenco')
  helena.regravacao = true
  debinha.regravacao = true
  expect(() => inspect(e, r)).toThrow('Confira o elenco')
})
