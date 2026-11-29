'use client'

import {
  CHILD_NAME_ISSUE,
  type CourtesyOfferView,
  childBirthDateIssue,
  enrollmentAuthorization,
  INSTITUTION_GRADE_LABELS,
  INSTITUTION_GRADES,
  type InstitutionCodePublicView,
  type InstitutionEnrollmentView,
  type InstitutionGrade,
  normalizeChildName,
} from '@sistemazero/core/institutions'
import { type ApiError, apiSend } from '@sistemazero/member-shell/lib/api'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type ReactNode, useState } from 'react'
import { InstitutionSeal } from '@/components/kids/institution-seal'
import { cn } from '@/lib/cn'
import {
  CODE_PLAN_SWITCH_HINT,
  COURTESY_NO_COST_LINE,
  COURTESY_PAID_PLAN_TEXT,
  type CodePlanPrices,
  codeHeadline,
  codeIntro,
  codeStepTitle,
  courtesyButtonText,
  courtesyEnrolledFor,
  courtesyEnrolledTexts,
  courtesyErrorIsStale,
  courtesyErrorMessage,
  courtesyLines,
  courtesyPlanCardTitle,
  courtesyStepTitle,
  courtesyUseButtonText,
  enrollmentErrorMessage,
  enrollmentHref,
  existingPlanText,
  finePrint,
  openEnrollmentFor,
  PAYMENT_DESTINATION_TITLE,
  paymentDestination,
  paymentLines,
  planCardItems,
  planCardTitle,
  planPriceLines,
  professionalFieldLabel,
  stepTitles,
} from '@/lib/codigo-inscricao'
import { PLANOS_HREF } from '@/lib/planos'
import {
  EnrollmentCheckout,
  type EnrollmentCheckoutTarget,
} from '../../_components/enrollment-checkout'

export interface InscricaoChild {
  id: string
  name: string
  /** "Theo, 9 anos" (calculado no servidor, pelo dia de São Paulo). */
  label: string
}

export interface InscricaoProps {
  code: InstitutionCodePublicView
  professionals: { ref: string; shortName: string }[]
  asksGrade: boolean
  authorizationVersion: string
  enrollments: InstitutionEnrollmentView[]
  profiles: InscricaoChild[]
  canAddChild: boolean
  limitMessage: string | null
  /** O plano da família ativo na conta (`null` = sem plano, ou não deu para saber). */
  familyPlanSku: 'comunidade-dos-criadores' | 'plano-familia-codigo' | null
  prices: CodePlanPrices
  alreadyHasPlan: { title: string; text: string }
  parent: { firstName: string; email: string }
  /** AAAA-MM-DD de hoje (o teto do campo de nascimento). */
  today: string
  /**
   * Lote 16: a indicação da instituição para o plano de cortesia (`options.courtesy`). Com ela, o
   * passo do pagamento vira o da cortesia e as crianças já inscritas ganham "Usar a cortesia".
   */
  courtesy?: CourtesyOfferView | null
  /** A família já paga o plano da família (a tela avisa que dá para cancelar o pago em Planos). */
  paidPlan?: boolean
}

type Choice =
  | { kind: 'profile'; id: string }
  | { kind: 'new' }
  | { kind: 'pending'; enrollmentId: string }
  | null

const NOT_SURE = 'nao-sei'

/**
 * A inscrição pelo código na área dos pais (29/11/2026, Famílias e Escolas, lote 14; tela E1 e
 * B3, textos da seção 7.5 do contrato). Quem atende a criança (clínica e projeto), a criança
 * (escolher ou cadastrar), a autorização e o pagamento: o mini checkout numa janela, ou "Inscrever
 * <nome>" sem pagar quando a família já tem o plano da família. Nenhuma frase usa artigo ou pronome
 * para a criança ou o profissional.
 *
 * Lote 16 (contrato `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seção 10.3): com a
 * indicação da instituição (`courtesy`), o passo do pagamento vira "Plano de cortesia" ("Inscrever
 * <nome> com a cortesia" grava a inscrição de sempre e chama a cortesia), as crianças já inscritas
 * aqui ganham "Usar a cortesia na inscrição de <nome>" e o cartão da direita sai sem preço.
 */
