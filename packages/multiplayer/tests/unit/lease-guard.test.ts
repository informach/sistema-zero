import { describe, expect, test } from 'bun:test'
import { LeaseGuard } from '../../src/infrastructure/colyseus/lease-guard'

const LEASE = 10_000

describe('guarda da posse da sala', () => {
  test('banco pendurado: uma renovação em voo por vez e a posse vence pelo último pedido que deu certo', () => {
    const guard = new LeaseGuard(LEASE, 0)
    expect(guard.begin(3_000)).toBe(3_000)
    // A renovação nunca volta: nenhuma outra começa por cima dela.
    expect(guard.begin(6_000)).toBeNull()
    expect(guard.begin(9_000)).toBeNull()
    expect(guard.fresh(9_999)).toBe(true)
    expect(guard.fresh(10_000)).toBe(false)
  })

  test('banco recusando: a posse vale até o prazo contado do último sucesso', () => {
    const guard = new LeaseGuard(LEASE, 0)
    const first = guard.begin(3_000)!
    guard.succeeded(first)
    const second = guard.begin(6_000)!
    guard.failed()
    expect(second).toBe(6_000)
    expect(guard.fresh(12_999)).toBe(true)
    expect(guard.fresh(13_000)).toBe(false)
  })

  test('o instante que vale é o de antes do pedido, não o da resposta', () => {
    const guard = new LeaseGuard(LEASE, 0)
    const started = guard.begin(1_000)!
    // A resposta demora 8 s: a posse no banco foi renovada perto do início do pedido.
    guard.succeeded(started)
    expect(guard.fresh(10_999)).toBe(true)
    expect(guard.fresh(11_000)).toBe(false)
  })

  test('uma resposta antiga não volta a posse para trás', () => {
    const guard = new LeaseGuard(LEASE, 5_000)
    guard.succeeded(guard.begin(2_000)!)
    expect(guard.fresh(14_999)).toBe(true)
  })
})
