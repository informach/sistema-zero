import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/**
 * Mural "Da minha família" (proposta Família, tela "Criar jogos: Mural da família"). O Hub lê
 * POR REFERÊNCIA os jogos já publicados de quem é da família hoje: nada é copiado e nenhuma
 * visibilidade é ampliada (os jogos já estão no Mural e no `/jogar` público). Só os adultos da
 * família veem a aba; os projetos de uma criança nunca aparecem para outros pais.
 */

/** Quantas famílias o roster percorre (um adulto pode estar em mais de uma). */
export const FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX = 25
/** Teto de adultos: o viewer mais os adultos de cada família dele. */
export const FAMILY_SHOWCASE_ROSTER_ADULTS_MAX = 50
/** Teto de crianças: duas páginas do diretório do responsável. */
export const FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX = 200
/** Jogos por leitura, dos mais novos. */
export const FAMILY_SHOWCASE_LIMIT = 48

/** Navigation only; every page still requires the current family roster and session. */
export const FamilyShowcaseCursorSchema = z.strictObject({
  viewerId: IdentityUuidSchema,
  rosterHash: z.string().regex(/^[a-f0-9]{64}$/),
  createdAt: z.iso.datetime({ precision: 6 }),
  threadId: IdentityUuidSchema,
})
export type FamilyShowcaseCursor = z.infer<typeof FamilyShowcaseCursorSchema>
export const FamilyShowcaseQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(FAMILY_SHOWCASE_LIMIT).default(FAMILY_SHOWCASE_LIMIT),
  after: z.string().min(1).max(600).optional(),
})
export type FamilyShowcaseQuery = z.infer<typeof FamilyShowcaseQuerySchema>

const distinct = (ids: readonly string[]) => new Set(ids).size === ids.length

/** Hub → Auth (S2S, token interno, fora do Gateway): o ator vem da sessão que o Gateway atestou. */
export const FamilyShowcaseRosterRequestSchema = z.strictObject({
  actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
})
export type FamilyShowcaseRosterRequest = z.infer<typeof FamilyShowcaseRosterRequestSchema>

/**
 * Quem é da família AGORA, do ponto de vista do viewer: ele mesmo e os adultos ativos das
 * famílias dele; as crianças que ele vê no próprio diretório de responsável (guarda vigente ou
 * perfil antigo da conta). Não é licença nem autoriza agir sobre a criança.
 */
export const FamilyShowcaseRosterSchema = z
  .strictObject({
    viewerId: IdentityUuidSchema,
    adults: z
      .array(IdentityUuidSchema)
      .min(1)
      .max(FAMILY_SHOWCASE_ROSTER_ADULTS_MAX)
      .refine(distinct, 'Adulto repetido.'),
    children: z
      .array(IdentityUuidSchema)
      .max(FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX)
      .refine(distinct, 'Criança repetida.'),
  })
  .superRefine((roster, ctx) => {
    if (!roster.adults.includes(roster.viewerId))
      ctx.addIssue({
        code: 'custom',
        path: ['adults'],
        message: 'O viewer precisa estar no roster.',
      })
  })
export type FamilyShowcaseRoster = z.infer<typeof FamilyShowcaseRosterSchema>

export const FAMILY_SHOWCASE_AUTHOR_KINDS = ['adult', 'child'] as const
export type FamilyShowcaseAuthorKind = (typeof FAMILY_SHOWCASE_AUTHOR_KINDS)[number]

export const FamilyShowcaseItemSchema = z.strictObject({
  threadId: IdentityUuidSchema,
  playId: IdentityUuidSchema,
  title: z.string().min(1).max(300),
  coverImageUrl: z.string().url().nullable(),
  createdAt: InstantSchema,
  /** `adult` = jogo da Mostra adulta (abre no Família); `child` = do Mural Kids (abre no Kids). */
  authorKind: z.enum(FAMILY_SHOWCASE_AUTHOR_KINDS),
  authorId: IdentityUuidSchema,
  /** Nome público atual: apelido do adulto ou apelido público da criança; senão "Criador(a)". */
  displayName: z.string().min(1).max(80),
  isViewer: z.boolean(),
  /**
   * Jogadas do link público do jogo (Mesa da família, lote 5: "12 jogadas" no Mural da família).
   * OPCIONAL: o Hub de antes não manda. ⚠️ O BFF lê estrito: o app com este core sobe antes do Hub
   * que preenche o campo.
   */
  playsCount: z.number().int().nonnegative().optional(),
})
export type FamilyShowcaseItem = z.infer<typeof FamilyShowcaseItemSchema>

export const FamilyShowcaseViewSchema = z
  .strictObject({
    items: z.array(FamilyShowcaseItemSchema).max(FAMILY_SHOWCASE_LIMIT),
    hasMore: z.boolean(),
    nextCursor: FamilyShowcaseCursorSchema.nullable(),
  })
  .refine((page) => page.hasMore === (page.nextCursor !== null), 'Continuação inconsistente.')
export type FamilyShowcaseView = z.infer<typeof FamilyShowcaseViewSchema>
