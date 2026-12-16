'use client'

import type { AdultPublicIdentityView } from '@sistemazero/core/family-membership'
import {
  ADULT_NICKNAME_ISSUES,
  ADULT_NICKNAME_MAX,
  adultNicknameIssue,
  type FamilyWelcomePurpose,
  normalizeAdultNickname,
  purposesForWelcomeAudience,
  welcomeAudienceForPurposes,
} from '@sistemazero/core/family-membership/nickname'
import { ArrowRight, BookOpen, Check, type LucideIcon, Puzzle, Users } from 'lucide-react'
import { useId, useState } from 'react'
import {
  AuthAlert,
  describedBy,
  Field,
  inputClass,
  NETWORK_ERROR,
  SubmitButton,
} from '@/components/community/auth/auth-fields'
import { cn } from '@/lib/cn'
import { WELCOME_PURPOSE_LABELS } from '@/lib/welcome-purposes'

/** As respostas na ordem do guia: primeiro o que é da própria pessoa, por último a criança. */
const PURPOSES: readonly {
  value: FamilyWelcomePurpose
  icon: LucideIcon
  label: string
  text: string
}[] = [
  {
    value: 'aprender',
    icon: BookOpen,
    label: WELCOME_PURPOSE_LABELS.aprender,
    text: 'Cursos para adultos, no meu ritmo.',
  },
  {
    value: 'criar',
    icon: Puzzle,
    label: WELCOME_PURPOSE_LABELS.criar,
    text: 'Usar as ferramentas, mesmo sem saber programar.',
  },
  {
    value: 'acompanhar',
    icon: Users,
    label: WELCOME_PURPOSE_LABELS.acompanhar,
    text: 'Cadastrar o perfil dela, ver o que aprende e cria, e cuidar dos aparelhos e limites.',
  },
]

/** As frases dos códigos que a tela conhece; o resto diz que não deu e pede outra tentativa. */
const ERRORS: Record<string, string> = {
  ADULT_PUBLIC_IDENTITY_CONFLICT: 'O apelido foi alterado em outra tela. Abra esta página de novo.',
  IMPERSONATION_FORBIDDEN: 'No acesso da equipe não dá para escolher o apelido da pessoa.',
  INVALID_INPUT: 'Confira o nome e o apelido e tente de novo.',
  SESSION_CHANGED: 'A conta mudou em outra aba. Abra as boas-vindas de novo antes de continuar.',
}

type Errors = { firstName?: string; lastName?: string; nickname?: string; form?: string }

