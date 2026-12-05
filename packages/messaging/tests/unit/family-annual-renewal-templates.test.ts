import { expect, test } from 'bun:test'
import { familyAnnualRenewalTemplates } from '../../scripts/family-annual-renewal-templates'
import { seeds } from '../../scripts/seed-templates'
import { renderTemplate } from '../../src/domain/services/render-template'

const blocks = {
  emailLayout: ({
    title,
    content,
    footerNote,
  }: {
    title: string
    content: string
    footerNote: string
  }) => `<h1>${title}</h1>${content}<footer>${footerNote}</footer>`,
  p: (html: string) => `<p>${html}</p>`,
  ctaButton: (label: string, href: string) => `<a href="${href}">${label}</a>`,
  fallbackLink: (href: string) => `<span>${href}</span>`,
}

// Proposta Família, "Plano de 12 meses": aviso 30 e 7 dias antes do fim, com novo aceite.
test('o aviso do plano de 12 meses usa só as variáveis do Funil e diz que renovar exige aceite', () => {
  const [seed, ...rest] = familyAnnualRenewalTemplates(blocks)
  expect(rest).toEqual([])
  if (!seed) throw new Error('Modelo ausente.')
  expect(seed.key).toBe('family-annual-renewal-notice')
  expect(seed.channel).toBe('email')
  expect(seed.variables).toEqual(['nome', 'dias', 'data', 'link'])
  const result = renderTemplate(
    { ...seed, subject: seed.subject ?? null, variables: seed.variables ?? [] },
    {
      nome: '<img src=x>',
      dias: '7',
      data: '15/01/2027',
      link: 'https://example.invalid/conta',
    },
  )
  expect(result.ok).toBe(true)
  if (!result.ok) throw result.error
  expect(result.value.subject).toBe('O plano de 12 meses da família termina em 15/01/2027')
  expect(result.value.body).not.toContain('<img src=x>')
  expect(result.value.body).not.toContain('{{')
  expect(result.value.body).toContain('daqui a 7 dias')
  expect(result.value.body).toContain('A renovação não é automática')
  expect(result.value.body).toContain('nenhuma cobrança acontece sem essa confirmação')
  expect(result.value.body).toContain('https://example.invalid/conta')
})

test('o seed do Messaging inclui o aviso do plano de 12 meses uma vez', () => {
  expect(seeds.filter((item) => item.key === 'family-annual-renewal-notice')).toHaveLength(1)
})
