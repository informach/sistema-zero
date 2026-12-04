import { describe, expect, test } from 'bun:test'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { exigirGateway, lerJogador, lerResponsavel } from '../../src/interfaces/http/identidade'

const PERFIL = '11111111-1111-4111-8111-111111111111'
const CONTA = '22222222-2222-4222-8222-222222222222'
const ativo = { 'x-auth-user-role': 'member', 'x-auth-user-status': 'active' }

const SESSAO = '99999999-9999-4999-8999-999999999999'

describe('quem está chamando', () => {
  test('perfil do Kids joga no perfil, com a conta da família e a sessão do Kids', () => {
    const crianca = {
      ...ativo,
      'x-auth-user-id': PERFIL,
      'x-auth-account-id': CONTA,
      'x-auth-kids-context': 'student',
    }
    expect(lerJogador(crianca)).toEqual({
      id: PERFIL,
      publico: 'kids',
      contaId: CONTA,
      equipe: false,
      somenteLeitura: false,
      sessaoId: null,
    })
    // P1-03: a sessão vai ao Members, que a prova de novo no Auth; formato inválido não vale.
    expect(lerJogador({ ...crianca, 'x-auth-kids-session-id': SESSAO }).sessaoId).toBe(SESSAO)
    expect(lerJogador({ ...crianca, 'x-auth-kids-session-id': 'nada' }).sessaoId).toBeNull()
  })

  test('sem perfil e sem contexto do Kids é adulto; equipe é reconhecida', () => {
    expect(lerJogador({ ...ativo, 'x-auth-user-id': CONTA, 'x-auth-user-role': 'admin' })).toEqual({
      id: CONTA,
      publico: 'adulto',
      contaId: null,
      equipe: true,
      somenteLeitura: false,
    })
  })

  test('responsável não joga; só ele mexe no limite', () => {
    const pai = { ...ativo, 'x-auth-user-id': CONTA, 'x-auth-kids-context': 'parent' }
    expect(() => lerJogador(pai)).toThrow(ForbiddenError)
    expect(lerResponsavel(pai)).toEqual({
      contaId: CONTA,
      equipe: false,
      somenteLeitura: false,
      sessaoId: null,
    })
    expect(lerResponsavel({ ...pai, 'x-auth-kids-session-id': SESSAO }).sessaoId).toBe(SESSAO)
    expect(lerResponsavel({ ...pai, 'x-auth-user-role': 'staff' }).equipe).toBe(true)
    expect(() =>
      lerResponsavel({ ...ativo, 'x-auth-user-id': PERFIL, 'x-auth-account-id': CONTA }),
    ).toThrow(ForbiddenError)
  })

  test('responsável também pela sessão regular própria (app Família), pela regra do core', () => {
    const regular = {
      ...ativo,
      'x-auth-user-id': CONTA,
      'x-auth-regular-session-id': SESSAO,
      'x-auth-session-auth-time': '1796300000',
    }
    expect(lerResponsavel(regular)).toEqual({
      contaId: CONTA,
      equipe: false,
      somenteLeitura: false,
      sessaoId: SESSAO,
    })
    expect(() => lerJogador({ ...regular, 'x-auth-kids-context': 'parent' })).toThrow(
      ForbiddenError,
    )
    for (const recusado of [
      { ...regular, 'x-auth-kids-context': 'parent', 'x-auth-kids-session-id': SESSAO },
      { ...regular, 'x-auth-kids-context': 'student' },
      { ...regular, 'x-auth-account-id': CONTA },
      { ...regular, 'x-auth-impersonator-id': PERFIL },
      { ...regular, 'x-auth-desktop-device-id': PERFIL },
      { ...regular, 'x-auth-regular-session-id': 'nao-e-uuid' },
    ])
      expect(() => lerResponsavel(recusado)).toThrow(ForbiddenError)
  })

  test('headers faltando, conta inativa e sessão inconsistente', () => {
    expect(() => lerJogador({})).toThrow(UnauthorizedError)
    expect(() => lerJogador({ ...ativo, 'x-auth-user-id': 'lixo' })).toThrow(UnauthorizedError)
    expect(() =>
      lerJogador({ ...ativo, 'x-auth-user-id': PERFIL, 'x-auth-user-status': 'blocked' }),
    ).toThrow(ForbiddenError)
    expect(() =>
      lerJogador({
        ...ativo,
        'x-auth-user-id': PERFIL,
        'x-auth-account-id': CONTA,
        'x-auth-kids-context': 'parent',
      }),
    ).toThrow(ForbiddenError)
  })

  test('suporte só lê, mesmo com um modo de escrita vindo do navegador', () => {
    const base = { ...ativo, 'x-auth-user-id': CONTA, 'x-auth-impersonator-id': PERFIL }
    expect(lerJogador(base).somenteLeitura).toBe(true)
    expect(lerJogador({ ...base, 'x-auth-impersonation-mode': 'write' }).somenteLeitura).toBe(true)
    expect(lerJogador({ ...ativo, 'x-auth-user-id': CONTA }).somenteLeitura).toBe(false)
  })

  test('token interno', () => {
    expect(() => exigirGateway(undefined, undefined)).not.toThrow()
    expect(() => exigirGateway(undefined, 'segredo-de-16-chars')).toThrow(UnauthorizedError)
    expect(() => exigirGateway('outro-valor-16-ch', 'segredo-de-16-chars')).toThrow(
      UnauthorizedError,
    )
    expect(() => exigirGateway('segredo-de-16-chars', 'segredo-de-16-chars')).not.toThrow()
  })
})
