'use client'

import {
  ADULT_LEARNER_DELEGABLE_PERMISSIONS,
  type AdultLearnerDelegablePermission,
  type AdultLearnerPreferences,
} from '@sistemazero/core/family-continuity'
import { useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, LiveMessage } from '@/components/community/auth/auth-fields'
import { useContinuityPreferences } from './use-continuity-preferences'

const LABELS: Record<AdultLearnerDelegablePermission, string> = {
  read_progress: 'Acompanhar minha aprendizagem',
  communicate: 'Conversar sobre as atividades',
  organize_activities: 'Organizar atividades e aparelhos de estudo',
}
type Guardian = AdultLearnerPreferences['guardians'][number]

export function ContinuityPreferences({
  userId,
  profileId,
  initial = null,
}: {
  userId: string
  profileId: string
  initial?: AdultLearnerPreferences | null
}) {
  const own =
    initial?.ownership.userId === userId && initial.ownership.profileId === profileId
      ? initial
      : null
  return (
    <PreferencesForProfile
      key={`${userId}:${profileId}:${own?.checkedAt ?? ''}`}
      userId={userId}
      profileId={profileId}
      initial={own}
    />
  )
}
function PreferencesForProfile({
  userId,
  profileId,
  initial,
}: {
  userId: string
  profileId: string
  initial: AdultLearnerPreferences | null
}) {
  const flow = useContinuityPreferences(userId, profileId, initial)
  if (flow.changed)
    return <p role="alert">A conta mudou em outra aba. Reabra esta página na sua própria conta.</p>
  return (
    <section className="space-y-5" aria-busy={flow.busy}>
      <h2 className="font-bold text-xl">Acompanhamento que você escolheu</h2>
      <p className="text-muted-foreground">
        Você decide o que compartilhar e pode retirar as permissões. Sua titularidade e suas
        escolhas de privacidade continuam com você.
      </p>
      <LiveMessage message={flow.notice} />
      {flow.error ? <AuthAlert tone="error">{flow.error.message}</AuthAlert> : null}
      {flow.error?.reauthenticate ? (
        <ConfirmIdentityForm
          next="/minha-familia/continuidade"
          onConfirmed={() => {
            void flow.load()
          }}
        />
      ) : null}
      <button
        type="button"
        className="sz-btn-outline"
        disabled={flow.busy}
        onClick={() => void flow.load()}
      >
        Conferir estado atual
      </button>
      {!flow.view ? (
        <p role="status">
          {flow.busy
            ? 'Conferindo seu acompanhamento…'
            : 'Não foi possível conferir seus vínculos agora.'}
        </p>
      ) : (
        <>
          {flow.view.stage === 'independent' ? (
            <p>
              Ao completar 25 anos, o acompanhamento familiar se encerra. Seu perfil e seu histórico
              permanecem com você.
            </p>
          ) : flow.view.stage === 'review_required' ? (
            <p>
              Seu cadastro precisa de conferência antes de autorizar novo acompanhamento. Você
              continua podendo retirar uma permissão anterior.
            </p>
          ) : null}
          {flow.guardians.length === 0 ? (
            <p>Nenhum responsável disponível para acompanhamento neste perfil.</p>
          ) : (
            flow.guardians.map((row) => (
              <GuardianChoice
                key={`${row.userId}:${row.version}:${row.canDelegate}:${row.permissions.join(',')}`}
                row={row}
                disabled={flow.busy || flow.needsReload}
                onSave={(permissions) => {
                  void flow.save(row, permissions)
                }}
              />
            ))
          )}
          {flow.cursor ? (
            <button
              type="button"
              className="sz-btn-outline"
              disabled={flow.busy || flow.needsReload}
              onClick={() => void flow.load(true)}
            >
              Ver mais responsáveis
            </button>
          ) : null}
        </>
      )}
    </section>
  )
}
function GuardianChoice({
  row,
  disabled,
  onSave,
}: {
  row: Guardian
  disabled: boolean
  onSave(permissions: AdultLearnerDelegablePermission[]): void
}) {
  const [selected, setSelected] = useState(row.permissions)
  const different = ADULT_LEARNER_DELEGABLE_PERMISSIONS.some(
    (permission) => selected.includes(permission) !== row.permissions.includes(permission),
  )
  function toggle(permission: AdultLearnerDelegablePermission) {
    setSelected((current) =>
      ADULT_LEARNER_DELEGABLE_PERMISSIONS.filter((value) =>
        value === permission ? !current.includes(value) : current.includes(value),
      ),
    )
  }
  return (
    <form
      className="sz-card space-y-4 p-5"
      onSubmit={(event) => {
        event.preventDefault()
        onSave(selected)
      }}
    >
      <fieldset disabled={disabled || !row.canDelegate} className="space-y-3">
        <legend className="font-bold">{row.label}</legend>
        {ADULT_LEARNER_DELEGABLE_PERMISSIONS.map((permission) => (
          <label key={permission} className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 size-5"
              checked={selected.includes(permission)}
              onChange={() => toggle(permission)}
            />
            <span>{LABELS[permission]}</span>
          </label>
        ))}
      </fieldset>
      {row.permissions.length === 0 ? (
        <p className="text-muted-foreground text-sm">Sem acompanhamento ativo.</p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        {row.canDelegate ? (
          <button type="submit" className="sz-btn" disabled={disabled || !different}>
            Salvar acompanhamento
          </button>
        ) : null}
        {row.canWithdraw ? (
          <button
            type="button"
            className="sz-btn-outline"
            disabled={disabled}
            onClick={() => onSave([])}
          >
            Retirar acompanhamento
          </button>
        ) : null}
      </div>
    </form>
  )
}
