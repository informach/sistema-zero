import { describe, expect, test } from 'bun:test'
import { resolve } from 'node:path'
import type { LiveRoomView } from '@sistemazero/core/live'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  LiveRecordingStatus,
  recordingGateText,
} from '../src/components/live/live-recording-status'

/**
 * Gravação do encontro online (proposta Família, Etapa 4): a professora vê por que a turma não
 * grava, e a família autoriza assento por assento no Família.
 */
describe('o motivo da gravação trancada', () => {
  test('cada estado do portão tem a sua frase; liberado não tem', () => {
    expect(recordingGateText({ status: 'allowed' })).toBeNull()
    expect(recordingGateText(undefined)).toBeNull()
    expect(recordingGateText({ status: 'off' })).toBe('Esta turma não grava os encontros.')
    expect(recordingGateText({ status: 'onsite' })).toBe('Encontro presencial: não tem gravação.')
    expect(recordingGateText({ status: 'missing-consent', missing: 1 })).toBe(
      'Sem gravação: falta a autorização de 1 família.',
    )
    expect(recordingGateText({ status: 'missing-consent', missing: 3 })).toBe(
      'Sem gravação: falta a autorização de 3 famílias.',
    )
  })

  test('a professora lê o motivo no lugar de "ainda não começou"; a criança não', () => {
    const room = {
      role: 'teacher',
      actorId: 'ana',
      session: { id: 'sessao' },
      cohort: { teacherIds: ['ana'] },
      occurrence: null,
      recordingGate: { status: 'missing-consent', missing: 2 },
    } as unknown as LiveRoomView
    const teacher = renderToStaticMarkup(<LiveRecordingStatus room={room} onUpdated={() => {}} />)
    expect(teacher).toContain('Sem gravação: falta a autorização de 2 famílias.')
    expect(teacher).not.toContain('A gravação ainda não começou.')
    const learner = renderToStaticMarkup(
      <LiveRecordingStatus
        room={{ ...room, role: 'learner' } as LiveRoomView}
        onUpdated={() => {}}
      />,
    )
    expect(learner).toContain('A gravação ainda não começou.')
    expect(learner).not.toContain('famílias')
  })
})

test('o cartão da família e a escolha da criança falam com o Família', async () => {
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/live-parent-recording.fixture.tsx'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const timer = setTimeout(() => child.kill(), 20_000)
  try {
    const [code, out, err] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, out + err).toBe(0)
    expect(out + err).toContain('4 pass')
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}, 25_000)
