import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Pergunta S2S do Multiplayer ao Members (Etapa 5.1): o autor pode hospedar o próprio jogo agora?
 * A resposta vem da MESMA regra do editor (Estúdio Completo, faixa e curso da linguagem), para
 * que nenhuma matrícula antiga mude por causa do Multiplayer e o Multiplayer não vire compra à
 * parte. O Members é a autoridade; este contrato não é licença nem token reutilizável.
 */

/**
 * Os `x-auth-*` que a borda injetou na abertura da sala, repassados sem mudança pelo Multiplayer
 * (que os recebeu do gateway). Só estes nomes viajam; nenhum outro cabeçalho vira identidade.
 */
export const HOSTING_EDGE_IDENTITY_HEADERS = [
  'x-auth-user-id',
  'x-auth-user-role',
  'x-auth-user-status',
  'x-auth-account-id',
  'x-auth-kids-context',
  'x-auth-kids-institution-id',
  'x-auth-impersonator-id',
  'x-auth-impersonation-mode',
  'x-auth-profile-name',
  'x-auth-profile-public',
  'x-auth-desktop-device-id',
  'x-auth-app',
  /** 5.4: a sessão do convidado gratuito (claim `guest`). Convidado nunca hospeda. */
  'x-auth-guest-session-id',
] as const
export type HostingEdgeIdentityHeader = (typeof HOSTING_EDGE_IDENTITY_HEADERS)[number]

export const HostingEdgeIdentitySchema = z
  .partialRecord(z.enum(HOSTING_EDGE_IDENTITY_HEADERS), z.string().min(1).max(512))
  .refine((headers) => typeof headers['x-auth-user-id'] === 'string', 'Sem usuário da borda.')
export type HostingEdgeIdentity = z.infer<typeof HostingEdgeIdentitySchema>

export const HostingAuthorSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
})
export type HostingAuthor = z.infer<typeof HostingAuthorSchema>

/**
 * Quem pede lugar na sala de outra pessoa. Além da criança e do adulto, o CONVIDADO gratuito da
 * 5.4 (`guest`): `profileId` é o convidado e `accountId` o responsável que o criou. Só participa;
 * nunca é autor (`HostingAuthorSchema` não o aceita).
 */
export const HostingParticipantSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult', 'guest']),
})
export type HostingParticipant = z.infer<typeof HostingParticipantSchema>

/**
 * A sessão com que a pessoa ocupou o lugar na sala (Etapa 5.5), guardada pelo Multiplayer. Na
 * reconferência do LUGAR (`participate`, `edge: null`), o Members prova no Auth que ela ainda vale:
 * conta ativa, sessão não revogada e, na criança, o perfil ativo, a guarda e o aparelho do estudo.
 * Suspender a conta, excluí-la, retirar a guarda ou sair da conta tira só essa pessoa.
 * - `regular`: a sessão própria do adulto (`x-auth-regular-session-id`);
 * - `study`: a sessão de estudo da criança (`x-auth-kids-session-id`);
 * - `guest`: a sessão do convidado gratuito (`x-auth-guest-session-id`, 5.4), com a conta do
 *   responsável que o criou;
 * - `accountId`: a conta dona da sessão (na criança com dois responsáveis, a do aparelho usado).
 *
 * A reconferência da SALA (`host`) não usa sessão: o Members confere a conta e o perfil do autor
 * (`./subject-standing`), para sair da conta não fechar a sala dos outros.
 */
export const HostingSessionSchema = z.strictObject({
  kind: z.enum(['regular', 'study', 'guest']),
  sessionId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
})
export type HostingSession = z.infer<typeof HostingSessionSchema>

/**
 * Na reconferência do lugar: `null` (lugar sem sessão própria) nega com `session`; ausente é o
 * pedido de um Multiplayer anterior à 5.5 durante a mesma onda de publicação, que segue como
 * antes, sem a prova. Na abertura e na entrada a borda acabou de provar a sessão e o campo é
 * ignorado.
 */
const RecheckSessionField = HostingSessionSchema.nullable().optional()

