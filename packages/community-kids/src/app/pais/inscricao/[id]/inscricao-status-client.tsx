'use client'

import {
  childFirstName,
  type EnrollmentChildAuthorizationPreview,
  type EnrollmentFollowUpView,
  type EnrollmentMuralView,
  enrollmentEndedByInstitutionText,
  FOLLOW_UP_TEXTS,
  followUpTexts,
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
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { InstitutionSeal } from '@/components/kids/institution-seal'
import { cn } from '@/lib/cn'
import {
  codeEnrollmentHref,
  endFollowUpTexts,
  enrollmentErrorMessage,
  followUpFromEnrollment,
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
  /**
   * Lote 19: o acompanhamento da inscrição confirmada de clínica ou projeto (quem atende, a
   * coordenação e o plano). `null` (ou ausente) = a leitura falhou ou não se aplica: a B10 sai sem
   * as pessoas com acesso e sem o link do plano.
   */
  followUp?: EnrollmentFollowUpView | null
  /**
   * Lote 19 (regra adotada 108): a família chegou da inscrição (`?pronto=1`). Na clínica e no
   * projeto, os três passos da B4 aparecem antes da B10 só assim. A escola fica como era.
   */
  pronto?: boolean
}

/**
 * A situação da inscrição pelo código (29/11/2026, Famílias e Escolas, lote 14; tela B4 e a seção
 * 7.6 do contrato): "pronto" com os três passos, esperando o pagamento, esperando a criança,
 * cancelada ou encerrada. Encerrar o acompanhamento não mexe no plano da família. Lote 17: na
 * inscrição confirmada da clínica, o bloco do mural com a autorização da família (seção 13.4).
 * Lote 19 (10.1): na confirmada de clínica ou projeto, a B10 ("O que a clínica vê"), com os
 * passos do "pronto" só com `pronto`; a encerrada pela instituição diz quem encerrou.
 */
export function InscricaoStatusClient({
  enrollment: initial,
  parentFirstName,
  profiles,
  course,
  maxProfiles,
  lastCodePlan = null,
  followUp = null,
  pronto = false,
}: InscricaoStatusProps) {
  const router = useRouter()
  const [enrollment, setEnrollment] = useState<InstitutionEnrollmentWithMural>(initial)
  const [confirming, setConfirming] = useState(false)
  const [checkout, setCheckout] = useState<EnrollmentCheckoutTarget | null>(null)
  const [chosen, setChosen] = useState('')
  const [childAuthorization, setChildAuthorization] =
    useState<EnrollmentChildAuthorizationPreview | null>(null)
  const [childResponsible, setChildResponsible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Escolher a criança da inscrição que esperava também termina a inscrição: os passos aparecem.
  const [finished, setFinished] = useState(false)
  const showSteps = pronto || finished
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
      if (!childAuthorization || childAuthorization.profileId !== chosen) {
        const { preview } = await apiSend<{ preview: EnrollmentChildAuthorizationPreview }>(
          `/api/codigo/inscricoes/${encodeURIComponent(enrollment.id)}/crianca`,
          'POST',
          { profileId: chosen, preview: true },
        )
        setChildAuthorization(preview)
        setChildResponsible(false)
        return
      }
      if (!childResponsible) return
      const result = await apiSend<{ enrollment: InstitutionEnrollmentView }>(
        `/api/codigo/inscricoes/${encodeURIComponent(enrollment.id)}/crianca`,
        'POST',
        {
          profileId: chosen,
          authorizationVersion: childAuthorization.authorization.version,
          authorizationContext: childAuthorization.authorization.context,
          responsible: true,
        },
      )
      setEnrollment(result.enrollment)
      setFinished(true)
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
          {enrollment.endedBy === 'instituicao'
            ? // Lote 19: "Tirar do espaço" (a alta pela instituição, regra adotada 97).
              enrollmentEndedByInstitutionText(enrollment.institutionName, enrollment.endedAt)
            : enrollment.endedAt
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
          O plano da família continua ativo. Falta escolher uma criança da conta e conferir a
          autorização para concluir o acompanhamento.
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
                    onChange={() => {
                      setChosen(profile.id)
                      setChildAuthorization(null)
                      setChildResponsible(false)
                    }}
                  />
                  {profile.label}
                </label>
              ))}
            </fieldset>
            {childAuthorization ? (
              <div className="flex flex-col gap-3 rounded-xl border p-4">
                <p className="m-0 text-sm">{childAuthorization.authorization.text}</p>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={childResponsible}
                    onChange={(event) => setChildResponsible(event.target.checked)}
                  />
                  Sou responsável por esta criança e autorizo o acompanhamento descrito acima.
                </label>
              </div>
            ) : null}
            {errorBox}
            <button
              type="button"
              className={PRIMARY_ACTION}
              disabled={!chosen || busy || Boolean(childAuthorization && !childResponsible)}
              onClick={chooseChild}
            >
              {busy ? <Spinner /> : null}
              {childAuthorization ? 'Autorizar e inscrever' : 'Revisar autorização'}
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

  // confirmada: na escola (contraturno), a tela "pronto" (B4) como sempre; na clínica e no
  // projeto, a B10 (lote 19), com os passos da B4 antes dela só quando a família chega da inscrição.
  const b10 = followUpFromEnrollment(enrollment)
  const steps = (
    <ProntoSteps
      enrollment={enrollment}
      parentFirstName={parentFirstName}
      course={course}
      maxProfiles={maxProfiles}
    />
  )
  // O mural da clínica (lote 17): só a inscrição confirmada da clínica traz o bloco.
  const mural = enrollment.institutionKind === 'clinica' ? enrollmentMuralOf(enrollment) : null
  const muralBlock = mural ? (
    <MuralConsent
      enrollment={enrollment}
      mural={mural}
      onSaved={(saved) => {
        setEnrollment(saved)
        router.refresh()
      }}
    />
  ) : null
  if (b10) {
    // O acompanhamento lido é mais novo que a inscrição (a coordenação pode ter trocado quem
    // atende); sem ele, vale o que a inscrição diz, sem as pessoas e sem o plano.
    const view = followUp ?? b10
    const texts = followUpTexts(view)
    return (
      <Frame enrollment={enrollment} back>
        {showSteps ? steps : null}
        <FollowUpSees view={view} read={followUp !== null} titleLevel={showSteps ? 'h2' : 'h1'} />
        {muralBlock}
        {errorBox}
        <EndFollowUp
          enrollment={enrollment}
          lastCodePlan={lastCodePlan}
          text={texts.endText}
          open={confirming}
          onOpen={() => setConfirming(true)}
          onClose={() => setConfirming(false)}
          onConfirm={end}
        />
      </Frame>
    )
  }
  return (
    <Frame enrollment={enrollment}>
      {steps}
      <section className="kids-carta flex flex-col gap-2 p-5">
        <h2 className="m-0 font-extrabold text-base">O que {enrollment.institutionName} vê</h2>
        <p className="m-0 text-sm">{whatInstitutionSees(enrollment)}</p>
      </section>
      {muralBlock}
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
 * A tela "pronto" (B4, lote 14): o título, os três passos e o convite para inscrever outro filho.
 * Na escola aparece sempre; na clínica e no projeto, só com `?pronto=1` (lote 19).
 */
function ProntoSteps({
  enrollment,
  parentFirstName,
  course,
  maxProfiles,
}: {
  enrollment: InstitutionEnrollmentView
  parentFirstName: string
  course: ParentEntryCourse
  maxProfiles: number | null
}) {
  const child = enrollment.child.name
  const profileId = enrollment.child.profileId
  return (
    <>
      <h1 className="sz-display m-0 text-[clamp(1.8rem,3vw,2.3rem)] leading-tight">
        Pronto, {parentFirstName}. A inscrição de {child}{' '}
        {institutionPhrase(enrollment.institutionName, 'em')} está feita.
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
    </>
  )
}

/**
 * A B10 (lote 19, regras adotadas 107, 108 e 114; textos da 12.3): o que a clínica ou o projeto vê
 * e não vê e quem são as pessoas com acesso. Só promete o que existe: sem recados (lote 20) e sem
 * os projetos das aulas (lote 22). Sem o acompanhamento lido (`read` falso), sai sem as pessoas e
 * sem o link do plano.
 */
function FollowUpSees({
  view,
  read,
  titleLevel,
}: {
  view: EnrollmentFollowUpView
  read: boolean
  titleLevel: 'h1' | 'h2'
}) {
  const texts = followUpTexts(view)
  const Title = titleLevel
  const child = childFirstName(view.child.name) || view.child.name
  return (
    <>
      <div className="flex flex-col gap-2">
        <Title
          className={cn(
            'sz-display m-0 leading-tight',
            titleLevel === 'h1' ? 'text-[clamp(1.8rem,3vw,2.3rem)]' : 'text-[1.5rem]',
          )}
        >
          {texts.title}
        </Title>
        <p className="m-0 text-[1.0625rem] text-muted-foreground">{texts.subtitle}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="b10-ve" className="kids-carta flex flex-col gap-2 p-5">
          <h2 id="b10-ve" className="m-0 font-extrabold text-base">
            {texts.seesTitle}
          </h2>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
            {texts.sees.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="b10-nao-ve" className="kids-carta flex flex-col gap-2 p-5">
          <h2 id="b10-nao-ve" className="m-0 font-extrabold text-base">
            {texts.doesNotSeeTitle}
          </h2>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
            {texts.doesNotSee.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
      {read ? (
        <section aria-labelledby="b10-pessoas" className="kids-carta flex flex-col gap-2 p-5">
          <h2 id="b10-pessoas" className="m-0 font-extrabold text-base">
            {FOLLOW_UP_TEXTS.peopleTitle}
          </h2>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm">
            {view.professional === null ? <li>{FOLLOW_UP_TEXTS.noProfessional}</li> : null}
            {texts.people.map((person) => (
              <li key={`${person.role}:${person.name}`}>
                <strong>{person.name}</strong> · {person.role}. {person.text}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {read && view.plan ? (
        <p className="m-0">
          <Link
            href={childHref(view.child.profileId, 'progresso')}
            className="font-bold text-sm underline"
          >
            Ver o plano combinado na página de {child}
          </Link>
        </p>
      ) : null}
    </>
  )
}

/**
 * O mural da clínica na página da inscrição (lote 17, seção 13.4; desde o lote 19 dentro da B10):
 * o estado do mural e a caixa da autorização. A autorização pode vir com o mural desligado e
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
  back = false,
  children,
}: {
  enrollment: InstitutionEnrollmentView
  /** Lote 19: a B10 começa com "← Início" (a volta ao Início dos pais). */
  back?: boolean
  children: ReactNode
}) {
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      {back ? (
        <Link
          href="/pais"
          className="inline-flex min-h-11 w-fit items-center gap-1.5 font-bold text-primary text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {FOLLOW_UP_TEXTS.back}
        </Link>
      ) : null}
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
  text,
  open,
  onOpen,
  onClose,
  onConfirm,
}: {
  enrollment: InstitutionEnrollmentView
  lastCodePlan: LastCodePlanEnrollment | null
  /**
   * Lote 19 (B10): a frase de quem deixa de ver e em quanto tempo. Com ela, o botão mora numa
   * seção própria (`#encerrar`, o destino do cartão "Quem acompanha" do Início dos pais).
   */
  text?: string
  open: boolean
  onOpen: () => void
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const texts = endFollowUpTexts(enrollment, lastCodePlan)
  const button = (
    <button type="button" className={SECONDARY_ACTION} onClick={onOpen}>
      {FOLLOW_UP_TEXTS.end}
    </button>
  )
  return (
    <>
      {text ? (
        <section
          id="encerrar"
          aria-labelledby="encerrar-titulo"
          className="kids-carta flex scroll-mt-24 flex-col items-start gap-3 p-5"
        >
          <h2 id="encerrar-titulo" className="m-0 font-extrabold text-base">
            {FOLLOW_UP_TEXTS.end}
          </h2>
          <p className="m-0 text-sm">{text}</p>
          {button}
        </section>
      ) : (
        <div>{button}</div>
      )}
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
