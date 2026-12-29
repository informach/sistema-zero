import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { sha256Hex } from '../security/hash'

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola (S) no perfil da família (F), quando
 * os dois são a mesma criança. Desenho em `docs/implantacao/escola/README.md`, "Lote M".
 *
 * - Quem começa é o responsável, no Família, com a prévia e o consentimento expresso.
 * - O Auth coordena (`profile_merge_runs`): ele é o dono dos perfis e da guarda.
 * - Members, Hub e o serviço das escolas movem o que guardam de S para F, cada um numa transação
 *   por par, com recibos. Nada é apagado: o que não vai para F fica em S, arquivado.
 * - A volta segue do passo mais novo para o mais antigo e preserva o que F ganhou depois.
 * - Cada serviço relê no Auth o propósito da junção (janela de 2 s) antes de aplicar ou desfazer,
 *   como os pares da exclusão da criança: o pedido sozinho não basta.
 */

/** Os serviços que guardam dados do perfil da escola (a ordem dos passos está em `PROFILE_MERGE_STEPS`). */
export const PROFILE_MERGE_PEERS = ['members', 'hub', 'institutions'] as const
export const ProfileMergePeerSchema = z.enum(PROFILE_MERGE_PEERS)
export type ProfileMergePeer = z.infer<typeof ProfileMergePeerSchema>

/**
 * Os passos da junção, na ordem de aplicação. A volta usa a ordem inversa, só dos passos feitos.
 * - `auth_fence`: S arquivado e as sessões dele encerradas (a cerca: ninguém grava mais em S);
 * - `members` e `hub`: os pares que guardam o trabalho;
 * - `auth_link`: o vínculo da matrícula passa para F em `link_existing` e o crachá vai junto (na
 *   origem do bilhete, o bilhete é resgatado aqui);
 * - `institutions`: as matrículas, as atividades recebidas e os resultados vão para F. Vem depois
 *   do vínculo: a correção da matrícula do serviço das escolas (`syncProfileLinks`) lê o vínculo do
 *   Auth, e assim qualquer correção no meio já aponta F, nunca S de volta.
 */
export const PROFILE_MERGE_STEPS = [
  'auth_fence',
  'members',
  'hub',
  'auth_link',
  'institutions',
] as const
export const ProfileMergeStepSchema = z.enum(PROFILE_MERGE_STEPS)
export type ProfileMergeStep = z.infer<typeof ProfileMergeStepSchema>

/**
 * De onde vem o par (as três coortes do lote M):
 * - `school_ticket`: o bilhete aberto, "Ligar o perfil que já temos" com o perfil da escola que já
 *   tem trabalho (antes recusado com `SCHOOL_PROVISIONAL_HAS_WORK`);
 * - `linked_archived`: `link_existing` feito antes da revisão final (`78d09c7c11`), com o perfil
 *   da escola arquivado com trabalho;
 * - `taken_provisional`: `take_provisional`, e a família tem também o perfil de antes (dois perfis
 *   para a mesma criança).
 */
export const PROFILE_MERGE_ORIGINS = [
  'school_ticket',
  'linked_archived',
  'taken_provisional',
] as const
export const ProfileMergeOriginSchema = z.enum(PROFILE_MERGE_ORIGINS)
export type ProfileMergeOrigin = z.infer<typeof ProfileMergeOriginSchema>

/**
 * A máquina de estados da junção:
 * `previewing` → `preview` | `unavailable`; `preview` → `consented` | `expired`;
 * `consented` → `running`; `running` → `done` | `reverting`; `done` → `reverting` (só a equipe);
 * `reverting` → `reverted` | `failed` (a volta que não terminou fica para a equipe).
 */
export const PROFILE_MERGE_STATES = [
  'previewing',
  'preview',
  'unavailable',
  'expired',
  'consented',
  'running',
  'done',
  'reverting',
  'reverted',
  'failed',
] as const
export const ProfileMergeStateSchema = z.enum(PROFILE_MERGE_STATES)
export type ProfileMergeState = z.infer<typeof ProfileMergeStateSchema>

/** Os estados em que a junção ainda prende o par (uma por perfil de cada vez). */
export const PROFILE_MERGE_LIVE_STATES = [
  'previewing',
  'preview',
  'consented',
  'running',
  'reverting',
] as const satisfies readonly ProfileMergeState[]

