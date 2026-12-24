import { describe, expect, test } from 'bun:test'
import { DOCK_RESERVE_PX, freeColumnSpot, makeRoomBelow, revealBox } from '../tapToAdd'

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

describe('tocar para pôr: a pilha que cresce não cobre a vizinha', () => {
  test('quem não é alcançada fica onde a criança deixou', () => {
    expect(makeRoomBelow(box(40, 40, 300, 200), [box(40, 210, 300, 400)])).toEqual([null])
  })

  test('a de baixo desce e guarda o vão de sempre', () => {
    const grown = box(40, 40, 300, 260)
    expect(makeRoomBelow(grown, [box(40, 240, 300, 400)])).toEqual([{ dx: 0, dy: 60 }])
  })

  test('a que desceu empurra a seguinte, e a coluna do lado não se mexe', () => {
    const others = [box(40, 440, 300, 600), box(400, 40, 600, 700), box(40, 240, 300, 400)]
    expect(makeRoomBelow(box(40, 40, 300, 260), others)).toEqual([
      { dx: 0, dy: 60 },
      null,
      { dx: 0, dy: 60 },
    ])
  })

  test('a que desceu não para em cima de quem já estava lá', () => {
    // A segunda é larga, começa mais no alto e fica no caminho de quem desce.
    const others = [box(40, 240, 300, 300), box(200, 270, 600, 500)]
    const [first, second] = makeRoomBelow(box(40, 40, 190, 260), others)
    const at = { top: 240 + first!.dy, bottom: 300 + first!.dy }
    const wide = { top: 270 + (second?.dy ?? 0), bottom: 500 + (second?.dy ?? 0) }
    expect(at.bottom <= wide.top || at.top >= wide.bottom).toBe(true)
  })

  test('uma coluna longa mantém a ordem mesmo se o Blockly devolver as pilhas ao contrário', () => {
    const column = Array.from({ length: 200 }, (_, i) => box(0, 100 + i * 120, 200, 200 + i * 120))
    const steps = makeRoomBelow(box(0, 0, 200, 180), column.reverse())
    expect(steps).toEqual(column.map((_, i) => ({ dx: 0, dy: 120 + (199 - i) * 20 })))
    expect(column[199]!.top).toBe(100)
  })

  test('o deslocamento lateral respeita a pilha mais alta e deixa as distantes intactas', () => {
    const others = [box(120, 40, 220, 200), box(240, 10, 390, 190), box(650, 200, 750, 350)]
    expect(makeRoomBelow(box(0, 40, 200, 180), others)).toEqual([{ dx: 120, dy: 190 }, null, null])
  })

  test('ao descer depois de um deslocamento lateral, a vizinha também evita a pilha original', () => {
    const others = [box(300, 100, 410, 350), box(420, 150, 560, 250)]
    expect(makeRoomBelow(box(200, 300, 450, 500), others)).toEqual([
      { dx: 190, dy: 0 },
      { dx: 0, dy: 390 },
    ])
  })

  test('na mesma altura, a vizinha vai para a direita', () => {
    expect(makeRoomBelow(box(40, 40, 380, 200), [box(340, 40, 600, 200)])).toEqual([
      { dx: 80, dy: 0 },
    ])
  })
})