export const HostingDecisionRequestSchema = z.discriminatedUnion('purpose', [
  z.strictObject({
    purpose: z.literal('host'),
    author: HostingAuthorSchema,
    /** Só na reconferência S2S de uma sala aberta com a regra de prévia. Exige nova prova no Auth. */
    teamPreview: z.literal(true).optional(),
    language: z.enum(['javascript', 'python']),
    /**
     * Quem abre a sala, como a borda o identificou. `null` na reconferência do prazo (a sala já
     * aberta pergunta de novo pelo autor, sem sessão viva): por si só não prova a prévia da equipe.
     */
    edge: HostingEdgeIdentitySchema.nullable(),
    session: RecheckSessionField,
    /**
     * As extensões instaladas no projeto da sala (`installedExtensions[].id`), como a fonte da
     * origem as leu na cópia conferida pelo servidor (nunca do pedido do navegador). Na abertura, o
     * Members recusa com `extension_locked` quem ainda vai ganhar alguma delas, pela MESMA regra do
     * editor (`@sistemazero/studio/earned-extensions`; prova da staging de 25/12/2026). Ausente: o
     * pedido de um Multiplayer anterior a esta regra durante a mesma onda de publicação, ou a
     * reconferência do prazo, que segue como antes.
     */
    extensions: z.array(z.string().min(1).max(64)).max(16).optional(),
  }),
  /**
   * Etapa 5.2: ocupar lugar na sala de OUTRA pessoa. Não pede licença (participar não é comprar):
   * só identidade pronta e, na criança, a chave dos pais e o limite do dia. O convite é da sala.
   */
  z.strictObject({
    purpose: z.literal('participate'),
    participant: HostingParticipantSchema,
    edge: HostingEdgeIdentitySchema.nullable(),
    session: RecheckSessionField,
  }),
])
export type HostingDecisionRequest = z.infer<typeof HostingDecisionRequestSchema>

/** Versão da regra "o direito do editor" gravada em cada sala (a da construção é 1). */
export const EDITOR_RIGHTS_HOSTING_POLICY_VERSION = 2
/** Prévia aberta pela equipe em staging. Salas comuns e versões antigas nunca viram prévias. */
export const TEAM_PREVIEW_HOSTING_POLICY_VERSION = 3

export const HOSTING_DENIAL_REASONS = [
  /**
   * A regra do editor não deixa o autor criar no Estúdio Completo agora (produto, faixa ou curso
   * da linguagem). O editor mostra o motivo exato; a sala só não abre.
   */
  'editor_rights',
  /**
   * Sessão que não pode abrir sala (suporte, computador, perfil de outra pessoa); na reconferência
   * do lugar, sessão que deixou de valer (saiu da conta, conta suspensa ou excluída, guarda
   * retirada) ou que não veio; na da sala, autor com a conta ou o perfil fora de condição.
   */
  'session',
  /** A chave dos pais (participar ou hospedar) está desligada para esta criança. */
  'guardian',
  /** A criança chegou ao limite de tempo do dia definido pelos pais. */
  'daily_limit',
  /** Contexto da Escola: desligado até o aceite escolar próprio. */
  'school',
  /**
   * O projeto usa uma extensão que o autor ainda vai ganhar (a regra do editor: os blocos
   * conquistados liberam a extensão). O editor nem abre o projeto; a sala também não abre.
   */
  'extension_locked',
] as const

export const HostingDecisionResponseSchema = z.discriminatedUnion('allowed', [
  z.strictObject({
    allowed: z.literal(true),
    /**
     * FIM do direito de hospedar: o fim da união das fontes vigentes que dão o Estúdio Completo
     * a este autor (não o vencimento de outra compra da conta). A sala acaba nele sem renovação
     * confirmada. `null` = sem fim (fonte sem vencimento ou prévia da equipe).
     */
    accessEnd: z.iso.datetime({ offset: true }).nullable(),
    /**
     * Próxima reconferência (revogação, reembolso, chaves dos pais). Sem resposta nela, a sala
     * segue até o `accessEnd` e tenta de novo. Se negada, acaba. A prévia v3 exige ainda uma
     * prova nova na retomada. `null` indica ausência de reconferência periódica.
     */
    recheckAt: z.iso.datetime({ offset: true }).nullable(),
    policyVersion: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    rightsEpoch: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  }),
  z.strictObject({ allowed: z.literal(false), reason: z.enum(HOSTING_DENIAL_REASONS) }),
])
export type HostingDecisionResponse = z.infer<typeof HostingDecisionResponseSchema>

/** Rota privada do Members (sem rota no gateway) e o cabeçalho do token próprio. */
export const HOSTING_DECISIONS_PATH = '/members/internal/multiplayer/hosting-decisions'
export const HOSTING_DECISIONS_TOKEN_HEADER = 'x-multiplayer-hosting-token'
