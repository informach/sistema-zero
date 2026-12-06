import { expect, test } from 'bun:test'
import { giftWelcomeLink } from '../../src/domain/gift-policy'

const KIDS = 'https://kids.test',
  FAMILIA = 'https://familia.test/'

test('o presente Kids leva o responsável direto ao Família (corte da área dos pais, fase 2)', () => {
  expect(giftWelcomeLink('kids', KIDS, 'abc', null, FAMILIA)).toBe(
    'https://familia.test/redefinir-senha?token=abc',
  )
  expect(giftWelcomeLink('kids', KIDS, null, 'curso-dos-pais', FAMILIA)).toBe(
    'https://familia.test/cursos/curso-dos-pais',
  )
  expect(giftWelcomeLink('kids', KIDS, null, null, FAMILIA)).toBe(
    'https://familia.test/minha-familia',
  )
})

test('sem a URL do Família, o endereço antigo do Kids; o presente adulto não muda', () => {
  expect(giftWelcomeLink('kids', KIDS, null, 'curso-dos-pais')).toBe(
    'https://kids.test/pais/cursos/curso-dos-pais',
  )
  expect(giftWelcomeLink('kids', KIDS, null)).toBe('https://kids.test/login/responsavel')
  expect(giftWelcomeLink('adult', 'https://adulto.test', null, null, FAMILIA)).toBe(
    'https://adulto.test/cursos',
  )
})
