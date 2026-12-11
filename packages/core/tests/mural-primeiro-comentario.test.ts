import { expect, test } from 'bun:test'
import { TRECHO_DO_COMENTARIO_MAX, trechoDoComentario } from '../src/mural/primeiro-comentario'

test('o cartão leva o comentário em texto corrido, sem markdown', () => {
  expect(trechoDoComentario('**Gostei** da [porta](https://x.test)!\n\nUma ideia: um som.')).toBe(
    'Gostei da porta! Uma ideia: um som.',
  )
})

test('comentário longo é cortado com reticências', () => {
  const trecho = trechoDoComentario('a'.repeat(400))
  expect(trecho.length).toBe(TRECHO_DO_COMENTARIO_MAX)
  expect(trecho.endsWith('…')).toBe(true)
  expect(trechoDoComentario('Curto.')).toBe('Curto.')
})
