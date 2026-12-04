import { expect, test } from 'bun:test'
import { familyPauseTemplates } from '../../scripts/family-pause-templates'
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

// Proposta Família, "Pausa mensal": lembrete em 30 ou 60 dias, sem reativação automática.
test('o lembrete da pausa usa só as variáveis que o Payments manda e não promete reativação', () => {
  const [seed, ...rest] = familyPauseTemplates(blocks)
  expect(rest).toEqual([])
  if (!seed) throw new Error('Modelo ausente.')
  expect(seed.key).toBe('family-pause-reminder')
  expect(seed.channel).toBe('email')
  expect(seed.variables).toEqual(['nome', 'dias', 'link'])
  const result = renderTemplate(
    { ...seed, subject: seed.subject ?? null, variables: seed.variables ?? [] },
    { nome: '<img src=x>', dias: '30', link: 'https://example.invalid/conta' },
  )
  expect(result.ok).toBe(true)
  if (!result.ok) throw result.error
  expect(result.value.body).not.toContain('<img src=x>')
  expect(result.value.body).not.toContain('{{')
  expect(result.value.body).toContain('30 dias')
  expect(result.value.body).toContain('https://example.invalid/conta')
  expect(result.value.body).toContain('nenhuma cobrança acontece sem uma nova contratação')
})

test('o seed do Messaging inclui o lembrete da pausa uma vez', () => {
  expect(seeds.filter((item) => item.key === 'family-pause-reminder')).toHaveLength(1)
})
