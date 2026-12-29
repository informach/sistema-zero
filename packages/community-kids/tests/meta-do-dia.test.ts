import { expect, test } from 'bun:test'
import { META_DIARIA_XP, metaDoDia } from '@/lib/meta-do-dia'

test('a meta do dia mostra o XP de hoje e o que falta, sem passar de 100%', () => {
  expect(metaDoDia(30)).toEqual({
    feito: 30,
    meta: META_DIARIA_XP,
    percentual: 60,
    frase: 'Faltam 20 XP para a meta.',
  })
  expect(metaDoDia(0)?.frase).toBe('Uma aula já começa a meta.')
  expect(metaDoDia(80)).toMatchObject({ percentual: 100, frase: 'Meta do dia feita.' })
})

test('sem a leitura do XP de hoje, a meta não aparece', () => {
  expect(metaDoDia(undefined)).toBeNull()
  expect(metaDoDia(null)).toBeNull()
  expect(metaDoDia(Number.NaN)).toBeNull()
  expect(metaDoDia(-3)).toBeNull()
})
