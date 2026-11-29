'use client'

import {
  type EnrollmentMuralView,
  type InstitutionEnrollmentView,
  institutionPhrase,
  muralConsentTexts,
} from '@sistemazero/core/institutions'
import { type ApiError, apiSend } from '@sistemazero/member-shell/lib/api'
import {
  enrollmentMuralOf,
  type InstitutionEnrollmentWithMural,
} from '@sistemazero/member-shell/lib/institution-enrollment'
import { ConfirmDialog } from '@sistemazero/ui/confirm-dialog'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { InstitutionSeal } from '@/components/kids/institution-seal'
import { cn } from '@/lib/cn'
import {
  codeEnrollmentHref,
  endFollowUpTexts,
  enrollmentErrorMessage,
  formatEnrollmentDate,
  type LastCodePlanEnrollment,
  whatInstitutionSees,
} from '@/lib/codigo-inscricao'
import {
  EnrollmentCheckout,
  type EnrollmentCheckoutTarget,
} from '../../_components/enrollment-checkout'
import { PRIMARY_ACTION, SECONDARY_ACTION } from '../../_components/parent-actions'
import { childHref, PARENT_SUPPORT_HREF, parentCourseHref } from '../../parent-routes'

/** O curso para pais de entrada (`PARENT_ENTRY_COURSE` do core) com o que o catálogo disse. */
export interface ParentEntryCourse {
  slug: string
  title: string
  /** Quantas aulas o curso tem (sem o catálogo, `null`: a frase sai). */
  lessons: number | null
  /** A primeira aula (sem ela, o botão leva à página do curso). */
  firstLessonId: string | null
}

export interface InscricaoStatusProps {
  /** Lote 17: na inscrição confirmada da clínica, `mural` traz o mural e a autorização. */
  enrollment: InstitutionEnrollmentWithMural
  parentFirstName: string
  /** As crianças da conta, para a inscrição que espera a escolha de uma delas. */
  profiles: { id: string; label: string }[]
  course: ParentEntryCourse
  /** Quantas crianças o plano cobre (`content.maxProfiles` da oferta; sem ela, a frase sai). */
  maxProfiles: number | null
  /**
   * Lote 15 (regra adotada 31): esta é a última inscrição que dá o preço do código e a família tem
   * o plano pelo código. A janela de encerrar ganha a frase. Ausente = a frase não entra.
   */
  lastCodePlan?: LastCodePlanEnrollment | null
}

/**
 * A situação da inscrição pelo código (29/11/2026, Famílias e Escolas, lote 14; tela B4 e a seção
 * 7.6 do contrato): "pronto" com os três passos, esperando o pagamento, esperando a criança,
 * cancelada ou encerrada. Encerrar o acompanhamento não mexe no plano da família. Lote 17: na
 * inscrição confirmada da clínica, o bloco do mural com a autorização da família (seção 13.4).
 */
