'use client'

import type { GuardedProfileSummary, ParentProfileDetails } from '@sistemazero/core/family-identity'
import {
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@sistemazero/member-shell/lib/study-request'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import {
  ProfileForm,
  type ProfileFormValues,
} from '@/components/familia/parents/profile-management'
import { profileAgeMessage } from '@/lib/profile-age'
import type { ProfileView } from '@/lib/types'
import { childHref } from '../parent-routes'
import {
  CANONICAL_CONFLICTS,
  canonicalChanges,
  readCanonicalDetails,
  saveCanonicalDetails,
} from './canonical-profile-details'
import { ParentAgeRegularization } from './parent-age-regularization'
import { ParentShell } from './parent-shell'
import { archiveProfile, RemoveProfileDialog, showProfileActionError } from './remove-profile'

/** O recado para a página da criança viaja no endereço (lido e apagado por ela, `crianca-pagina`). */
function comAviso(href: string, aviso: 'fala-entrar' | 'fala-nao-gravou'): string {
  return `${href}${href.includes('?') ? '&' : '?'}aviso=${aviso}`
}

/**
 * Adicionar e editar o perfil de uma criança, numa página da área dos pais (era uma tela que
 * tomava o lugar da área inteira, sem endereço). Salvar uma criança nova leva direto ao acesso
 * nos aparelhos dela, que é o passo seguinte.
 */
type ProfileEditorProps = (
  | { profile?: ProfileView; guardedProfile?: never }
  | { guardedProfile: GuardedProfileSummary; profile?: never }
) & {
  parentName?: string
  /** Primeiro perfil da família: o Zappy explica os campos. */
  showGuideHint?: boolean
  /** A fala está ligada no servidor: o formulário oferece "Falar em vez de escrever". */
  voiceAvailable?: boolean
  /**
   * Dentro da aba Perfil da página do filho (redesenho de 14/11/2026): sem moldura nem link de
   * volta, porque a página já tem os dois.
   */
  embedded?: boolean
}

export function ProfileEditor(props: ProfileEditorProps) {
  const target = props.guardedProfile
    ? `guarded:${props.guardedProfile.profileId}`
    : props.profile
      ? `legacy:${props.profile.id}`
      : 'create'
  return <ProfileEditorForTarget key={target} {...props} />
}

