import type { FamilyRecurringRiderView } from '@sistemazero/core/commerce/family-order'
import { formatCents } from '@sistemazero/member-shell/lib/format'

const dayPt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
})

function day(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : dayPt.format(date)
}

/** O que a linha de uma criança extra diz e se ela ainda pode sair da mensalidade. */
export type FamilyExtraLine = Readonly<{
  status: string
  note: string
  canLeave: boolean
  tone: 'ok' | 'aviso' | 'neutro'
}>

/** Encerrada e sem período pago pela frente: não aparece mais na Conta. */
export function visibleExtras(
  riders: readonly FamilyRecurringRiderView[],
  now: Date,
): FamilyRecurringRiderView[] {
  return riders.filter(
    (rider) =>
      rider.state !== 'ended' ||
      (rider.coveredUntil !== null && Date.parse(rider.coveredUntil) > now.getTime()),
  )
}

export function familyExtraLine(rider: FamilyRecurringRiderView): FamilyExtraLine {
  const price = `${formatCents(rider.monthlyCents)} por mês`
  const until = day(rider.coveredUntil)
  const paid = until ? `O acesso continua até ${until}.` : 'O período já pago continua.'
  if (rider.state === 'joining' && rider.leaveRequestedAt)
    return {
      status: 'Retirada solicitada',
      note: `Estamos confirmando a retirada da mensalidade. ${paid}`,
      canLeave: false,
      tone: 'aviso',
    }
  switch (rider.state) {
    case 'joining':
      return {
        status: 'Entrando na mensalidade',
        note: `Estamos confirmando a inclusão na mensalidade por ${price}.`,
        canLeave: true,
        tone: 'aviso',
      }
    case 'active':
      return {
        status: 'Na mensalidade',
        note: `Renova com a assinatura por ${price}.`,
        canLeave: true,
        tone: 'ok',
      }
    case 'leaving':
      return {
        status: 'Saindo da mensalidade',
        note: `Estamos confirmando a retirada da mensalidade. ${paid}`,
        canLeave: false,
        tone: 'aviso',
      }
    case 'ended':
      return {
        status: 'Fora da mensalidade',
        note: `Não renova mais. ${paid}`,
        canLeave: false,
        tone: 'neutro',
      }
    case 'review':
      return {
        status: 'Em conferência',
        note: 'A equipe está conferindo a mensalidade antes de qualquer mudança.',
        canLeave: false,
        tone: 'aviso',
      }
  }
}

/** O que dizer antes de retirar: sem renovação, com o período já pago mantido. */
export function leaveConfirmation(rider: FamilyRecurringRiderView): string {
  const until = day(rider.coveredUntil)
  return until
    ? `Vamos solicitar a retirada da renovação e confirmar a mudança na cobrança. O acesso continua até ${until}, o fim do período já pago.`
    : 'Vamos solicitar a retirada da renovação e confirmar a mudança na cobrança. O período já pago continua.'
}

/** Frase da recusa ao retirar, pelo código do BFF. */
export function leaveErrorMessage(code: string | null, message: string | null): string {
  if (
    code === 'PARENT_REAUTH_REQUIRED' ||
    code === 'FAMILY_ORDER_CONFLICT' ||
    code === 'RIDER_NOT_FOUND'
  )
    return message ?? 'Não foi possível retirar agora.'
  if (code === 'SESSION_CHANGED') return 'A sessão mudou em outra aba. Abra esta página de novo.'
  return 'Não foi possível retirar agora. Tente de novo em alguns minutos.'
}