/** A prévia vale 30 minutos: depois, o responsável pede outra. */
export const PROFILE_MERGE_PREVIEW_TTL_MS = 30 * 60_000
/** Itens para escolher, no máximo, somando os serviços (mais do que isso: `too_many_items`). */
export const PROFILE_MERGE_ITEM_MAX = 200
/** A janela do propósito relido pelos pares (a mesma régua da exclusão da criança). */
export const PROFILE_MERGE_PURPOSE_WINDOW_MS = 2_000

/** A escolha de cada item que colide: a versão da escola ou a da família fica em F. */
export const PROFILE_MERGE_CHOICES = ['school', 'family'] as const
export const ProfileMergeChoiceSchema = z.enum(PROFILE_MERGE_CHOICES)
export type ProfileMergeChoice = z.infer<typeof ProfileMergeChoiceSchema>

/**
 * Por que a junção não está disponível (estado `unavailable`) ou não terminou (`reverted`,
 * `failed`). O Família traduz cada motivo para a tela.
 */
export const PROFILE_MERGE_REASONS = [
  /** A fonte das criações do Members não está em `canonical` (`legacy` ou `frozen`). */
  'creation_source_not_canonical',
  /** O Members não alcança o armazenamento das criações para copiar os arquivos. */
  'storage_unavailable',
  /** Um serviço não respondeu a prévia (pode tentar de novo). */
  'peer_unavailable',
  /** Itens para escolher demais para uma tela só. */
  'too_many_items',
  /** O perfil da família ainda não está pronto no armazenamento canônico (âncora ou linha). */
  'target_not_ready',
  /** As criações de S não cabem na cota do perfil da família. */
  'quota_exceeded',
  /** Algo mudou desde a prévia (um serviço recalculou e o inventário não bate). */
  'changed',
  /** Um passo falhou e a junção voltou sozinha. */
  'step_failed',
  /** A equipe desfez a junção. */
  'reverted_by_staff',
  /** A prévia venceu antes do consentimento. */
  'expired',
] as const
export const ProfileMergeReasonSchema = z.enum(PROFILE_MERGE_REASONS)
export type ProfileMergeReason = z.infer<typeof ProfileMergeReasonSchema>

/** Os códigos de erro do lote M (HTTP), nos serviços e no BFF. */
export const PROFILE_MERGE_ERROR_CODES = {
  /** Members: a fonte das criações fora de `canonical` (409, tipado). */
  creationSourceRequired: 'PROFILE_MERGE_CREATION_SOURCE_REQUIRED',
  /** Members: o armazenamento das criações não configurado (503). */
  storageUnavailable: 'PROFILE_MERGE_STORAGE_UNAVAILABLE',
  /** Members: F sem a âncora ou a linha canônica com a conta criadora (409). */
  targetNotReady: 'PROFILE_MERGE_TARGET_NOT_READY',
  /** Members: as criações de S não cabem na cota de F (409). */
  quotaExceeded: 'PROFILE_MERGE_QUOTA_EXCEEDED',
  /** Um par: itens para escolher demais (409). */
  tooManyItems: 'PROFILE_MERGE_TOO_MANY_ITEMS',
  /** Um par: o inventário mudou desde a prévia (409). */
  changed: 'PROFILE_MERGE_CHANGED',
  /** Um par: o propósito relido no Auth não confere com o pedido (409). */
  purposeMismatch: 'PROFILE_MERGE_PURPOSE_MISMATCH',
  /** Auth: o par não pode ser juntado (perfis, guarda, nascimento, outra junção viva). */
  notAllowed: 'PROFILE_MERGE_NOT_ALLOWED',
  /** Auth: já existe uma junção viva para um dos perfis (409). */
  conflict: 'PROFILE_MERGE_CONFLICT',
  /** Auth: a junção não existe para quem pede (404). */
  notFound: 'PROFILE_MERGE_NOT_FOUND',
  /** Auth: o consentimento não confere com a prévia guardada (409). */
  consentMismatch: 'PROFILE_MERGE_CONSENT_MISMATCH',
  /** Auth: a chave `PROFILE_MERGE_ENABLED` está desligada (503). */
  disabled: 'PROFILE_MERGE_DISABLED',
} as const

export const ProfileMergePairSchema = z
  .strictObject({ sourceProfileId: IdentityUuidSchema, targetProfileId: IdentityUuidSchema })
  .refine((pair) => pair.sourceProfileId !== pair.targetProfileId, {
    message: 'O perfil da escola e o da família precisam ser diferentes.',
  })
  .readonly()
export type ProfileMergePair = z.infer<typeof ProfileMergePairSchema>

