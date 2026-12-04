import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type GuardianSessionCarrierKind,
  resolveGuardianSessionCarrier,
} from '@sistemazero/core/security'
import type { SessionUser } from './types'

/**
 * A sessão do RESPONSÁVEL no BFF: quem age e qual família de sessão o documento precisa provar
 * (`x-sz-session`). Dois portadores, pela régua única do core (`resolveGuardianSessionCarrier`):
 * - `kids_parent`: a sessão adulta do Kids (claim `kids.parent`), o portador de antes;
 * - `regular`: a sessão própria do adulto no Família (`sid` verificado, sem perfil, suporte,
 *   contexto Kids ou desktop).
 * ⚠️ Só identidade: a guarda de cada criança continua no Auth, que relê a família no banco a cada
 * chamada. Conta inativa, perfil, suporte e desktop nunca portam.
 */
export type ParentSession = Readonly<{
  userId: string
  /** Id da família de refresh no Auth: o `kids.sessionId` ou o `sid` regular. */
  sessionId: string
  carrier: GuardianSessionCarrierKind
}>

export type ParentSessionVerdict =
  | { ok: true; parent: ParentSession }
  /** `forbidden`: há sessão, mas ela não porta o responsável (perfil, suporte, conta inativa).
   *  `unauthorized`: o portador existe, mas os ids não são UUIDs (sessão torta: entrar de novo). */
  | { ok: false; reason: 'forbidden' | 'unauthorized' }

/**
 * `allowSupport`: a sessão de suporte (`act`) que OLHA a área do responsável também passa, para as
 * leituras que sempre a aceitaram; quem chama recusa a escrita com `act` (só consulta).
 */
export function readParentSession(
  user: SessionUser,
  options: { allowSupport?: boolean } = {},
): ParentSessionVerdict {
  if (user.status !== 'active') return { ok: false, reason: 'forbidden' }
  const carrier = resolveGuardianSessionCarrier({
    kidsPresent: Boolean(user.kids),
    kidsParent: user.kids?.kind === 'parent' ? user.kids : null,
    regularSessionId: user.regularSessionId,
    regularAuthenticatedAt: undefined,
    profile: Boolean(user.activeProfile),
    impersonation: options.allowSupport ? false : Boolean(user.act),
    desktop: false,
  })
  if (!carrier) return { ok: false, reason: 'forbidden' }
  const userId = IdentityUuidSchema.safeParse(user.id),
    sessionId = IdentityUuidSchema.safeParse(carrier.sessionId)
  if (!userId.success || !sessionId.success) return { ok: false, reason: 'unauthorized' }
  return {
    ok: true,
    parent: { userId: userId.data, sessionId: sessionId.data, carrier: carrier.carrier },
  }
}

/** Atalho: o responsável ou `null` (sem distinguir o motivo). */
export function parentSessionOf(user: SessionUser | null | undefined): ParentSession | null {
  if (!user) return null
  const verdict = readParentSession(user)
  return verdict.ok ? verdict.parent : null
}

/** O documento aberto provou a MESMA família de sessão (`x-sz-session`)? */
export function documentMatchesParentSession(request: Request, parent: ParentSession): boolean {
  const document = IdentityUuidSchema.safeParse(request.headers.get('x-sz-session'))
  return document.success && document.data === parent.sessionId
}
