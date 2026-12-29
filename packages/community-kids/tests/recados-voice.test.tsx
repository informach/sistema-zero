import { afterEach, describe, expect, test } from 'bun:test'
import type { TeacherThreadView } from '@sistemazero/member-shell/lib/types'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { RecadoAberto } from '../src/components/kids/recados/conversa'
import { Recados } from '../src/components/kids/recados/recados'
import {
  desinstalarMicrofone,
  falar,
  instalarMicrofone,
  microfone,
  parar,
} from './helpers/fake-microphone'
import { naFaixa, renderNaFaixa } from './support/plataforma'
import { ComRota } from './support/rota'

/**
 * Responder nos Recados falando (14/10/2026): o botão só aparece com a fala ligada pelos pais, e
 * a resposta que veio da fala chega à equipe marcada (o chip "falado" do Admin).
 */

const THREAD = '55555555-5555-4555-8555-555555555555'
const VIEWER = '11111111-1111-4111-8111-111111111111'

const conversa: TeacherThreadView = {
  id: THREAD,
  subject: { kind: 'learner_profile', profileId: VIEWER },
  audience: 'kids',
  workflowStatus: 'waiting_student',
  lastMessageSequence: 1,
  studentLastReadAt: null,
  unread: true,
  contextType: 'general',
  contextRef: null,
  courseId: null,
  lessonId: null,
  title: 'O Farol',
  lastMessageAt: '2026-10-14T12:00:00.000Z',
  createdAt: '2026-10-14T12:00:00.000Z',
  messages: [
    {
      id: '77777777-7777-4777-8777-777777777777',
      authorId: '88888888-8888-4888-8888-888888888888',
      spoken: false,
      helpContext: null,
      threadId: THREAD,
      authorRole: 'teacher',
      authorName: 'Helena',
      body: 'O que você tentou?',
      createdAt: '2026-10-14T12:00:00.000Z',
    },
  ],
  nextCursor: null,
}

afterEach(desinstalarMicrofone)

function servidor(enviadas: Array<Record<string, unknown>>) {
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url.endsWith('/messages') && init?.method === 'POST') {
      enviadas.push(JSON.parse(String(init.body)))
      return Response.json(conversa)
    }
    if (url.endsWith('/read')) return Response.json({ ok: true })
    return Response.json(conversa)
  }
}

describe('Recados: responder falando', () => {
  test('sem a fala ligada, só a caixa de escrever', async () => {
    instalarMicrofone(servidor([]))
    render(<RecadoAberto threadId={THREAD} viewerId={VIEWER} voz={false} figura={null} />, {
      wrapper: naFaixa('construtor'),
    })
    const caixa = await screen.findByLabelText('Resposta para a equipe')
    expect(caixa.getAttribute('placeholder')).toBe('Escreva uma resposta')
    expect(screen.queryByRole('button', { name: 'Falar em vez de escrever' })).toBeNull()
  })

  test('com a fala ligada, a resposta falada chega marcada como falada', async () => {
    const enviadas: Array<Record<string, unknown>> = []
    instalarMicrofone(servidor(enviadas))
    render(<RecadoAberto threadId={THREAD} viewerId={VIEWER} voz figura={null} />, {
      wrapper: naFaixa('construtor'),
    })
    const caixa = (await screen.findByLabelText('Resposta para a equipe')) as HTMLTextAreaElement
    expect(caixa.getAttribute('placeholder')).toBe('Escreva ou fale uma resposta')
    await falar(2)
    await parar()
    expect(caixa.value).toBe('meu personagem não pula')
    fireEvent.click(screen.getByRole('button', { name: 'Enviar' }))
    await waitFor(() => expect(enviadas).toHaveLength(1))
    expect(enviadas[0]).toEqual({
      id: expect.any(String),
      body: 'meu personagem não pula',
      spoken: true,
    })
  })
})

describe('Recados: pedir ajuda falando', () => {
  const abrir = (voz: boolean) => {
    instalarMicrofone(async () => Response.json({ requests: [] }))
    renderNaFaixa('explorador')(
      <ComRota>
        <Recados recados={[]} proxima={null} viewerId={VIEWER} voz={voz} />
      </ComRota>,
    )
  }
  const FALAR = { name: 'Falar em vez de escrever' }

  test('a criança confere o texto antes de enviar, e o relato protegido não tem microfone', async () => {
    abrir(true)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    await falar(2)
    const enviar = screen.getByRole('button', { name: 'Enviar' }) as HTMLButtonElement
    expect(enviar.disabled).toBe(true)
    await parar('Já falei')
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe(
      'meu personagem não pula',
    )
    expect(microfone.envios[0]?.headers.get('x-sz-voice-team-message')).toBe('1')
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Algo me incomodou' }))
    expect(screen.queryByRole('button', FALAR) === null).toBe(true)
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('')
  })

  test('sem a autorização da família, o campo continua para escrever', () => {
    abrir(false)
    fireEvent.click(screen.getByRole('button', { name: 'Preciso de ajuda' }))
    expect(screen.queryByRole('button', FALAR) === null).toBe(true)
    expect(screen.getByRole('textbox')).toBeTruthy()
  })
})
