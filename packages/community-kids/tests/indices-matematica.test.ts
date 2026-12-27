import { expect, test } from 'bun:test'
import basico from '../src/components/kids/construtor/matematica/ids-basico.generated.json'
import niveis from '../src/components/kids/construtor/matematica/ids-matematica.generated.json'
import { nivelDoCaso } from '../src/components/kids/construtor/matematica/niveis'
import { idsDoBasico, idsDosCatalogos } from './support/catalogos-matematica'

test('ao editar os catálogos, regerar índices com bun packages/community-kids/tests/support/catalogos-matematica.ts', () => {
  expect(idsDosCatalogos()).toEqual(niveis)
  expect(idsDoBasico()).toEqual(basico)
  for (const [nivel, ids] of Object.entries({ ...niveis, basico })) {
    for (const id of ids) expect(nivel).toBe(nivelDoCaso(id))
  }
})
