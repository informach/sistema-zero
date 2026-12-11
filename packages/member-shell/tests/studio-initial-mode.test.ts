import { expect, test } from 'bun:test'
import { modoInicialDaAula } from '../src/lib/studio-initial-mode'

const base = { ponteAberta: true, soBlocos: false, pro: false, allowedModes: undefined }

test('quem já escreveu código abre a parte na Ponte quando ela deixa', () => {
  expect(modoInicialDaAula(base)).toBe('bridge')
  expect(modoInicialDaAula({ ...base, allowedModes: ['blocks', 'bridge'] })).toBe('bridge')
})

test('sem a resposta, parte só de blocos, Pro ou sem a Ponte na lista: o modo salvo', () => {
  expect(modoInicialDaAula({ ...base, ponteAberta: false })).toBeUndefined()
  expect(modoInicialDaAula({ ...base, soBlocos: true })).toBeUndefined()
  expect(modoInicialDaAula({ ...base, pro: true })).toBeUndefined()
  expect(modoInicialDaAula({ ...base, allowedModes: ['blocks'] })).toBeUndefined()
})
