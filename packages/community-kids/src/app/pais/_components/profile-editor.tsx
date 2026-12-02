'use client'

import type { ParentProfileDetails } from '@sistemazero/core/family-identity'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { ProfileForm, type ProfileFormValues } from '@/components/kids/profile-management'
import { trackOnboardingEvent } from '@/lib/onboarding-telemetry'
import { profileAgeMessage } from '@/lib/profile-age'
import { StudyRequestError, studyErrorMessage, studyRequest } from '@/lib/study-access-client'
import type { ProfileView } from '@/lib/types'
import { childHref } from '../parent-routes'
import {
  CANONICAL_CONFLICTS,
  canonicalChanges,
  readCanonicalDetails,
  saveCanonicalDetails,
} from './canonical-profile-details'
import { ParentShell } from './parent-shell'
import { archiveProfile, RemoveProfileDialog, showProfileActionError } from './remove-profile'

/** O recado para a página da criança viaja no endereço (lido e apagado por ela, `child-client`). */
function comAviso(href: string, aviso: 'fala-entrar' | 'fala-nao-gravou'): string {
  return `${href}${href.includes('?') ? '&' : '?'}aviso=${aviso}`
}

/**
 * Adicionar e editar o perfil de uma criança, numa página da área dos pais (era uma tela que
 * tomava o lugar da área inteira, sem endereço). Salvar uma criança nova leva direto ao acesso
 * nos aparelhos dela, que é o passo seguinte.
 */
