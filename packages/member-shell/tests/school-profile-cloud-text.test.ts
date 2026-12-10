import { expect, test } from 'bun:test'
import { CLOUD_MESSAGES, messageForError } from '../src/lib/creations-cloud'

test('revisão do C3: a recusa do perfil que veio da escola vira o recado verdadeiro, sem "tentar de novo"', () => {
  const refusal = Object.assign(new Error('Com o perfil que veio da escola...'), {
    status: 409,
    code: 'CREATION_PROFILE_SCHOOL_ORIGIN',
  })
  expect(messageForError(refusal)).toBe(CLOUD_MESSAGES.schoolProfile)
  expect(CLOUD_MESSAGES.schoolProfile).toContain('continua guardado neste aparelho')
  expect(CLOUD_MESSAGES.schoolProfile).not.toMatch(/tentar de novo|—/)
  // Antes, o 500 da cerca do banco virava "a nuvem não respondeu" (e o editor repetia o envio).
  expect(messageForError(Object.assign(new Error('x'), { status: 500 }))).toBe(
    CLOUD_MESSAGES.server,
  )
})
