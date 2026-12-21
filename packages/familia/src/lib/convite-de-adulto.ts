import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import {
  type GuardianInvitationIssued,
  GuardianInvitationIssuedSchema,
  type IssueGuardianInvitation,
  IssueGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'

/**
 * Adultos da casa (Mesa da família, lote 3, 16/12/2026): as regras do convite e da grade de
 * permissões, puras. A escrita continua pelas rotas de sempre (`POST
 * /api/familia/guardian-invitations`, `PATCH|DELETE /api/familia/children/:id/guardians/:userId`).
 */

/** As colunas da grade, nas palavras do dia a dia (prancha Responsaveis), na ordem do Auth. */
export const PERMISSOES_DA_GRADE: readonly {
  permissao: ProfileGuardianPermission
  rotulo: string
}[] = [
  { permissao: 'read_progress', rotulo: 'Ver o que aprende e cria' },
  { permissao: 'communicate', rotulo: 'Conversar sobre as atividades' },
  { permissao: 'organize_activities', rotulo: 'Organizar atividades e aparelhos' },
  { permissao: 'manage_consents', rotulo: 'Decidir autorizações' },
]

/**
 * O pedido do convite. Uma criança vai como `profileId` (o formato de sempre, que aceita trocar o
 * link de um convite com `replaces`); várias vão como `profileIds`, num link só para todas (o Core
 * já aceita, `IssueGuardianInvitationSchema`). `null` quando o pedido não passa no contrato.
 */
export function comandoDoConvite(input: {
  profileIds: readonly string[]
  recipientEmail: string
  permissions: readonly ProfileGuardianPermission[]
  requestId: string
  replaces: { invitationId: string; expectedVersion: number } | null
}): IssueGuardianInvitation | null {
  const [only, ...rest] = input.profileIds
  const criancas = rest.length ? { profileIds: [...input.profileIds] } : { profileId: only }
  const parsed = IssueGuardianInvitationSchema.safeParse({
    ...criancas,
    recipientEmail: input.recipientEmail,
    permissions: [...input.permissions],
    requestId: input.requestId,
    replaces: rest.length ? null : input.replaces,
  })
  return parsed.success ? parsed.data : null
}

/** Envia o convite pela rota de sempre e confere a resposta pelo contrato do Core. */
export async function emitirConvite(
  command: IssueGuardianInvitation,
  send: (url: string, method: 'POST', body: unknown) => Promise<unknown>,
): Promise<GuardianInvitationIssued> {
  return GuardianInvitationIssuedSchema.parse(
    await send('/api/familia/guardian-invitations', 'POST', command),
  )
}

/**
 * As permissões que dá para oferecer no convite: só as que quem convida tem em TODAS as crianças
 * escolhidas (o Auth confere cada uma contra quem convida).
 */
export function permissoesEmComum(
  minhas: readonly (readonly ProfileGuardianPermission[])[],
): ProfileGuardianPermission[] {
  if (!minhas.length) return []
  return PERMISSOES_DA_GRADE.map((item) => item.permissao).filter((permissao) =>
    minhas.every((lista) => lista.includes(permissao)),
  )
}

/** "10 de dezembro" (com o ano só fora do corrente), no fuso de São Paulo. */
export function diaPorExtenso(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const ano = (value: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
      value,
    )
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'long',
    ...(ano(date) === ano(now) ? {} : { year: 'numeric' }),
  }).format(date)
}
