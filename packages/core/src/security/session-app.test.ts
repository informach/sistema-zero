import { describe, expect, test } from 'bun:test'
import { parseRegularSessionApp, parseSessionApp, resolveSessionApp } from './session-app'

describe('app da sessão (Jornada única, J4b)', () => {
  test('só os três apps valem; a sessão regular só pede Família ou Escola', () => {
    expect(['kids', 'familia', 'escola', 'outro', 1, null].map(parseSessionApp)).toEqual([
      'kids',
      'familia',
      'escola',
      null,
      null,
      null,
    ])
    expect(['kids', 'familia', 'escola'].map(parseRegularSessionApp)).toEqual([
      null,
      'familia',
      'escola',
    ])
  })

  test('o contexto manda sobre a claim e o token antigo vale como Família', () => {
    const none = { kids: false, profile: false, desktop: false }
    expect(resolveSessionApp({ ...none, claim: 'escola' })).toBe('escola')
    expect(resolveSessionApp({ ...none, claim: undefined })).toBe('familia')
    expect(resolveSessionApp({ ...none, claim: 'kids' })).toBe('familia')
    expect(resolveSessionApp({ ...none, kids: true, claim: 'escola' })).toBe('kids')
    expect(resolveSessionApp({ ...none, profile: true, claim: 'familia' })).toBe('kids')
    expect(resolveSessionApp({ ...none, desktop: true, claim: 'familia' })).toBeNull()
  })
})
