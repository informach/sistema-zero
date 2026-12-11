import { expect, test } from 'bun:test'
import { bandTheme, bandVisual } from '../src/lib/band-visual'

test('o Arquiteto tem apresentação própria sem ligar os layouts simplificados das crianças pequenas', () => {
  expect(bandTheme('arquiteto')).toBe('arquiteto')
  expect(bandVisual('arquiteto')).toBeNull()
  for (const band of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'visionario',
    'realizador',
  ] as const)
    expect(bandTheme(band)).toBeNull()
  expect(bandTheme(null)).toBeNull()
})