export function InscricaoStatusClient({
  enrollment: initial,
  parentFirstName,
  profiles,
  course,
  maxProfiles,
  lastCodePlan = null,
}: InscricaoStatusProps) {
  const router = useRouter()
  const [enrollment, setEnrollment] = useState<InstitutionEnrollmentWithMural>(initial)
  const [confirming, setConfirming] = useState(false)
  const [checkout, setCheckout] = useState<EnrollmentCheckoutTarget | null>(null)
  const [chosen, setChosen] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const child = enrollment.child.name
  const atInstitution = institutionPhrase(enrollment.institutionName, 'em')
  const fromInstitution = institutionPhrase(enrollment.institutionName, 'de')

  function failed(failure: unknown) {
    setError(
      enrollmentErrorMessage(failure as Partial<ApiError>, {
        childName: child,
        institutionName: enrollment.institutionName,
      }),
    )
  }

  async function end() {
    setError('')
    try {
      const result = await apiSend<{ enrollment: InstitutionEnrollmentView }>(
        `/api/codigo/inscricoes/${encodeURIComponent(enrollment.id)}/encerrar`,
        'POST',
        {},
      )
      setEnrollment(result.enrollment)
      setConfirming(false)
      router.refresh()
    } catch (failure) {
      setConfirming(false)
      failed(failure)
    }
  }

  async function chooseChild() {
    if (!chosen || busy) return
    setError('')
    setBusy(true)
    try {
      const result = await apiSend<{ enrollment: InstitutionEnrollmentView }>(
        `/api/codigo/inscricoes/${encodeURIComponent(enrollment.id)}/crianca`,
        'POST',
        { profileId: chosen },
      )
      setEnrollment(result.enrollment)
      router.refresh()
    } catch (failure) {
      failed(failure)
    } finally {
      setBusy(false)
    }
  }

  const errorBox = error ? (
    <p
      role="alert"
      className="m-0 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive text-sm"
    >
      {error}
    </p>
  ) : null

  if (enrollment.status === 'cancelada')
    return (
      <Frame enrollment={enrollment}>
        <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
          Esta inscrição foi cancelada.
        </h1>
        <Link href={codeEnrollmentHref(enrollment.code)} className={PRIMARY_ACTION}>
          Fazer outra inscrição
        </Link>
      </Frame>
    )

  if (enrollment.status === 'encerrada')
    return (
      <Frame enrollment={enrollment}>
        <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
          {enrollment.endedAt
            ? `O acompanhamento ${fromInstitution} foi encerrado em ${formatEnrollmentDate(enrollment.endedAt)}.`
            : `O acompanhamento ${fromInstitution} foi encerrado.`}
        </h1>
      </Frame>
    )

  if (enrollment.status === 'aguardando_pagamento')
    return (
      <Frame enrollment={enrollment}>
        <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
          A inscrição de {child} espera o pagamento
        </h1>
        <p className="m-0 text-[1.0625rem] text-muted-foreground">
          Assim que o pagamento for confirmado, a inscrição fica pronta. No Pix, a confirmação chega
          em instantes depois de pagar.
        </p>
        {errorBox}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={PRIMARY_ACTION}
            onClick={() => setCheckout({ enrollmentId: enrollment.id, childName: child })}
          >
            Ver o pagamento
          </button>
          <button type="button" className={SECONDARY_ACTION} onClick={() => setConfirming(true)}>
            Cancelar a inscrição
          </button>
        </div>
        <ConfirmDialog
          open={confirming}
          onClose={() => setConfirming(false)}
          title="Cancelar a inscrição"
          message={`Cancelar a inscrição de ${child} ${atInstitution}? Se um Pix desta inscrição já foi pago, o plano da família continua valendo.`}
          confirmText="Cancelar a inscrição"
          cancelText="Voltar"
          onConfirm={end}
        />
        <EnrollmentCheckout target={checkout} onClose={() => setCheckout(null)} />
      </Frame>
    )

  if (enrollment.status === 'aguardando_crianca')
    return (
      <Frame enrollment={enrollment}>
        <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
          Falta escolher quem vai participar
        </h1>
        <p className="m-0 text-[1.0625rem] text-muted-foreground">
          O plano da família já está ativo, mas não conseguimos cadastrar {child}: a sua família já
          está no limite de perfis do plano. Escolha uma das crianças da conta para a inscrição.
        </p>
        {profiles.length === 0 ? (
          <p className="m-0">
            <Link href={PARENT_SUPPORT_HREF} className="font-bold underline">
              Fale com o Atendimento.
            </Link>
          </p>
        ) : (
          <>
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="sr-only">Quem vai participar</legend>
              {profiles.map((profile) => (
                <label
                  key={profile.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 font-bold',
                    chosen === profile.id
                      ? 'border-primary bg-primary/5'
                      : 'border-(--borda-carta)',
                  )}
                >
                  <input
                    type="radio"
                    name="inscricao-crianca"
                    className="size-4"
                    checked={chosen === profile.id}
                    onChange={() => setChosen(profile.id)}
                  />
                  {profile.label}
                </label>
              ))}
            </fieldset>
            {errorBox}
            <button
              type="button"
              className={PRIMARY_ACTION}
              disabled={!chosen || busy}
              onClick={chooseChild}
            >
              {busy ? <Spinner /> : null}
              Inscrever
            </button>
          </>
        )}
        <EndFollowUp
          enrollment={enrollment}
          lastCodePlan={lastCodePlan}
          open={confirming}
          onOpen={() => setConfirming(true)}
          onClose={() => setConfirming(false)}
          onConfirm={end}
        />
      </Frame>
    )

  // confirmada: a tela "pronto" (B4).
  const profileId = enrollment.child.profileId
  // O mural da clínica (lote 17): só a inscrição confirmada da clínica traz o bloco.
  const mural = enrollment.institutionKind === 'clinica' ? enrollmentMuralOf(enrollment) : null
  return (
    <Frame enrollment={enrollment}>
      <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
        Pronto, {parentFirstName}. A inscrição de {child} {atInstitution} está feita.
      </h1>
      <p className="m-0 text-[1.0625rem] text-muted-foreground">
        O que vem agora é com você, e leva poucos minutos.
      </p>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        <NextStep number={1} title="Libere o acesso em casa">
          <p className="m-0">
            Autorize o computador ou o tablet que {child} vai usar. Você escolhe por quantos dias o
            aparelho fica liberado.
          </p>
          {profileId ? (
            <Link href={childHref(profileId, 'aparelhos')} className={PRIMARY_ACTION}>
              Autorizar um aparelho
            </Link>
          ) : null}
        </NextStep>
        <NextStep number={2} title="Conheça a área dos pais">
          <p className="m-0">
            É ali que você vê o que {child} praticou na semana e o tempo de uso.
          </p>
          <Link href="/pais" className={SECONDARY_ACTION}>
            Abrir a área dos pais
          </Link>
        </NextStep>
        <NextStep number={3} title="Comece o seu curso">
          <p className="m-0">
            O curso para pais “{course.title}” já está liberado para você.
            {course.lessons ? ` São ${course.lessons} aulas curtas, no seu tempo.` : ''}
          </p>
          <Link
            href={parentCourseHref(course.slug, course.firstLessonId)}
            className={SECONDARY_ACTION}
          >
            {course.firstLessonId ? 'Ver a primeira aula' : 'Ver o curso'}
          </Link>
        </NextStep>
      </ol>
      <section className="kids-carta flex flex-col gap-2 p-5">
        <h2 className="m-0 font-extrabold text-base">Tem outro filho para inscrever?</h2>
        <p className="m-0 text-sm">
          Use o mesmo código, {enrollment.code}. Com o plano ativo, a inscrição não cobra nada a
          mais
          {maxProfiles ? `, e o plano cobre até ${maxProfiles} crianças` : ''}.
        </p>
        <Link href={codeEnrollmentHref(enrollment.code)} className="font-bold text-sm underline">
          Inscrever outra criança
        </Link>
      </section>
      <section className="kids-carta flex flex-col gap-2 p-5">
        <h2 className="m-0 font-extrabold text-base">O que {enrollment.institutionName} vê</h2>
        <p className="m-0 text-sm">{whatInstitutionSees(enrollment)}</p>
      </section>
      {mural ? (
        <MuralConsent
          enrollment={enrollment}
          mural={mural}
          onSaved={(saved) => {
            setEnrollment(saved)
            router.refresh()
          }}
        />
      ) : null}
      {errorBox}
      <EndFollowUp
        enrollment={enrollment}
        lastCodePlan={lastCodePlan}
        open={confirming}
        onOpen={() => setConfirming(true)}
        onClose={() => setConfirming(false)}
        onConfirm={end}
      />
    </Frame>
  )
}

