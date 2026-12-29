import { expect, test } from 'bun:test'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { quedaDeVoz } from './conferir-mix'
import { read, root, sha } from './kit'
import { lengths, type Sound, samples } from './som'

test('Realizador · os desenhos adultos usam as tomadas originais de André e Débora', () => {
  const pasta = join(root, 'art/aulas/receitas/computacao-realizador')
  const participantes = new Set<string>()
  for (const arquivo of readdirSync(pasta).filter((nome) => nome.endsWith('.json'))) {
    const { dialogos } = JSON.parse(read(join(pasta, arquivo)))
    for (const { ator, fala, tomada } of dialogos) {
      if (ator !== 'andre' && ator !== 'debora') continue
      participantes.add(ator)
      // Mesma chave de fala criada antes da montagem, sem cópias com o tom alterado.
      expect(tomada, arquivo).toBe('fala-' + sha(ator + '\n' + fala).slice(0, 24))
    }
  }
  expect([...participantes].sort()).toEqual(['andre', 'debora'])
})

for (const efeito of Object.keys(lengths) as Sound['efeito'][]) {
  test(`mixagem · ${efeito} produz amostras finitas e preserva a fala`, () => {
    const sinal = samples({ efeito, quadro: 302, volume: 1 })
    expect(sinal.length).toBe(Math.round(lengths[efeito] * 48000))
    const pico = sinal.reduce((p, a) => Math.max(p, Math.abs(a)), 0)
    expect(pico).toBeGreaterThan(0)
    expect(pico).toBeLessThanOrEqual(0.24 + 1e-7)
    expect(samples({ efeito, quadro: 302, volume: 0 }).every((a) => a === 0)).toBe(true)
  })
}

test('volume inválido nunca pode silenciar o narrador', () => {
  expect(() => samples({ efeito: 'bichinho-do-jogo', quadro: 302, volume: Number.NaN })).toThrow()
})

test('Cadê o pássaro · o efeito não pode apagar uma palavra da Helena no MP4', () => {
  const voz = Buffer.alloc(24000, 17)
  const mix = Buffer.from(voz)
  mix.fill(0, 4800, 4800 + 8640)
  expect(quedaDeVoz(voz, mix)).toBeCloseTo(0.2)
  voz.fill(0, 4800, 4800 + 8640)
  expect(quedaDeVoz(voz, mix)).toBeNull()
  expect(quedaDeVoz(voz, Buffer.alloc(24000, 17))).toBeNull()
  expect(() => quedaDeVoz(voz, Buffer.alloc(0))).toThrow()
})