const CountsSchema = z
  .record(z.string().regex(/^[a-z][a-z0-9_]{0,62}$/), z.number().int().nonnegative())
  .refine((value) => Object.keys(value).length <= 100, 'Contagens demais.')
export type ProfileMergeCounts = z.infer<typeof CountsSchema>
export { CountsSchema as ProfileMergeCountsSchema }

/**
 * A chave de um item que colide: o serviço, o tipo e a chave natural do item no serviço (sem dado da
 * criança além de ids). Estável entre a prévia e a aplicação.
 */
export const ProfileMergeItemKeySchema = z
  .string()
  .regex(/^(members|hub|institutions):[a-z][a-z_]{1,30}:[A-Za-z0-9_.:-]{1,180}$/)
export type ProfileMergeItemKey = z.infer<typeof ProfileMergeItemKeySchema>

export function profileMergeItemPeer(key: ProfileMergeItemKey): ProfileMergePeer {
  return ProfileMergePeerSchema.parse(key.slice(0, key.indexOf(':')))
}

export const PROFILE_MERGE_ITEM_KINDS = ['lesson', 'creation', 'wall_post', 'activity'] as const
export const ProfileMergeItemKindSchema = z.enum(PROFILE_MERGE_ITEM_KINDS)
export type ProfileMergeItemKind = z.infer<typeof ProfileMergeItemKindSchema>

const SideSchema = z.strictObject({
  /** Quando a versão mudou pela última vez (nulo quando o serviço não guarda a data). */
  at: InstantSchema.nullable(),
  /** Um resumo curto da versão ("Concluída", "Parte 2 de 5", "Revisão 4"). */
  summary: z.string().trim().max(160),
})

/** Um item que existe nos dois perfis: o responsável escolhe qual versão fica em F. */
export const ProfileMergeItemSchema = z.strictObject({
  key: ProfileMergeItemKeySchema,
  kind: ProfileMergeItemKindSchema,
  /** O nome que o responsável reconhece (o título da aula, o nome da obra). */
  label: z.string().trim().min(1).max(160),
  school: SideSchema,
  family: SideSchema,
})
export type ProfileMergeItem = z.infer<typeof ProfileMergeItemSchema>

/**
 * A prévia de um serviço (só leitura): o que vai de S para F (`moves`), o que fica em S sem
 * escolha porque F já tem o mesmo fato (`kept`: sem recompensa dupla) e os itens para escolher.
 * `inventoryHash` é o hash do inventário que o serviço leu: na aplicação ele recalcula sob as
 * travas e recusa se mudou.
 */
export const ProfileMergePeerPreviewSchema = z.strictObject({
  peer: ProfileMergePeerSchema,
  runId: IdentityUuidSchema,
  pair: ProfileMergePairSchema,
  moves: CountsSchema,
  kept: CountsSchema,
  items: z.array(ProfileMergeItemSchema).max(PROFILE_MERGE_ITEM_MAX),
  inventoryHash: Sha256Schema,
  previewedAt: InstantSchema,
})
export type ProfileMergePeerPreview = z.infer<typeof ProfileMergePeerPreviewSchema>

function sortedCounts(counts: Record<string, number>) {
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)))
}
function sortedItems(items: readonly ProfileMergeItem[]) {
  return [...items].sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

/** O hash da prévia inteira: o que o responsável viu e consentiu. */
export function profileMergePreviewHash(input: {
  runId: string
  pair: ProfileMergePair
  peers: readonly ProfileMergePeerPreview[]
}): string {
  const pair = ProfileMergePairSchema.parse(input.pair)
  const peers = [...input.peers]
    .map((peer) => ProfileMergePeerPreviewSchema.parse(peer))
    .sort((a, b) => PROFILE_MERGE_PEERS.indexOf(a.peer) - PROFILE_MERGE_PEERS.indexOf(b.peer))
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_preview_v1',
      runId: IdentityUuidSchema.parse(input.runId),
      pair,
      peers: peers.map((peer) => ({
        peer: peer.peer,
        moves: sortedCounts(peer.moves),
        kept: sortedCounts(peer.kept),
        items: sortedItems(peer.items),
        inventoryHash: peer.inventoryHash,
      })),
    }),
  )
}

/** As escolhas do responsável, item por item. */
export const ProfileMergeChoicesSchema = z
  .record(ProfileMergeItemKeySchema, ProfileMergeChoiceSchema)
  .refine((value) => Object.keys(value).length <= PROFILE_MERGE_ITEM_MAX, 'Escolhas demais.')
export type ProfileMergeChoices = z.infer<typeof ProfileMergeChoicesSchema>

