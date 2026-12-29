import { describe, expect, test } from 'bun:test'
import { proporcaoDaFolha } from './proporcaoDaFolha'

describe('a proporção da folha da faixa', () => {
  test('o cenário deitado e o personagem quadrado', () => {
    expect(proporcaoDaFolha(480, 360, 24)).toEqual({
      '--pfx-proporcao': '1.3333',
      '--pfx-folga': '24px',
    })
    expect(proporcaoDaFolha(128, 128, 32)['--pfx-proporcao']).toBe('1.0000')
  })

  test('medida torta vira quadrado, nunca divisão por zero', () => {
    expect(proporcaoDaFolha(0, 360, 24)['--pfx-proporcao']).toBe('1.0000')
    expect(proporcaoDaFolha(480, 0, 24)['--pfx-proporcao']).toBe('1.0000')
  })
})
