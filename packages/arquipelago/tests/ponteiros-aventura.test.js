import { expect, test } from 'bun:test'
import { ligarPonteiros } from '../src/aventura/interface/ponteiros'

function interfaceDoJogo() {
  function alvo() {
    const capturas = new Set()
    return {
      clientWidth: 100,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
      setPointerCapture: (id) => capturas.add(id),
      hasPointerCapture: (id) => capturas.has(id),
      releasePointerCapture: (id) => capturas.delete(id),
    }
  }
  const view = alvo()
  const joystick = alvo()
  const knob = { style: {} }
  const mov = { yaw: 0, goal: null }
  const toques = []
  const movimentos = []
  ligarPonteiros({
    $: (seletor) => ({ '#view': view, '#joystick': joystick, '#knob': knob })[seletor],
    editor: { editing: false, vista: { cancelar() {} } },
    mov,
    pausa: () => false,
    emMissao: () => false,
    emViagem: () => false,
    inclinacao: () => 0.3,
    girar() {},
    invalidar() {},
    mover: (x, z) => movimentos.push([x, z]),
    tocar: (e) => toques.push(e),
  })
  return { view, joystick, mov, toques, movimentos }
}

const evento = (dados = {}) => ({
  pointerId: 1,
  isPrimary: true,
  button: 0,
  buttons: 1,
  clientX: 50,
  clientY: 50,
  ...dados,
})

test('somente o clique primário intencional marca um destino', () => {
  const { view, toques } = interfaceDoJogo()
  view.onpointerdown(evento({ button: 2, buttons: 2 }))
  view.onpointerup(evento({ button: 2, buttons: 0 }))
  view.onpointerdown(evento({ isPrimary: false }))
  view.onpointerup(evento({ isPrimary: false, buttons: 0 }))
  view.onpointerdown(evento())
  view.onpointerup(evento({ clientX: 90, buttons: 0 }))
  view.onpointerdown(evento())
  view.onpointercancel(evento())
  view.onpointerup(evento({ buttons: 0 }))
  expect(toques).toHaveLength(0)

  view.onpointerdown(evento())
  view.onpointerup(evento({ clientX: 53, buttons: 0 }))
  expect(toques).toHaveLength(1)
})

test('arrastar a câmera preserva o giro e não inicia uma caminhada', () => {
  const { view, mov, toques } = interfaceDoJogo()
  view.onpointerdown(evento({ button: 2, buttons: 2 }))
  view.onpointermove(evento({ button: -1, buttons: 2, clientX: 75 }))
  view.onpointerup(evento({ button: 2, buttons: 0, clientX: 75 }))
  expect(mov.yaw).toBeCloseTo(-0.2)
  expect(toques).toHaveLength(0)
})

test('o joystick cancela o toque concorrente e zera o movimento após perder a soltura', () => {
  const { joystick, view, toques, movimentos } = interfaceDoJogo()
  view.onpointerdown(evento())
  joystick.onpointerdown(evento({ pointerId: 2, clientY: 90 }))
  expect(movimentos.at(-1)[1]).toBeGreaterThan(0)
  view.onpointerup(evento({ buttons: 0 }))
  joystick.onpointermove(evento({ pointerId: 2, button: -1, buttons: 0, clientY: 90 }))
  expect(movimentos.at(-1)).toEqual([0, 0])
  expect(joystick.hasPointerCapture(2)).toBe(false)
  expect(toques).toHaveLength(0)
})
