import { describe, expect, test } from 'bun:test'
import { DOCK_RESERVE_PX, freeColumnSpot, revealBox } from '../tapToAdd'

const box = (left: number, top: number, right: number, bottom: number) => ({
  left,
  top,
  right,
  bottom,
})

describe('tocar para pôr: o chapéu novo (F5)', () => {
  test('bancada vazia: no canto de cima', () => {
    expect(freeColumnSpot([], { width: 200, height: 80 }, 600)).toEqual({ x: 40, y: 40 })
  })

  test('cabe embaixo do primeiro programa: mesma coluna', () => {
    const spot = freeColumnSpot([box(40, 40, 300, 200)], { width: 200, height: 80 }, 600)
    expect(spot).toEqual({ x: 40, y: 240 })
  })

  test('a coluna encheu a altura da tela: vai para a coluna da direita, no alto', () => {
    const spot = freeColumnSpot([box(40, 40, 300, 560)], { width: 200, height: 80 }, 600)
    expect(spot).toEqual({ x: 340, y: 40 })
  })

  test('a segunda coluna também tem gente: entra embaixo dela', () => {
    const others = [box(40, 40, 300, 560), box(340, 40, 600, 200)]
    expect(freeColumnSpot(others, { width: 200, height: 80 }, 600)).toEqual({ x: 340, y: 240 })
  })
})

describe('tocar para pôr: a pilha à vista (F5)', () => {
  const view = box(0, 0, 1000, 600)

  test('longe do canto do zoom: a caixa é a própria pilha', () => {
    const stack = box(40, 300, 300, 590)
    expect(revealBox(stack, view, 1)).toEqual(stack)
  })

  test('na faixa do zoom e da lixeira: reserva a altura do cartão embaixo da pilha', () => {
    const stack = box(700, 300, 950, 500)
    expect(revealBox(stack, view, 1).bottom).toBe(500 + DOCK_RESERVE_PX.height)
  })

  test('com zoom 2, a reserva em unidades da bancada é metade', () => {
    const stack = box(400, 100, 480, 200)
    const halfView = box(0, 0, 500, 300)
    expect(revealBox(stack, halfView, 2).bottom).toBe(200 + DOCK_RESERVE_PX.height / 2)
  })

  test('pilha mais alta que a tela: mostra o fim dela, onde o bloco novo entrou', () => {
    const tall = box(40, 0, 300, 1500)
    const shown = revealBox(tall, view, 1)
    expect(shown.bottom).toBe(1500)
    expect(shown.bottom - shown.top).toBe(600 - 32)
  })
})
