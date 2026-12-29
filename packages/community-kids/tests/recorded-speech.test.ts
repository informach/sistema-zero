import { expect, test } from 'bun:test'
import { resolve } from 'node:path'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { studioRecordedSpeechAllowed } from '../src/lib/recorded-speech'

/**
 * O gravador das falas da Cena Viva (proteção do menor, 07/12/2026): só o perfil de aluno, sem a
 * sessão de suporte e com a chave "Falas gravadas" dos pais ligada.
 */
const student = {
  kind: 'student' as const,
  sessionId: 's',
  deviceId: 'd',
  grantId: 'g',
}
const school = {
  kind: 'school' as const,
  sessionId: 's',
  deviceId: 'd',
  institutionId: 'i',
  badgeId: 'b',
}
const on = { parentControls: { ...DEFAULT_PARENT_CONTROLS, recordedVoices: true } }

test('o gravador só aparece para a criança com a chave dos pais ligada', () => {
  expect(studioRecordedSpeechAllowed({ kids: student }, on)).toBe(true)
  // A chave desligada (o padrão) e a chave ausente (members antigo) ficam sem gravador.
  expect(
    studioRecordedSpeechAllowed({ kids: student }, { parentControls: DEFAULT_PARENT_CONTROLS }),
  ).toBe(false)
  expect(studioRecordedSpeechAllowed({ kids: student }, { parentControls: {} })).toBe(false)
  expect(studioRecordedSpeechAllowed({ kids: student }, {})).toBe(false)
  expect(studioRecordedSpeechAllowed({ kids: student }, null)).toBe(false)
})

test('a sessão de suporte, o crachá da escola e a conta sem perfil nunca gravam', () => {
  expect(
    studioRecordedSpeechAllowed({ kids: student, act: { sub: 'equipe', mode: 'write' } }, on),
  ).toBe(false)
  expect(studioRecordedSpeechAllowed({ kids: school }, on)).toBe(false)
  expect(studioRecordedSpeechAllowed({}, on)).toBe(false)
  expect(studioRecordedSpeechAllowed(null, on)).toBe(false)
})

test('a página da aula repassa a chave e a Cena Viva da faixa ao Estúdio da aula', async () => {
  // O cache de mocks do Bun é compartilhado entre arquivos da suíte: a página roda à parte.
  const child = Bun.spawn(
    [
      process.execPath,
      'test',
      resolve(import.meta.dirname, 'fixtures/lesson-recorded-speech.fixture.ts'),
    ],
    { cwd: resolve(import.meta.dirname, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
  )
  const deadline = setTimeout(() => child.kill(), 55_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    expect(code, stdout + stderr).toBe(0)
    expect(stdout + stderr).toMatch(/\b2 pass\b/)
  } finally {
    clearTimeout(deadline)
    if (child.exitCode === null) child.kill()
    await child.exited
  }
}, 60_000)