export function ProfileEditor({
  parentName,
  profile,
  showGuideHint = false,
  voiceAvailable = false,
  embedded = false,
}: {
  parentName?: string
  /** Ausente = criança nova. */
  profile?: ProfileView
  /** Primeiro perfil da família: o Zappy explica os campos. */
  showGuideHint?: boolean
  /** A fala está ligada no servidor: o formulário oferece "Falar em vez de escrever". */
  voiceAvailable?: boolean
  /**
   * Dentro da aba Perfil da página do filho (redesenho de 14/11/2026): sem moldura nem link de
   * volta, porque a página já tem os dois.
   */
  embedded?: boolean
}) {
  const creationRequestId = useRef<string | null>(null)
  // Mesmo pedido canônico (versões + mudanças) repete o mesmo requestId: retry após rede perdida.
  const canonicalRequest = useRef<{ key: string; id: string } | null>(null)
  const [busy, setBusy] = useState(false)
  // Edição: a leitura canônica decide o editor. `undefined` = conferindo; `null` = perfil antigo.
  const [canonical, setCanonical] = useState<ParentProfileDetails | null | undefined>(
    profile ? undefined : null,
  )
  const [canonicalError, setCanonicalError] = useState<string | null>(null)
  const [reading, setReading] = useState(0)
  const profileId = profile?.id

  useEffect(() => {
    // `reading` sobe para reler (tentar de novo, versão vencida).
    if (!profileId || reading < 0) return
    const controller = new AbortController()
    setCanonical(undefined)
    setCanonicalError(null)
    readCanonicalDetails(profileId, controller.signal).then(
      (details) => {
        if (!controller.signal.aborted) setCanonical(details)
      },
      (error) => {
        // Erro de leitura não autoriza o editor antigo; somente prova positiva do Auth.
        if (!controller.signal.aborted) setCanonicalError(studyErrorMessage(error))
      },
    )
    return () => controller.abort()
  }, [profileId, reading])
  const [removing, setRemoving] = useState(false)
  const back = profile ? childHref(profile.id) : '/pais/familia'

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (error) {
      // O login recente que arquivar, o nascimento, o perfil público e a fala pedem tem atalho.
      showProfileActionError(error)
      setBusy(false)
    }
  }

  function saveCanonical(details: ParentProfileDetails, values: ProfileFormValues) {
    void run(async () => {
      const changes = canonicalChanges(details, values)
      if (!changes) {
        window.location.assign(childHref(details.profileId, 'perfil'))
        return
      }
      const key = JSON.stringify([
        details.detailsVersion,
        details.guardianAuthorizationVersion,
        changes,
      ])
      if (canonicalRequest.current?.key !== key)
        canonicalRequest.current = { key, id: crypto.randomUUID() }
      try {
        await saveCanonicalDetails(details.profileId, {
          requestId: canonicalRequest.current.id,
          expectedDetailsVersion: details.detailsVersion,
          expectedGuardianVersion: details.guardianAuthorizationVersion,
          changes,
        })
      } catch (error) {
        if (error instanceof StudyRequestError && CANONICAL_CONFLICTS.has(error.code)) {
          // Versão vencida: mostra o motivo e relê; o formulário volta com o cadastro atual.
          toast.error(error.message)
          setBusy(false)
          setReading((value) => value + 1)
          return
        }
        if (error instanceof StudyRequestError && error.code === 'PROFILE_AGE_RESTRICTED')
          throw new StudyRequestError(error.code, profileAgeMessage(true))
        throw error
      }
      window.location.assign(childHref(details.profileId, 'perfil'))
    })
  }

  function save(values: ProfileFormValues, existing?: ProfileView) {
    if (existing && canonical) return saveCanonical(canonical, values)
    void run(async () => {
      try {
        const salvar = (corpo: ProfileFormValues) => {
          if (existing)
            return studyRequest<{ profile: ProfileView }>(
              `/api/profiles/${existing.id}`,
              corpo,
              'PATCH',
            )
          // Repetir o envio, inclusive após falha de rede, continua o mesmo cadastro.
          if (!creationRequestId.current) creationRequestId.current = crypto.randomUUID()
          return studyRequest<{ profile: ProfileView }>(
            '/api/profiles',
            { ...corpo, requestId: creationRequestId.current },
            'POST',
          )
        }
        let result: { profile: ProfileView }
        try {
          result = await salvar(values)
        } catch (error) {
          // ⚠️ Ligar a fala pede login recente, e na CRIAÇÃO a recusa levava o formulário inteiro
          // junto (o responsável entrava de novo e voltava a uma página vazia). Cria sem a fala e
          // a página da criança explica como ligar depois de entrar de novo.
          if (
            existing ||
            values.voiceInputEnabled !== true ||
            !(error instanceof StudyRequestError) ||
            error.code !== 'PARENT_REAUTH_REQUIRED'
          )
            throw error
          const criado = await salvar({ ...values, voiceInputEnabled: false })
          if (
            criado.profile.publicNickname !== values.publicNickname ||
            criado.profile.identityConfirmed !== true
          ) {
            toast.error(
              'O cadastro foi salvo, mas não consegui confirmar o nome e o apelido. Confira os dados na aba Perfil antes de emitir certificados.',
            )
            setBusy(false)
            return
          }
          trackOnboardingEvent({ audience: 'parent', action: 'profile_created', step: 'profile' })
          window.location.assign(comAviso(childHref(criado.profile.id, 'aparelhos'), 'fala-entrar'))
          return
        }
        if (!existing)
          trackOnboardingEvent({ audience: 'parent', action: 'profile_created', step: 'profile' })
        // Um servidor antigo responde 200 sem gravar a fala: confere o que voltou antes de seguir.
        // Na criação o perfil JÁ existe, então segue para a página dela (salvar de novo aqui
        // criaria outro perfil) e o aviso vai junto pelo endereço (um toast antes de navegar
        // sumia com a página); na edição o formulário fica aberto para tentar de novo.
        if (
          result.profile.publicNickname !== values.publicNickname ||
          result.profile.identityConfirmed !== true
        ) {
          toast.error(
            'O cadastro foi salvo, mas não consegui confirmar o nome e o apelido. Confira os dados na aba Perfil antes de emitir certificados.',
          )
          setBusy(false)
          return
        }
        const falaNaoGravou =
          values.voiceInputEnabled !== undefined &&
          (result.profile.voiceInputEnabled === true) !== values.voiceInputEnabled
        if (falaNaoGravou && existing) {
          toast.error(
            'Não consegui guardar a escolha da fala agora. Confira na aba Perfil daqui a pouco.',
          )
          setBusy(false)
          return
        }
        // Criança nova: o passo seguinte é o acesso nos aparelhos. Edição: fica no perfil.
        const destino = childHref(result.profile.id, existing ? 'perfil' : 'aparelhos')
        window.location.assign(falaNaoGravou ? comAviso(destino, 'fala-nao-gravou') : destino)
      } catch (error) {
        if (error instanceof StudyRequestError && error.code === 'PROFILE_AGE_RESTRICTED')
          throw new StudyRequestError(error.code, profileAgeMessage(Boolean(existing)))
        throw error
      }
    })
  }

  function remove() {
    if (!profile || canonical !== null) return
    void run(async () => {
      await archiveProfile(profile.id)
      window.location.assign('/pais/familia')
    })
  }

  const editing = profile
    ? {
        mode: 'edit' as const,
        profile: canonical
          ? {
              ...profile,
              fullName: canonical.fullName,
              publicNickname: canonical.publicNickname,
              birthDate: canonical.birthDate,
            }
          : profile,
      }
    : { mode: 'create' as const }
  const form =
    canonicalError !== null ? (
      <section className="kids-carta mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-6 py-8">
        <p role="alert" className="text-sm">
          {canonicalError}
        </p>
        <button
          type="button"
          className="sz-btn-gradient min-h-11 rounded-full px-5"
          onClick={() => setReading((value) => value + 1)}
        >
          Tentar de novo
        </button>
      </section>
    ) : canonical === undefined ? (
      <p role="status" className="mx-auto text-muted-foreground text-sm">
        Abrindo o cadastro…
      </p>
    ) : (
      <>
        <ProfileForm
          key={canonical ? `canonical-${canonical.detailsVersion}` : 'legacy'}
          editing={editing}
          canonical={Boolean(canonical)}
          busy={busy}
          showGuideHint={showGuideHint}
          voiceAvailable={voiceAvailable}
          onCancel={() => window.location.assign(back)}
          onSave={save}
          onArchive={() => setRemoving(true)}
        />
        <RemoveProfileDialog
          name={profile?.name}
          open={removing && canonical === null}
          busy={busy}
          onCancel={() => setRemoving(false)}
          onConfirm={remove}
        />
      </>
    )
  if (embedded) return form
  return (
    <ParentShell active="familia" activeChildId={profile?.id} parentName={parentName}>
      <Link
        href={back}
        className="-mb-4 inline-flex min-h-11 items-center gap-2 self-start font-bold text-muted-foreground text-sm hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {profile ? profile.name : 'Família'}
      </Link>
      {form}
    </ParentShell>
  )
}
