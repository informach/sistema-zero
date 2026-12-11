import { describe, expect, test } from 'bun:test'
import { inventorStarterBoard } from './inventorStarterBoard'

describe('o quadro inicial do Inventor', () => {
  test('o projeto, as quatro partes ligadas por "depende de" e os cartões da investigação', () => {
    const quadro = inventorStarterBoard()
    const textos = quadro.nodes.map((node) => node.text)
    expect(textos).toContain('Meu projeto')
    for (const parte of ['controle', 'placar', 'inimigos', 'fim da fase'])
      expect(textos.some((t) => t?.startsWith(`Parte: ${parte}`))).toBe(true)
    for (const cartao of ['Dúvida', 'Verifiquei', 'Hipótese', 'Fonte'])
      expect(textos.some((t) => t?.startsWith(cartao))).toBe(true)
    const dependencias = quadro.links.filter((link) => link.label === 'depende de')
    expect(dependencias).toHaveLength(3)
    const ids = new Set(quadro.nodes.map((node) => node.id))
    expect(quadro.links.every((link) => ids.has(link.from) && ids.has(link.to))).toBe(true)
  })

  test('cada quadro novo tem ids próprios', () => {
    const a = inventorStarterBoard()
    const b = inventorStarterBoard()
    expect(a.nodes[0]?.id === b.nodes[0]?.id).toBe(false)
  })
})