/** As escolhas de um serviço, em ordem de chave (o que vai no pedido do par). */
export function profileMergeChoicesOf(
  choices: ProfileMergeChoices,
  peer: ProfileMergePeer,
): ProfileMergeChoices {
  return Object.fromEntries(
    Object.entries(choices)
      .filter(([key]) => profileMergeItemPeer(key) === peer)
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )
}

/**
 * As escolhas cobrem exatamente os itens da prévia: nem um a menos, nem um a mais. Devolve as
 * chaves que faltam e as que sobram (as duas vazias = confere).
 */
export function profileMergeChoicesCover(
  peers: readonly ProfileMergePeerPreview[],
  choices: ProfileMergeChoices,
): { missing: string[]; extra: string[] } {
  const expected = new Set(peers.flatMap((peer) => peer.items.map((item) => item.key)))
  const given = new Set(Object.keys(choices))
  return {
    missing: [...expected].filter((key) => !given.has(key)).sort(),
    extra: [...given].filter((key) => !expected.has(key)).sort(),
  }
}

/** O pedido de consentimento (corpo do BFF). O Auth confere quem pede, a guarda e o login recente. */
export const ProfileMergeConsentCommandSchema = z.strictObject({
  previewHash: Sha256Schema,
  choices: ProfileMergeChoicesSchema,
  /** A pessoa marcou que entendeu: os dois perfis viram um só, e o da escola fica arquivado. */
  acknowledged: z.literal(true),
})
export type ProfileMergeConsentCommand = z.infer<typeof ProfileMergeConsentCommandSchema>

/** O registro do consentimento que o Auth grava (nunca aceito do navegador). */
export const ProfileMergeConsentRecordSchema = z
  .strictObject({
    runId: IdentityUuidSchema,
    pair: ProfileMergePairSchema,
    origin: ProfileMergeOriginSchema,
    /** O responsável (a conta adulta) e a sessão em que consentiu. */
    actorId: IdentityUuidSchema,
    sessionId: IdentityUuidSchema,
    consentedAt: InstantSchema,
    previewHash: Sha256Schema,
    choices: ProfileMergeChoicesSchema,
  })
  .readonly()
export type ProfileMergeConsentRecord = z.infer<typeof ProfileMergeConsentRecordSchema>

/** O hash do consentimento: o que os pares conferem no propósito antes de aplicar. */
export function profileMergeConsentHash(input: unknown): string {
  const record = ProfileMergeConsentRecordSchema.parse(input)
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_consent_v1',
      record: {
        ...record,
        choices: Object.fromEntries(
          Object.entries(record.choices).sort(([a], [b]) => (a < b ? -1 : 1)),
        ),
      },
    }),
  )
}

// ── O pedido do Auth aos pares ────────────────────────────────────────────────────────────────

const PeerBase = {
  purpose: z.literal('profile_merge_peer_v1'),
  peer: ProfileMergePeerSchema,
  runId: IdentityUuidSchema,
  pair: ProfileMergePairSchema,
}

/**
 * - `preview`: só lê e devolve a prévia do serviço;
 * - `apply`: move, conferindo o inventário da prévia (`inventoryHash`) e o consentimento;
 * - `revert`: desfaz pelos recibos da aplicação, preservando o que F ganhou depois.
 */
export const ProfileMergePeerRequestSchema = z.discriminatedUnion('action', [
  z.strictObject({ ...PeerBase, action: z.literal('preview') }),
  z.strictObject({
    ...PeerBase,
    action: z.literal('apply'),
    consentHash: Sha256Schema,
    inventoryHash: Sha256Schema,
    choices: ProfileMergeChoicesSchema,
  }),
  z.strictObject({ ...PeerBase, action: z.literal('revert'), consentHash: Sha256Schema }),
])
export type ProfileMergePeerRequest = z.infer<typeof ProfileMergePeerRequestSchema>
export type ProfileMergePeerApplyRequest = Extract<ProfileMergePeerRequest, { action: 'apply' }>
export type ProfileMergePeerRevertRequest = Extract<ProfileMergePeerRequest, { action: 'revert' }>

