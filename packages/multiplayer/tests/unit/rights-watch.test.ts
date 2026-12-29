import { expect, test } from 'bun:test'
import {
  RIGHTS_RECHECK_LEAD_MS,
  RIGHTS_RECHECK_RETRY_MS,
  RightsWatch,
} from '../../src/infrastructure/colyseus/rights-watch'

const T = Date.parse('2027-03-01T00:00:00.000Z')
const HOUR = 3_600_000

test('sem fim e sem reconferência, a sala nunca reconfere nem acaba por direitos', () => {
  const watch = new RightsWatch(null, null)
  expect(watch.next(T)).toBe('idle')
  expect(watch.next(Number.MAX_SAFE_INTEGER)).toBe('idle')
})

test('no fim exato, sem renovação confirmada, a sala acaba', () => {
  const watch = new RightsWatch(new Date(T), null)
  expect(watch.next(T - 1)).toBe('recheck')
  expect(watch.next(T)).toBe('expired')
  // Relógio inválido nunca prolonga o direito.
  expect(watch.next(Number.NaN)).toBe('expired')
})

test('antes do fim, reconfere na janela e sempre espera o intervalo entre tentativas', () => {
  const watch = new RightsWatch(new Date(T), null)
  expect(watch.next(T - RIGHTS_RECHECK_LEAD_MS - 1)).toBe('idle')
  const first = T - RIGHTS_RECHECK_LEAD_MS
  expect(watch.next(first)).toBe('recheck')
  watch.begin(first)
  // Pergunta em andamento: nada de outra.
  expect(watch.next(first + 1)).toBe('idle')
  // Indisponível: tenta de novo só depois do intervalo; no fim acaba mesmo assim.
  watch.settle(null)
  expect(watch.next(first + RIGHTS_RECHECK_RETRY_MS - 1)).toBe('idle')
  expect(watch.next(first + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
  watch.begin(first + RIGHTS_RECHECK_RETRY_MS)
  expect(watch.next(T)).toBe('expired')
})

test('o mesmo fim confirmado não vira pergunta a cada segundo', () => {
  const watch = new RightsWatch(new Date(T), null)
  const at = T - 30_000
  watch.begin(at)
  watch.settle({ accessEnd: new Date(T), recheckAt: null })
  expect(watch.next(at + 1_000)).toBe('idle')
  expect(watch.next(at + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
})

test('reconferência curta e seguida respeita o intervalo mínimo (nunca uma por segundo)', () => {
  const watch = new RightsWatch(null, new Date(T))
  watch.begin(T)
  // A resposta pede outra reconferência quase já: ainda assim, só depois do intervalo.
  watch.settle({ accessEnd: null, recheckAt: new Date(T + 1_000) })
  expect(watch.next(T + 1_000)).toBe('idle')
  expect(watch.next(T + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
})

test('a reconferência sem resposta não fecha a sala: ela segue até o fim do direito', () => {
  const end = T + 10 * HOUR
  const watch = new RightsWatch(new Date(end), new Date(T))
  expect(watch.next(T - 1)).toBe('idle')
  expect(watch.next(T)).toBe('recheck')
  watch.begin(T)
  watch.settle(null)
  // Fora da janela do fim, a sala segue; tenta de novo no intervalo.
  expect(watch.next(T + RIGHTS_RECHECK_RETRY_MS)).toBe('recheck')
  expect(watch.next(end - 1)).not.toBe('expired')
  expect(watch.next(end)).toBe('expired')
})

test('sem fim mas com reconferência (fonte vitalícia): reconfere e nunca expira sozinha', () => {
  const watch = new RightsWatch(null, new Date(T))
  expect(watch.next(T)).toBe('recheck')
  watch.begin(T)
  watch.settle({ accessEnd: null, recheckAt: new Date(T + HOUR) })
  expect(watch.next(T + HOUR - 1)).toBe('idle')
  expect(watch.next(T + HOUR)).toBe('recheck')
})

test('renovação move o fim e a sala segue até o novo', () => {
  const renewed = T + 30 * 86_400_000
  const watch = new RightsWatch(new Date(T), null)
  watch.begin(T - 10_000)
  watch.settle({ accessEnd: new Date(renewed), recheckAt: new Date(T + HOUR) })
  expect(watch.accessEnd?.getTime()).toBe(renewed)
  expect(watch.next(T + 1)).toBe('idle')
  expect(watch.next(renewed)).toBe('expired')
})

test('5.5c: o aviso imediato reconfere na hora, sem esperar o prazo nem o intervalo mínimo', () => {
  const watch = new RightsWatch(new Date(T + HOUR), new Date(T + HOUR / 2))
  expect(watch.next(T)).toBe('idle')
  watch.demand()
  expect(watch.next(T)).toBe('recheck')
  watch.begin(T)
  watch.settle({ accessEnd: new Date(T + HOUR), recheckAt: new Date(T + HOUR / 2) })
  // Logo depois de uma resposta, outro aviso ainda reconfere (o intervalo vale para o prazo).
  expect(watch.next(T + 1)).toBe('idle')
  watch.demand()
  expect(watch.next(T + 1)).toBe('recheck')
})

test('5.5c: aviso durante uma pergunta em andamento repete logo depois dela', () => {
  const watch = new RightsWatch(new Date(T + HOUR), new Date(T))
  expect(watch.next(T)).toBe('recheck')
  watch.begin(T)
  watch.demand()
  // A resposta em voo pode ser de antes da mudança: a sala pergunta de novo em seguida.
  watch.settle({ accessEnd: new Date(T + HOUR), recheckAt: new Date(T + HOUR / 2) })
  expect(watch.next(T + 1)).toBe('recheck')
})

test('5.5c: sala sem prazo nem reconferência (prévia da equipe) não reconfere nem com aviso', () => {
  const watch = new RightsWatch(null, null)
  watch.demand()
  expect(watch.next(T)).toBe('idle')
})
