import type { InstitutionLinkClaim } from '@sistemazero/core/institutions'
import type { SessionApp } from '@sistemazero/core/security'
import type { Principal } from './auth-strategy.port'

/**
 * Usuário autenticado resolvido a partir do principal — o CONTRATO que atravessa
 * a borda: `{ id, email, firstName, lastName, role, status }` (+ opcionais
 * `phone`/`signupSource`). É a forma confiável repassada ao upstream.
 */
export interface AuthenticatedUser {
  readonly sessionExpiresAt?: string
  readonly regularSessionId?: string
  /**
   * Só na sessão regular: hora (segundos) da última autenticação real do dono (claim
   * `auth_time`) → `x-auth-session-auth-time`. Ausente = desconhecida; o Auth a trata como
   * login antigo e pede a confirmação de identidade nas ações sensíveis do responsável.
   */
  readonly regularSessionAuthTime?: number
  readonly desktopDeviceId?: string
  readonly id: string
  readonly email: string
  readonly firstName: string
  readonly lastName: string
  readonly role: string
  readonly status: string
  readonly phone?: string
  readonly signupSource?: string
  /**
   * Sessão de PERFIL (estilo Netflix): conta do responsável (claim `pfl.accountId`).
   * Presente só quando `id` (= `sub`) é um perfil de criança — o upstream resolve o
   * ACESSO/entitlement por esta conta enquanto atribui dados ao perfil (`id`).
   */
  readonly accountId?: string
  /**
   * Sessão de PERFIL: nome do perfil de criança (claim `pfl.name`). Presente só junto
   * com `accountId` — o upstream o usa como nome de EXIBIÇÃO do autor (ex.: vitrine
   * "Mural" do kids) sem confiar num nome vindo do corpo da requisição.
   */
  readonly profileName?: string
  /**
   * Sessão de PERFIL: o perfil é PÚBLICO entre crianças (opt-in dos pais — claim
   * `pfl.pub`). Definido (true/false) só junto com `accountId` — o upstream (hub) o
   * usa p/ decidir se o nome do autor vira link p/ o perfil público.
   */
  readonly profilePublic?: boolean
  /**
   * Sessão de IMPERSONAÇÃO: admin navegando como o usuário (claim `act.sub`).
   * Presente só em sessão de suporte — o upstream o usa p/ PRESERVAR a impersonação
   * ao derivar uma nova sessão (ex.: selecionar um perfil de criança), evitando que
   * o vínculo (TTL curto + ator) seja perdido numa sessão normal de longa duração.
   */
  readonly impersonatorId?: string
  /** Capacidade explícita da sessão de suporte. Claims antigas são somente leitura. */
  readonly impersonationMode?: 'readonly' | 'write'
  /**
   * Público da sessão do Kids (claim `kids`): o aluno no aparelho ou o crachá da escola. Vira
   * `x-auth-kids-context`; o Auth recusa o fluxo antigo de perfis sem receber o Bearer.
   * ⚠️ No ALUNO, `email`/`firstName`/`lastName` chegam vazios (o token não os carrega).
   */
  readonly kidsContext?: 'student' | 'school' | 'support'
  /**
   * E5: só na sessão do crachá da escola, a escola assinada na claim → `x-auth-kids-institution-id`.
   * O serviço das escolas lê o aluno por ela, nunca pela URL.
   */
  readonly kidsInstitutionId?: string
  /** ID da sessão Kids assinada; não é a entidade familiar. */
  readonly kidsSessionId?: string
  /**
   * Multiplayer 5.4: a sessão do CONVIDADO gratuito (claim `guest`) → `x-auth-guest-session-id`.
   * Vem com `accountId` (o responsável que o criou) e `profileName` (o apelido montado); nunca
   * com sessão regular, Kids ou desktop.
   */
  readonly guestSessionId?: string
  /**
   * Vínculos ATIVOS com instituições (claim `inst`, Famílias e Escolas, lote 10): os da conta
   * (equipe) ou, na sessão de perfil, os da criança (aluno). Vira `x-auth-institutions`.
   * Ausente = nenhum.
   */
  readonly institutions?: readonly InstitutionLinkClaim[]
  /**
   * Jornada única (J4b): o app da sessão (claim `app` do Auth; sem ela, deduzido do contexto).
   * Vira `x-auth-app`. Ausente só na sessão do desktop de marketing; a do navegador de
   * marketing vale como Família. O app só restringe onde vale um curso específico.
   */
  readonly app?: SessionApp
}

/**
 * Resolve o principal autenticado em um usuário. Retorna `null` quando não há
 * usuário (ex.: principal HMAC sistema-a-sistema) ou quando o token não carrega
 * uma identidade de usuário válida. Porta plugável: o adapter padrão lê das
 * claims (stateless); um adapter remoto poderia consultar o serviço de identidade.
 */
export interface UserResolver {
  resolve(principal: Principal): Promise<AuthenticatedUser | null>
}
