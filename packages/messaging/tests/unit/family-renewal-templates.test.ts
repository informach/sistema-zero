import { expect, test } from 'bun:test'
import { seeds } from '../../scripts/seed-templates'
import { renderTemplate } from '../../src/domain/services/render-template'

test('aviso familiar único acompanha o pedido sem inventar confirmação ou expor o pagador', () => {
  const matching = seeds.filter((item) => item.key === 'family-renewal-cancellation-requested')
  expect(matching.length).toBe(1)
  const seed = matching[0]
  if (!seed) throw new Error('Modelo ausente')
  expect(seed.variables).toEqual(['nome', 'link'])
  const result = renderTemplate(
    { ...seed, subject: seed.subject ?? null, variables: seed.variables ?? [] },
    { nome: '<img src=x>', link: 'https://example.invalid/conta/compras' },
  )
  expect(result.ok).toBe(true)
  if (!result.ok) throw result.error
  expect(result.value.subject).toBe('Sua família pediu o cancelamento da renovação')
  expect(result.value.body).toContain('período já pago continua')
  expect(result.value.body).toContain('acompanha o pedido e a confirmação da operadora')
  expect(result.value.body).toContain('https://example.invalid/conta/compras')
  expect(result.value.body).not.toContain('<img src=x>')
  expect(result.value.body).not.toContain('{{')
})
test('encerramento confirmado não inventa pedido, autor, prazo pago ou reativação', () => {
  const matches = seeds.filter((item) => item.key === 'family-renewal-ended')
  expect(matches.length).toBe(1)
  const seed = matches[0]
  if (!seed) throw new Error('Modelo ausente')
  expect(seed.variables).toEqual(['nome', 'link'])
  const rendered = renderTemplate(
    { ...seed, subject: seed.subject ?? null, variables: seed.variables ?? [] },
    { nome: '<img src=x>', link: 'https://example.invalid/conta/compras' },
  )
  if (!rendered.ok) throw rendered.error
  expect(rendered.value.body).toContain('pagamentos confirmou o encerramento')
  expect(rendered.value.body).toContain('histórico de aprendizado fica preservado')
  expect(rendered.value.body).not.toContain('você pediu')
  expect(rendered.value.body).not.toContain('<img src=x>')
  expect(rendered.value.body).not.toContain('{{')
})