/** O recibo de um par para `apply` ou `revert`, com hash recalculável. */
export const ProfileMergePeerReceiptSchema = z.strictObject({
  peer: ProfileMergePeerSchema,
  runId: IdentityUuidSchema,
  pair: ProfileMergePairSchema,
  action: z.enum(['apply', 'revert']),
  state: z.enum(['applied', 'reverted']),
  consentHash: Sha256Schema,
  /** Linhas que foram de S para F (na volta: de F para S), por tabela. */
  moved: CountsSchema,
  /** Linhas de F que foram para S porque o responsável escolheu a versão da escola. */
  swapped: CountsSchema,
  /** Linhas de S que ficaram em S (F já tinha o mesmo fato, ou a escolha foi a da família). */
  kept: CountsSchema,
  /** Na volta: linhas que F ganhou depois da junção e ficaram em F. */
  preserved: CountsSchema,
  /** Uma repetição do mesmo pedido devolve o recibo gravado. */
  replay: z.boolean(),
  completedAt: InstantSchema,
  receiptHash: Sha256Schema,
})
export type ProfileMergePeerReceipt = z.infer<typeof ProfileMergePeerReceiptSchema>

export function profileMergePeerReceiptHash(
  input: Omit<ProfileMergePeerReceipt, 'receiptHash' | 'replay'> & {
    receiptHash?: string
    replay?: boolean
  },
): string {
  const { receiptHash: _hash, replay: _replay, ...rest } = input
  const receipt = ProfileMergePeerReceiptSchema.omit({ receiptHash: true, replay: true }).parse(
    rest,
  )
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_peer_receipt_v1',
      receipt: {
        ...receipt,
        moved: sortedCounts(receipt.moved),
        swapped: sortedCounts(receipt.swapped),
        kept: sortedCounts(receipt.kept),
        preserved: sortedCounts(receipt.preserved),
      },
    }),
  )
}

/** O recibo confere com o pedido e com o próprio hash. */
export function profileMergePeerReceiptMatches(
  receipt: ProfileMergePeerReceipt,
  request: ProfileMergePeerApplyRequest | ProfileMergePeerRevertRequest,
): boolean {
  return (
    receipt.peer === request.peer &&
    receipt.runId === request.runId &&
    receipt.action === request.action &&
    receipt.state === (request.action === 'apply' ? 'applied' : 'reverted') &&
    receipt.pair.sourceProfileId === request.pair.sourceProfileId &&
    receipt.pair.targetProfileId === request.pair.targetProfileId &&
    receipt.consentHash === request.consentHash &&
    profileMergePeerReceiptHash(receipt) === receipt.receiptHash
  )
}

// ── O propósito relido pelos pares ────────────────────────────────────────────────────────────

export const ProfileMergeTargetFactsSchema = z.strictObject({
  creatorAccountId: IdentityUuidSchema,
  familyId: IdentityUuidSchema.nullable(),
  createdAt: InstantSchema,
})
export type ProfileMergeTargetFacts = z.infer<typeof ProfileMergeTargetFactsSchema>

export const ProfileMergePurposeRequestSchema = z
  .strictObject({
    purpose: z.literal('profile_merge_purpose_v1'),
    runId: IdentityUuidSchema,
    peer: ProfileMergePeerSchema,
  })
  .readonly()
export type ProfileMergePurposeRequest = z.infer<typeof ProfileMergePurposeRequestSchema>

/**
 * O que o Auth responde ao par: a junção, o estado e o que ela autoriza agora (`allows`), com o
 * hash do consentimento e o inventário que esse par mostrou na prévia. `run: null` = não existe.
 * - `preview`: a junção está em `previewing` (só ler);
 * - `apply`: em `running`, com o passo do par como o próximo;
 * - `revert`: em `reverting`, com o passo do par já aplicado.
 */
