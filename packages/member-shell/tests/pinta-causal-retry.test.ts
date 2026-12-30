import { expect, test } from 'bun:test'
import { PintaCausalRequestError } from '../src/lib/pinta-causal-cloud'
import { pintaCausalRetryDelay } from '../src/lib/pinta-causal-retry'

test('falhas transitórias têm três retomadas espaçadas e depois param', () => {
  for (const status of [429, 500, 502, 503, 504]) {
    const failure = new PintaCausalRequestError(status, 'unavailable')
    expect([1, 2, 3, 4].map((attempt) => pintaCausalRetryDelay(failure, attempt))).toEqual([
      1000,
      3000,
      10000,
      null,
    ])
  }
})

test('recusa de autoridade, conflito e prova inválida não disparam retomadas automáticas', () => {
  for (const status of [0, 400, 401, 403, 404, 409, 413, 422, 501])
    expect(
      pintaCausalRetryDelay(new PintaCausalRequestError(status, 'invalid-proof'), 1),
    ).toBeNull()
  expect(pintaCausalRetryDelay(new Error('erro de programação'), 1)).toBeNull()
  expect(pintaCausalRetryDelay(new PintaCausalRequestError(503, 'source-migrating'), 1)).toBeNull()
})

test('a retomada respeita o Retry-After sem ultrapassar cinco minutos', () => {
  expect(
    pintaCausalRetryDelay(new PintaCausalRequestError(429, 'rate-limit', undefined, 5000), 1),
  ).toBe(5000)
  expect(
    pintaCausalRetryDelay(new PintaCausalRequestError(503, 'unavailable', undefined, 1), 2),
  ).toBe(3000)
  expect(
    pintaCausalRetryDelay(new PintaCausalRequestError(503, 'unavailable', undefined, 600000), 1),
  ).toBe(300000)
})

test('só a reserva em disputa de um item admite retomada curta ao voltar à galeria', () => {
  const busy = new PintaCausalRequestError(409, 'operation-conflict', 'bosque')
  expect([1, 2, 3, 4].map((i) => pintaCausalRetryDelay(busy, i))).toEqual([1000, 3000, 10000, null])
  expect(
    pintaCausalRetryDelay(new PintaCausalRequestError(409, 'operation-conflict'), 1),
  ).toBeNull()
})
