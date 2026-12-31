import { expect, test } from 'bun:test'
import { efeitosLocais } from '../src/aventura/apresentacao/audio'
import { acompanharArraste } from '../src/interface/morada-ciclo'
import { pesoVisual } from '../src/personagem/pose-do-corpo'

test('Morada confirma só uma vez e ignora o soltar após cancelar, sair ou perder foco', () => {
  for (const evento of ['pointerup', 'pointercancel', 'blur', 'sair']) {
    const alvo = new EventTarget()
    const log: string[] = []
    const sair = acompanharArraste(
      () => log.push('ok'),
      () => log.push('cancelou'),
      alvo,
    )
    if (evento === 'sair') sair()
    else alvo.dispatchEvent(new Event(evento))
    alvo.dispatchEvent(new Event('pointerup'))
    alvo.dispatchEvent(new Event('blur'))
    expect(log).toEqual(evento === 'sair' ? [] : [evento === 'pointerup' ? 'ok' : 'cancelou'])
  }
})
test('o peso da pose clássica é equivalente após meio segundo a 30, 60 e 144 Hz', () => {
  for (const hz of [30, 60, 144]) {
    let posicao = 0
    for (let i = 0; i < hz / 2; i++) posicao += (2 - posicao) * pesoVisual(0.15, 1 / hz)
    expect(posicao).toBeCloseTo(2 * (1 - 0.85 ** 30), 12)
  }
})
test('transição de água não duplica ruído no mesmo instante e encerra ao sair', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  let tocou = 0,
    fechou = 0,
    agora = 0
  class Audio {
    state = 'running'
    sampleRate = 8000
    get currentTime() {
      return agora
    }
    createBuffer() {
      return { getChannelData: () => new Float32Array(1) }
    }
    createGain() {
      return {
        connect: () => this,
        gain: {
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
      }
    }
    createBiquadFilter() {
      return { connect: () => this, frequency: { value: 0 } }
    }
    connect() {
      return this
    }
    createBufferSource() {
      return { connect: () => this, start: () => tocou++ }
    }
    close() {
      fechou++
    }
  }
  Object.defineProperty(globalThis, 'AudioContext', { value: Audio, configurable: true })
  try {
    const ac = new AbortController()
    const som = efeitosLocais(ac.signal)
    const entrar = () => som.tocar(0, false, true, true)
    entrar()
    expect(tocou).toBe(0)
    som.alternar()
    entrar()
    entrar()
    expect(tocou).toBe(1)
    agora = 0.12
    entrar()
    ac.abort()
    agora = 1
    entrar()
    expect(tocou).toBe(2)
    expect(fechou).toBe(1)
  } finally {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original)
    else Reflect.deleteProperty(globalThis, 'AudioContext')
  }
})
