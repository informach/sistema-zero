import type { AuthGateway } from '../../domain/ports/auth-gateway.port'

export type SuggesterNamesSource = Pick<AuthGateway, 'getAccountIdentities'> &
  Partial<Pick<AuthGateway, 'getAdultPublicIdentities'>>

/** O teto da leitura dos nomes: a lista das sugestões nunca espera o Auth além disso. */
export const SUGGESTER_NAMES_TIMEOUT_MS = 1500
const NAME_MAX = 64

function shortName(value: string | null | undefined): string | null {
  const name = value?.trim().replace(/\s+/g, ' ')
  return name && name.length <= NAME_MAX ? name : null
}

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  return Promise.race([
    work,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error('suggester names timeout')), ms)
    }),
  ]).finally(() => clearTimeout(timer))
}

/**
 * Como os adultos da família veem quem sugeriu cada atividade (Mesa da família, lote 3,
 * 16/12/2026): o apelido público do adulto (o que a família já mostra entre os adultos, como na
 * pertença e no convite do segundo adulto) e, sem apelido ou com o apelido tirado pela equipe, o
 * primeiro nome da conta. Nunca o nome completo nem o e-mail. Qualquer falha (Auth fora, prazo,
 * conta que não voltou) deixa o nome `null`: a lista das sugestões nunca cai por isso.
 */
export async function readSuggesterNames(
  source: SuggesterNamesSource | null | undefined,
  accountIds: readonly string[],
  timeoutMs = SUGGESTER_NAMES_TIMEOUT_MS,
): Promise<ReadonlyMap<string, string | null>> {
  const ids = [...new Set(accountIds)]
  const names = new Map<string, string | null>(ids.map((id) => [id, null]))
  if (!source || ids.length === 0) return names
  const [publicIdentities, accounts] = await Promise.allSettled([
    source.getAdultPublicIdentities
      ? withTimeout(source.getAdultPublicIdentities(ids), timeoutMs)
      : Promise.resolve(null),
    withTimeout(source.getAccountIdentities(ids), timeoutMs),
  ])
  const nicknames = publicIdentities.status === 'fulfilled' ? publicIdentities.value : null
  const firstNames = new Map<string, string>()
  if (accounts.status === 'fulfilled')
    for (const account of accounts.value) {
      const first = account.firstName?.trim().split(/\s+/)[0]
      if (first) firstNames.set(account.id, first)
    }
  for (const id of ids) {
    const identity = nicknames?.get(id)
    const nickname = identity && !identity.moderated ? shortName(identity.nickname) : null
    names.set(id, nickname ?? shortName(firstNames.get(id)))
  }
  return names
}
