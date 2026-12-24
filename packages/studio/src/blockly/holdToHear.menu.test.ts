import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { attachHoldToHear } from './holdToHear'

/** Segurar um bloco no toque: a Faísca só fala; o Explorador fala e deixa o menu do bloco abrir. */
const longStop = spyOn(Blockly.Touch, 'longStop')
let soltar = () => {}
let raiz: HTMLElement
let cancelados = 0

beforeAll(() => {
  raiz = document.createElement('div')
  raiz.innerHTML =
    '<i data-id="b1"></i><b></b><div class="blocklyFlyout"><i data-id="b1"></i></div>'
  document.body.append(raiz)
})
afterEach(() => {
  soltar()
  longStop.mockClear()
  cancelados = 0
})
afterAll(() => {
  raiz.remove()
  longStop.mockRestore()
})

async function segurar(alvo: string, pointerType: string, keepTouchMenu: boolean) {
  const gesto = () => {
    cancelados++
  }
  soltar = attachHoldToHear(
    {
      getInjectionDiv: () => raiz,
      getBlockById: () => ({}),
      getFlyout: () => null,
      cancelCurrentGesture: gesto,
    } as unknown as Blockly.WorkspaceSvg,
    { blockText: () => 'Andar', categoryText: () => null, keepTouchMenu },
  )
  const evento = new Event('pointerdown', { bubbles: true })
  Object.assign(evento, { clientX: 5, clientY: 5, button: 0, pointerId: 1, pointerType })
  raiz.querySelector(alvo)?.dispatchEvent(evento)
  await new Promise((pronto) => setTimeout(pronto, 640))
  return { semMenu: longStop.mock.calls.length > 0, cancelados }
}

describe('segurar no toque', () => {
  test('no Explorador, o menu do bloco e o da bancada continuam', async () => {
    expect(await segurar(':scope > i', 'touch', true)).toEqual({ semMenu: false, cancelados: 0 })
    soltar()
    expect(await segurar('b', 'touch', true)).toEqual({ semMenu: false, cancelados: 0 })
  })

  test('na gaveta aberta e com o mouse, ouvir não põe nem solta o bloco', async () => {
    expect(await segurar('.blocklyFlyout i', 'touch', true)).toEqual({
      semMenu: true,
      cancelados: 1,
    })
    soltar()
    cancelados = 0
    expect(await segurar(':scope > i', 'mouse', true)).toEqual({ semMenu: true, cancelados: 1 })
  })

  test('na Faísca, segurar só fala', async () => {
    expect(await segurar(':scope > i', 'touch', false)).toEqual({ semMenu: true, cancelados: 1 })
  })
})