export function WelcomeClient({
  viewerId,
  firstName: initialFirst,
  lastName: initialLast,
  identity,
  returnTo = null,
}: {
  /** Conta que abriu este formulário; o cookie de outra aba não muda o dono do envio. */
  viewerId: string
  /** O retorno já conferido pela página (a entrada das portas): vence o destino da resposta. */
  returnTo?: string | null
  firstName: string
  lastName: string
  /** `null`: o Auth não respondeu; a pessoa ainda pode tentar, e o Auth decide no envio. */
  identity: AdultPublicIdentityView | null
}) {
  const ids = useId()
  const [firstName, setFirstName] = useState(initialFirst)
  const [lastName, setLastName] = useState(initialLast)
  const [nickname, setNickname] = useState(identity?.nickname ?? '')
  // A ordem do Set é a ordem em que a pessoa marcou; volta como o Auth guardou (lote 6).
  const [purposes, setPurposes] = useState<ReadonlySet<FamilyWelcomePurpose>>(() =>
    identity?.welcomePurposes
      ? new Set(identity.welcomePurposes)
      : purposesForWelcomeAudience(identity?.welcomeAudience ?? null),
  )
  const audience = welcomeAudienceForPurposes(purposes)
  function toggle(value: FamilyWelcomePurpose) {
    setPurposes((current) => {
      const next = new Set(current)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })
  }
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const firstLabel = initialFirst.trim()

  /** O erro de um campo sai assim que a pessoa mexe nele (o recado velho não fica na tela). */
  function clearError(field: keyof Errors) {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  function validate(): Errors {
    const next: Errors = {}
    if (!firstName.trim()) next.firstName = 'Escreva o seu nome.'
    if (!lastName.trim()) next.lastName = 'Escreva o seu sobrenome.'
    const issue = adultNicknameIssue(normalizeAdultNickname(nickname), {
      email: '',
      firstName: firstName.trim(),
      lastName: lastName.trim(),
    })
    if (issue) next.nickname = ADULT_NICKNAME_ISSUES[issue]
    return next
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy) return
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) {
      document.getElementById(`${ids}-${Object.keys(found)[0]}`)?.focus()
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/familia/boas-vindas', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          nickname: normalizeAdultNickname(nickname),
          welcomeAudience: audience,
          ...(purposes.size > 0 ? { welcomePurposes: [...purposes] } : {}),
          expectedVersion: identity?.version ?? 0,
          requestId: crypto.randomUUID(),
        }),
      })
      const body = (await response.json().catch(() => null)) as {
        next?: unknown
        error?: { code?: string; message?: string }
      } | null
      if (response.ok && typeof body?.next === 'string') {
        // Navegação completa: o layout do app relê o apelido e o nome novos.
        window.location.assign(returnTo ?? body.next)
        return
      }
      const code = body?.error?.code ?? ''
      if (code === 'ADULT_NICKNAME_REFUSED') {
        setErrors({ nickname: body?.error?.message ?? ADULT_NICKNAME_ISSUES.characters })
        document.getElementById(`${ids}-nickname`)?.focus()
      } else
        setErrors({
          form:
            ERRORS[code] ??
            (response.status >= 500
              ? NETWORK_ERROR
              : 'Não foi possível salvar agora. Tente de novo.'),
        })
    } catch {
      setErrors({ form: NETWORK_ERROR })
    }
    setBusy(false)
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="sz-page flex flex-col gap-10 pt-4 pb-16"
      aria-labelledby={`${ids}-title`}
    >
      <div className="flex flex-col gap-3 text-center">
        <h1 id={`${ids}-title`} className="sz-h1">
          {firstLabel ? `Boas-vindas, ${firstLabel}!` : 'Boas-vindas!'}
        </h1>
        <p className="sz-lead mx-auto max-w-[40rem]">
          Seu nome completo vai no certificado. Escolha também o apelido que aparecerá nas
          publicações.
        </p>
      </div>

      <section
        aria-labelledby={`${ids}-voce`}
        className="sz-card mx-auto flex w-full max-w-[44rem] flex-col gap-6 px-5 py-7 sm:px-9"
      >
        <h2 id={`${ids}-voce`} className="sz-h3">
          Comece por você
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${ids}-firstName`} label="Nome" error={errors.firstName}>
            <input
              id={`${ids}-firstName`}
              value={firstName}
              autoComplete="given-name"
              maxLength={100}
              onChange={(event) => {
                setFirstName(event.target.value)
                clearError('firstName')
              }}
              aria-invalid={errors.firstName ? true : undefined}
              aria-describedby={describedBy(`${ids}-firstName`, { error: !!errors.firstName })}
              className={inputClass(!!errors.firstName)}
            />
          </Field>
          <Field id={`${ids}-lastName`} label="Sobrenome" error={errors.lastName}>
            <input
              id={`${ids}-lastName`}
              value={lastName}
              autoComplete="family-name"
              maxLength={100}
              onChange={(event) => {
                setLastName(event.target.value)
                clearError('lastName')
              }}
              aria-invalid={errors.lastName ? true : undefined}
              aria-describedby={describedBy(`${ids}-lastName`, { error: !!errors.lastName })}
              className={inputClass(!!errors.lastName)}
            />
          </Field>
        </div>
        <p className="-mt-2 text-muted-foreground text-sm">
          O nome completo é privado: aparece no certificado e para a equipe, nunca nas publicações.
        </p>
        <Field
          id={`${ids}-nickname`}
          label="Apelido público"
          hint="É como você aparece na Comunidade e no Mural. Não use o seu nome completo nem o e-mail."
          error={errors.nickname}
        >
          <input
            id={`${ids}-nickname`}
            value={nickname}
            autoComplete="nickname"
            maxLength={ADULT_NICKNAME_MAX + 8}
            onChange={(event) => {
              setNickname(event.target.value)
              clearError('nickname')
            }}
            aria-invalid={errors.nickname ? true : undefined}
            aria-describedby={describedBy(`${ids}-nickname`, {
              hint: true,
              error: !!errors.nickname,
            })}
            className={inputClass(!!errors.nickname)}
          />
        </Field>
        {identity?.nicknameModerated ? (
          <AuthAlert tone="info" live={false}>
            A equipe tirou o apelido anterior. Escolha outro antes de participar da Comunidade.
          </AuthAlert>
        ) : null}
      </section>

      <fieldset className="mx-auto flex w-full max-w-[44rem] flex-col gap-3">
        <legend className="mb-3 w-full">
          <span className="sz-h3 block">O que você quer fazer por aqui?</span>
          <span className="mt-1 block text-muted-foreground">
            Marque tudo o que valer. Pode marcar só aprender ou só criar. Dá para mudar depois.
          </span>
        </legend>
        {PURPOSES.map(({ value, icon: Icon, label, text }) => {
          const checked = purposes.has(value)
          return (
            <label
              key={value}
              className={cn(
                'sz-card flex cursor-pointer items-center gap-4 px-4 py-3.5 transition-colors',
                'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-2',
                checked ? 'border-primary bg-(--acao-tint)' : '',
              )}
            >
              <input
                type="checkbox"
                name={`${ids}-purpose`}
                value={value}
                checked={checked}
                onChange={() => toggle(value)}
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-md border-2',
                  checked ? 'border-primary bg-primary text-primary-foreground' : 'border-input',
                )}
              >
                {checked ? <Check className="size-4" strokeWidth={3} /> : null}
              </span>
              <span
                aria-hidden="true"
                className="grid size-10 shrink-0 place-items-center rounded-[0.6rem] bg-muted"
              >
                <Icon className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-bold">{label}</span>
                <span className="text-muted-foreground text-sm">{text}</span>
              </span>
            </label>
          )
        })}
      </fieldset>

      <div className="mx-auto flex w-full max-w-[44rem] flex-col gap-4">
        {errors.form ? <AuthAlert tone="error">{errors.form}</AuthAlert> : null}
        <SubmitButton loading={busy}>
          Continuar
          <ArrowRight aria-hidden="true" className="size-5" />
        </SubmitButton>
      </div>
    </form>
  )
}
