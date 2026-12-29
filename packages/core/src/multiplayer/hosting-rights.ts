import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import { isInviterFirstName } from '../referrals/inviter-name'

export { INVITER_FIRST_NAME_MAX, isInviterFirstName } from '../referrals/inviter-name'

/**
 * MP-47 e MP-48 (28/12/2026): o direito de abrir salas de um autor, RESOLVIDO pelo Members, para
 * as telas de quem cuida (o cartão das salas da criança no Família e o Admin). Pergunta S2S do
 * Multiplayer ao Members (rota privada, sem gateway, o mesmo token da `hosting-decision`). A tela
 * nunca calcula prazo: só formata as datas que vêm daqui.
 *
 * A conta é a da regra da MP-11 (Passo 2): `T` é o fim da última fonte do ESCOPO do Estúdio
 * Completo deste sujeito (as mesmas fontes do jogo hospedado e da continuidade do projeto); depois
 * de `T`, salvar o projeto que já existia vale até `T + 30 dias` e abrir até `T + 90 dias`.
 *
 * - `covered`: o direito vale agora. `accessEnd` é o fim (`null` = sem prazo). `sources`, as
 *   fontes que valem agora.
 * - `ended`: o direito acabou em `endedAt` (o `T`); `saveUntil` e `openUntil` são as carências.
 *   `sources`, as fontes que terminaram em `T`.
 * - `none`: nenhuma fonte valeu até agora (sem `T`, nenhum prazo é inventado).
 *
 * As fontes dizem só o TIPO (nunca a compra, o valor nem quem pagou):
 * - `family-plan`: o plano da família (compra, a experiência gratuita do plano, compras antigas);
 * - `school`: a escola (contrato ou vínculo da instituição, a vaga da escola);
 * - `invite`: o presente de um convite (o link de convite que deu o acesso). Desde 29/12/2026 o
 *   direito pode trazer `inviterFirstName`, o primeiro nome de quem convidou (só para o
 *   responsável; a equipe recebe `StaffHostingRights`);
 * - `scholarship`: a bolsa do Sistema Zero;
 * - `team`: uma liberação manual da equipe.
 */
export const HOSTING_RIGHTS_PATH = '/members/internal/multiplayer/hosting-rights'

export const HOSTING_RIGHTS_SOURCES = [
  'family-plan',
  'school',
  'invite',
  'scholarship',
  'team',
] as const
export type HostingRightsSource = (typeof HOSTING_RIGHTS_SOURCES)[number]

/** Os dias das carências depois de `T` (a mesma conta do Members, `studio-work-continuity`). */
export const HOSTING_RIGHTS_SAVE_DAYS = 30
export const HOSTING_RIGHTS_OPEN_DAYS = 90

export const HostingRightsRequestSchema = z.strictObject({
  /** O autor: o perfil da criança (`kids`) ou a conta adulta (`adult`). */
  audience: z.enum(['kids', 'adult']),
  profileId: IdentityUuidSchema,
})
export type HostingRightsRequest = z.infer<typeof HostingRightsRequestSchema>

const InstantSchema = z.iso.datetime({ offset: true })
const SourcesSchema = z
  .array(z.enum(HOSTING_RIGHTS_SOURCES))
  .max(HOSTING_RIGHTS_SOURCES.length)
  .refine((list) => new Set(list).size === list.length, 'Fonte repetida.')

const CoveredShape = {
  state: z.literal('covered'),
  accessEnd: InstantSchema.nullable(),
  sources: SourcesSchema.min(1),
}
const EndedShape = {
  state: z.literal('ended'),
  endedAt: InstantSchema,
  saveUntil: InstantSchema,
  openUntil: InstantSchema,
  sources: SourcesSchema,
}

/**
 * MP-47 (29/12/2026): o primeiro nome de quem convidou, só quando uma das fontes é o convite e o
 * Members guardou o nome com a concessão do presente (as concessões antigas não têm). Só o
 * primeiro nome, na régua de `inviterFirstNameOf` (nunca sobrenome, e-mail ou id). Vai só para o
 * responsável da família convidada: a equipe recebe `StaffHostingRights`, sem ele.
 */
const InviterFirstNameSchema = z
  .string()
  .refine(isInviterFirstName, 'Primeiro nome de quem convidou fora da régua.')

export const HostingRightsSchema = z
  .discriminatedUnion('state', [
    z.strictObject({ ...CoveredShape, inviterFirstName: InviterFirstNameSchema.optional() }),
    z.strictObject({ ...EndedShape, inviterFirstName: InviterFirstNameSchema.optional() }),
    z.strictObject({ state: z.literal('none') }),
  ])
  .refine(
    (rights) =>
      rights.state === 'none' ||
      rights.inviterFirstName === undefined ||
      rights.sources.includes('invite'),
    'O nome de quem convidou vem só com a fonte do convite.',
  )
export type HostingRights = z.infer<typeof HostingRightsSchema>

/** O direito como a equipe o vê (Admin): o mesmo, sem o nome de quem convidou. */
export const StaffHostingRightsSchema = z.discriminatedUnion('state', [
  z.strictObject(CoveredShape),
  z.strictObject(EndedShape),
  z.strictObject({ state: z.literal('none') }),
])
export type StaffHostingRights = z.infer<typeof StaffHostingRightsSchema>

/** Tira o nome de quem convidou antes de o direito ir para a equipe. */
export function staffHostingRightsOf(rights: HostingRights): StaffHostingRights {
  if (rights.state === 'none') return { state: 'none' }
  const { inviterFirstName: _name, ...rest } = rights
  return rest
}

/** A resposta da rota: o pedido de volta (o Multiplayer confere que é a mesma pessoa) e o direito. */
export const HostingRightsResponseSchema = z.strictObject({
  audience: z.enum(['kids', 'adult']),
  profileId: IdentityUuidSchema,
  rights: HostingRightsSchema,
})
export type HostingRightsResponse = z.infer<typeof HostingRightsResponseSchema>
