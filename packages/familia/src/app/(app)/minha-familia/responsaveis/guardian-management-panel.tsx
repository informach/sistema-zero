'use client'

import type {
  GuardedProfileSummary,
  ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import { GuardianGovernanceReceiptSchema } from '@sistemazero/core/family-identity/guardian-governance'
import {
  GuardianInvitationIssuedSchema,
  type GuardianManagementView,
  GuardianManagementViewSchema,
  IssueGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { guardianInvitationLink } from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { Button } from '@sistemazero/ui/button'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { Input } from '@sistemazero/ui/input'
import { Check, Clock, Copy, Link2, RefreshCw, ShieldCheck, UserRoundMinus } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { apiGet, apiSend } from '@/lib/api'
import {
  ParentSection,
  PRIMARY_ACTION,
  SECONDARY_ACTION,
  StatusChip,
} from '../_components/parent-ui'
import { GuardianGovernancePanel } from './guardian-governance-panel'
import { GuardianReviewRequest } from './guardian-review-request'
import {
  formatGuardianDate,
  GuardianFeedback,
  guardianErrorCode,
  PERMISSION_LABELS,
  PermissionList,
} from './guardian-ui'

type Invitation = GuardianManagementView['invitations'][number]
type Guardian = GuardianManagementView['guardians'][number]
type Confirmation =
  | { kind: 'guardian'; row: Guardian; requestId: string }
  | { kind: 'invitation'; row: Invitation; requestId: string }
type Issue = ReturnType<typeof IssueGuardianInvitationSchema.parse>
function defaultPermissions(profile: GuardedProfileSummary): ProfileGuardianPermission[] {
  return [...profile.guardian.permissions]
}

/** A prova nominal e as permissões gerem esta criança; pertença e cobrança são independentes. */
export function GuardianManagementPanel({
  profile,
  userId,
  onDeparted,
  onReviewRequested,
}: {
  profile: GuardedProfileSummary
  userId: string
  onDeparted?: () => void
  onReviewRequested?: (caseId: string) => void
}) {
  // A entrada do convite (com o cadastro de quem ainda não tem conta) mora no próprio Família
  // (`/convite/responsavel`, #32): o link leva a este app.
  const [invitationOrigin, setInvitationOrigin] = useState<string | null>(null)
  useEffect(() => setInvitationOrigin(window.location.origin), [])
  const [directory, setDirectory] = useState<GuardianManagementView | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState<string | null>(null),
    [working, setWorking] = useState(false),
    [notice, setNotice] = useState<string | null>(null),
    [email, setEmail] = useState(''),
    [permissions, setPermissions] = useState<ProfileGuardianPermission[]>(() =>
      defaultPermissions(profile),
    ),
    [replacement, setReplacement] = useState<Invitation | null>(null),
    [pending, setPending] = useState<Issue | null>(null),
    [delivery, setDelivery] = useState<string | null>(null),
    [copied, setCopied] = useState(false),
    [governanceVersion, setGovernanceVersion] = useState(0),
    [confirmation, setConfirmation] = useState<Confirmation | null>(null),
    [editing, setEditing] = useState<{
      userId: string
      permissions: ProfileGuardianPermission[]
      requestId: string
    } | null>(null),
    mounted = useRef(true),
    formId = useId(),
    canManage = profile.guardian.permissions.includes('manage_consents'),
    loginHref = `/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/responsaveis?perfil=${profile.profileId}`)}`
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const read = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true)
      setError(null)
      setDirectory(null)
      try {
        const value = GuardianManagementViewSchema.parse(
          await apiGet<unknown>(`/api/familia/children/${profile.profileId}/guardians`, undefined, {
            signal,
          }),
        )
        if (value.profileId !== profile.profileId) throw new Error('Unexpected profile')
        if (mounted.current && !signal?.aborted) setDirectory(value)
      } catch (cause) {
        if (mounted.current && !signal?.aborted) setError(guardianErrorCode(cause))
      } finally {
        if (mounted.current && !signal?.aborted) setLoading(false)
      }
    },
    [profile.profileId],
  )
  useEffect(() => {
    if (!canManage) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    void read(controller.signal)
    return () => controller.abort()
  }, [canManage, read])

  async function loadMore(kind: 'guardians' | 'invitations') {
    if (!directory || working) return
    const cursor =
      kind === 'guardians' ? directory.guardiansNextCursor : directory.invitationsNextCursor
    if (!cursor) return
    setWorking(true)
    setError(null)
    try {
      const query = new URLSearchParams({
          [kind === 'guardians' ? 'guardiansAfter' : 'invitationsAfter']: cursor,
        }),
        next = GuardianManagementViewSchema.parse(
          await apiGet<unknown>(`/api/familia/children/${profile.profileId}/guardians?${query}`),
        )
      if (next.profileId !== profile.profileId) throw new Error('Unexpected profile')
      if (mounted.current)
        setDirectory((previous) =>
          previous
            ? {
                ...previous,
                ...(kind === 'guardians'
                  ? {
                      guardians: [...previous.guardians, ...next.guardians],
                      guardiansNextCursor: next.guardiansNextCursor,
                    }
                  : {
                      invitations: [...previous.invitations, ...next.invitations],
                      invitationsNextCursor: next.invitationsNextCursor,
                    }),
              }
            : null,
        )
    } catch (cause) {
      if (mounted.current) {
        setDirectory(null)
        setError(guardianErrorCode(cause))
      }
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  function updateEmail(value: string) {
    setEmail(value)
    setPending(null)
  }
  function togglePermission(permission: ProfileGuardianPermission, checked: boolean) {
    setPermissions((previous) =>
      checked ? [...previous, permission] : previous.filter((value) => value !== permission),
    )
    setPending(null)
  }
  async function issue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (working || !directory || !invitationOrigin) return
    const parsed = IssueGuardianInvitationSchema.safeParse(
      pending ?? {
        profileId: profile.profileId,
        recipientEmail: email,
        permissions,
        requestId: crypto.randomUUID(),
        replaces: replacement
          ? { invitationId: replacement.id, expectedVersion: replacement.version }
          : null,
      },
    )
    if (!parsed.success) {
      setError('VALIDATION_ERROR')
      return
    }
    const command = parsed.data
    setPending(command)
    setWorking(true)
    setError(null)
    setNotice(null)
    setDelivery(null)
    try {
      const result = GuardianInvitationIssuedSchema.parse(
        await apiSend<unknown>('/api/familia/guardian-invitations', 'POST', command),
      )
      if (!mounted.current) return
      if (result.delivery) {
        setDelivery(guardianInvitationLink(invitationOrigin, result.delivery.token))
        setCopied(false)
      } else
        setNotice(
          'O convite já foi criado. O link só aparece na primeira entrega. Se não o copiou, gere um novo link na lista de convites.',
        )
      setPending(null)
      setReplacement(null)
      setEmail('')
      setPermissions(defaultPermissions(profile))
      await read()
    } catch (cause) {
      if (mounted.current) setError(guardianErrorCode(cause))
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  async function confirm() {
    if (!confirmation || working) return
    const command = confirmation
    setWorking(true)
    setError(null)
    try {
      let successNotice: string
      if (command.kind === 'guardian') {
        const receipt = GuardianGovernanceReceiptSchema.parse(
          await apiSend<unknown>(
            `/api/familia/children/${profile.profileId}/guardian-removals`,
            'POST',
            {
              targetUserId: command.row.userId,
              expectedGuardianVersion: command.row.authorizationVersion,
              requestId: command.requestId,
            },
          ),
        )
        successNotice =
          receipt.state === 'pending'
            ? 'Pedido enviado. O acompanhamento continua ativo até a outra pessoa confirmar na própria conta.'
            : 'Este pedido já foi concluído. Confira o estado atual dos responsáveis.'
        if (mounted.current) setGovernanceVersion((value) => value + 1)
      } else {
        await apiSend(`/api/familia/guardian-invitations/${command.row.id}/withdraw`, 'POST', {
          expectedVersion: command.row.version,
          requestId: command.requestId,
        })
        successNotice = 'O convite foi retirado. O link anterior não permite aceitar o acesso.'
      }
      if (!mounted.current) return
      setConfirmation(null)
      setDelivery(null)
      setNotice(successNotice)
      await read()
    } catch (cause) {
      if (!mounted.current) return
      const code = guardianErrorCode(cause)
      if (code === 'GUARDIAN_VERSION_CONFLICT') {
        setConfirmation(null)
        await read()
      }
      setError(code)
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  /** F11 (Realizador, 12/12/2026): muda o que a pessoa pode fazer sem encerrar o vínculo. */
  async function savePermissions(row: Guardian) {
    if (!editing || working || editing.permissions.length === 0) return
    setWorking(true)
    setError(null)
    try {
      const receipt = GuardianGovernanceReceiptSchema.parse(
        await apiSend(
          `/api/familia/children/${profile.profileId}/guardian-permission-changes`,
          'POST',
          {
            guardianUserId: row.userId,
            permissions: editing.permissions,
            expectedVersion: row.authorizationVersion,
            requestId: editing.requestId,
          },
        ),
      )
      if (
        receipt.profileId !== profile.profileId ||
        receipt.targetUserId !== row.userId ||
        receipt.kind !== 'permissions'
      )
        throw new Error('Pedido incompatível.')
      if (!mounted.current) return
      setEditing(null)
      setNotice(
        receipt.state === 'pending'
          ? `${row.label} precisa concordar com a mudança na própria conta. As permissões continuam iguais enquanto isso.`
          : 'O pedido já foi concluído. Confira as permissões atuais.',
      )
      setGovernanceVersion((value) => value + 1)
      await read()
    } catch (cause) {
      if (!mounted.current) return
      const code = guardianErrorCode(cause)
      if (code === 'GUARDIAN_VERSION_CONFLICT') {
        setEditing(null)
        await read()
      }
      setError(code)
    } finally {
      if (mounted.current) setWorking(false)
    }
  }
  async function copy() {
    if (!delivery) return
    try {
      await navigator.clipboard.writeText(delivery)
      setCopied(true)
    } catch {
      setNotice('Selecione o link abaixo e use a opção Copiar do seu aparelho.')
    }
  }
  if (!canManage)
    return (
      <div className="space-y-7">
        <GuardianGovernancePanel
          key={governanceVersion}
          profile={profile}
          userId={userId}
          guardians={[]}
          onDeparted={onDeparted}
        />
        <div className="sz-card space-y-4 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-6 text-primary" aria-hidden="true" />
            <h2 className="sz-display text-xl">Seu acesso a {profile.label}</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Estas são as permissões que você recebeu para acompanhar esta criança.
          </p>
          <PermissionList permissions={profile.guardian.permissions} />
          <p className="text-sm text-muted-foreground">
            Seu vínculo não inclui a permissão de gerenciar as autorizações da criança. Você pode
            decidir sobre sua própria saída nos pedidos disponíveis. A administração financeira é
            separada.
          </p>
        </div>
      </div>
    )
  return (
    <div className="space-y-7" aria-busy={working || loading}>
      <GuardianReviewRequest
        profile={profile}
        userId={userId}
        guardians={directory?.guardians ?? []}
        onCreated={(receipt) => onReviewRequested?.(receipt.caseId)}
      />
      <GuardianGovernancePanel
        key={governanceVersion}
        profile={profile}
        userId={userId}
        guardians={directory?.guardians ?? []}
        onDeparted={onDeparted}
      />
      <GuardianFeedback code={error} loginHref={loginHref} />
      {notice ? (
        <p role="status" className="rounded-2xl bg-(--aviso-tint) p-4 text-sm">
          {notice}
        </p>
      ) : null}
      {delivery ? (
        <div className="sz-card space-y-3 border-primary/30 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Link2 className="size-5 text-primary" aria-hidden="true" />
            <h2 className="sz-display text-xl">Seu convite está pronto</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            Copie e envie para a pessoa convidada. Ela precisa entrar ou criar a conta com o email
            indicado. Este link só é exibido nesta entrega.
          </p>
          <label className="block text-sm font-semibold" htmlFor={`${formId}-link`}>
            Link privado do convite
          </label>
          <div className="flex flex-wrap gap-3">
            <Input
              id={`${formId}-link`}
              value={delivery}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
              className="min-w-0 flex-1"
              data-sentry-mask
            />
            <Button type="button" className={SECONDARY_ACTION} onClick={() => void copy()}>
              <Copy className="size-4" aria-hidden="true" />
              {copied ? 'Copiado' : 'Copiar link'}
            </Button>
          </div>
        </div>
      ) : null}
      <ParentSection
        title={`Quem acompanha ${profile.label}`}
        action={
          <Button
            type="button"
            className={SECONDARY_ACTION}
            disabled={working || loading}
            onClick={() => void read()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Atualizar
          </Button>
        }
      >
        {loading ? (
          <p role="status" className="sz-card p-6 text-muted-foreground">
            Conferindo os responsáveis…
          </p>
        ) : !directory ? (
          <div className="sz-card space-y-3 p-6">
            <p>Não foi possível conferir os vínculos atuais.</p>
            <Button type="button" className={SECONDARY_ACTION} onClick={() => void read()}>
              Tentar novamente
            </Button>
          </div>
        ) : (
          <>
            <ul className="space-y-3">
              {directory.guardians.map((guardian) => (
                <li
                  key={guardian.userId}
                  className="sz-card flex flex-wrap items-start justify-between gap-4 p-5"
                >
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">
                        {guardian.label}
                        {guardian.userId === userId ? ' (você)' : ''}
                      </h3>
                      <StatusChip
                        tone={guardian.current ? 'ok' : 'neutral'}
                        icon={guardian.current ? Check : Clock}
                      >
                        {guardian.current
                          ? 'Acesso atual'
                          : guardian.state === 'revoked'
                            ? 'Vínculo encerrado'
                            : 'Sem acesso atual'}
                      </StatusChip>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Responsável com vínculo confirmado
                    </p>
                    {editing?.userId === guardian.userId ? (
                      <fieldset className="mt-2 space-y-2" disabled={working}>
                        <legend className="mb-2 text-sm font-semibold">
                          O que {guardian.label} pode fazer
                        </legend>
                        {profile.guardian.permissions.map((permission) => (
                          <label
                            key={permission}
                            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm"
                          >
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-primary"
                              checked={editing.permissions.includes(permission)}
                              onChange={(event) =>
                                setEditing({
                                  ...editing,
                                  permissions: event.target.checked
                                    ? [...editing.permissions, permission]
                                    : editing.permissions.filter((item) => item !== permission),
                                })
                              }
                            />
                            {PERMISSION_LABELS[permission]}
                          </label>
                        ))}
                        {guardian.permissions.some(
                          (permission) => !editing.permissions.includes(permission),
                        ) ? (
                          <p className="text-sm text-muted-foreground">
                            A mudança só será aplicada depois da concordância dessa pessoa na
                            própria conta.
                          </p>
                        ) : null}
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            className={PRIMARY_ACTION}
                            disabled={working || editing.permissions.length === 0}
                            onClick={() => void savePermissions(guardian)}
                          >
                            Propor mudança
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            disabled={working}
                            onClick={() => setEditing(null)}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </fieldset>
                    ) : (
                      <PermissionList permissions={guardian.permissions} />
                    )}
                  </div>
                  {guardian.userId !== userId &&
                  guardian.current &&
                  editing?.userId !== guardian.userId ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={working}
                      onClick={() =>
                        setEditing({
                          userId: guardian.userId,
                          permissions: guardian.permissions.filter((permission) =>
                            profile.guardian.permissions.includes(permission),
                          ),
                          requestId: crypto.randomUUID(),
                        })
                      }
                    >
                      Mudar o que pode fazer
                    </Button>
                  ) : null}
                  {guardian.userId !== userId && guardian.current ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={working}
                      onClick={() =>
                        setConfirmation({
                          kind: 'guardian',
                          row: guardian,
                          requestId: crypto.randomUUID(),
                        })
                      }
                    >
                      <UserRoundMinus className="mr-2 size-4" aria-hidden="true" />
                      Pedir retirada
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
            {directory.guardiansNextCursor ? (
              <Button
                type="button"
                className={SECONDARY_ACTION}
                disabled={working}
                onClick={() => void loadMore('guardians')}
              >
                Ver mais responsáveis
              </Button>
            ) : null}
          </>
        )}
      </ParentSection>
      <ParentSection title={replacement ? 'Gerar um novo link' : 'Convidar um responsável'}>
        <form className="sz-card space-y-5 p-5 sm:p-6" onSubmit={(event) => void issue(event)}>
          <fieldset disabled={working || !directory || !invitationOrigin} className="space-y-5">
            {invitationOrigin ? null : (
              <p role="status" className="rounded-xl bg-(--aviso-tint) p-3 text-sm">
                Não conseguimos preparar o link do convite agora. Tente de novo mais tarde.
              </p>
            )}
            {replacement ? (
              <p className="rounded-xl bg-(--aviso-tint) p-3 text-sm">
                O novo convite substitui o link anterior de {replacement.recipientEmail}. As
                permissões serão as selecionadas abaixo.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                Escolha quem pode acompanhar esta criança e o que essa pessoa poderá fazer.
              </p>
            )}
            <div className="space-y-2">
              <label className="text-sm font-semibold" htmlFor={`${formId}-email`}>
                Email da pessoa convidada
              </label>
              <Input
                id={`${formId}-email`}
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => updateEmail(event.target.value)}
              />
            </div>
            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-semibold">Permissões para esta criança</legend>
              {profile.guardian.permissions.map((permission) => (
                <label
                  key={permission}
                  className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    className="size-4 shrink-0 accent-primary"
                    checked={permissions.includes(permission)}
                    onChange={(event) => togglePermission(permission, event.target.checked)}
                  />
                  {PERMISSION_LABELS[permission]}
                </label>
              ))}
            </fieldset>
            <p className="text-sm text-muted-foreground">
              O convite não transfere a gestão financeira, não compra um plano e não cria outro
              perfil para a criança.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" className={PRIMARY_ACTION} disabled={permissions.length === 0}>
                {working
                  ? 'Preparando…'
                  : replacement
                    ? 'Gerar novo link'
                    : pending
                      ? 'Tentar a mesma solicitação'
                      : 'Criar convite'}
              </Button>
              {replacement ? (
                <Button
                  type="button"
                  className={SECONDARY_ACTION}
                  onClick={() => {
                    setReplacement(null)
                    setPending(null)
                    setEmail('')
                    setPermissions(defaultPermissions(profile))
                  }}
                >
                  Cancelar substituição
                </Button>
              ) : null}
            </div>
          </fieldset>
        </form>
      </ParentSection>
      {directory ? (
        <ParentSection title="Convites desta criança">
          <ul className="space-y-3">
            {directory.invitations.length === 0 ? (
              <li className="sz-card p-5 text-sm text-muted-foreground">
                Nenhum convite criado para esta criança.
              </li>
            ) : (
              directory.invitations.map((invitation) => (
                <li key={invitation.id} className="sz-card space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="min-w-0 break-all font-semibold">{invitation.recipientEmail}</p>
                    <StatusChip
                      tone={invitation.state === 'pending' ? 'attention' : 'neutral'}
                      icon={invitation.state === 'accepted' ? Check : Clock}
                    >
                      {
                        {
                          pending: 'Aguardando aceite',
                          accepted: 'Aceito',
                          withdrawn: 'Retirado',
                          expired: 'Expirado',
                        }[invitation.state]
                      }
                    </StatusChip>
                  </div>
                  <PermissionList permissions={invitation.permissions} />
                  <p className="text-xs text-muted-foreground">
                    Validade do convite: {formatGuardianDate(invitation.expiresAt)}
                  </p>
                  {invitation.state === 'pending' || invitation.state === 'expired' ? (
                    <div className="flex flex-wrap gap-3">
                      <Button
                        type="button"
                        className={SECONDARY_ACTION}
                        disabled={working}
                        onClick={() => {
                          setReplacement(invitation)
                          setEmail(invitation.recipientEmail)
                          setPermissions(
                            invitation.permissions.filter((permission) =>
                              profile.guardian.permissions.includes(permission),
                            ),
                          )
                          setPending(null)
                          setDelivery(null)
                          document.getElementById(`${formId}-email`)?.focus()
                        }}
                      >
                        Gerar novo link
                      </Button>
                      {invitation.state === 'pending' ? (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={working}
                          onClick={() =>
                            setConfirmation({
                              kind: 'invitation',
                              row: invitation,
                              requestId: crypto.randomUUID(),
                            })
                          }
                        >
                          Retirar convite
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))
            )}
          </ul>
          {directory.invitationsNextCursor ? (
            <Button
              type="button"
              className={SECONDARY_ACTION}
              disabled={working}
              onClick={() => void loadMore('invitations')}
            >
              Ver mais convites
            </Button>
          ) : null}
        </ParentSection>
      ) : null}
      <ConfirmDialog
        open={confirmation !== null}
        onClose={() => {
          if (!working) setConfirmation(null)
        }}
        title={
          confirmation?.kind === 'guardian'
            ? 'Pedir retirada deste responsável?'
            : 'Retirar este convite?'
        }
        message={
          confirmation?.kind === 'guardian'
            ? `Você pedirá a retirada de ${confirmation.row.label} do acompanhamento de ${profile.label}. A outra pessoa precisa confirmar na própria conta. Até lá, o vínculo continua ativo.`
            : 'Este link deixará de permitir o aceite. Os responsáveis já ativos não serão alterados.'
        }
        confirmText={confirmation?.kind === 'guardian' ? 'Enviar pedido' : 'Retirar convite'}
        confirmVariant={confirmation?.kind === 'guardian' ? 'default' : 'destructive'}
        onConfirm={confirm}
      >
        <GuardianFeedback code={error} loginHref={loginHref} />
      </ConfirmDialog>
    </div>
  )
}