/**
 * O mural da clínica na página da inscrição (lote 17, seção 13.4; a B10 inteira fica para o lote
 * 19): o estado do mural e a caixa da autorização. A autorização pode vir com o mural desligado e
 * vale quando ele ligar. Quem confere a inscrição (da conta, da clínica, confirmada) é o serviço.
 */
function MuralConsent({
  enrollment,
  mural,
  onSaved,
}: {
  enrollment: InstitutionEnrollmentView
  mural: EnrollmentMuralView
  onSaved: (enrollment: InstitutionEnrollmentWithMural) => void
}) {
  const texts = muralConsentTexts({
    childName: enrollment.child.name,
    institutionName: enrollment.institutionName,
    on: mural.on,
  })
  const [checked, setChecked] = useState(mural.consent)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const changed = checked !== mural.consent

  async function save() {
    if (!changed || busy) return
    const consent = checked
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await apiSend<{ enrollment: InstitutionEnrollmentWithMural }>(
        `/api/codigo/inscricoes/${encodeURIComponent(enrollment.id)}/mural`,
        'POST',
        { consent },
      )
      const saved = enrollmentMuralOf(result.enrollment)
      setChecked(saved ? saved.consent : consent)
      setNotice(consent ? texts.saved : texts.removed)
      onSaved(result.enrollment)
    } catch (failure) {
      const refused = failure as Partial<ApiError>
      setError(
        refused.code === 'MURAL_CONSENT_NOT_ALLOWED' && refused.message
          ? refused.message
          : refused.status === 429
            ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
            : 'Não foi possível salvar agora. Tente de novo em instantes.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="inscricao-mural" className="kids-carta flex flex-col gap-3 p-5">
      <h2 id="inscricao-mural" className="m-0 font-extrabold text-base">
        {texts.heading}
      </h2>
      <p className="m-0 text-sm">{texts.status}</p>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="mural-autorizacao"
          className="mt-0.5 size-4 shrink-0"
          checked={checked}
          disabled={busy}
          onChange={(event) => {
            setChecked(event.target.checked)
            setNotice('')
          }}
        />
        <span>{texts.label}</span>
      </label>
      {error ? (
        <p
          role="alert"
          className="m-0 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive text-sm"
        >
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="m-0 font-bold text-sm">
          {notice}
        </p>
      ) : null}
      <div>
        <button
          type="button"
          className={SECONDARY_ACTION}
          disabled={!changed || busy}
          onClick={save}
        >
          {busy ? <Spinner /> : null}
          Salvar
        </button>
      </div>
    </section>
  )
}

function Frame({
  enrollment,
  children,
}: {
  enrollment: InstitutionEnrollmentView
  children: ReactNode
}) {
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <InstitutionSeal name={enrollment.institutionName} />
      {children}
    </div>
  )
}

function NextStep({
  number,
  title,
  children,
}: {
  number: number
  title: string
  children: ReactNode
}) {
  return (
    <li className="kids-carta flex flex-col gap-2 p-5">
      <h2 className="m-0 flex items-center gap-2 font-extrabold text-base">
        <span
          aria-hidden="true"
          className="kids-marca flex size-7 items-center justify-center rounded-full text-sm"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </li>
  )
}

function EndFollowUp({
  enrollment,
  lastCodePlan,
  open,
  onOpen,
  onClose,
  onConfirm,
}: {
  enrollment: InstitutionEnrollmentView
  lastCodePlan: LastCodePlanEnrollment | null
  open: boolean
  onOpen: () => void
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const texts = endFollowUpTexts(enrollment, lastCodePlan)
  return (
    <>
      <div>
        <button type="button" className={SECONDARY_ACTION} onClick={onOpen}>
          Encerrar o acompanhamento
        </button>
      </div>
      <ConfirmDialog
        open={open}
        onClose={onClose}
        title={texts.title}
        message={texts.text}
        confirmText="Encerrar"
        cancelText="Voltar"
        onConfirm={onConfirm}
      />
    </>
  )
}
