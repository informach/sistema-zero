import { expect, test } from 'bun:test'
import {
  isStudioCreationRefusal,
  STUDIO_CREATION_REFUSED,
  StudioCreationRefusedError,
} from './creation-refusal'

test('a recusa de criar é reconhecida pela classe e pelo código; falha de rede não é recusa', () => {
  const refused = new StudioCreationRefusedError('Conclua um curso.')
  expect(refused).toBeInstanceOf(Error)
  expect(refused.message).toBe('Conclua um curso.')
  expect(isStudioCreationRefusal(refused)).toBe(true)
  // Outra cópia do módulo (host e Estúdio): vale pelo código.
  expect(isStudioCreationRefusal({ code: STUDIO_CREATION_REFUSED, message: 'x' })).toBe(true)
  for (const other of [
    new TypeError('Failed to fetch'),
    { status: 502, code: 'UPSTREAM_ERROR', message: 'x' },
    null,
    'STUDIO_CREATION_REFUSED',
  ])
    expect(isStudioCreationRefusal(other)).toBe(false)
})
