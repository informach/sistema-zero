import { afterEach, expect, test } from 'bun:test'
import { LessonGalleryDelivery } from '@sistemazero/member-shell/components/lesson-gallery-delivery'
import { LessonPlayerProvider } from '@sistemazero/member-shell/components/lesson-player-context'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

import {
  desinstalarMicrofone,
  falar,
  instalarMicrofone,
  microfone,
  parar,
} from './helpers/fake-microphone'

const original = globalThis.fetch
afterEach(() => {
  cleanup()
  desinstalarMicrofone()
  globalThis.fetch = original
})

test('selecting Pinta drawings stays pending; failed confirmation preserves selection and retry identity', async () => {
  let refreshed = 0
  const submissions: unknown[] = []
  globalThis.fetch = Object.assign(
    async (_input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST') {
        submissions.push(JSON.parse(String(init.body)))
        return Response.json(
          submissions.length === 1
            ? { error: { message: 'Não chegou. Tente novamente.' } }
            : { submittedAt: new Date().toISOString() },
          { status: submissions.length === 1 ? 503 : 200 },
        )
      }
      return Response.json({
        items: [
          { itemId: 'dino', name: 'Meu Dino', kind: 'pixel-sprite', revision: 2, thumb: null },
          { itemId: 'cacto', name: 'Meu cacto', kind: 'vector-sprite', revision: 4, thumb: null },
          { itemId: 'sz-pinta-palettes', name: 'Paletas', kind: 'palette-library', revision: 1 },
        ],
        nextCursor: null,
      })
    },
    { preconnect: original.preconnect },
  )
  const transport = globalThis.fetch
  instalarMicrofone((url, init) => transport(url, init))
  render(
    <LessonPlayerProvider
      value={{
        lessonId: 'lesson',
        courseSlug: 'course',
        viewerId: 'child',
        voiceInput: true,
        viewerWatermark: null,
        initialPositionSeconds: null,
        refreshAfterLearning: () => {
          refreshed++
        },
      }}
    >
      <LessonGalleryDelivery
        block={{
          id: 'delivery',
          kind: 'pinta',
          sortOrder: 0,
          blockRevision: 'revision',
          content: {},
        }}
        tool="pinta"
        config={{ minItems: 2, maxItems: 3 }}
      />
    </LessonPlayerProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Escolher no Pinta' }))
  await screen.findByLabelText('Meu Dino')
  expect(screen.queryByText('Paletas')).toBeNull()
  fireEvent.click(screen.getByLabelText('Meu Dino'))
  fireEvent.click(screen.getByLabelText('Meu cacto'))
  await falar(2)
  await parar()
  expect(microfone.envios[0]?.headers.get('x-sz-voice-team-message')).toBe('1')
  expect(screen.getByDisplayValue('meu personagem não pula')).toBeDefined()
  expect(submissions).toHaveLength(0)
  expect(refreshed).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Enviar (2)' }))
  await screen.findByRole('alert')
  expect(screen.getByLabelText<HTMLInputElement>('Meu Dino').checked).toBe(true)
  expect(refreshed).toBe(0)
  fireEvent.click(screen.getByRole('button', { name: 'Enviar (2)' }))
  await waitFor(() => expect(refreshed).toBe(1))
  expect(submissions).toHaveLength(2)
  expect(submissions[1]).toEqual(submissions[0])
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.getByText('Recebido!')).toBeDefined()
})

test('no Kids a galeria da aula usa as peças do design system: escolhe na foto e envia', async () => {
  const enviados: { items: { itemId: string }[] }[] = []
  globalThis.fetch = Object.assign(
    async (_input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST') {
        enviados.push(JSON.parse(String(init.body)))
        return Response.json({ submittedAt: new Date().toISOString() })
      }
      return Response.json({
        items: [
          { itemId: 'dino', name: 'Meu Dino', kind: 'pixel-sprite', revision: 2, thumb: null },
          { itemId: 'cacto', name: 'Meu cacto', kind: 'vector-sprite', revision: 4, thumb: null },
        ],
        nextCursor: null,
      })
    },
    { preconnect: original.preconnect },
  )
  render(
    <PecasDoKids>
      <LessonPlayerProvider
        value={{
          lessonId: 'lesson',
          courseSlug: 'course',
          viewerId: 'child',
          viewerWatermark: null,
          initialPositionSeconds: null,
        }}
      >
        <LessonGalleryDelivery
          block={{
            id: 'delivery',
            kind: 'pinta',
            sortOrder: 0,
            blockRevision: 'revision',
            content: {},
          }}
          tool="pinta"
          config={{ minItems: 1, maxItems: 1 }}
        />
      </LessonPlayerProvider>
    </PecasDoKids>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Escolher no Pinta' }))
  const dino = await screen.findByRole('button', { name: 'Meu Dino' })
  expect(screen.getByText('Escolha um desenho para enviar.')).toBeDefined()
  expect(screen.queryAllByRole('radio')).toHaveLength(0)
  fireEvent.click(dino)
  expect(dino.getAttribute('aria-pressed')).toBe('true')
  fireEvent.click(screen.getByRole('button', { name: 'Meu cacto' }))
  expect(dino.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(screen.getByRole('button', { name: 'Enviar (1)' }))
  await screen.findByText('Recebido!')
  expect(enviados[0]?.items.map((item) => item.itemId)).toEqual(['cacto'])
  expect(screen.getByRole('button', { name: 'Enviar outra versão' })).toBeDefined()
})
