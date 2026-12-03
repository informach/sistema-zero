import { describe, expect, test } from 'bun:test'
import {
  parseRegularSessionAuthTime,
  parseRegularSessionAuthTimeHeader,
  parseRegularSessionId,
  REGULAR_SESSION_AUTH_TIME_HEADER,
  REGULAR_SESSION_HEADER,
} from './regular-session'

describe('sessão regular: SID e hora de autenticação', () => {
  test('os headers têm nomes distintos e ficam no espaço x-auth-*', () => {
    expect(REGULAR_SESSION_HEADER).toBe('x-auth-regular-session-id')
    expect(REGULAR_SESSION_AUTH_TIME_HEADER).toBe('x-auth-session-auth-time')
  })

  test('SID só vale como uuid e sai em minúsculas', () => {
    expect(parseRegularSessionId('71D3DF1B-B2B1-4EAF-AB91-CC4B4B76D900')).toBe(
      '71d3df1b-b2b1-4eaf-ab91-cc4b4b76d900',
    )
    for (const value of [undefined, null, '', 'abc', 10, {}])
      expect(parseRegularSessionId(value)).toBeNull()
  })

  test('claim: aceita só número inteiro positivo de segundos, até o teto', () => {
    expect(parseRegularSessionAuthTime(1_796_000_000)).toBe(1_796_000_000)
    expect(parseRegularSessionAuthTime(253_402_300_799)).toBe(253_402_300_799)
    for (const value of [
      undefined,
      null,
      '',
      '1796000000',
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      253_402_300_800,
      true,
      {},
      [10],
    ])
      expect(parseRegularSessionAuthTime(value)).toBeNull()
  })

  test('header: aceita só dígitos decimais sem sinal, espaço ou zero à esquerda', () => {
    expect(parseRegularSessionAuthTimeHeader('1796000000')).toBe(1_796_000_000)
    expect(parseRegularSessionAuthTimeHeader('253402300799')).toBe(253_402_300_799)
    for (const value of [
      undefined,
      null,
      '',
      '0',
      '-1',
      '+10',
      '1.5',
      ' 10',
      '10 ',
      '010',
      '1e9',
      '0x10',
      '253402300800',
      '9999999999999',
      1_796_000_000,
      true,
      {},
    ])
      expect(parseRegularSessionAuthTimeHeader(value)).toBeNull()
  })
})
