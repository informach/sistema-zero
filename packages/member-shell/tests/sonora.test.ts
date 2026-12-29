import { expect, test } from 'bun:test'
import { novoArranjo } from '@sistemazero/core/activity-games/sonora'
import { chaveSonora, sonsDoPerfil } from '../src/components/sonora/galeria'

test('Família usa Realizador, isolado de outras pessoas, faixas e do Kids, e fornece WAV ao Estúdio', async () => {
  const chave = chaveSonora('adult:ana', 'realizador')
  const musica = {
    ...novoArranjo('realizador'),
    id: 'abc',
    nome: 'Meu jogo',
    band: 'realizador',
    bpm: 48,
    partes: Array.from({ length: 8 }, () => ({ mel: [0, 120], bat: [], fx: [], bass: [] })),
  }
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const galeria = JSON.stringify({ lista: [musica], versoes: {} })
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k: string) => (k === chave ? galeria : null) },
  })
  try {
    expect(sonsDoPerfil('ana', 'realizador')).toHaveLength(0)
    expect(sonsDoPerfil('adult:ana', 'visionario')).toHaveLength(0)
    expect(sonsDoPerfil('adult:beto', 'realizador')).toHaveLength(0)
    const itens = sonsDoPerfil('adult:ana', 'realizador')
    expect(itens.map((i) => i.role)).toEqual(['music', ...Array(6).fill('sound')])
    for (const item of itens) {
      const blob = item.audio()
      expect(blob.type).toBe('audio/wav')
      expect(blob.size).toBeLessThan(5000000)
      expect(await blob.slice(0, 4).text()).toBe('RIFF')
      expect(await blob.slice(8, 12).text()).toBe('WAVE')
      expect(new Uint8Array(await blob.slice(44).arrayBuffer()).some(Boolean)).toBe(true)
    }
  } finally {
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})
