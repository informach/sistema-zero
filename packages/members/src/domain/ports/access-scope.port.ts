import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  AccessIdentityScope,
  AccessPolicyFacts,
  AccessSelection,
} from '../access-rights/access-facts'

/** Auth revalida sessão, autoridade e admissão atuais. Não usar claims de papel como guarda. */
export interface AccessIdentityAuthority {
  scope(actor: VerifiedActor, selection: AccessSelection): Promise<AccessIdentityScope | null>
}

/** Dono da política parental/pedagógica; licença comercial nunca substitui esta decisão. */
export interface AccessPolicyAuthority {
  policy(actor: VerifiedActor, selection: AccessSelection): Promise<AccessPolicyFacts | null>
}
