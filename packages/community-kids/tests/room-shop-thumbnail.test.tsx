import { afterEach, expect, test } from 'bun:test'
import { RoomShopThumbnail } from '@sistemazero/member-shell/components/cosmetics/room/room-shop-thumbnail'
import { act, cleanup, render } from '@testing-library/react'

const original = Object.getOwnPropertyDescriptor(globalThis, 'IntersectionObserver')
afterEach(() => {
  cleanup()
  if (original) Object.defineProperty(globalThis, 'IntersectionObserver', original)
  else Reflect.deleteProperty(globalThis, 'IntersectionObserver')
})

test('a bandeja só baixa as peças visíveis e libera os observadores ao trocar de página', () => {
  const callbacks = new Map<Element, (visible: boolean) => void>()
  class Observer {
    target?: Element
    constructor(private readonly callback: (entries: { isIntersecting: boolean }[]) => void) {}
    observe(element: Element) {
      this.target = element
      callbacks.set(element, (isIntersecting) => this.callback([{ isIntersecting }]))
    }
    disconnect() {
      if (this.target) callbacks.delete(this.target)
    }
  }
  Object.defineProperty(globalThis, 'IntersectionObserver', { configurable: true, value: Observer })
  const { container, unmount } = render(
    <>
      <RoomShopThumbnail src="/mesa.webp" className="tile" />
      <RoomShopThumbnail src="/cadeira.webp" className="tile" />
    </>,
  )
  const [first, second] = container.querySelectorAll('img')
  if (!first || !second) throw new Error('As miniaturas devem reservar espaço na grade.')
  expect(callbacks.size).toBe(2)
  act(() => {
    callbacks.get(first)?.(true)
    callbacks.get(second)?.(false)
  })
  expect(first.getAttribute('src')).toBe('/mesa.webp')
  expect(second.getAttribute('src')).toBeNull()
  expect(callbacks.size).toBe(1)
  unmount()
  expect(callbacks.size).toBe(0)
})

test('sem IntersectionObserver o navegador carrega as miniaturas normalmente', () => {
  Object.defineProperty(globalThis, 'IntersectionObserver', {
    configurable: true,
    value: undefined,
  })
  const { container } = render(<RoomShopThumbnail src="/mesa.webp" className="tile" />)
  expect(container.querySelector('img')?.getAttribute('src')).toBe('/mesa.webp')
})
