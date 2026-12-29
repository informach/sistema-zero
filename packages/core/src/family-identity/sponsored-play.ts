import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import {
  isSponsoredGuestNicknameParts,
  parseSponsoredGuestNickname,
  SPONSORED_GUEST_ANIMAL_IDS,
  SPONSORED_GUEST_COLOR_IDS,
  SPONSORED_GUEST_NUMBER_MAX,
  SPONSORED_GUEST_NUMBER_MIN,
} from './sponsored-play-nickname'

export * from './sponsored-play-nickname'

/**
 * Convidados gratuitos do Multiplayer (Etapa 5.4, MP-15), purpose `sponsored-play` do Auth.
 *
 * - O RESPONSÁVEL (conta adulta, na própria sessão regular) cria até três perfis de convidado.
 *   O convidado tem só o apelido montado (`./sponsored-play-nickname`): nada de nome real, data
 *   de nascimento, escola ou foto.
 * - O responsável gera um CÓDIGO DE ENTRADA por convidado: 32 bytes em base64url, guardado só o
 *   hash, vale 24 h e é de uso único; gerar outro cancela o anterior que ainda não foi usado.
 * - Quem tem o código troca por uma SESSÃO DE CONVIDADO (rota pública do Auth, com limite de
 *   tentativas na borda). A sessão vale no máximo até o fim do código e a borda a confere no Auth
 *   a cada pedido. O token alcança só o próprio perfil, o convite e a sala do Multiplayer.
 * - Apagar o convidado revoga os códigos e as sessões dele na hora e manda o Multiplayer
 *   reconferir os lugares (aviso `profile-revocation`, motivo `profile_archived`).
 *
 * O convidado NUNCA hospeda sala e não tem licença: ocupa vaga da sala, não de aprendizagem.
 */
export const SPONSORED_PLAY_PURPOSE = 'sponsored-play' as const
/** Perfis de convidado vivos por responsável (o banco guarda pela vaga 1 a 3). */
export const SPONSORED_GUESTS_MAX = 3
/** Prazo do código de entrada (e teto da sessão que sai dele). */
export const SPONSORED_GUEST_CODE_TTL_MS = 24 * 60 * 60_000

export const SponsoredGuestNicknamePartsSchema = z
  .strictObject({
    animal: z.enum(SPONSORED_GUEST_ANIMAL_IDS),
    color: z.enum(SPONSORED_GUEST_COLOR_IDS),
    number: z.number().int().min(SPONSORED_GUEST_NUMBER_MIN).max(SPONSORED_GUEST_NUMBER_MAX),
  })
  .refine(isSponsoredGuestNicknameParts, 'Apelido fora da forma.')

/** Um apelido já montado, na forma exata ("Raposa Roxa 14"). */
export const SponsoredGuestNicknameSchema = z
  .string()
  .max(40)
  .refine((value) => parseSponsoredGuestNickname(value) !== null, 'Apelido fora da forma.')

/** Criar um convidado: só as partes do apelido. O responsável vem da sessão, nunca do corpo. */
export const CreateSponsoredGuestSchema = z.strictObject({
  nickname: SponsoredGuestNicknamePartsSchema,
})
export type CreateSponsoredGuest = z.infer<typeof CreateSponsoredGuestSchema>

const Instant = z.iso.datetime({ offset: true })

export const SponsoredGuestViewSchema = z.strictObject({
  id: IdentityUuidSchema,
  nickname: SponsoredGuestNicknameSchema,
  createdAt: Instant,
  /** O código que ainda vale (só o prazo; o código em si só aparece ao ser gerado). */
  code: z.strictObject({ expiresAt: Instant }).nullable(),
})
export type SponsoredGuestView = z.infer<typeof SponsoredGuestViewSchema>

export const SponsoredGuestListSchema = z.strictObject({
  guests: z.array(SponsoredGuestViewSchema).max(SPONSORED_GUESTS_MAX),
})
export type SponsoredGuestList = z.infer<typeof SponsoredGuestListSchema>

export const SponsoredGuestDeletedSchema = z.strictObject({ deleted: z.literal(true) })

export const SponsoredGuestCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)

/** O código aparece só nesta resposta, uma vez; o Auth guarda só o hash. */
export const SponsoredGuestCodeIssuedSchema = z.strictObject({
  guestId: IdentityUuidSchema,
  code: SponsoredGuestCodeSchema,
  expiresAt: Instant,
})
export type SponsoredGuestCodeIssued = z.infer<typeof SponsoredGuestCodeIssuedSchema>

/** A troca pública do código pela sessão de convidado. */
export const SponsoredGuestExchangeSchema = z.strictObject({ code: SponsoredGuestCodeSchema })

export const SponsoredGuestSessionSchema = z.strictObject({
  accessToken: z.string().min(1).max(8_192),
  expiresAt: Instant,
  guest: z.strictObject({ id: IdentityUuidSchema, nickname: SponsoredGuestNicknameSchema }),
})
export type SponsoredGuestSession = z.infer<typeof SponsoredGuestSessionSchema>

/** O próprio perfil, visto pelo convidado (o único dado dele que existe). */
export const SponsoredGuestSelfSchema = z.strictObject({
  guest: z.strictObject({ id: IdentityUuidSchema, nickname: SponsoredGuestNicknameSchema }),
  sessionExpiresAt: Instant,
})
export type SponsoredGuestSelf = z.infer<typeof SponsoredGuestSelfSchema>

/**
 * Prova S2S (Members → Auth) de que a sessão de convidado guardada num lugar da sala ainda vale:
 * a sessão não venceu nem foi revogada, o convidado existe, é deste responsável e a conta dele
 * está ativa. Não é licença nem permissão.
 */
export const GuestSessionProofRequestSchema = z.strictObject({
  accountId: IdentityUuidSchema,
  guestId: IdentityUuidSchema,
  sessionId: IdentityUuidSchema,
})
export type GuestSessionProofRequest = z.infer<typeof GuestSessionProofRequestSchema>
export const GuestSessionProofSchema = z.strictObject({
  request: GuestSessionProofRequestSchema,
  valid: z.boolean(),
  checkedAt: Instant,
})
export type GuestSessionProof = z.infer<typeof GuestSessionProofSchema>

/** Rotas do Auth. As do responsável e a do próprio convidado passam pela borda. */
export const SPONSORED_GUESTS_PATH = '/auth/family/guests'
export const GUEST_SESSION_EXCHANGE_PATH = '/auth/guest/session'
export const GUEST_SESSION_VALIDATE_PATH = '/auth/guest/session/validate'
export const GUEST_SELF_PATH = '/auth/guest/me'
/** Rota privada (sem rota na borda), com o token interno do Auth. */
export const GUEST_SESSION_PROOF_PATH = '/auth/internal/multiplayer/guest-session'
