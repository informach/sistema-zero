import { afterEach, expect, mock, test } from 'bun:test'
import { LessonNativeVideo } from '@sistemazero/member-shell/components/lesson-native-video'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render } from '@testing-library/react'

afterEach(cleanup)

const content = {
  kind: 'video',
  provider: 'file',
  src: '/aula.mp4',
  posterUrl: '/capa.webp',
  captions: [{ lang: 'pt-BR', label: 'Português', url: '/aula.vtt' }],
} as const

test('a capa do Kids libera os controles e preserva o vídeo e as legendas ao reproduzir', () => {
  const view = render(
    <PecasDoKids>
      <LessonNativeVideo content={{ ...content, captions: [...content.captions] }} />
    </PecasDoKids>,
  )
  const video = view.container.querySelector('video')!
  const play = mock(async () => {})
  video.play = play
  expect(video.controls).toBe(false)
  fireEvent.click(view.getByRole('button', { name: 'Reproduzir vídeo' }))
  expect(play).toHaveBeenCalledTimes(1)
  expect(view.queryByRole('button')).toBeNull()
  expect(view.container.querySelector('video')).toBe(video)
  expect(video.controls).toBe(true)
  expect(video.querySelector('track')?.getAttribute('srclang')).toBe('pt-BR')
})

test('se o navegador recusar a reprodução, o teclado continua no vídeo com os controles', async () => {
  const view = render(
    <PecasDoKids>
      <LessonNativeVideo content={{ ...content, captions: [] }} />
    </PecasDoKids>,
  )
  const video = view.container.querySelector('video')!
  video.play = mock(async () => {
    throw new DOMException('Reprodução bloqueada', 'NotAllowedError')
  })
  const capa = view.getByRole('button', { name: 'Reproduzir vídeo' })
  capa.focus()
  expect(video.getAttribute('tabindex')).toBe('-1')
  fireEvent.click(capa)
  await Promise.resolve()
  expect(document.activeElement).toBe(video)
  expect(video.controls).toBe(true)
  expect(video.hasAttribute('tabindex')).toBe(false)
})

test('sem capa ou fora do Kids, o vídeo abre com os controles nativos', () => {
  const video = <LessonNativeVideo content={{ ...content, captions: [] }} />
  const view = render(
    <>
      {video}
      <PecasDoKids>
        <LessonNativeVideo content={{ ...content, captions: [], posterUrl: undefined }} />
      </PecasDoKids>
    </>,
  )
  expect(view.queryByRole('button')).toBeNull()
  expect(view.container.querySelectorAll('video[controls]')).toHaveLength(2)
})
