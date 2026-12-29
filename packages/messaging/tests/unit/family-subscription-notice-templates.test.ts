import { expect, test } from 'bun:test'
import { familySubscriptionNoticeTemplates } from '../../scripts/family-subscription-notice-templates'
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

function render(key: string, variables: Record<string, string>) {
  const seed = familySubscriptionNoticeTemplates(blocks).find((item) => item.key === key)
  if (!seed) throw new Error(`Modelo ${key} ausente.`)
  const result = renderTemplate(
    { ...seed, subject: seed.subject ?? null, variables: seed.variables ?? [] },
    variables,
  )
  if (!result.ok) throw result.error
  return { seed, body: result.value.body }
}

// Mesa da família, lote 6: o aviso aos adultos quando a renovação é pausada ou cancelada.
test('a pausa diz quem pausou, até quando vale o acesso e o lembrete, com as variáveis do Payments', () => {
  const { seed, body } = render('family-subscription-paused', {
    nome: 'Bia',
    quem: '<b>Ana</b>',
    data: '15/01/2027',
    dias: '30',
    link: 'https://example.invalid/conta',
  })
  expect(seed.channel).toBe('email')
  expect(seed.variables).toEqual(['nome', 'quem', 'data', 'dias', 'link'])
  expect(body).not.toContain('<b>Ana</b>')
  expect(body).toContain('Ana')
  expect(body).toContain('15/01/2027')
  expect(body).toContain('30 dias')
  expect(body).toContain('contam do fim do período pago')
  expect(body).toContain('e-mail de quem paga')
  expect(body).toContain('Com a confirmação da operadora, as renovações param')
  expect(body).toContain('https://example.invalid/conta')
  expect(body).not.toContain('{{')
})

test('o cancelamento diz quem cancelou, até quando vale o acesso e que nada mais é cobrado', () => {
  const { seed, body } = render('family-subscription-canceled', {
    nome: 'Ana',
    quem: 'Você',
    data: 'o fim do período já pago',
    link: 'https://example.invalid/conta',
  })
  expect(seed.channel).toBe('email')
  expect(seed.variables).toEqual(['nome', 'quem', 'data', 'link'])
  expect(body).toContain('Você</strong> pediu para cancelar a renovação')
  expect(body).toContain('Fim do período pago</strong> · o fim do período já pago')
  expect(body).toContain('Os cursos comprados separadamente mantêm seus próprios prazos')
  expect(body).not.toContain('{{')
})

test('a copy dos avisos segue a régua: sem travessão, sem "pais", sem "IA", sem exclamação', () => {
  for (const seed of familySubscriptionNoticeTemplates(blocks)) {
    const text = `${seed.name} ${seed.subject} ${seed.body}`
    expect(text).not.toContain('—')
    expect(text).not.toMatch(/\bpais\b/i)
    expect(text).not.toMatch(/\bIA\b/)
    expect(text).not.toContain('!')
    expect(text).not.toContain('?')
  }
})

test('o seed do Messaging inclui cada aviso da família uma vez', () => {
  for (const key of ['family-subscription-paused', 'family-subscription-canceled'])
    expect(seeds.filter((item) => item.key === key)).toHaveLength(1)
})
