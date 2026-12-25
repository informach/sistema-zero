import { describe, expect, test } from 'bun:test'
import { cenaView3DSource } from '../runtimeView3D'

interface RendererOptions {
  canvas: HTMLCanvasElement
  antialias: boolean
}

/** Fora do Explorador, o palco usa o estilo escrito na própria vista. */
const estiloDeSempre = (_classe: string, estilo: string) => estilo

/** Executa a vista real; a GPU é substituída só na fronteira do construtor do Three. */
function view(WebGLRenderer: new (options: RendererOptions) => unknown) {
  const el = (tag: string, style: string, parent: HTMLElement) => {
    const element = document.createElement(tag)
    element.style.cssText = style
    if (tag === 'canvas')
      Object.defineProperty(element, 'getContext', {
        value: () => ({ setTransform: () => {} }),
      })
    parent.append(element)
    return element
  }
  return new Function(
    'THREE',
    'window',
    'MODELS3D',
    'createSzModels',
    'el',
    'veste',
    `${cenaView3DSource}\nreturn { create: createViewRenderer, build: viewBuild };`,
  )({ WebGLRenderer }, { addEventListener: () => {} }, {}, () => ({}), el, estiloDeSempre) as {
    create(canvas: HTMLCanvasElement): unknown
    build(box: HTMLElement): HTMLCanvasElement
  }
}

describe('Cena Viva: construção interrompida do renderer 3D', () => {
  test('retira só listeners da construção que falhou, inclusive captura, antes de eventos tardios', async () => {
    const canvas = document.createElement('canvas')
    const originalAdd = canvas.addEventListener
    const failure = new TypeError('o contexto se perdeu antes de inicializar a GPU')
    let outsideRestores = 0
    let partialCallbacks = 0
    canvas.addEventListener('webglcontextrestored', () => outsideRestores++)
    class BrokenRenderer {
      constructor({ canvas: target }: RendererOptions) {
        target.addEventListener('webglcontextlost', () => partialCallbacks++)
        target.addEventListener('webglcontextrestored', () => partialCallbacks++, {
          capture: true,
        })
        target.addEventListener('webglcontextcreationerror', () => partialCallbacks++)
        throw failure
      }
    }

    expect(() => view(BrokenRenderer).create(canvas)).toThrow(failure)
    expect(canvas.addEventListener).toBe(originalAdd)
    expect(Object.hasOwn(canvas, 'addEventListener')).toBe(false)
    await Promise.resolve()
    for (const type of ['webglcontextlost', 'webglcontextrestored', 'webglcontextcreationerror'])
      canvas.dispatchEvent(new Event(type))
    expect(partialCallbacks).toBe(0)
    expect(outsideRestores).toBe(1)
  })

  test('preserva recuperação saudável, descarte normal e método próprio do canvas', () => {
    const canvas = document.createElement('canvas')
    const nativeAdd = canvas.addEventListener
    const ownAdd: typeof canvas.addEventListener = (
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      nativeAdd.call(canvas, type, listener, options)
    }
    Object.defineProperty(canvas, 'addEventListener', {
      value: ownAdd,
      writable: true,
      configurable: true,
      enumerable: false,
    })
    const descriptor = Object.getOwnPropertyDescriptor(canvas, 'addEventListener')
    class HealthyRenderer {
      restored = 0
      lost = false
      readonly onLost = () => {
        this.lost = true
      }
      readonly onRestored = () => {
        this.lost = false
        this.restored++
      }
      constructor(readonly options: RendererOptions) {
        options.canvas.addEventListener('webglcontextlost', this.onLost)
        options.canvas.addEventListener('webglcontextrestored', this.onRestored)
      }
      dispose() {
        this.options.canvas.removeEventListener('webglcontextlost', this.onLost)
        this.options.canvas.removeEventListener('webglcontextrestored', this.onRestored)
      }
    }

    const renderer = view(HealthyRenderer).create(canvas) as HealthyRenderer
    expect(renderer).toBeInstanceOf(HealthyRenderer)
    expect(renderer.options.canvas === canvas).toBe(true)
    expect(renderer.options.antialias).toBe(true)
    expect(Object.getOwnPropertyDescriptor(canvas, 'addEventListener')).toEqual(descriptor)
    canvas.dispatchEvent(new Event('webglcontextlost'))
    expect(renderer.lost).toBe(true)
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(renderer.lost).toBe(false)
    expect(renderer.restored).toBe(1)
    renderer.dispose()
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(renderer.restored).toBe(1)
  })

  test('mantém o aviso visível quando a GPU não permite construir a mesa', () => {
    let partialRestores = 0
    class BrokenRenderer {
      constructor({ canvas }: RendererOptions) {
        canvas.addEventListener('webglcontextrestored', () => partialRestores++)
        throw new Error('GPU indisponível')
      }
    }
    const box = document.createElement('div')
    const canvas = view(BrokenRenderer).build(box)
    expect(canvas.id).toBe('tela')
    expect(box.querySelector('[role="alert"]')?.textContent).toBe(
      'Este aparelho não mostra a mesa 3D. O programa continua o mesmo no palco 2D.',
    )
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(partialRestores).toBe(0)
  })
})
