import { expect, test } from 'bun:test'
import { act } from '@testing-library/react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { bandTabletBar } from '../src/components/kids/faisca/faisca-nav'
import { useHydratedGalleryNav } from '../src/components/kids/use-navigation-focus'

function Menu({ gallery }: { gallery: boolean }) {
  const tablet = bandTabletBar('faisca', '/molda', useHydratedGalleryNav(gallery))
  return (
    <>
      <nav className={tablet ? 'lg:hidden' : 'md:hidden'} />
      {tablet ? <div aria-hidden /> : null}
    </>
  )
}

test('a barra que hidrata depois da faixa preserva o HTML e acompanha a entrada no editor', async () => {
  const container = document.createElement('div')
  container.innerHTML = renderToString(<Menu gallery={false} />)
  const nav = container.firstElementChild
  const errors: unknown[] = []
  let root: Root | undefined
  try {
    await act(async () => {
      root = hydrateRoot(container, <Menu gallery />, {
        onRecoverableError: (error) => errors.push(error),
      })
    })
    expect(errors).toEqual([])
    expect(container.firstElementChild).toBe(nav)
    expect(nav?.className).toBe('lg:hidden')
    expect(container.children.length).toBe(2)
    await act(async () => root?.render(<Menu gallery={false} />))
    expect(nav?.className).toBe('md:hidden')
    expect(container.children.length).toBe(1)
  } finally {
    await act(async () => root?.unmount())
  }
})
