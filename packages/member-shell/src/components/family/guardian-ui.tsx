'use client'

import type { ProfileGuardianPermission } from '@sistemazero/core/family-identity'
import Link from 'next/link'
import { z } from 'zod'

/*
 * As peças da gestão de responsáveis que o Família (convidar, gerir) e o Kids (aceitar o convite,
 * até o 1.7 da proposta Família) usam juntos: os nomes das permissões, as frases de erro e a lista.
 * O botão de ação vem de cada app (`actionClassName`), na pele dele.
 */
export const PERMISSION_LABELS: Record<ProfileGuardianPermission, string> = {
  read_progress: 'Acompanhar a aprendizagem',
  communicate: 'Conversar sobre as atividades',
  organize_activities: 'Organizar atividades, cadastro e aparelhos',
  manage_consents: 'Gerenciar autorizações da criança',
}
const guardianDate = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
})
export function formatGuardianDate(value: string) {
  return guardianDate.format(new Date(value))
}
const ErrorCode = z.object({ code: z.string() })
export function guardianErrorCode(cause: unknown) {
  const value = ErrorCode.safeParse(cause)
  return value.success ? value.data.code : 'UNAVAILABLE'
}
export function guardianErrorMessage(code: string) {
  const messages: Record<string, string> = {
    UNAUTHORIZED: 'Entre novamente na área dos responsáveis para continuar.',
    PARENT_REAUTH_REQUIRED:
      'Esta alteração precisa de uma autenticação recente. Entre novamente para confirmar.',
    SESSION_CHANGED: 'A sessão mudou em outra aba. Reabra esta página antes de continuar.',
    FORBIDDEN:
      'Este acesso ou convite não está disponível para sua conta. Confira se entrou com o email convidado.',
    GUARDIAN_AGREEMENT_REQUIRED:
      'Peça a retirada na gestão dos responsáveis. A outra pessoa precisa confirmar na própria conta.',
    FAMILY_STATE_CONFLICT:
      'Este vínculo precisa de regularização. Para sair da gestão, outro responsável com acesso válido precisa permanecer.',
    PROFILE_NOT_FOUND: 'Este vínculo não está disponível para esta conta.',
    GUARDIAN_VERSION_CONFLICT:
      'As informações mudaram. Confira o estado atual antes de tentar de novo.',
    GUARDIAN_SCOPE_REVIEW_REQUIRED:
      'Esta ampliação exige nova confirmação do vínculo pelo atendimento protegido. Nenhuma permissão foi alterada.',
    VALIDATION_ERROR: 'Confira as informações e as permissões selecionadas.',
    EMAIL_ALREADY_IN_USE: 'Já existe uma conta com este email. Entre com ela para continuar.',
    ACCOUNT_CREATED: 'Sua conta foi criada. Entre com ela para continuar o convite.',
    STORAGE_UNAVAILABLE:
      'O navegador não conseguiu acessar o convite guardado nesta aba. Permita o armazenamento da sessão e abra o link novamente.',
    INVITATION_STORAGE_CLEAR:
      'Não conseguimos limpar o convite desta aba. Feche a aba ao terminar.',
    TOO_MANY_REQUESTS: 'Aguarde um pouco antes de tentar novamente.',
    PROFILE_REQUEST_COORDINATION_UNAVAILABLE:
      'Este navegador não oferece a proteção necessária para enviar o cadastro em várias abas. Use um navegador atualizado ou peça ajuda à equipe.',
  }
  return (
    messages[code] ??
    'Não conseguimos concluir agora. Tente novamente; se a resposta se perdeu, confira o estado atual antes de repetir a alteração.'
  )
}
export function GuardianFeedback({
  code,
  loginHref,
  actionClassName,
}: {
  code: string | null
  loginHref: string
  /** A classe do botão secundário do app. */
  actionClassName: string
}) {
  if (!code) return null
  return (
    <div
      role="alert"
      className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4 text-sm"
    >
      <p>{guardianErrorMessage(code)}</p>
      {[
        'UNAUTHORIZED',
        'PARENT_REAUTH_REQUIRED',
        'FORBIDDEN',
        'EMAIL_ALREADY_IN_USE',
        'ACCOUNT_CREATED',
      ].includes(code) ? (
        <Link className={`${actionClassName} mt-3 inline-flex`} href={loginHref}>
          Entrar como responsável
        </Link>
      ) : null}
      {code === 'SESSION_CHANGED' ? (
        <button
          type="button"
          className={`${actionClassName} mt-3`}
          onClick={() => window.location.reload()}
        >
          Reabrir esta página
        </button>
      ) : null}
    </div>
  )
}
export function PermissionList({
  permissions,
}: {
  permissions: readonly ProfileGuardianPermission[]
}) {
  return (
    <ul className="flex flex-wrap gap-2">
      {permissions.map((permission) => (
        <li
          key={permission}
          className="rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground"
        >
          {PERMISSION_LABELS[permission]}
        </li>
      ))}
    </ul>
  )
}
