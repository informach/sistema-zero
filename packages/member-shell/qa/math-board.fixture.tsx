/** Real React/SVG handlers; geometry and pointer capture are explicit browser boundary doubles. */
import { afterEach, expect, spyOn, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

GlobalRegistrator.register({ url: 'https://familia.test/aprender' })
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { MathRepresentationBoard } = await import(
  '../src/components/activity-library/math-representation-board'
)
const { readMathBoard } = await import('../src/components/activity-library/math-board-state')

let host = document.createElement('div'),
  root = createRoot(host)
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  host = document.createElement('div')
  root = createRoot(host)
  localStorage.clear()
})
async function dispatch(element: Element, event: Event) {
  await act(async () => {
    element.dispatchEvent(event)
  })
}
function named(selector: string) {
  const element = host.querySelector(selector)
  if (!element) throw new Error(`Elemento ausente: ${selector}`)
  return element
}
async function add(name: string) {
  const button = [...host.querySelectorAll('button')].find(
    (element) => element.textContent?.trim() === name,
  )
  if (!button) throw new Error(`Botão ausente: ${name}`)
  await dispatch(button, new MouseEvent('click', { bubbles: true }))
}
async function board() {
  document.body.append(host)
  await act(async () =>
    root.render(<MathRepresentationBoard draftKey="pointer-fixture" disabled={false} />),
  )
  const svg = named('svg[role="group"]')
  spyOn(svg, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    width: 1200,
    height: 500,
    left: 0,
    top: 0,
    right: 1200,
    bottom: 500,
    toJSON: () => ({}),
  })
  Object.defineProperty(svg, 'setPointerCapture', { value: () => {} })
  await add('Peça redonda')
  await add('Quadrado')
  return svg
}
function saved() {
  return readMathBoard(
    JSON.parse(localStorage.getItem('sz-math-board-v1:pointer-fixture') ?? 'null'),
  )
}

test('another pointer cannot release or replace the piece held by the original pointer', async () => {
  const svg = await board(),
    circle = named('[aria-label^="Peça redonda 1,"]'),
    square = named('[aria-label^="Quadrado 2,"]'),
    before = saved()
  await dispatch(
    circle,
    new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, isPrimary: true }),
  )
  await dispatch(
    square,
    new PointerEvent('pointerdown', { bubbles: true, pointerId: 2, isPrimary: false }),
  )
  await dispatch(
    svg,
    new PointerEvent('pointerup', {
      bubbles: true,
      pointerId: 2,
      isPrimary: false,
      clientX: 950,
      clientY: 250,
    }),
  )
  expect(saved()).toEqual(before)
  await dispatch(
    svg,
    new PointerEvent('pointerup', {
      bubbles: true,
      pointerId: 1,
      isPrimary: true,
      clientX: 450,
      clientY: 50,
    }),
  )
  expect(saved()).toMatchObject([
    { id: 1, x: 4, y: 0 },
    { id: 2, x: 1, y: 0 },
  ])
})

test('keyboard movement and rotation keep working without a drag gesture', async () => {
  await board()
  const circle = named('[aria-label^="Peça redonda 1,"]')
  await dispatch(circle, new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowDown' }))
  await dispatch(circle, new KeyboardEvent('keydown', { bubbles: true, key: 'r' }))
  expect(saved()).toMatchObject([
    { id: 1, x: 0, y: 1, rotation: 1 },
    { id: 2, x: 1, y: 0, rotation: 0 },
  ])
})
