import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyProfileCreationDirectorySchema,
  type FamilyProfileCreationFamily,
} from '@sistemazero/core/profile-admission/families'
import {
  FamilyProfileRequestPageSchema,
  type FamilyProfileRequestReference,
  FamilyProfileRequestReferenceSchema,
  type FamilyProfileRequestResolution,
  FamilyProfileRequestResolutionSchema,
} from '@sistemazero/core/profile-admission/requests'
import { z } from 'zod'

type JournalStorage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>
const JournalEntry = z.strictObject({
  version: z.literal(1),
  ...FamilyProfileRequestReferenceSchema.unwrap().shape,
})
export const requestKey = (ref: FamilyProfileRequestReference) => `${ref.kind}:${ref.requestId}`
const prefix = (parentId: string) => `sz:profile-requests:v1:${IdentityUuidSchema.parse(parentId)}:`
const referenceOnly = (input: FamilyProfileRequestReference) =>
  FamilyProfileRequestReferenceSchema.parse({ kind: input.kind, requestId: input.requestId })

/** One key per command: another tab cannot overwrite an unresolved request. No child data. */
export function profileRequestJournal(storage: JournalStorage, parentId: string) {
  const namespace = prefix(parentId)
  return {
    read(): FamilyProfileRequestReference[] {
      const keys: string[] = []
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index)
        if (key?.startsWith(namespace)) keys.push(key)
      }
      return keys.flatMap((key) => {
        const raw = storage.getItem(key)
        // A concurrent tab may already have acknowledged and removed it.
        if (raw === null) return []
        const item = JournalEntry.parse(JSON.parse(raw))
        if (key !== namespace + requestKey(item)) throw new Error('Referência local inconsistente.')
        return [
          FamilyProfileRequestReferenceSchema.parse({ kind: item.kind, requestId: item.requestId }),
        ]
      })
    },
    remember(input: FamilyProfileRequestReference) {
      const ref = referenceOnly(input)
      const value = JSON.stringify({ version: 1, ...ref })
      storage.setItem(namespace + requestKey(ref), value)
      if (storage.getItem(namespace + requestKey(ref)) !== value)
        throw new Error('Não foi possível guardar a referência do pedido.')
    },
    forget(input: FamilyProfileRequestReference) {
      const ref = referenceOnly(input)
      storage.removeItem(namespace + requestKey(ref))
      if (storage.getItem(namespace + requestKey(ref)) !== null)
        throw new Error('Não foi possível retirar a referência resolvida.')
    },
  }
}

/** The browser lock covers read+remember together, so two open forms cannot both claim a send. */
export function claimProfileRequest(input: {
  journal: ReturnType<typeof profileRequestJournal>
  ref: FamilyProfileRequestReference
  allowed: readonly FamilyProfileRequestReference[]
  exclusive: (work: () => boolean) => Promise<boolean>
}) {
  return input.exclusive(() => {
    const allowed = new Set([requestKey(input.ref), ...input.allowed.map(requestKey)])
    if (input.journal.read().some((ref) => !allowed.has(requestKey(ref)))) return false
    input.journal.remember(input.ref)
    return true
  })
}

export async function collectCreationFamilies(
  read: (cursor: string | null) => Promise<unknown>,
  signal: AbortSignal,
) {
  const families = new Map<string, FamilyProfileCreationFamily>(),
    cursors = new Set<string>()
  let cursor: string | null = null
  do {
    signal.throwIfAborted()
    const page = FamilyProfileCreationDirectorySchema.parse(await read(cursor))
    signal.throwIfAborted()
    for (const family of page.families) {
      if (families.has(family.familyId)) throw new Error('Família repetida no diretório.')
      families.set(family.familyId, family)
    }
    cursor = page.page.nextCursor
    if (cursor !== null) {
      if (cursors.has(cursor)) throw new Error('O diretório de famílias não avançou.')
      cursors.add(cursor)
    }
  } while (cursor !== null)
  return [...families.values()]
}

/** Local absence is never server absence; an empty list cannot erase a known in-flight command. */
export async function recoverProfileRequests(input: {
  local: readonly FamilyProfileRequestReference[]
  signal: AbortSignal
  list: (kind: FamilyProfileRequestReference['kind'], cursor: string | null) => Promise<unknown>
  read: (ref: FamilyProfileRequestReference) => Promise<unknown>
}) {
  const results = new Map<string, FamilyProfileRequestResolution>()
  for (const kind of ['create', 'change'] as const) {
    let cursor: string | null = null
    const cursors = new Set<string>()
    do {
      input.signal.throwIfAborted()
      const page = FamilyProfileRequestPageSchema.parse(await input.list(kind, cursor))
      input.signal.throwIfAborted()
      if (page.kind !== kind) throw new Error('Tipo de pedido inconsistente.')
      for (const item of page.requests) {
        const key = requestKey(item)
        if (results.has(key)) throw new Error('Pedido repetido entre páginas.')
        results.set(key, item)
      }
      cursor = page.page.nextCursor
      if (cursor !== null) {
        if (cursors.has(cursor)) throw new Error('A consulta de pedidos não avançou.')
        cursors.add(cursor)
      }
    } while (cursor !== null)
  }
  for (const ref of input.local) {
    input.signal.throwIfAborted()
    if (results.has(requestKey(ref))) continue
    const result = FamilyProfileRequestResolutionSchema.parse(await input.read(ref))
    input.signal.throwIfAborted()
    if (requestKey(result) !== requestKey(ref)) throw new Error('Resposta de outro pedido.')
    results.set(requestKey(ref), result)
  }
  return [...results.values()]
}

export type RecordedProfileRequest = Extract<FamilyProfileRequestResolution, { state: 'recorded' }>
export type RecoveredProfile = {
  profileId: string
  familyId: string
  label: string
  requests: RecordedProfileRequest[]
}
export function groupRecoveredProfiles(results: readonly FamilyProfileRequestResolution[]) {
  const groups = new Map<string, RecoveredProfile>()
  for (const result of results) {
    if (result.state !== 'recorded') continue
    const profileId = result.kind === 'create' ? result.preparation.profileId : result.profileId
    const familyId = result.kind === 'create' ? result.preparation.familyId : result.familyId
    const previous = groups.get(profileId)
    if (previous) {
      if (previous.familyId !== familyId)
        throw new Error('O vínculo do perfil mudou. Consulte novamente.')
      previous.requests.push(result)
    } else
      groups.set(profileId, { profileId, familyId, label: result.profileLabel, requests: [result] })
  }
  return [...groups.values()]
}
