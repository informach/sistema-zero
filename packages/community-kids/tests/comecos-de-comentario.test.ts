import { expect, test } from 'bun:test'
import { comecosDoComentario } from '@/lib/comecos-de-comentario'

test('o Inventor começa pelo que testou, por uma sugestão e por uma dúvida', () => {
  expect(comecosDoComentario('inventor').map((c) => c.rotulo)).toEqual([
    'Testei e…',
    'Uma sugestão para a parte…',
    'Fiquei com uma dúvida: como…?',
  ])
  expect(comecosDoComentario('construtor').map((c) => c.rotulo)).toEqual([
    'Gostei de…',
    'Uma ideia:',
    'Como você fez…?',
  ])
  expect(comecosDoComentario(null)[0]?.texto).toBe('Gostei de ')
})
