import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import {
  HOSTING_POLICY_VERSION,
  type RightsInterval,
  RightsIntervalSchema,
  resolveTemporalHostingRights,
} from './hosting-policy'

// Quem consome este subpath (Members, a prévia da MP-28) não precisa do índice do Multiplayer.
export { HOSTING_POLICY_VERSION, type RightsInterval } from './hosting-policy'

/**
 * MP-26: a autorização comum de TODO player hospedado de um jogo INDIVIDUAL publicado no Mural
 * (o `/jogar` clássico, Python e Pro, o ambiente Python público, os arquivos Pro no Worker, a
 * cópia do remix e a URL direta). A regra confirmada pela dona: o jogo individual hospedado roda
 * até T + 12 meses de calendário, sendo T o fim efetivo da última fonte de direito do autor.
 * Depois ADORMECE: fonte, capa, publicação e endereço ficam guardados e voltam iguais quando uma
 * fonte nova cobre o autor.
 *
 * - Members decide (a única autoridade). O BFF pergunta antes de entregar qualquer coisa que
 *   execute e só conta a jogada depois do "pode".
 * - O contrato não é licença nem credencial reutilizável. `artifactAccess` é uma capacidade CURTA,
 *   interna ao host, presa à revisão exata.
 * - Sem fonte nenhuma, ou sem dono comprovado, não existe T: o caso é `ambiguous`, nunca recebe um
 *   prazo inventado e continua como antes (a prévia da MP-28 o lista para revisão humana).
 */
export const HOSTED_PLAY_CONTRACT_VERSION = 1 as const

const sha256 = z.string().regex(/^[a-f0-9]{64}$/)
const instant = z.iso.datetime({ offset: true })

/** Onde o jogo vai rodar ou sair. Só diz o caminho pedido; não muda a regra. */
export const HostedPlaySurfaceSchema = z.enum([
  /** O `/jogar` (Kids e adulto): o projeto inteiro vai ao player. */
  'play',
  /** O `?remix=1`: a cópia do jogo vai ao editor de outra pessoa. */
  'remix',
  /** A autorização do ambiente Python público (`/api/studio/public-runtime`). */
  'python-runtime',
  /** O Worker pedindo para servir os arquivos compilados de um jogo Pro. */
  'pro-artifact',
])
export type HostedPlaySurface = z.infer<typeof HostedPlaySurfaceSchema>

/** BFF → Members (S2S, token interno + consumidor member-shell). */
export const HostedPlayRequestSchema = z.strictObject({
  version: z.literal(HOSTED_PLAY_CONTRACT_VERSION),
  playId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
  /**
   * A revisão EXATA que o chamador vai servir. `null` = o primeiro retrato de um jogo clássico
   * publicado antes do histórico de versões (não tem revisão).
   */
  revision: sha256.nullable(),
  surface: HostedPlaySurfaceSchema,
})
export type HostedPlayRequest = z.infer<typeof HostedPlayRequestSchema>

/**
 * O estado do jogo diante da regra:
 * - `covered`: alguma fonte do autor vale agora;
 * - `tail`: a última fonte acabou em T, e ainda não chegou T + 12 meses;
 * - `dormant`: passou de T + 12 meses sem fonte nova;
 * - `ambiguous`: sem fonte nenhuma no passado ou agora, ou sem dono comprovado. Não há T.
 */
export const HostedPlayRuleStateSchema = z.enum(['covered', 'tail', 'dormant', 'ambiguous'])
export type HostedPlayRuleState = z.infer<typeof HostedPlayRuleStateSchema>

export const HostedPlayExecutionSchema = z.strictObject({
  mode: z.literal('individual'),
  state: HostedPlayRuleStateSchema,
  /**
   * `enforced`: a regra decide. `observed`: o ambiente ainda não liga a regra (produção, MP-62);
   * a resposta diz o que aconteceria, e o jogo continua aberto.
   */
  rule: z.enum(['enforced', 'observed']),
  /** T: o fim da cobertura atual ou da última que acabou. `null` = sem fim, ou sem T. */
  rightsEnd: instant.nullable(),
  /** T + 12 meses de calendário (UTC, fim exclusivo). `null` = sem fim, ou sem T. */
  singlePlayerEnd: instant.nullable(),
  /** Até quando esta resposta vale; o player aberto reconfere nela. */
  recheckAt: instant,
  policyVersion: z.literal(HOSTING_POLICY_VERSION),
  rightsEpoch: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
})
export type HostedPlayExecution = z.infer<typeof HostedPlayExecutionSchema>

export const HostedPlayBindingSchema = z.strictObject({
  playId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
  revision: sha256.nullable(),
  authorId: IdentityUuidSchema,
  /** A conta do autor; `null` só em post antigo de criança sem a conta guardada. */
  accountId: IdentityUuidSchema.nullable(),
  ownership: z.enum(['verified', 'unresolved']),
})
export type HostedPlayBinding = z.infer<typeof HostedPlayBindingSchema>

/** Capacidade curta e interna ao host: só a revisão exata, só até `expiresAt` (ms). */
export const HostedPlayArtifactAccessSchema = z.strictObject({
  revision: sha256,
  expiresAt: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
})

