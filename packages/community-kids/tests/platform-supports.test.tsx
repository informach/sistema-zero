import { afterEach, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { renderToString } from 'react-dom/server'
import { AgeContinuationNotice } from '../src/components/kids/age-continuation-notice'
import { PlatformPreferences } from '../src/components/kids/platform-preferences'
import { PlatformSupports } from '../src/components/kids/platform-supports'
import { useReducedMotion } from '../src/components/kids/room/use-reduced-motion'
import { ownContinuationNoticeDue } from '../src/lib/continuation-notice'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
function MotionProbe() {
  return <p>{useReducedMotion() ? 'Movimento reduzido' : 'Movimento normal'}</p>
}

test('apoios escolhidos alcançam a apresentação e animação JS e são limpos na troca de perfil', async () => {
  const view = render(
    <PlatformSupports
      key="a"
      viewerId="a"
      band="realizador"
      readOnly={false}
      initial={{ version: 1, largeControls: true, reducedMotion: true }}
    >
      <MotionProbe />
    </PlatformSupports>,
  )
  await waitFor(() => expect(view.getByText('Movimento reduzido')).toBeTruthy())
  expect(document.documentElement.dataset.szLargeControls).toBe('true')
  view.rerender(
    <PlatformSupports key="b" viewerId="b" band="faisca" readOnly={false}>
      <MotionProbe />
    </PlatformSupports>,
  )
  await waitFor(() => expect(document.documentElement.dataset.szLargeControls).toBe('false'))
  expect(document.documentElement.dataset.szReducedMotion).toBe('false')
})

test('a faixa vai para a raiz do documento e para o envoltório (estilo do Arquiteto)', async () => {
  const view = render(
    <PlatformSupports viewerId="a" band="arquiteto" readOnly={false}>
      <p>conteúdo</p>
    </PlatformSupports>,
  )
  await waitFor(() => expect(document.documentElement.dataset.band).toBe('arquiteto'))
  expect(view.container.querySelector('[data-band="arquiteto"]') !== null).toBe(true)
  view.unmount()
  expect(document.documentElement.dataset.band).toBeUndefined()
})
test('salva escolha por perfil e não altera a preferência confirmada se houver erro', async () => {
  globalThis.fetch = Object.assign(
    mock(async () => new Response('{}', { status: 503 })),
    { preconnect: originalFetch.preconnect },
  )
  const view = render(
    <PlatformSupports viewerId="a" band="realizador" readOnly={false}>
      <PlatformPreferences />
    </PlatformSupports>,
  )
  fireEvent.click(view.getByRole('checkbox', { name: 'Controles maiores' }))
  await waitFor(() =>
    expect(view.getByRole('status').textContent).toContain('preferência anterior'),
  )
  expect(
    view.getByRole('checkbox', { name: 'Controles maiores' }).getAttribute('checked'),
  ).toBeNull()
  expect(document.documentElement.dataset.szLargeControls).toBe('false')
})
test('somente leitura não altera preferências; participação não é autorizada por um checkbox infantil', () => {
  for (const band of [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ] as const) {
    const view = render(
      <PlatformSupports viewerId="a" band={band} readOnly>
        <PlatformPreferences />
      </PlatformSupports>,
    )
    expect(view.queryByRole('checkbox', { name: /ranking/ })).toBeNull()
    expect(
      view.getByRole('checkbox', { name: 'Controles maiores' }).closest('fieldset')?.disabled,
    ).toBe(true)
    cleanup()
  }
})
test('aviso dos 25 preserva continuidade e a dispensa fica no próprio perfil', async () => {
  const acknowledgment = Promise.withResolvers<Response>()
  const save = mock((_input: RequestInfo | URL, _init?: RequestInit) => acknowledgment.promise)
  globalThis.fetch = Object.assign(save, { preconnect: originalFetch.preconnect })
  const view = render(
    <PlatformSupports viewerId="a" band="realizador" readOnly={false}>
      <AgeContinuationNotice adultHref="https://example.com/adultos" />
    </PlatformSupports>,
  )
  expect(view.getByText(/Seu acesso e seus trabalhos neste perfil continuam/)).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: 'Continuar por aqui' }))
  expect(save).toHaveBeenCalledTimes(1)
  expect(JSON.parse(String(save.mock.calls[0]?.[1]?.body))).toEqual({
    platform: { version: 1, age25NoticeDismissed: true },
  })
  expect(new Headers(save.mock.calls[0]?.[1]?.headers).get('x-sz-viewer')).toBe('a')
  expect(view.queryByRole('complementary') !== null).toBe(true)
  acknowledgment.resolve(new Response('{}'))
  await waitFor(() => expect(view.queryByRole('complementary') === null).toBe(true))
})
test('aviso só começa nos 25 do próprio perfil com data válida', () => {
  const profile = { id: 'a', birthDate: '2001-12-10' }
  expect(ownContinuationNoticeDue(profile, 'a', '2026-12-09')).toBe(false)
  expect(ownContinuationNoticeDue(profile, 'a', '2026-12-10')).toBe(true)
  expect(ownContinuationNoticeDue(profile, 'b', '2026-12-10')).toBe(false)
  expect(ownContinuationNoticeDue({ id: 'a', birthDate: null }, 'a', '2026-12-10')).toBe(false)
})

test('o primeiro quadro JS já respeita a preferência presente no HTML', () => {
  const marker = document.createElement('div')
  marker.dataset.szReducedMotion = 'true'
  document.body.append(marker)
  try {
    expect(renderToString(<MotionProbe />)).toContain('Movimento reduzido')
  } finally {
    marker.remove()
  }
})
