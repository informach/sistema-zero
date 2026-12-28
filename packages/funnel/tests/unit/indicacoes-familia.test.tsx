import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import type { OfertaDoEmbaixador } from '../../src/content/embaixador'
import { assinaturaParaIndicar, cursosParaIndicar } from '../../src/content/indicacoes-familia'
import { type BonusItem, previsao } from '../../src/islands/EmbaixadorBonus'
import EmbaixadorPainel, { linkDaEscolha } from '../../src/islands/EmbaixadorPainel'
import { comLinksCurtos } from '../../src/server/ambassador-links'
import { commercialDestination, commercialLink } from '../../src/server/commercial'
import { referralLinkRedirect } from '../../src/server/referral-link'
import { createFakeGateway } from '../fakes/fake-gateway'

const curso = (sku: string): OfertaDoEmbaixador => ({
  offerId: sku,
  offerSlug: sku,
  kind: 'referral',
  courseSlug: sku,
  productSku: sku,
  link: 'https://teste.invalid/i/em-qa/' + sku,
  checkoutLink: null,
  audience: 'kids',
  subscription: false,
  includesMural: false,
  accessDays: null,
  accessMonths: 6,
  name: sku,
})
const vivi = curso('como-ajudar-seu-filho-autista-nas-frustracoes')
const guia = curso('transformando-o-vilao-em-aliado')
const options = comLinksCurtos([vivi, guia, { ...vivi, kind: 'gift' }, curso('cade-todo-mundo')])
test('só os avulsos ativos, preservando os dois atalhos e o pagamento', () => {
  const courses = cursosParaIndicar(options)
  expect(courses).toHaveLength(2)
  expect(courses.map((c) => c.link)).toEqual([
    'https://teste.invalid/i/em-qa/frustracoes',
    'https://teste.invalid/i/em-qa/guia',
  ])
  for (const c of courses) {
    expect(linkDaEscolha(c, 'pagamento')).toBe(c.link + '/pagamento')
    expect(c.texto).toContain('6 meses')
    expect(c.mensagem).toContain('{{link}}')
  }
  expect(
    cursosParaIndicar([
      { ...guia, subscription: true },
      { ...vivi, link: 'javascript:void(0)' },
    ]),
  ).toEqual([])
  expect(commercialDestination(new URL('https://teste.invalid/kids/embaixadores'))).toBe(
    '/embaixadores',
  )
})
test('o painel do Família nunca fabrica presentes ou um link quando não há cursos', () => {
  const view = (offers?: OfertaDoEmbaixador[]) =>
    renderToStaticMarkup(
      <EmbaixadorPainel
        familia
        token={'t'.repeat(22)}
        shareUrl="https://teste.invalid/bolsa/qa"
        stats={{ redemptionsCompleted: 0, invitesSent: 0 }}
        offers={offers}
      />,
    )
  for (const html of [view(), view([]), view(options)]) {
    expect(html).not.toContain('Dar um presente')
    expect(html).not.toContain('/bolsa/')
    expect(html).not.toContain('Comunidade dos Criadores')
  }
  expect(view()).not.toContain('Copiar link')
  expect(view(options)).toContain('Copiar link')
})
test('a conferência usa o instante da conversão em Brasília, sem prometer Pix', () => {
  const item: BonusItem = {
    id: 'test',
    status: 'pending',
    subscribedAt: '2026-12-28T18:46:36Z',
    maturesAt: '2027-01-05T06:46:36Z',
    paidMarkedAt: null,
    bonusCents: 26000,
  }
  expect(previsao(item)).toContain('05/01/2027, 03:46')
  expect(previsao({ ...item, status: 'paid' })).toBeNull()
  expect(previsao({ ...item, maturesAt: undefined })).toBeNull()
})

test('uma assinatura com três entradas, sem depender de um curso ou expor o painel', async () => {
  const share = 'https://teste.invalid/bolsa/em-qa?token=secreto'
  const pages = assinaturaParaIndicar('em-qa', share)
  const { gateway } = createFakeGateway()
  const deps = { gateway, secureCookie: true, family: async (code: string) => code === 'em-qa' }
  expect(pages.map((p) => p.link)).toEqual(
    ['inicio', 'familia', 'kids'].map((s) => 'https://teste.invalid/i/em-qa/' + s),
  )
  for (const [i, p] of pages.entries()) {
    expect(p.checkoutLink).toBeNull()
    const url = new URL(p.link + '?utm_source=chat&presente=nao')
    const params = { code: 'em-qa', offer: url.pathname.split('/').pop() }
    const res = await referralLinkRedirect(url, params, deps)
    expect(res.status).toBe(302)
    expect(res.headers.get('set-cookie')).toContain('c%3Aem-qa')
    const dest = new URL(res.headers.get('location')!, url)
    expect(dest.pathname).toBe(['/', '/familia', '/kids/familia'][i] ?? '')
    expect(dest.searchParams.get('utm_source')).toBe('chat')
    expect(dest.searchParams.has('presente')).toBeFalse()
    for (const path of ['/', '/familia', '/kids/familia', '/familia/cursos/vilao-em-aliado'])
      expect(commercialLink(path, dest)).toContain('indicacao=em-qa')
    expect((await referralLinkRedirect(url, { ...params, code: 'inativo' }, deps)).status).toBe(404)
    expect(
      (await referralLinkRedirect(url, params, { ...deps, family: async () => null })).status,
    ).toBe(502)
  }
  const html = renderToStaticMarkup(
    <EmbaixadorPainel
      familia
      codigo="em-qa"
      token="privado"
      shareUrl={share}
      stats={{ redemptionsCompleted: 0, invitesSent: 0 }}
    />,
  )
  expect(html).toContain('https://teste.invalid/i/em-qa/inicio')
  expect(html).not.toContain('privado')
  expect(html).not.toContain('secreto')
  expect(html).not.toContain('Ou mande o convite')
})