export const HostedPlayDecisionSchema = z.discriminatedUnion('allowed', [
  z.strictObject({
    version: z.literal(HOSTED_PLAY_CONTRACT_VERSION),
    allowed: z.literal(true),
    displayState: z.literal('playable'),
    binding: HostedPlayBindingSchema,
    execution: HostedPlayExecutionSchema,
    artifactAccess: HostedPlayArtifactAccessSchema.nullable(),
  }),
  z.strictObject({
    version: z.literal(HOSTED_PLAY_CONTRACT_VERSION),
    allowed: z.literal(false),
    /** `dormant`: guardado pela regra. `unavailable`: não está visível no Mural (404). */
    displayState: z.enum(['dormant', 'unavailable']),
    binding: HostedPlayBindingSchema.nullable(),
    execution: HostedPlayExecutionSchema.nullable(),
    artifactAccess: z.null(),
  }),
])
export type HostedPlayDecision = z.infer<typeof HostedPlayDecisionSchema>

/** A capacidade curta nunca passa disto, mesmo com a cobertura longa. */
export const HOSTED_PLAY_ARTIFACT_ACCESS_MS = 30_000

export interface HostedPlayRule {
  state: HostedPlayRuleState
  rightsEnd: string | null
  singlePlayerEnd: string | null
  recheckAt: string
}

/**
 * A conta pura da regra sobre os períodos das fontes do autor (já lidos e conferidos por quem
 * chama). Reusa o calendário da hospedagem (`resolveTemporalHostingRights`: meses UTC com o fim do
 * mês ajustado, fim exclusivo, fontes independentes sem buraco coberto por compra futura).
 */
export function resolveHostedPlayRule(input: {
  now: string
  intervals: readonly RightsInterval[]
}): HostedPlayRule {
  // Cada fonte vale para o jogo individual. A cobertura "crua" (sem a cauda dos 12 meses) sai da
  // mesma conta, pelo lado de capacidade que não tem cauda.
  const intervals = input.intervals.map((raw) => {
    const interval = RightsIntervalSchema.parse(raw)
    return { ...interval, benefits: { singlePlayer: true, multiplayer: true } }
  })
  const decisions = resolveTemporalHostingRights(
    {
      now: input.now,
      intervals,
      policyVersion: HOSTING_POLICY_VERSION,
      rightsEpoch: 0,
      legacyGraceEnd: null,
    },
    null,
  )
  const covered = decisions.multiplayer
  const individual = decisions.individual
  const recheckAt = individual.recheckAt
  if (covered.allowed)
    return {
      state: 'covered',
      rightsEnd: covered.effectiveEnd,
      singlePlayerEnd: individual.singlePlayerEnd,
      recheckAt,
    }
  // Sem cobertura agora e sem nenhuma que tenha acabado: não existe T (nunca teve fonte, ou só
  // fontes que começam no futuro).
  if (covered.reason !== 'ACCESS_ENDED')
    return { state: 'ambiguous', rightsEnd: null, singlePlayerEnd: null, recheckAt }
  return {
    state: individual.allowed ? 'tail' : 'dormant',
    rightsEnd: covered.effectiveEnd,
    singlePlayerEnd: individual.singlePlayerEnd,
    recheckAt,
  }
}

/**
 * MP-27: o serviço de salas confere o autor de uma publicação antes de abrir uma sala dela (rota
 * privada do Members, sem gateway, com o `HOSTING_DECISIONS_TOKEN_HEADER`). O Members lê o post
 * visível no Mural (Hub) e devolve só quem é o autor; não decide hospedagem nem direito.
 */
export const PUBLICATION_AUTHOR_PATH = '/members/internal/multiplayer/publication-author'
export const PublicationAuthorRequestSchema = z.strictObject({
  publicationId: IdentityUuidSchema,
  audience: z.enum(['kids', 'adult']),
})
export type PublicationAuthorRequest = z.infer<typeof PublicationAuthorRequestSchema>
export const PublicationAuthorReplySchema = z.discriminatedUnion('visible', [
  z.strictObject({
    visible: z.literal(true),
    authorId: IdentityUuidSchema,
    /** `null` em post antigo de criança sem a conta guardada: a sala não abre (dono não comprovado). */
    accountId: IdentityUuidSchema.nullable(),
  }),
  z.strictObject({ visible: z.literal(false), authorId: z.null(), accountId: z.null() }),
])
export type PublicationAuthorReply = z.infer<typeof PublicationAuthorReplySchema>

/**
 * MP-28: onde a regra DECIDE. Só no ambiente que o Railway chama exatamente `staging` (a variável
 * que ele mesmo põe, como o corte das criações) E com a chave `MULTIPLAYER_HOSTED_PLAY_RULE`
 * exatamente `enforced`, que a dona liga depois de ver a prévia da staging (o plano pede a prévia
 * antes de ligar). Em qualquer outro caso (chave ausente ou `observed`, produção com a MP-62
 * parada, o computador de quem desenvolve) a regra é OBSERVADA: a resposta diz o que aconteceria e
 * o jogo continua aberto. Members e BFF usam a mesma função.
 */
export function hostedPlayRuleMode(
  env: Readonly<Record<string, string | undefined>>,
): 'enforced' | 'observed' {
  return env.RAILWAY_ENVIRONMENT_NAME === 'staging' &&
    env.MULTIPLAYER_HOSTED_PLAY_RULE === 'enforced'
    ? 'enforced'
    : 'observed'
}
