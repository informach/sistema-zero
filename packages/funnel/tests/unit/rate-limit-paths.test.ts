import { describe, expect, test } from 'bun:test'
import { isRateLimitedGetPath } from '../../src/lib/rate-limit-paths'

describe('isRateLimitedGetPath', () => {
  test('cobre GETs que tocam banco/gateway nas rotas legadas e multi-funil', () => {
    expect(isRateLimitedGetPath('/checkout')).toBe(true)
    expect(isRateLimitedGetPath('/resultado')).toBe(true)
    expect(isRateLimitedGetPath('/oferta')).toBe(true)
    expect(isRateLimitedGetPath('/pro/comunidade-dos-criadores/checkout')).toBe(true)
    expect(isRateLimitedGetPath('/pro/comunidade-dos-criadores/resultado')).toBe(true)
    expect(isRateLimitedGetPath('/pro/comunidade-dos-criadores/oferta')).toBe(true)
    expect(isRateLimitedGetPath('/kids/estudio-completo/checkout')).toBe(true)
    expect(isRateLimitedGetPath('/kids/estudio-completo/resultado')).toBe(true)
    expect(isRateLimitedGetPath('/kids/estudio-completo/oferta')).toBe(true)
  })

  test('as páginas secundárias da Comunidade consultam o mesmo catálogo', () => {
    for (const profile of [
      'criacao-de-jogos',
      'expressao-visual',
      'formacao-tecnologica',
      'continuar',
    ]) {
      expect(isRateLimitedGetPath(`/kids/comunidade-dos-criadores/oferta/${profile}`)).toBe(true)
      expect(isRateLimitedGetPath(`/kids/comunidade-dos-criadores/oferta/${profile}/`)).toBe(true)
    }
    expect(isRateLimitedGetPath('/kids/comunidade-dos-criadores/oferta/jogos/outro')).toBe(false)
  })

  test('mantem admin e APIs sensiveis no teto de GET', () => {
    expect(isRateLimitedGetPath('/admin')).toBe(true)
    expect(isRateLimitedGetPath('/admin/login')).toBe(true)
    expect(isRateLimitedGetPath('/api/admin/leads')).toBe(true)
    expect(isRateLimitedGetPath('/api/checkout/pay-1')).toBe(true)
    expect(isRateLimitedGetPath('/api/leads')).toBe(true)
  })

  test('landings de indicacao entram no teto — inclusive os paths NUS', () => {
    expect(isRateLimitedGetPath('/bolsa/vo-x7k2')).toBe(true)
    expect(isRateLimitedGetPath('/embaixador/tok123')).toBe(true)
    expect(isRateLimitedGetPath('/bolsa')).toBe(true)
    expect(isRateLimitedGetPath('/embaixador')).toBe(true)
    expect(isRateLimitedGetPath('/bolsao-de-ofertas')).toBe(false)
    // A página do curso para pais lê a campanha no gateway a cada visita.
    expect(isRateLimitedGetPath('/kids/vilao-em-aliado')).toBe(true)
    expect(isRateLimitedGetPath('/kids/vilao-em-aliado/')).toBe(true)
    expect(isRateLimitedGetPath('/kids/vilao-em-aliado-2')).toBe(false)
  })

  test('nao limita paginas publicas que nao escrevem nem chamam gateway', () => {
    expect(isRateLimitedGetPath('/pro/comunidade-dos-criadores/quiz')).toBe(false)
    expect(isRateLimitedGetPath('/politica-de-privacidade')).toBe(false)
    expect(isRateLimitedGetPath('/api/events')).toBe(false)
  })

  test('lote 14: /codigo e /codigo/<código> entram no teto (consulta assinada e catálogo)', () => {
    expect(isRateLimitedGetPath('/codigo')).toBe(true)
    expect(isRateLimitedGetPath('/codigo/')).toBe(true)
    expect(isRateLimitedGetPath('/codigo/GIRASSOL-CRIAR')).toBe(true)
    expect(isRateLimitedGetPath('/codigos')).toBe(false)
    expect(isRateLimitedGetPath('/termos/plano-pelo-codigo')).toBe(false)
  })
})
