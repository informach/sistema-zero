import { expect, test } from 'bun:test'
import { multiplayerConnectSrc } from '../src/lib/multiplayer-csp'

test('sem a borda configurada, mantém a política anterior', () => {
  expect(multiplayerConnectSrc(undefined, false)).toBe("connect-src 'self' https:")
  expect(multiplayerConnectSrc('', false)).toBe("connect-src 'self' https:")
})

test('autoriza só o socket da origem da borda, com porta explícita quando necessário', () => {
  expect(multiplayerConnectSrc('https://borda.test/', false)).toBe(
    "connect-src 'self' https: wss://borda.test",
  )
  expect(multiplayerConnectSrc('https://borda.test:8443', false)).toBe(
    "connect-src 'self' https: wss://borda.test:8443",
  )
  expect(multiplayerConnectSrc('http://localhost:3019', true)).toBe(
    "connect-src 'self' https: ws://localhost:3019",
  )
})

test('recusa curingas, injeção, credenciais e HTTP fora do desenvolvimento local', () => {
  for (const value of [
    'https://*.test',
    'https://borda.test;script-src *',
    'https://borda.test/rota',
    'https://borda.test/?x=1',
    'https://borda.test/#sala',
    'https://usuario:senha@borda.test',
    'http://localhost:3019',
    'http://borda.test',
    'file:///tmp',
  ])
    expect(() => multiplayerConnectSrc(value, false)).toThrow()
  expect(() => multiplayerConnectSrc('http://borda.test', true)).toThrow()
})