function ProfileEditorForTarget({
  parentName,
  profile,
  guardedProfile,
  showGuideHint = false,
  voiceAvailable = false,
  embedded = false,
}: ProfileEditorProps) {
  const current = useRef(false)
  useLayoutEffect(() => {
    current.current = true
    const invalidate = () => {
      current.current = false
    }
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') invalidate()
    }
    window.addEventListener('sz:session-changed', invalidate)
    window.addEventListener('storage', storage)
    return () => {
      invalidate()
      window.removeEventListener('sz:session-changed', invalidate)
      window.removeEventListener('storage', storage)
    }
  }, [])
  function navigate(href: string) {
    if (current.current) window.location.assign(href)
  }
  const creationRequestId = useRef<string | null>(null)
  // Mesmo pedido canônico (versões + mudanças) repete o mesmo requestId: retry após rede perdida.
  const canonicalRequest = useRef<{ key: string; id: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const confirmar = useConfirmarQueEVoce()
  // Edição: a leitura canônica decide o editor. `undefined` = conferindo; `null` = perfil antigo.
  const [canonical, setCanonical] = useState<ParentProfileDetails | null | undefined>(
    profile || guardedProfile ? undefined : null,
  )
  const [canonicalError, setCanonicalError] = useState<string | null>(null)
  const [reading, setReading] = useState(0)
  const profileId = guardedProfile?.profileId ?? profile?.id
  const profileLabel = guardedProfile?.label ?? profile?.name
  const canEditDetails =
    !guardedProfile || guardedProfile.guardian.permissions.includes('organize_activities')

  useEffect(() => {
    // `reading` sobe para reler (tentar de novo, versão vencida).
    if (!profileId || !canEditDetails || reading < 0) return
    const controller = new AbortController()
    setCanonical(undefined)
    setCanonicalError(null)
    readCanonicalDetails(profileId, controller.signal).then(
      (details) => {
        if (controller.signal.aborted || !current.current) return
        if (guardedProfile && details === null) {
          setCanonicalError(
            'O vínculo deste perfil mudou. Volte à Família e abra o cadastro novamente.',
          )
          return
        }
        setCanonical(details)
      },
      (error) => {
        // Erro de leitura não autoriza o editor antigo; somente prova positiva do Auth.
        if (!controller.signal.aborted && current.current)
          setCanonicalError(studyErrorMessage(error))
      },
    )
    return () => controller.abort()
  }, [profileId, reading, canEditDetails, guardedProfile])
  const [removing, setRemoving] = useState(false)
  const back = profileId ? childHref(profileId) : '/minha-familia/criancas'

  async function run(action: () => Promise<void>) {
    if (!current.current) return
    setBusy(true)
    try {
      await action()
    } catch (error) {
      if (!current.current) return
      // O login recente que arquivar, o nascimento, o perfil público e a fala pedem tem atalho:
      // o "Confirme que é você" por cima da tela; confirmado, a pessoa salva de novo.
      showProfileActionError(error, () =>
        confirmar.pedir({ tipo: 'mudar-perfil', crianca: profileLabel ?? null }),
      )
      setBusy(false)
    }
  }

  function saveCanonical(details: ParentProfileDetails, values: ProfileFormValues) {
    void run(async () => {
      const changes = canonicalChanges(details, values)
      if (!changes) {
        navigate(childHref(details.profileId, 'perfil'))
        return
      }
      const key = JSON.stringify([
        details.profileId,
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
        if (!current.current) return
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
      navigate(childHref(details.profileId, 'perfil'))
    })
  }

  function save(values: ProfileFormValues, existing?: ProfileView) {
    if (canonical) return saveCanonical(canonical, values)
    if (guardedProfile || !canEditDetails) return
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
          if (!current.current) return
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
          if (!current.current) return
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
          navigate(comAviso(childHref(criado.profile.id, 'limites'), 'fala-entrar'))
          return
        }
        if (!current.current) return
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
        const destino = childHref(result.profile.id, existing ? 'perfil' : 'limites')
        navigate(falaNaoGravou ? comAviso(destino, 'fala-nao-gravou') : destino)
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
      navigate('/minha-familia/criancas')
    })
  }

  const editing = canonical
    ? { mode: 'canonical' as const, details: canonical, label: profileLabel ?? canonical.fullName }
    : profile
      ? {
          mode: 'edit' as const,
          profile,
        }
      : { mode: 'create' as const }
  const form = !canEditDetails ? (
    <p className="sz-card p-6 text-muted-foreground text-sm">
      A edição do cadastro exige autorização para organizar as atividades e o cadastro desta
      criança.
    </p>
  ) : canonicalError !== null ? (
    <section className="sz-card mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-6 py-8">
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
      {canonical && <ParentAgeRegularization profileId={canonical.profileId} />}
      <ProfileForm
        key={canonical ? `canonical-${canonical.detailsVersion}` : 'legacy'}
        editing={editing}
        canonical={Boolean(canonical)}
        busy={busy}
        showGuideHint={showGuideHint}
        voiceAvailable={voiceAvailable}
        embedded={embedded}
        onCancel={() => navigate(back)}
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
  if (embedded)
    return (
      <>
        {form}
        {confirmar.dialogo}
      </>
    )
  return (
    <ParentShell active="familia" activeChildId={profileId} parentName={parentName}>
      <Link
        href={back}
        className="-mb-4 inline-flex min-h-11 items-center gap-2 self-start font-bold text-muted-foreground text-sm hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> {profileLabel ?? 'Família'}
      </Link>
      {form}
      {confirmar.dialogo}
    </ParentShell>
  )
}
