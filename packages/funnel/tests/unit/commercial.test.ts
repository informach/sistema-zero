import { describe, expect, test } from 'bun:test'
import { analyticsPage } from '../../src/analytics/page-context'
import { funnelLinkWithAttribution } from '../../src/lib/lead-attribution'
import { isRateLimitedGetPath } from '../../src/lib/rate-limit-paths'
import {
  commercialDestination,
  commercialPaths,
  courses,
  existingOrderDestination,
} from '../../src/server/commercial'

const route = (path: string) => commercialDestination(new URL(path, 'https://funil.test'))
describe('páginas comerciais do Sistema Zero', () => {
  test('cada página tem contexto de métricas e um caminho estável', () => {
    for (const path of Object.values(commercialPaths)) {
      expect(route(path)).toBeNull()
      expect(analyticsPage(path)?.path).toBe(path)
    }
    expect(route('/familia/cursos')).toBe('/familia#cursos')
    expect(route('/kids/')).toBe('/kids/familia')
  })
  test('as duas páginas do Família preservam o checkout e a identificação da origem', () => {
    for (const slug of Object.values(courses)) {
      const path = '/kids/' + slug
      const dest = '/familia/cursos/' + slug
      expect(route(path)).toBe(dest)
      expect(route(path + '/oferta/')).toBe(dest)
      expect(route(path + '/checkout')).toBeNull()
      expect(route(path + '/oferta?oferta=condicao-especial')).toBe(
        path + '/checkout?oferta=condicao-especial',
      )
      expect(route(path + '/oferta?oferta=https://exemplo.test')).toBe(dest)
      const url = new URL(
        'https://funil.test' + path + '?utm_source=bio&cupom=bemvindo&email=teste',
      )
      expect(funnelLinkWithAttribution(dest, url)).toBe(dest + '?utm_source=bio&cupom=BEMVINDO')
    }
  })
  test('a campanha encerrada tem aviso, outros presentes conservam a escolha', () => {
    for (const path of [
      '/i/vilao-em-aliado',
      '/bolsa/vilao-em-aliado',
      '/kids/vilao-em-aliado?presente=vilao-em-aliado',
    ])
      expect(route(path)).toBe(commercialPaths.helena + '?campanha=encerrada')
    for (const path of [
      '/kids/cade-todo-mundo/oferta',
      commercialPaths.vivi,
      '/pro/cade-todo-mundo/oferta',
    ])
      expect(route(path + '?presente=amigo&oferta-presente=curso-1')).toBe(
        '/bolsa/amigo?oferta=curso-1',
      )
  })
  test('fluxos antigos de venda saem, recibos, termos e acesso continuam', () => {
    for (const area of ['kids', 'pro']) {
      for (const produto of [
        'comunidade-dos-criadores',
        'desafio-primeiro-jogo',
        'cade-todo-mundo',
      ]) {
        const path = '/' + area + '/' + produto
        for (const step of ['quiz', 'oferta', 'resultado', 'checkout'])
          expect(route(path + '/' + step)).not.toBeNull()
        for (const step of ['obrigado', 'termos']) expect(route(path + '/' + step)).toBeNull()
      }
    }
    expect(route('/kids/comunidade-dos-criadores/oferta/tempo-de-tela')).toBe(
      commercialPaths.helena,
    )
    expect(route('/kids/comunidade-dos-criadores/oferta/criar-junto')).toBe('/familia#ferramentas')
    expect(route('/kids/pensar-tambem-se-treina/checkout')).toBe('/familia#cursos')
    expect(route('/kids/desafio-primeiro-jogo/quiz')).toBe('/kids/familia#como')
    expect(route('/kids/comunidade-dos-criadores/quiz')).toBe('/kids/familia#idades')
    for (const path of [
      '/renovar',
      '/api/checkout',
      '/bolsa/previa',
      '/i/amigo',
      '/kids/inexistente',
      '/entrar',
      '/pro/termos/antigo',
    ])
      expect(route(path)).toBeNull()
  })
})

test('atalhos de compra usam apenas pedidos da sessão e caminhos de cursos têm limite de leitura', () => {
  const lead = { funnel: 'kids/vilao-em-aliado', paymentId: 'pagamento', paidAt: null }
  expect(existingOrderDestination(lead)).toBe('/kids/vilao-em-aliado/obrigado')
  expect(existingOrderDestination({ ...lead, funnel: null })).toBe(
    '/pro/comunidade-dos-criadores/obrigado',
  )
  expect(existingOrderDestination({ ...lead, paymentId: null })).toBe('/entrar#compras')
  expect(existingOrderDestination(null)).toBe('/entrar#compras')
  expect(route('/obrigado')).toBe('/entrar#compras')
  expect(route('/checkout')).toBe('/entrar#compras')
  for (const path of [commercialPaths.helena, commercialPaths.vivi, '/obrigado'])
    expect(isRateLimitedGetPath(path)).toBe(true)
})
