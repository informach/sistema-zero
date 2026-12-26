import { expect, mock, test } from 'bun:test'
import { render } from '@testing-library/react'
import { createPixelSpriteAsset } from '../../core/project'
import { FotoDoDesenho } from './miniatura'

test('o observador das miniaturas é um só, e some quando a última sai', () => {
  const antes = globalThis.IntersectionObserver
  const criados: Observador[] = []
  class Observador {
    readonly root = null
    readonly rootMargin = '50% 0px'
    readonly thresholds = [0]
    readonly observe = mock(() => {})
    readonly unobserve = mock(() => {})
    readonly disconnect = mock(() => {})
    constructor() {
      criados.push(this)
    }
    takeRecords(): IntersectionObserverEntry[] {
      return []
    }
  }
  globalThis.IntersectionObserver = Observador as unknown as typeof IntersectionObserver
  const heroi = createPixelSpriteAsset({ name: 'heroi', frameSize: 8 })
  try {
    const duas = render(
      <>
        <FotoDoDesenho asset={heroi} />
        <FotoDoDesenho asset={heroi} />
      </>,
    )
    expect(criados).toHaveLength(1)
    expect(criados[0]?.observe).toHaveBeenCalledTimes(2)
    duas.unmount()
    expect(criados[0]?.disconnect).toHaveBeenCalledTimes(1)
    const outra = render(<FotoDoDesenho asset={heroi} />)
    expect(criados).toHaveLength(2)
    outra.unmount()
  } finally {
    globalThis.IntersectionObserver = antes
  }
})
