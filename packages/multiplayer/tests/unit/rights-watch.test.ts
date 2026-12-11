import { expect, test } from 'bun:test'
import {
  RIGHTS_RECHECK_LEAD_MS,
  RIGHTS_RECHECK_RETRY_MS,
  RightsWatch,
} from '../../src/infrastructure/colyseus/rights-watch'

const T = Date.parse('2027-03-01T00:00:00.000Z')

test('sem prazo, a sala nunca reconfere nem acaba por direitos', () => {
  const watch = new RightsWatch(null)
  expect(watch.next(T)).toBe('idle')
  expect(watch.next(Number.MAX_SAFE_INTEGER)).toBe('idle')
})

test('no prazo exato, sem renovação confirmada, a sala acaba', () => {
  const watch = new RightsWatch(new Date(T))
  expect(watch.next(T - 1)).toBe('recheck')
  expect(watch.next(T)).toBe('expired')
  // Relógio inválido nunca prolonga o direito.
  expect(watch.next(Number.NaN)).toBe('expired')
})

test('reconfere só na janela antes do prazo e espera o intervalo entre tentativas', () => {
  const watch = new RightsWatch(new Date(T))
  expect(watch.next(T - RIGHTS_RECHECK_LEAD_MS - 1)).toBe('idle')
  const first = T - RIGHTS_RECHECK_LEAD_MS
  expect(watch.next(first)).toBe('recheck')
  watch.begin(first)
  // Pergunta em andamento: nada de outra.
  expect(watch.next(first + 1)).toBe('idle')
  // Indisponível: tenta de novo só depois do intervalo; no prazo acaba mesmo assim.
  watch.settle(null)
  expect(watch.next(first + RIGHTS_RECHECK_RETRY_MS - 1)).toBe('idle')
  expect(watch.next(first + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
  watch.begin(first + RIGHTS_RECHECK_RETRY_MS)
  expect(watch.next(T)).toBe('expired')
})

test('o mesmo prazo confirmado não vira pergunta a cada segundo', () => {
  const watch = new RightsWatch(new Date(T))
  const at = T - 30_000
  watch.begin(at)
  watch.settle({ accessEnd: new Date(T) })
  expect(watch.next(at + 1_000)).toBe('idle')
  expect(watch.next(at + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
})

test('renovação move o prazo e a sala segue até o novo', () => {
  const renewed = T + 30 * 86_400_000
  const watch = new RightsWatch(new Date(T))
  watch.begin(T - 10_000)
  watch.settle({ accessEnd: new Date(renewed) })
  expect(watch.accessEnd?.getTime()).toBe(renewed)
  expect(watch.next(T + 1)).toBe('idle')
  expect(watch.next(renewed)).toBe('expired')
  // Renovação sem vencimento conhecido: sem prazo.
  watch.settle({ accessEnd: null })
  expect(watch.next(renewed + 1)).toBe('idle')
})
