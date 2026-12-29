import { expect, test } from 'bun:test'
import { nomeNaTela } from './nomes'

test('o arquivo volta a ser um nome na tela', () => {
  expect(nomeNaTela('ceu-da-manha')).toBe('Céu da manhã')
  expect(nomeNaTela('nave')).toBe('Nave')
  expect(nomeNaTela('minha-nave')).toBe('Minha nave')
})
