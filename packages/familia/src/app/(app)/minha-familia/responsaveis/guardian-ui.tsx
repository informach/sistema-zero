'use client'

import { GuardianFeedback as SharedGuardianFeedback } from '@sistemazero/member-shell/components/family/guardian-ui'
import { ConfirmarLink } from '@/components/familia/confirmar/confirmar-dialogo'
import { SECONDARY_ACTION } from '../_components/parent-actions'

export {
  guardianErrorCode,
  guardianErrorMessage,
  PERMISSION_LABELS,
  PermissionList,
} from '@sistemazero/member-shell/components/family/guardian-ui'

/**
 * O aviso de erro da gestão de responsáveis com o botão na pele deste app. Mesa da família, lote 7:
 * com `onConfirmar`, o login recente (`PARENT_REAUTH_REQUIRED`) oferece "Confirmar que é você", que
 * abre o diálogo no lugar (`useConfirmarQueEVoce` de quem chama); o `loginHref` fica como reserva
 * sem JavaScript. Os outros códigos seguem o aviso compartilhado com o Kids.
 */
export function GuardianFeedback(props: {
  code: string | null
  loginHref: string
  onConfirmar?: () => void
}) {
  const { code, loginHref, onConfirmar } = props
  if (code === 'PARENT_REAUTH_REQUIRED' && onConfirmar)
    return (
      <div
        role="alert"
        className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm"
      >
        <p>Por segurança, confirme que é você para continuar.</p>
        <ConfirmarLink
          href={loginHref}
          onAbrir={onConfirmar}
          className={`${SECONDARY_ACTION} mt-3 inline-flex`}
        />
      </div>
    )
  return (
    <SharedGuardianFeedback code={code} loginHref={loginHref} actionClassName={SECONDARY_ACTION} />
  )
}
