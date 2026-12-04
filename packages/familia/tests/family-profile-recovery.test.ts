import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  claimProfileRequest,
  collectCreationFamilies,
  groupRecoveredProfiles,
  profileRequestJournal,
  recoverProfileRequests,
} from '../src/app/(app)/minha-familia/criancas/nova/family-profile-recovery'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    get length() {
      return data.size
    },
    key(index: number) {
      return [...data.keys()][index] ?? null
    },
    getItem(key: string) {
      return data.get(key) ?? null
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    },
    removeItem(key: string) {
      data.delete(key)
    },
    data,
  }
}
const noAbort = () => new AbortController().signal
const failed = (promise: Promise<unknown>) =>
  promise.then(
    () => false,
    () => true,
  )

test('duas abas com formulário aberto disputam uma única reivindicação atômica antes do POST', async () => {
  const storage = memoryStorage(),
    owner = randomUUID(),
    first = profileRequestJournal(storage, owner),
    second = profileRequestJournal(storage, owner),
    refs = [
      { kind: 'create' as const, requestId: randomUUID() },
      { kind: 'create' as const, requestId: randomUUID() },
    ]
  let queue = Promise.resolve()
  const exclusive = (work: () => boolean) => {
    const result = queue.then(work)
    queue = result.then(() => undefined)
    return result
  }
  const outcomes = await Promise.all(
    refs.map((ref, index) =>
      claimProfileRequest({ journal: index === 0 ? first : second, ref, allowed: [], exclusive }),
    ),
  )
  expect(outcomes).toEqual([true, false])
  expect(first.read()).toHaveLength(1)
  expect(second.read()).toEqual(first.read())
})

test('journal separa contas e pedidos de abas distintas sem guardar dados da criança ou substituir referência', () => {
  const storage = memoryStorage(),
    owner = randomUUID(),
    journal = profileRequestJournal(storage, owner),
    secondTab = profileRequestJournal(storage, owner),
    otherAccount = profileRequestJournal(storage, randomUUID()),
    create = { kind: 'create' as const, requestId: randomUUID() },
    change = { kind: 'change' as const, requestId: randomUUID() }
  journal.remember(create)
  secondTab.remember(change)
  journal.remember(create)
  expect(journal.read()).toEqual([create, change])
  expect(otherAccount.read()).toEqual([])
  expect([...storage.data.values()].map((value) => Object.keys(JSON.parse(value)).sort())).toEqual([
    ['kind', 'requestId', 'version'],
    ['kind', 'requestId', 'version'],
  ])
  secondTab.forget(change)
  expect(journal.read()).toEqual([create])
  const key = [...storage.data.keys()][0]
  if (!key) throw new Error('Referência ausente na prova.')
  storage.setItem(key, '{invalid')
  expect(() => journal.read()).toThrow()
  expect(storage.length).toBe(1)
})

test('referência de recibo é projetada antes de lembrar e retirar; resultado e dados infantis nunca são guardados', () => {
  const storage = memoryStorage(),
    journal = profileRequestJournal(storage, randomUUID()),
    receipt = {
      kind: 'create' as const,
      requestId: randomUUID(),
      state: 'recorded',
      profileLabel: 'Criança',
    }
  journal.remember(receipt)
  expect(journal.read()).toEqual([{ kind: receipt.kind, requestId: receipt.requestId }])
  expect(
    [...storage.data.values()].some(
      (value) => value.includes('Criança') || value.includes('state'),
    ),
  ).toBe(false)
  const closedReceipt = { ...receipt, state: 'closed_without_effect' }
  journal.forget(closedReceipt)
  expect(journal.read()).toEqual([])
})

test('journal recusa armazenamento sem confirmação e corrupção não vira pedido ausente', () => {
  const storage = memoryStorage(),
    owner = randomUUID(),
    ref = { kind: 'create' as const, requestId: randomUUID() }
  const broken = {
    ...storage,
    setItem() {
      throw new Error('quota')
    },
  }
  expect(() => profileRequestJournal(broken, owner).remember(ref)).toThrow('quota')
  const journal = profileRequestJournal(storage, owner)
  journal.remember(ref)
  const key = [...storage.data.keys()][0]
  if (!key) throw new Error('Referência ausente na prova.')
  storage.setItem(key, JSON.stringify({ version: 1, ...ref, child: 'proibido' }))
  expect(() => journal.read()).toThrow()
})

