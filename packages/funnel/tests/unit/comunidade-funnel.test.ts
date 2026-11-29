import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { COMPARTILHAMENTO } from '../../src/content/compartilhamento'
import { COMUNIDADE_DOS_CRIADORES } from '../../src/funnels/comunidade-dos-criadores'
import { COMUNIDADE_PRECO_FALLBACK } from '../../src/funnels/comunidade-dos-criadores/content'
import { PAGINA_9A17 } from '../../src/funnels/comunidade-dos-criadores/oferta/pagina-9a17'
import { FUNNELS, getFunnel, getFunnelByKey, isFunnelKey } from '../../src/funnels/registry'

// Funil de ASSINATURA com quiz: o def precisa manter os invariantes que dirigem
// o dispatch do quiz e do body próprio (sem `sales`) e o rodapé
// sem o disclaimer de vitalício.
describe('registro do funil Comunidade dos Criadores', () => {
  test('resolve pela URL e pela chave', () => {
    expect(getFunnel('kids', 'comunidade-dos-criadores')).toBe(COMUNIDADE_DOS_CRIADORES)
    expect(getFunnelByKey('kids/comunidade-dos-criadores')).toBe(COMUNIDADE_DOS_CRIADORES)
    expect(isFunnelKey('kids/comunidade-dos-criadores')).toBe(true)
  })

  test('def coerente: kids, assinatura, quiz e body próprios', () => {
    const f = COMUNIDADE_DOS_CRIADORES
    expect(f.key).toBe('kids/comunidade-dos-criadores')
    expect(f.basePath).toBe('/kids/comunidade-dos-criadores')
    expect(f.audience).toBe('kids')
    expect(f.theme).toBe('kids')
    // Assinatura: o Footer NÃO deve exibir o disclaimer de acesso vitalício.
    expect(f.lifetimeAccess).toBe(false)
    expect(f.steps).toEqual({ quiz: true, resultado: true, upsell: false, downsell: false })
    expect(f.content.quiz?.presentation).toBe('comunidade')
    expect(f.content.hero).toBeUndefined()
    expect(f.content.result).toBeDefined()
    // Sem `sales`: a /oferta despacha os corpos da Comunidade pela chave.
    // Capa dedicada do checkout/og.
    expect(f.checkoutImage).toBe('checkout-capa.webp')
    expect(f.imagesBase).toBe('/img/comunidade-dos-criadores')
  })

  test('obrigado tem intro de assinatura, entrega e passos completos', () => {
    const o = COMUNIDADE_DOS_CRIADORES.content.obrigado
    expect(o.intro?.length).toBeGreaterThan(0)
    expect(o.entrega.length).toBeGreaterThanOrEqual(6)
    expect(o.passos.length).toBeGreaterThanOrEqual(3)
    for (const p of o.passos) {
      expect(p.titulo.length).toBeGreaterThan(0)
      expect(p.texto.length).toBeGreaterThan(0)
    }
    expect(o.entrega.join(' ')).toContain('Desafio do Primeiro Jogo')
    expect(o.entrega.join(' ')).toContain('Estúdio, Pinta, Pensa e Molda')
    expect(o.entrega.join(' ')).toContain('Até 2 perfis de criança')
    expect(o.passos.map((p) => p.titulo)).toContain('Mostre a Jornada do Criador')
  })

  test('metadados espelham a oferta principal (5 a 17), sem preço estático', () => {
    const f = COMUNIDADE_DOS_CRIADORES
    expect(f.content.landing.h1).toBe(`${PAGINA_9A17.hero.title}${PAGINA_9A17.hero.destaque}`)
    expect(f.seoTitle).toBe(PAGINA_9A17.seoTitle)
    expect(f.seoDescription).toBe(PAGINA_9A17.description)
    expect(f.seoTitle).not.toMatch(/—|·/)
    expect(f.seoTitle).toContain('aprender a pensar criando jogos')
    expect(`${f.seoTitle} ${f.seoDescription}`).not.toMatch(
      /cognitiv|funções executivas|treinamento|treino/i,
    )
    // O corpo inteiro da página e os textos de compartilhamento seguem a promessa nova (lote 8).
    expect(JSON.stringify(PAGINA_9A17)).not.toMatch(
      /cognitiv|funções executivas|treinamento|\btreinar\b|\btreino\b/i,
    )
    for (const texto of Object.values(COMPARTILHAMENTO))
      expect(JSON.stringify(texto)).not.toMatch(
        /cognitiv|funções executivas|treinamento|\btreinar\b|\btreino\b/i,
      )
    expect(f.seoDescription).toContain('5 a 17 anos')
    // Preço é dinâmico no catálogo: nunca fixo em metadado estático.
    expect(f.seoDescription).not.toContain('R$')
  })

  test('obrigado não promete aviso prévio de renovação (só existe para o anual à vista)', () => {
    const o = COMUNIDADE_DOS_CRIADORES.content.obrigado
    const texto = [
      o.intro ?? '',
      ...o.entrega,
      ...o.passos.map((p) => `${p.titulo} ${p.texto}`),
    ].join(' ')
    expect(texto).not.toMatch(/aviso por e-mail/i)
    expect(texto).toContain('cancelar quando quiser')
  })

  test('checkout de assinatura mantém a copy pública sem travessão', () => {
    const card = readFileSync(
      join(import.meta.dir, '..', '..', 'src', 'islands', 'CardCheckout.tsx'),
      'utf8',
    )
    const publicRenewalCopy = card.slice(
      card.indexOf('Renovação automática no cartão.'),
      card.indexOf('{!contact'),
    )

    expect(publicRenewalCopy).toContain('Cancele quando quiser. O acesso continua')
    expect(publicRenewalCopy).not.toContain('—')
  })

  test('fallback de preço próprio da página (independente do fallback global)', () => {
    expect(COMUNIDADE_PRECO_FALLBACK.mensalCents).toBe(9_700)
    expect(COMUNIDADE_PRECO_FALLBACK.anualCents).toBe(97_000)
  })

  test('ordem de registro: o 1º funil kids do map segue sendo o Desafio (/kids redireciona pra ele)', () => {
    const kids = Object.values(FUNNELS).filter((f) => f.audience === 'kids')
    expect(kids[0]?.key).toBe('kids/desafio-primeiro-jogo')
    expect(kids.map((f) => f.key)).toContain('kids/comunidade-dos-criadores')
  })
})
