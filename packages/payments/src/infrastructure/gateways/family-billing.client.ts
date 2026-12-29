import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import {
  FamilyCommerceAuthorityRequestSchema,
  FamilyCommerceAuthorityResultSchema,
} from '@sistemazero/core/family-identity'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import {
  type FamilyAdultContacts,
  type FamilyBillingAuthority,
  type FamilyBillingScope,
  FamilyBillingUnavailableError,
} from '../../domain/family-billing/family-billing'

const AUTHORITY_PATH = '/auth/internal/family-commerce-authority'
const EMAILS_PATH = '/auth/internal/users/emails'
const ContactsSchema = z.object({
  users: z
    .array(
      z.object({
        id: z.uuid(),
        email: z.string().min(3).max(320),
        firstName: z.string().max(200).nullable().optional(),
      }),
    )
    .max(100),
})

interface ClientOptions {
  gatewayUrl?: string
  hmacSecret?: string
  timeoutMs?: number
  fetchImpl?: (input: string, init: RequestInit) => Promise<Response>
  clock?: () => Date
}

/**
 * Payments → Gateway (HMAC do consumidor `payments`) → Auth. Duas leituras da cobrança da família
 * (Mesa da família, lote 6): a autoridade `billing_view_scope` (quem são os adultos ATUAIS da
 * família da conta, com a janela de 2 s) e o e-mail/primeiro nome das contas dos adultos (para
 * os avisos e para juntar o histórico da família). Nenhuma das duas aceita dado do navegador.
 * Falha de transporte ou resposta fora do contrato = 503, nunca "sem família".
 */
export function createFamilyBillingClients(options: ClientOptions): {
  authority: FamilyBillingAuthority
  contacts: FamilyAdultContacts
} {
  const timeoutMs = options.timeoutMs ?? 3_000
  const clock = options.clock ?? (() => new Date())
  async function post(path: string, body: unknown): Promise<{ status: number; body: unknown }> {
    if (!options.gatewayUrl || !options.hmacSecret) throw new FamilyBillingUnavailableError()
    const raw = JSON.stringify(body)
    const timestamp = Math.floor(Date.now() / 1000)
    const signal = AbortSignal.timeout(timeoutMs)
    try {
      const response = await (options.fetchImpl ?? fetch)(
        `${options.gatewayUrl.replace(/\/$/, '')}${path}`,
        {
          method: 'POST',
          body: raw,
          redirect: 'error',
          cache: 'no-store',
          signal,
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'payments',
            'x-signature': `t=${timestamp},v1=${signHmac(
              options.hmacSecret,
              canonicalHmacMessage({ method: 'POST', path, body: raw }),
              timestamp,
            )}`,
          },
        },
      )
      if (response.status !== 200) {
        await response.body?.cancel()
        return { status: response.status, body: null }
      }
      return { status: 200, body: await readJsonBodyWithLimit(response, 16_384, signal) }
    } catch {
      // Corpos e exceções podem conter e-mails; não propagá-los.
      throw new FamilyBillingUnavailableError()
    }
  }

  return {
    authority: {
      async readScope(accountId, options) {
        const callerAccountId = accountId.toLowerCase()
        const request = FamilyCommerceAuthorityRequestSchema.parse({
          op: 'billing_view_scope',
          accountId: callerAccountId,
          ...(options?.regularSessionId
            ? { regularSessionId: options.regularSessionId.toLowerCase() }
            : {}),
        })
        const startedAt = clock()
        const response = await post(AUTHORITY_PATH, request)
        const parsed =
          response.status === 200
            ? FamilyCommerceAuthorityResultSchema.safeParse(response.body)
            : null
        if (
          !parsed?.success ||
          parsed.data.op !== 'billing_view_scope' ||
          parsed.data.accountId !== callerAccountId ||
          !isCurrentFamilyCommerceProof(parsed.data, startedAt, clock()) ||
          // Pediu a sessão e o Auth não respondeu sobre ela: fora do contrato.
          (options?.regularSessionId !== undefined && parsed.data.session === undefined)
        )
          throw new FamilyBillingUnavailableError()
        const family = parsed.data.family
        if (!family) return null
        const scope: FamilyBillingScope = {
          familyId: family.familyId,
          familyVersion: family.familyVersion,
          principalAccountId: family.principalAccountId,
          adultAccountIds: [...family.adultAccountIds],
          adultFirstNames: { ...family.adultFirstNames },
          callerCanManageBilling: family.callerCanManageBilling,
          ...(parsed.data.session === undefined
            ? {}
            : {
                session: parsed.data.session
                  ? { authenticatedAt: parsed.data.session.authenticatedAt }
                  : null,
              }),
        }
        return scope
      },
    },
    contacts: {
      async read(accountIds) {
        const ids = [...new Set(accountIds.map((id) => id.toLowerCase()))]
        if (ids.length === 0) return []
        const response = await post(EMAILS_PATH, { ids })
        const parsed = response.status === 200 ? ContactsSchema.safeParse(response.body) : null
        if (!parsed?.success) throw new FamilyBillingUnavailableError()
        return parsed.data.users
          .filter((user) => ids.includes(user.id.toLowerCase()))
          .map((user) => ({
            accountId: user.id.toLowerCase(),
            email: user.email,
            firstName: user.firstName ?? null,
          }))
      },
    },
  }
}

/**
 * Cache curto (Mesa da família, lote 6, revisão) das leituras da família no Auth: o escopo pela
 * conta e os contatos pelo conjunto de contas, por alguns segundos e com teto de entradas. As
 * leituras da tela (lista, histórico) não esgotam o balde agregado do consumidor `payments` no
 * Gateway. Leitura com a sessão regular (pausar e cancelar) NUNCA usa o cache: a hora do login e
 * a família precisam ser as de agora. Só respostas boas ficam; erro não é guardado. Pedidos iguais
 * ao mesmo tempo esperam a mesma leitura.
 */
export function cacheFamilyBillingReads(
  inner: { authority: FamilyBillingAuthority; contacts: FamilyAdultContacts },
  options: { ttlMs?: number; maxEntries?: number; now?: () => number } = {},
): { authority: FamilyBillingAuthority; contacts: FamilyAdultContacts } {
  const ttlMs = options.ttlMs ?? 5_000
  const maxEntries = options.maxEntries ?? 1_000
  const now = options.now ?? (() => Date.now())
  function cache<T>() {
    const entries = new Map<string, { at: number; value: Promise<T> }>()
    return (key: string, load: () => Promise<T>): Promise<T> => {
      const current = entries.get(key)
      if (current && now() - current.at < ttlMs) return current.value
      if (current) entries.delete(key)
      if (entries.size >= maxEntries) {
        const oldest = entries.keys().next().value
        if (oldest !== undefined) entries.delete(oldest)
      }
      const value = load()
      entries.set(key, { at: now(), value })
      value.catch(() => {
        if (entries.get(key)?.value === value) entries.delete(key)
      })
      return value
    }
  }
  const scopes = cache<FamilyBillingScope | null>()
  const contacts = cache<Awaited<ReturnType<FamilyAdultContacts['read']>>>()
  return {
    authority: {
      readScope(accountId, readOptions) {
        if (readOptions?.regularSessionId) return inner.authority.readScope(accountId, readOptions)
        return scopes(accountId.toLowerCase(), () => inner.authority.readScope(accountId))
      },
    },
    contacts: {
      read(accountIds) {
        const ids = [...new Set(accountIds.map((id) => id.toLowerCase()))].sort()
        return contacts(ids.join(','), () => inner.contacts.read(ids))
      },
    },
  }
}
