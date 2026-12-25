import { expect, test } from 'bun:test'
import { comentarioDaAvaliacao } from '@sistemazero/member-shell/components/lesson-ui/avaliar-curso-explorador'

test('o comentário da avaliação junta as respostas tocadas e o texto livre', () => {
  expect(comentarioDaAvaliacao([], '')).toBe('')
  expect(comentarioDaAvaliacao(['Foi divertido', 'Gostei do meu jogo'], ' Quero mais ')).toBe(
    'Foi divertido. Gostei do meu jogo. Quero mais',
  )
})
