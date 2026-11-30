import { expect, test } from 'bun:test'
import {
  isPintaLessonDelivery,
  pintaLessonDeliveryForOwner,
  pintaLessonDeliveryKey,
  type PintaLessonDelivery,
} from './pinta-lesson-delivery'

const userId = '11111111-1111-4111-8111-111111111111'
const blockId = '22222222-2222-4222-8222-222222222222'
const requestId = '33333333-3333-4333-8333-333333333333'
const generation = '44444444-4444-4444-8444-444444444444'
const reference = (): PintaLessonDelivery => ({
  kind: 'pinta-lesson-delivery',
  version: 1,
  requestId,
  copyGeneration: generation,
  blockRevision: 'revision-1',
  source: {
    itemId: blockId,
    revision: 2,
    formatVersion: 8,
    storageKey: pintaLessonDeliveryKey(userId, blockId, requestId, generation),
  },
})

test('a referência pequena liga dono, bloco, pedido e geração da cópia', () => {
  const item = reference()
  expect(JSON.stringify(item).length).toBeLessThan(1024)
  expect(isPintaLessonDelivery(item)).toBe(true)
  expect(pintaLessonDeliveryForOwner(item, { userId, blockId })).toEqual(item)
  expect(pintaLessonDeliveryForOwner(item, { userId: requestId, blockId })).toBeNull()
  expect(pintaLessonDeliveryForOwner(item, { userId, blockId: requestId })).toBeNull()
})

test('uma chave de galeria, criação mutável, geração anterior ou caminho fora do prefixo é recusada', () => {
  const item = reference()
  for (const storageKey of [
    item.source.storageKey.replace(generation, requestId),
    'creations/' + userId + '/lesson-pinta/' + blockId + '/2.gz',
    item.source.storageKey.replace('/pinta/document.gz', '/drawing-2/project.gz'),
    item.source.storageKey.replace('/pinta/', '/../pinta/'),
    'https://example.test/' + item.source.storageKey,
  ])
    expect(isPintaLessonDelivery({ ...item, source: { ...item.source, storageKey } })).toBe(false)
})

test('documentos inline, campos desconhecidos, versões futuras e revisões inválidas não viram referência', () => {
  const item = reference()
  for (const invalid of [
    { ...item, version: 2 },
    { ...item, document: { pixels: [1, 2, 3] } },
    { ...item, source: { ...item.source, revision: 0 } },
    { ...item, source: { ...item.source, formatVersion: 9 } },
    { ...item, source: { ...item.source, url: 'https://example.test/document.gz' } },
    { ...item, blockRevision: '' },
    { ...item, requestId: '../outro' },
    { ...item, copyGeneration: 'invalida' },
    { ...item, source: { ...item.source, itemId: 'outro-bloco' } },
  ])
    expect(isPintaLessonDelivery(invalid)).toBe(false)
  expect(() => pintaLessonDeliveryKey('../outro', blockId, requestId, generation)).toThrow()
})