export const ProfileMergePurposeSchema = z
  .strictObject({
    source: z.literal('auth-profile-merge-purpose-v1'),
    request: ProfileMergePurposeRequestSchema,
    run: z
      .strictObject({
        pair: ProfileMergePairSchema,
        state: ProfileMergeStateSchema,
        allows: z.enum(['preview', 'apply', 'revert']).nullable(),
        consentHash: Sha256Schema.nullable(),
        inventoryHash: Sha256Schema.nullable(),
        choicesHash: Sha256Schema.nullable(),
        /**
         * Os fatos de F no Auth que os pares gravam nas linhas que recebem: a conta criadora (o
         * retrato de `profiles.account_user_id`), a família da guarda (nula no perfil legado) e o
         * nascimento do perfil no Auth (`profiles.created_at`).
         */
        target: ProfileMergeTargetFactsSchema,
      })
      .nullable(),
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((frame, ctx) => {
    const checked = Date.parse(frame.checkedAt),
      until = Date.parse(frame.validUntil)
    if (until <= checked || until > checked + PROFILE_MERGE_PURPOSE_WINDOW_MS)
      ctx.addIssue({ code: 'custom', message: 'Janela do propósito incompatível.' })
  })
  .readonly()
export type ProfileMergePurpose = z.infer<typeof ProfileMergePurposeSchema>

/** O hash das escolhas de um par (o propósito leva o hash, nunca as chaves). */
export function profileMergeChoicesHash(choices: ProfileMergeChoices): string {
  return sha256Hex(
    JSON.stringify({
      purpose: 'profile_merge_choices_v1',
      choices: Object.fromEntries(
        Object.entries(ProfileMergeChoicesSchema.parse(choices)).sort(([a], [b]) =>
          a < b ? -1 : 1,
        ),
      ),
    }),
  )
}

/**
 * O par confere o propósito relido contra o pedido que recebeu. Devolve `true` só quando a junção
 * autoriza exatamente esta ação, para este par de perfis, com o mesmo consentimento, o mesmo
 * inventário e as mesmas escolhas (na aplicação), e a janela ainda vale em `now`.
 */
export function profileMergePurposeAllows(
  purpose: ProfileMergePurpose,
  request: ProfileMergePeerRequest,
  now: Date,
): boolean {
  const run = purpose.run
  if (!run) return false
  if (purpose.request.runId !== request.runId || purpose.request.peer !== request.peer) return false
  if (Date.parse(purpose.validUntil) <= now.getTime()) return false
  if (
    run.pair.sourceProfileId !== request.pair.sourceProfileId ||
    run.pair.targetProfileId !== request.pair.targetProfileId ||
    run.allows !== request.action
  )
    return false
  if (request.action === 'preview') return true
  if (run.consentHash !== request.consentHash) return false
  if (request.action === 'revert') return true
  return (
    run.inventoryHash === request.inventoryHash &&
    run.choicesHash === profileMergeChoicesHash(request.choices)
  )
}

// ── O que o Família mostra ────────────────────────────────────────────────────────────────────

export const PROFILE_MERGE_STEP_STATES = ['pending', 'done', 'reverted', 'failed'] as const

export const ProfileMergeProfileRefSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  name: z.string().trim().min(1).max(120),
})

export const ProfileMergeViewSchema = z.strictObject({
  runId: IdentityUuidSchema,
  origin: ProfileMergeOriginSchema,
  state: ProfileMergeStateSchema,
  /** O perfil que a escola criou (S) e o da família, que fica (F). */
  source: ProfileMergeProfileRefSchema,
  target: ProfileMergeProfileRefSchema,
  /** A escola do vínculo, para a tela dizer de onde vem o perfil. */
  institutionName: z.string().trim().max(160).nullable(),
  preview: z
    .strictObject({
      peers: z.array(ProfileMergePeerPreviewSchema).max(PROFILE_MERGE_PEERS.length),
      previewHash: Sha256Schema,
      expiresAt: InstantSchema,
    })
    .nullable(),
  steps: z
    .array(
      z.strictObject({ step: ProfileMergeStepSchema, state: z.enum(PROFILE_MERGE_STEP_STATES) }),
    )
    .max(PROFILE_MERGE_STEPS.length),
  reason: ProfileMergeReasonSchema.nullable(),
  createdAt: InstantSchema,
  consentedAt: InstantSchema.nullable(),
  finishedAt: InstantSchema.nullable(),
})
export type ProfileMergeView = z.infer<typeof ProfileMergeViewSchema>

/** O começo pela página do filho (coortes a e b): o perfil da escola e o da família. */
export const StartProfileMergeCommandSchema = z.strictObject({
  sourceProfileId: IdentityUuidSchema,
  targetProfileId: IdentityUuidSchema,
})
export type StartProfileMergeCommand = z.infer<typeof StartProfileMergeCommandSchema>

/**
 * Um par que o responsável pode juntar, para a página do filho: o perfil da escola, o da família
 * e de onde vem o par. Só ids, nomes e a escola.
 */
export const ProfileMergeCandidateSchema = z.strictObject({
  origin: z.enum(['linked_archived', 'taken_provisional']),
  source: ProfileMergeProfileRefSchema,
  target: ProfileMergeProfileRefSchema,
  institutionName: z.string().trim().max(160).nullable(),
  /** A junção viva ou a última deste par, quando existe. */
  runId: IdentityUuidSchema.nullable(),
  state: ProfileMergeStateSchema.nullable(),
})
export type ProfileMergeCandidate = z.infer<typeof ProfileMergeCandidateSchema>
