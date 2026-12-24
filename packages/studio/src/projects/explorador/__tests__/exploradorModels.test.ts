import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { EXPLORADOR_MODELS, exploradorModelsAvailable } from '../exploradorModels'

test('os seis prontos existem na Cena Viva e têm figura', () => {
  expect(exploradorModelsAvailable(undefined).map((modelo) => modelo.name)).toEqual(
    EXPLORADOR_MODELS.map((modelo) => modelo.name),
  )
  const publico = join(import.meta.dir, '../../../../../community-kids/public')
  for (const { name, figura } of EXPLORADOR_MODELS)
    expect([name, existsSync(join(publico, figura))]).toEqual([name, true])
})

test('sem os blocos conquistados, nenhum pronto aparece', () => {
  expect(exploradorModelsAvailable([])).toEqual([])
})
