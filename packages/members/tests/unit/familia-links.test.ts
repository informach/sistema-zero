import { expect, test } from 'bun:test'
import { familyPlansLink } from '../../src/application/renewal-reminder/send-access-ended-messages.service'
import { FAMILIA_PLANS_PATH, familiaLink } from '../../src/domain/familia-links'

test('o e-mail ao responsável leva direto ao Família; sem a URL dele, ao endereço antigo do Kids', () => {
  const legacy = { kidsUrl: 'https://kids.test/', path: '/pais/familia' }
  expect(familiaLink('https://familia.test/', '/minha-familia/criancas', legacy)).toBe(
    'https://familia.test/minha-familia/criancas',
  )
  expect(familiaLink(undefined, '/minha-familia/criancas', legacy)).toBe(
    'https://kids.test/pais/familia',
  )
  expect(familiaLink('', '/minha-familia/criancas', legacy)).toBe('https://kids.test/pais/familia')
})

test('a renovação e o fim do plano levam à Conta › Compras do Família', () => {
  expect(FAMILIA_PLANS_PATH).toBe('/conta/compras')
  expect(familyPlansLink('https://familia.test', 'https://kids.test')).toBe(
    'https://familia.test/conta/compras',
  )
  expect(familyPlansLink(undefined, 'https://kids.test')).toBe(
    'https://kids.test/login/responsavel?next=%2Fpais%2Fconta%2Fplanos',
  )
})
