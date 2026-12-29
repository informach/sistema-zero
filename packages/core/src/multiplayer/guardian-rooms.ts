import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { HostingRightsSchema } from './hosting-rights'
import { MULTIPLAYER_ENGINE_LANGUAGES } from './types'

/**
 * A visão do responsável sobre as salas de jogo de uma criança (MP-47, proposta "Multiplayer: a
 * sala da criança, o convidado, o responsável e o Admin", pranchas Família-Salas e
 * Família-Encerrar). Só um responsável vigente da criança, na própria sessão regular, lê e age.
 *
 * - `hosting`: as salas abertas com os jogos da criança (até `GUARDIAN_ROOMS_HOSTING_LIMIT`, o
 *   mesmo teto dos lugares de autor do serviço), com o projeto (o nome do jogo quem resolve é a
 *   Família, pela lista de jogos da criança), a hora de abertura e quantas pessoas estão na sala.
 * - `playing`: as salas de outras pessoas em que a criança está jogando agora, com o rótulo de
 *   quem abriu (o apelido público; da mesma família, também o perfil, para a tela dizer o nome) e
 *   como ela entrou. Nunca o nome real de quem é de outra família, nem quem mais está na sala.
 *
 * - `rights`: o direito dela de abrir salas, como o Members resolve (`./hosting-rights`).
 *
 * Encerrar fecha a sala da criança para todo mundo; tirar a criança tira só ela (e a bloqueia
 * naquela sala). Responsável de outra criança recebe o mesmo que nada existir.
 */

/** Salas que a criança abre ao mesmo tempo (os lugares de autor do serviço de salas). */
export const GUARDIAN_ROOMS_HOSTING_LIMIT = 3

const EngineIdSchema = z.enum(
  Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as [
    keyof typeof MULTIPLAYER_ENGINE_LANGUAGES,
    ...(keyof typeof MULTIPLAYER_ENGINE_LANGUAGES)[],
  ],
)
const InstantSchema = z.iso.datetime({ offset: true })
/** O id do projeto salvo, como o serviço de salas guarda (`rooms.project_id`). */
const ProjectIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)

export const GuardianHostedRoomSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  generation: z.number().int().min(1).max(4294967295),
  /** O projeto salvo do jogo; `null` na sala de uma publicação. */
  projectId: ProjectIdSchema.nullable(),
  /** O nome do jogo quando a sala abriu (a tela prefere o nome de agora, da lista de jogos). */
  title: z.string().min(1).max(60).nullable(),
  engineId: EngineIdSchema,
  openedAt: InstantSchema,
  /** Quem ocupa um lugar agora (de 0 a 4), a criança incluída. */
  players: z.number().int().min(0).max(4),
})
export type GuardianHostedRoom = z.infer<typeof GuardianHostedRoomSchema>

/** Como a criança entrou na sala de outra pessoa. */
export const GUARDIAN_ROOM_ENTRY = [
  /** Um responsável dela aprovou o pedido (`byYou`: foi quem está lendo). */
  'guardian',
  /** Pelo vínculo de amigo de jogo, sem aprovação a cada pedido. */
  'trusted_link',
  /** Sala de alguém da mesma família. */
  'same_family',
  /** Sem pedido gravado (a equipe, pelo código da sala). */
  'other',
] as const

export const GuardianPlayingRoomSchema = z.strictObject({
  roomId: IdentityUuidSchema,
  generation: z.number().int().min(1).max(4294967295),
  host: z.strictObject({
    /** O apelido público de quem abriu; `null` quando não tem (a tela usa um rótulo neutro). */
    label: z.string().min(1).max(60).nullable(),
    /** Da mesma família: o perfil de quem abriu, para a tela dizer o nome. Senão, `null`. */
    sameFamilyProfileId: IdentityUuidSchema.nullable(),
  }),
  joinedAt: InstantSchema,
  entry: z.strictObject({
    via: z.enum(GUARDIAN_ROOM_ENTRY),
    byYou: z.boolean(),
  }),
})
export type GuardianPlayingRoom = z.infer<typeof GuardianPlayingRoomSchema>

export const GuardianRoomsSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  hosting: z.strictObject({
    limit: z.literal(GUARDIAN_ROOMS_HOSTING_LIMIT),
    rooms: z.array(GuardianHostedRoomSchema).max(GUARDIAN_ROOMS_HOSTING_LIMIT),
  }),
  playing: z.array(GuardianPlayingRoomSchema).max(16),
  /**
   * MP-47 (28/12/2026): o direito da criança de abrir salas, resolvido pelo Members (a regra da
   * MP-11): o prazo, a origem e, depois do fim, as carências para salvar e abrir os jogos. `null`:
   * o Members não respondeu agora (a tela não mostra prazo nenhum). Ausente: um serviço de salas
   * anterior a este campo, durante a mesma onda de publicação.
   */
  rights: HostingRightsSchema.nullable().optional(),
})
export type GuardianRooms = z.infer<typeof GuardianRoomsSchema>

export const GuardianRoomClosedSchema = z.strictObject({ closed: z.literal(true) })
export const GuardianChildRemovedSchema = z.strictObject({ removed: z.literal(true) })