export function InscricaoClient(props: InscricaoProps) {
  const {
    code,
    professionals,
    asksGrade,
    authorizationVersion,
    enrollments,
    profiles,
    canAddChild,
    limitMessage,
    familyPlanSku,
    prices,
    alreadyHasPlan,
    parent,
    today,
    courtesy = null,
    paidPlan = false,
  } = props
  const router = useRouter()
  const kind = code.institutionKind
  const school = kind === 'escola'
  const titles = stepTitles(kind)
  const [professional, setProfessional] = useState('')
  const [choice, setChoice] = useState<Choice>(null)
  // Com a cortesia, a criança nova começa com o nome que a instituição escreveu na indicação.
  const [newName, setNewName] = useState(courtesy?.childName ?? '')
  const [newBirth, setNewBirth] = useState('')
  const [grade, setGrade] = useState<InstitutionGrade | ''>('')
  const [responsible, setResponsible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ message: string; enrollmentId?: string } | null>(null)
  const [checkout, setCheckout] = useState<EnrollmentCheckoutTarget | null>(null)
  const [leaving, setLeaving] = useState(false)
  // A inscrição gravada antes de a cortesia falhar: tentar de novo não grava outra.
  const [createdId, setCreatedId] = useState<string | null>(null)
  // O bloco das crianças já inscritas: qual inscrição está usando a cortesia e o erro dela.
  const [usingId, setUsingId] = useState<string | null>(null)
  const [enrolledError, setEnrolledError] = useState<string | null>(null)
  const enrolledHere = courtesy ? courtesyEnrolledFor(enrollments) : []

  const pendingNew = enrollments.filter(
    (item) => item.child.profileId === null && item.status === 'aguardando_pagamento',
  )
  const pending =
    choice?.kind === 'pending'
      ? (enrollments.find((item) => item.id === choice.enrollmentId) ?? null)
      : choice?.kind === 'profile'
        ? (() => {
            const open = openEnrollmentFor(enrollments, choice.id)
            return open?.status === 'aguardando_pagamento' ? open : null
          })()
        : null
  const childName =
    choice?.kind === 'profile'
      ? (profiles.find((p) => p.id === choice.id)?.name ?? '')
      : choice?.kind === 'pending'
        ? (pending?.child.name ?? '')
        : choice?.kind === 'new'
          ? newName.replace(/\s+/g, ' ').trim()
          : ''
  const chosenProfessional =
    professional && professional !== NOT_SURE
      ? (professionals.find((p) => p.ref === professional)?.shortName ?? null)
      : null
  const authorization =
    childName && !pending
      ? enrollmentAuthorization({
          institutionKind: kind,
          institutionName: code.institutionName,
          childName,
          professionalName: chosenProfessional,
        })
      : null

  function choose(next: Choice) {
    setChoice(next)
    setResponsible(false)
    setError(null)
    setCreatedId(null)
  }

  /** O que falta antes de gravar a inscrição (as mesmas frases do serviço). */
  function validate(): string | null {
    if (!school && professionals.length > 0 && !professional)
      return kind === 'clinica'
        ? 'Escolha quem atende a criança na lista.'
        : 'Escolha quem acompanha a criança na lista.'
    if (!choice) return 'Escolha uma das crianças da sua conta.'
    if (choice.kind === 'new') {
      if (!normalizeChildName(newName)) return CHILD_NAME_ISSUE
      const birthIssue = childBirthDateIssue(newBirth, new Date())
      if (birthIssue) return birthIssue
    }
    if (asksGrade && !grade) return 'Escolha o ano escolar.'
    if (!responsible) return 'Confirme que você é responsável pela criança.'
    return null
  }

  async function createEnrollment(): Promise<InstitutionEnrollmentView> {
    const body = {
      code: code.code,
      child:
        choice?.kind === 'profile'
          ? { profileId: choice.id }
          : { name: normalizeChildName(newName) ?? newName, birthDate: newBirth },
      ...(asksGrade && grade ? { grade } : {}),
      ...(!school && professionals.length > 0
        ? { professionalRef: professional === NOT_SURE ? null : professional }
        : {}),
      authorizationVersion,
      responsible: true,
    }
    const result = await apiSend<{ enrollment: InstitutionEnrollmentView }>(
      '/api/codigo/inscricoes',
      'POST',
      body,
    )
    return result.enrollment
  }

  async function enrollWithPlan(enrollmentId: string) {
    await apiSend(
      `/api/codigo/inscricoes/${encodeURIComponent(enrollmentId)}/plano-existente`,
      'POST',
      {},
    )
    // Lote 19: a família termina a inscrição aqui, então a página abre com os três passos.
    router.push(enrollmentHref(enrollmentId, { pronto: true }))
  }

  function showError(failure: unknown) {
    const apiError = failure as Partial<ApiError>
    const message = enrollmentErrorMessage(apiError, {
      childName: childName || 'a criança',
      institutionName: code.institutionName,
    })
    const enrolled =
      apiError.code === 'CHILD_ALREADY_ENROLLED' && choice?.kind === 'profile'
        ? openEnrollmentFor(enrollments, choice.id)?.id
        : undefined
    setError({ message, enrollmentId: enrolled })
    // O texto da autorização mudou: a página relê a versão de agora.
    if (apiError.code === 'AUTHORIZATION_CHANGED') {
      setResponsible(false)
      router.refresh()
    }
  }

  /** O aceite do plano de cortesia na inscrição já gravada; pronto, a tela vai aos próximos passos. */
  async function acceptCourtesy(enrollmentId: string) {
    await apiSend(`/api/codigo/inscricoes/${encodeURIComponent(enrollmentId)}/cortesia`, 'POST', {})
    router.push(enrollmentHref(enrollmentId, { pronto: true }))
  }

  /** O erro do aceite, com as frases da cortesia (a inscrição gravada continua na conta). */
  function courtesyError(failure: unknown, name: string): string {
    return courtesyErrorMessage(failure as Partial<ApiError>, {
      childName: name || 'a criança',
      institutionName: code.institutionName,
    })
  }

  /** O passo "Plano de cortesia": grava a inscrição de sempre (se falta) e chama a cortesia. */
  async function submitCourtesy() {
    const saved = pending?.id ?? createdId
    if (!saved) {
      const issue = validate()
      if (issue) {
        setError({ message: issue })
        return
      }
    }
    let enrollmentId = saved
    if (!enrollmentId) {
      try {
        const enrollment = await createEnrollment()
        enrollmentId = enrollment.id
        setCreatedId(enrollment.id)
      } catch (failure) {
        showError(failure)
        return
      }
    }
    try {
      await acceptCourtesy(enrollmentId)
    } catch (failure) {
      setError({ message: courtesyError(failure, childName) })
      // A inscrição gravada aparece na lista (esperando o pagamento) ao reler a página; a indicação
      // que mudou (cancelada, vencida, recusada de vez) também pede reler as opções.
      if (!saved || courtesyErrorIsStale(failure as Partial<ApiError>)) router.refresh()
    }
  }

  async function applyToEnrolled(enrollment: InstitutionEnrollmentView) {
    if (usingId) return
    setEnrolledError(null)
    setUsingId(enrollment.id)
    try {
      await acceptCourtesy(enrollment.id)
    } catch (failure) {
      setEnrolledError(courtesyError(failure, enrollment.child.name))
      if (courtesyErrorIsStale(failure as Partial<ApiError>)) router.refresh()
    } finally {
      setUsingId(null)
    }
  }

  async function submit() {
    if (busy) return
    setError(null)
    if (courtesy) {
      setBusy(true)
      try {
        await submitCourtesy()
      } finally {
        setBusy(false)
      }
      return
    }
    try {
      setBusy(true)
      // Inscrição desta criança já esperando o pagamento: nada a gravar de novo.
      if (pending) {
        if (familyPlanSku) await enrollWithPlan(pending.id)
        else setCheckout({ enrollmentId: pending.id, childName: pending.child.name })
        return
      }
      const issue = validate()
      if (issue) {
        setError({ message: issue })
        return
      }
      const enrollment = await createEnrollment()
      if (familyPlanSku) await enrollWithPlan(enrollment.id)
      else setCheckout({ enrollmentId: enrollment.id, childName: enrollment.child.name })
    } catch (failure) {
      showError(failure)
    } finally {
      setBusy(false)
    }
  }

  async function leave() {
    setLeaving(true)
    try {
      await apiSend('/api/auth/logout', 'POST')
    } catch {
      // Sair que falha volta à mesma página: a sessão continua.
    }
    window.location.replace(`/codigo/${encodeURIComponent(code.code)}`)
  }

  const payButton = courtesy
    ? courtesyButtonText(childName || null)
    : pending
      ? familyPlanSku
        ? `Inscrever ${pending.child.name}`
        : 'Ver o pagamento'
      : familyPlanSku
        ? `Inscrever ${childName || 'a criança'}`
        : `Inscrever ${childName || 'a criança'} e pagar`
  const enrolledTexts = courtesy ? courtesyEnrolledTexts(code.institutionName) : null
  const cardItems = planCardItems({
    kind,
    institutionName: code.institutionName,
    professionalName: chosenProfessional,
    maxProfiles: prices.maxProfiles,
  })

  return (
    <div className="flex flex-col gap-6">
      <InstitutionSeal name={code.institutionName} />
      <div className="max-w-3xl">
        <h1 className="sz-display m-0 text-[clamp(1.9rem,3vw,2.4rem)] leading-tight">
          {codeHeadline(kind, code.institutionName)}
        </h1>
        <p className="mt-2 text-[1.0625rem] text-muted-foreground">
          {codeIntro(kind, code.institutionName)}
        </p>
        <p className="mt-2 text-sm">
          Você entrou como <strong>{parent.firstName}</strong>
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-5">
          {enrolledTexts && enrolledHere.length > 0 ? (
            <Step title={enrolledTexts.title}>
              <p className="m-0">{enrolledTexts.text}</p>
              {paidPlan ? <p className="m-0 text-sm">{COURTESY_PAID_PLAN_TEXT}</p> : null}
              <div className="flex flex-wrap gap-3">
                {enrolledHere.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    disabled={usingId !== null}
                    onClick={() => void applyToEnrolled(item)}
                    className="h-12 rounded-full font-extrabold"
                  >
                    {usingId === item.id ? <Spinner /> : null}
                    {courtesyUseButtonText(item.child.name)}
                  </Button>
                ))}
              </div>
              {enrolledError ? (
                <p
                  role="alert"
                  className="m-0 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-destructive text-sm"
                >
                  {enrolledError}
                </p>
              ) : null}
            </Step>
          ) : null}

          {school ? null : (
            <Step title={codeStepTitle(kind)}>
              <p className="m-0 text-sm">
                Código: <strong>{code.code}</strong> · Tudo certo: {code.institutionName}.
              </p>
              {professionals.length > 0 ? (
                <Field label={professionalFieldLabel(kind)} htmlFor="codigo-profissional">
                  <Select
                    id="codigo-profissional"
                    value={professional}
                    onChange={(event) => setProfessional(event.target.value)}
                  >
                    <option value="">Escolha</option>
                    {professionals.map((item) => (
                      <option key={item.ref} value={item.ref}>
                        {item.shortName}
                      </option>
                    ))}
                    <option value={NOT_SURE}>Ainda não sei</option>
                  </Select>
                </Field>
              ) : null}
            </Step>
          )}

          <Step title={titles.account}>
            <p className="m-0 text-sm">
              Você entrou como {parent.firstName} ({parent.email}).
            </p>
            <p className="m-0 text-sm">
              Não é você?{' '}
              <button
                type="button"
                onClick={leave}
                disabled={leaving}
                className="min-h-11 font-bold underline underline-offset-4"
              >
                Sair
              </button>
            </p>
          </Step>

          <Step title={titles.child}>
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="sr-only">Quem vai participar</legend>
              {profiles.map((profile) => {
                const open = openEnrollmentFor(enrollments, profile.id)
                if (open && open.status !== 'aguardando_pagamento')
                  return (
                    <div
                      key={profile.id}
                      aria-disabled="true"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-(--borda-carta) bg-muted/40 px-4 py-3 text-muted-foreground"
                    >
                      <span className="font-bold">{profile.label}</span>
                      <span className="text-sm">
                        Inscrição feita ·{' '}
                        <Link href={enrollmentHref(open.id)} className="font-bold underline">
                          Ver a inscrição
                        </Link>
                      </span>
                    </div>
                  )
                return (
                  <ChoiceCard
                    key={profile.id}
                    name="codigo-crianca"
                    checked={choice?.kind === 'profile' && choice.id === profile.id}
                    onChange={() => choose({ kind: 'profile', id: profile.id })}
                    label={profile.label}
                    note={open ? 'A inscrição espera o pagamento' : undefined}
                  />
                )
              })}
              {pendingNew.map((item) => (
                <ChoiceCard
                  key={item.id}
                  name="codigo-crianca"
                  checked={choice?.kind === 'pending' && choice.enrollmentId === item.id}
                  onChange={() => choose({ kind: 'pending', enrollmentId: item.id })}
                  label={item.child.name}
                  note="A inscrição espera o pagamento"
                />
              ))}
              <ChoiceCard
                name="codigo-crianca"
                checked={choice?.kind === 'new'}
                onChange={() => choose({ kind: 'new' })}
                label="Cadastrar outra criança"
                disabled={!canAddChild}
                note={!canAddChild ? (limitMessage ?? undefined) : undefined}
              />
            </fieldset>
            {choice?.kind === 'new' ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Como a criança é chamada" htmlFor="codigo-crianca-nome">
                  <Input
                    id="codigo-crianca-nome"
                    autoComplete="off"
                    value={newName}
                    onChange={(event) => {
                      setNewName(event.target.value)
                      // Dado novo: tentar de novo grava (a pendente é atualizada pelo serviço).
                      setCreatedId(null)
                    }}
                  />
                </Field>
                <Field label="Data de nascimento" htmlFor="codigo-crianca-nascimento">
                  <Input
                    id="codigo-crianca-nascimento"
                    type="date"
                    max={today}
                    value={newBirth}
                    onChange={(event) => {
                      setNewBirth(event.target.value)
                      setCreatedId(null)
                    }}
                  />
                </Field>
              </div>
            ) : null}
            {asksGrade && choice && !pending && childName ? (
              <Field label={`Em que ano ${childName} está?`} htmlFor="codigo-ano">
                <Select
                  id="codigo-ano"
                  value={grade}
                  onChange={(event) => {
                    const value = event.target.value
                    setGrade(
                      (INSTITUTION_GRADES as readonly string[]).includes(value)
                        ? (value as InstitutionGrade)
                        : '',
                    )
                  }}
                >
                  <option value="">Escolha</option>
                  {INSTITUTION_GRADES.map((item) => (
                    <option key={item} value={item}>
                      {INSTITUTION_GRADE_LABELS[item]}
                    </option>
                  ))}
                </Select>
              </Field>
            ) : null}
          </Step>

          {authorization ? (
            <Step title={titles.authorization}>
              <label className="flex items-start gap-3 font-bold">
                <input
                  type="checkbox"
                  className="mt-1 size-5 shrink-0"
                  checked={responsible}
                  onChange={(event) => setResponsible(event.target.checked)}
                />
                <span>{authorization.responsibility}</span>
              </label>
              <p className="m-0 rounded-2xl bg-muted/50 p-4 text-sm leading-relaxed">
                {authorization.text}
              </p>
            </Step>
          ) : null}

          <Step title={courtesy ? courtesyStepTitle(kind) : titles.payment}>
            {courtesy ? (
              courtesyLines({
                institutionName: code.institutionName,
                childName: childName || null,
                paidPlan,
              }).map((line) => (
                <p key={line} className="m-0">
                  {line}
                </p>
              ))
            ) : pending && !familyPlanSku ? (
              <p className="m-0">A inscrição de {pending.child.name} espera o pagamento.</p>
            ) : familyPlanSku ? (
              <>
                <p className="m-0">{existingPlanText(familyPlanSku, childName || 'a criança')}</p>
                {/* Lote 15 (9.4): a troca para o plano pelo código voltou, com o link. */}
                {familyPlanSku === 'comunidade-dos-criadores' ? (
                  <p className="m-0 text-sm">
                    {CODE_PLAN_SWITCH_HINT}{' '}
                    <Link href={PLANOS_HREF} className="font-bold underline">
                      Ver os planos
                    </Link>
                  </p>
                ) : null}
              </>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                {paymentLines(prices).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
            {error ? (
              <div
                role="alert"
                className="flex flex-col gap-1 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"
              >
                <p className="m-0 text-destructive">{error.message}</p>
                {error.enrollmentId ? (
                  <Link href={enrollmentHref(error.enrollmentId)} className="font-bold underline">
                    Ver a inscrição
                  </Link>
                ) : null}
              </div>
            ) : null}
            <Button
              type="button"
              disabled={busy}
              onClick={submit}
              className="h-12 rounded-full font-extrabold"
            >
              {busy ? <Spinner /> : null}
              {payButton}
            </Button>
            {familyPlanSku || courtesy ? null : (
              <p className="m-0 text-muted-foreground text-xs">
                {finePrint(prices, childName || null)}
              </p>
            )}
          </Step>
        </div>

        {courtesy ? (
          // Com a cortesia: o cartão sem preço, e saem "Já tem o plano" e o destino do pagamento.
          <aside className="flex flex-col gap-4" aria-label="O plano da família">
            <section className="kids-carta flex flex-col gap-3 p-5">
              <h2 className="sz-display m-0 text-[1.25rem] leading-tight">
                {courtesyPlanCardTitle(code.institutionName)}
              </h2>
              <ul className="m-0 flex flex-col gap-1.5 pl-5 text-sm">
                {[...cardItems, COURTESY_NO_COST_LINE].map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          </aside>
        ) : (
          <aside className="flex flex-col gap-4" aria-label="O plano da família">
            <section className="kids-carta flex flex-col gap-3 p-5">
              <h2 className="sz-display m-0 text-[1.25rem] leading-tight">{planCardTitle(kind)}</h2>
              <div>
                {planPriceLines(prices).map((line, index) => (
                  <p
                    key={line}
                    className={cn('m-0', index === 0 ? 'font-extrabold text-lg' : 'text-sm')}
                  >
                    {line}
                  </p>
                ))}
              </div>
              <ul className="m-0 flex flex-col gap-1.5 pl-5 text-sm">
                {cardItems.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
            <section className="kids-carta flex flex-col gap-2 p-5 text-sm">
              <h2 className="m-0 font-extrabold text-base">{alreadyHasPlan.title}</h2>
              <p className="m-0">{alreadyHasPlan.text}</p>
            </section>
            <section className="kids-carta flex flex-col gap-2 p-5 text-sm">
              <h2 className="m-0 font-extrabold text-base">{PAYMENT_DESTINATION_TITLE}</h2>
              <p className="m-0">{paymentDestination(code.institutionName)}</p>
            </section>
          </aside>
        )}
      </div>
      <EnrollmentCheckout target={checkout} onClose={() => setCheckout(null)} />
    </div>
  )
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="kids-carta flex flex-col gap-3 p-5">
      <h2 className="sz-display m-0 text-[1.25rem] leading-tight">{title}</h2>
      {children}
    </section>
  )
}

function ChoiceCard({
  name,
  checked,
  onChange,
  label,
  note,
  disabled = false,
}: {
  name: string
  checked: boolean
  onChange: () => void
  label: string
  note?: string
  disabled?: boolean
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3',
        checked ? 'border-primary bg-primary/5' : 'border-(--borda-carta)',
        disabled && 'cursor-not-allowed bg-muted/40 text-muted-foreground',
      )}
    >
      <input
        type="radio"
        name={name}
        className="mt-1 size-4 shrink-0"
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      <span className="flex flex-col gap-0.5">
        <span className="font-bold">{label}</span>
        {note ? <span className="text-sm">{note}</span> : null}
      </span>
    </label>
  )
}