test('lista vazia não apaga nonce de POST perdido e recuperação valida o pedido recebido', async () => {
  const ref = { kind: 'create' as const, requestId: randomUUID() },
    reads: string[] = [],
    list = async (kind: 'create' | 'change') => ({
      kind,
      requests: [],
      page: { limit: 20, nextCursor: null },
    }),
    result = await recoverProfileRequests({
      local: [ref],
      signal: noAbort(),
      list,
      read: async (item) => {
        reads.push(item.requestId)
        return { ...item, state: 'not_observed' }
      },
    })
  expect(reads).toEqual([ref.requestId])
  expect(result).toEqual([{ ...ref, state: 'not_observed' }])
  expect(
    await failed(
      recoverProfileRequests({
        local: [ref],
        signal: noAbort(),
        list,
        read: async () => ({ ...ref, requestId: randomUUID(), state: 'not_observed' }),
      }),
    ),
  ).toBe(true)
  expect(
    await failed(
      recoverProfileRequests({
        local: [ref],
        signal: noAbort(),
        list,
        read: async () => {
          throw new Error('503')
        },
      }),
    ),
  ).toBe(true)
})

test('sessão nova recupera recibos das duas listas paginadas e agrupa trocas pela criança, sem fingir preparação', async () => {
  const first = randomUUID(),
    second = randomUUID(),
    profileId = randomUUID(),
    familyId = randomUUID(),
    changeId = randomUUID(),
    create = {
      kind: 'create' as const,
      requestId: first,
      state: 'recorded' as const,
      profileLabel: 'Lia',
      preparation: {
        requestId: first,
        profileId,
        familyId,
        admission: 'pending' as const,
        responsibility: 'confirmed' as const,
      },
    },
    change = {
      kind: 'change' as const,
      requestId: changeId,
      state: 'recorded' as const,
      profileLabel: 'Lia',
      profileId,
      familyId,
      recordedAttemptId: randomUUID(),
    },
    seen: (string | null)[] = [],
    results = await recoverProfileRequests({
      local: [],
      signal: noAbort(),
      list: async (kind, cursor) => {
        seen.push(cursor)
        return kind === 'change'
          ? { kind, requests: [change], page: { limit: 1, nextCursor: null } }
          : {
              kind,
              requests:
                cursor === null
                  ? [create]
                  : [{ kind, requestId: second, state: 'recorded_unavailable' }],
              page: { limit: 1, nextCursor: cursor === null ? first : null },
            }
      },
      read: async () => {
        throw new Error('Não deve consultar outro perfil.')
      },
    })
  expect(seen).toEqual([null, first, null])
  expect(results).toHaveLength(3)
  expect(groupRecoveredProfiles(results)).toEqual([
    { profileId, familyId, label: 'Lia', requests: [create, change] },
  ])
})

test('diretório completo preserva múltiplas famílias e falha sem publicar inventário parcial', async () => {
  const family = {
      familyId: randomUUID(),
      version: 1,
      label: 'Família de Ana',
      createdAt: '2026-12-01T12:00:00.000Z',
    },
    other = { ...family, familyId: randomUUID(), label: 'Família de Bia' },
    cursors: (string | null)[] = []
  expect(
    await collectCreationFamilies(async (cursor) => {
      cursors.push(cursor)
      return {
        families: [cursor === null ? family : other],
        page: { limit: 1, nextCursor: cursor === null ? family.familyId : null },
      }
    }, noAbort()),
  ).toEqual([family, other])
  expect(cursors).toEqual([null, family.familyId])
  expect(
    await failed(
      collectCreationFamilies(async (cursor) => {
        if (cursor) throw new Error('503 na segunda página')
        return { families: [family], page: { limit: 1, nextCursor: family.familyId } }
      }, noAbort()),
    ),
  ).toBe(true)
  expect(
    await failed(
      collectCreationFamilies(
        async () => ({ families: [family], page: { limit: 1, nextCursor: family.familyId } }),
        noAbort(),
      ),
    ),
  ).toBe(true)
  const aborted = new AbortController()
  aborted.abort()
  expect(
    await failed(
      collectCreationFamilies(async () => {
        throw new Error('Não deve consultar')
      }, aborted.signal),
    ),
  ).toBe(true)
})
