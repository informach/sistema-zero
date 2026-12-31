import { expect, test } from 'bun:test'
import { inspecaoSolicitada } from '../src/aventura/diagnostico/ativacao'

test('a coleta requer ambiente autorizado e ativação explícita', () => {
  for (const host of [
    'localhost',
    '127.0.0.1',
    'community-kids-staging.up.railway.app',
    'community-family-staging.up.railway.app',
  ]) {
    expect(inspecaoSolicitada(new URL('https://' + host + '/'))).toBe(false)
    expect(inspecaoSolicitada(new URL('https://' + host + '/?depurarIlhas=0'))).toBe(false)
    expect(inspecaoSolicitada(new URL('https://' + host + '/?depurarIlhas=1'))).toBe(true)
  }
  expect(inspecaoSolicitada(new URL('https://exemplo.com/?depurarIlhas=1'))).toBe(false)
})
