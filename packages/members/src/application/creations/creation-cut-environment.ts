/**
 * Virada das criações: onde os passos do corte podem rodar, a régua ÚNICA da página da
 * administração (`creation-cut-admin.composition.ts`) e do CLI do operador
 * (`scripts/lib/criacoes-corte-cli.ts`). Falha fechada (revisão de segurança, 08/12/2026): uma
 * variável que falta nunca vira `local`.
 *
 * - `staging`: só com `RAILWAY_ENVIRONMENT_NAME` exatamente `staging` (a variável que o Railway põe
 *   em todo serviço).
 * - `local`: só sem Railway (a variável ausente ou vazia depois do trim), com o banco E o Auth em
 *   loopback e fora de `NODE_ENV=production`.
 * - O resto (produção, outro ambiente do Railway, um banco ou um Auth remoto sem Railway) é `null`:
 *   recusa.
 */
export type CreationCutEnvironment = 'staging' | 'local'

const LOOPBACK_HOSTS: ReadonlySet<string> = new Set(['localhost', '127.0.0.1', '[::1]'])

function isLoopbackUrl(value: string | undefined): boolean {
  const raw = value?.trim()
  if (!raw) return false
  try {
    return LOOPBACK_HOSTS.has(new URL(raw).hostname)
  } catch {
    return false
  }
}

export function resolveCreationCutEnvironment(env: {
  readonly RAILWAY_ENVIRONMENT_NAME?: string | undefined
  readonly NODE_ENV?: string | undefined
  readonly DATABASE_URL?: string | undefined
  readonly AUTH_BASE_URL?: string | undefined
}): CreationCutEnvironment | null {
  const railway = env.RAILWAY_ENVIRONMENT_NAME
  if (railway?.trim()) return railway === 'staging' ? 'staging' : null
  if (env.NODE_ENV === 'production') return null
  return isLoopbackUrl(env.DATABASE_URL) && isLoopbackUrl(env.AUTH_BASE_URL) ? 'local' : null
}
