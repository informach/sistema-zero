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
import { BookOpen, Check, CircleCheck, type LucideIcon, Sparkles, Users } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import {
  AuthAlert,
  describedBy,
  Field,
  inputClass,
  NETWORK_ERROR,
} from '@/components/community/auth/auth-fields'
import {
  aplicarPreferenciasDeUso,
  gravarPreferenciasDeUso,
  lerPreferenciasDeUso,
  opcoesDeUso,
  type PreferenciaDeUso,
  type PreferenciasDeUso,
  PreferenciasDeUsoCampos,
} from '@/components/familia/account/como-prefiro-usar'
import { cn } from '@/lib/cn'
import { WELCOME_PURPOSE_LABELS } from '@/lib/welcome-purposes'

/**
 * As respostas na ordem do guia: primeiro o que é da própria pessoa, por último a criança. Cada uma
 * na cor da parte em que ela leva (prancha `BoasVindas`: Aprender, Criar e Minha família).
 */
const PURPOSES: readonly {
  value: FamilyWelcomePurpose
  icon: LucideIcon
  label: string
  text: string
  parte: 'sz-parte-aprender' | 'sz-parte-criar' | 'sz-parte-familia'
}[] = [
  {
    value: 'aprender',
    icon: BookOpen,
    label: WELCOME_PURPOSE_LABELS.aprender,
    text: 'Cursos para adultos, no meu ritmo.',
    parte: 'sz-parte-aprender',
  },
  {
    value: 'criar',
    icon: Sparkles,
    label: WELCOME_PURPOSE_LABELS.criar,
    text: 'Desenhar no Pinta e criar jogos no Estúdio, mesmo sem saber programar.',
    parte: 'sz-parte-criar',
  },
  {
    value: 'acompanhar',
    icon: Users,
    label: WELCOME_PURPOSE_LABELS.acompanhar,
    text: 'Em Minha família, criar o perfil, autorizar aparelhos e acompanhar as atividades e criações.',
    parte: 'sz-parte-familia',
  },
]

/** O passo 3: as três escolhas de "Como prefiro usar" que a prancha pede logo no primeiro dia. */
const PREFERENCIAS = opcoesDeUso(['largeText', 'captions', 'reducedMotion'])

/** O tempo para ler o aviso de que as preferências não foram guardadas antes de seguir. */
export const AVISO_DAS_PREFERENCIAS_MS = 2500

/** As frases dos códigos que a tela conhece; o resto diz que não deu e pede outra tentativa. */
const ERRORS: Record<string, string> = {
  ADULT_PUBLIC_IDENTITY_CONFLICT: 'O apelido foi alterado em outra tela. Abra esta página de novo.',
  IMPERSONATION_FORBIDDEN: 'No acesso da equipe não dá para escolher o apelido da pessoa.',
  INVALID_INPUT: 'Confira o nome e o apelido e tente de novo.',
  SESSION_CHANGED: 'A conta mudou em outra aba. Abra as boas-vindas de novo antes de continuar.',
}

type Errors = { firstName?: string; lastName?: string; nickname?: string; form?: string }

/**
 * Boas-vindas do adulto (Mesa da família, lote 7, prancha `BoasVindas`): três passos numerados.
 * 1. o nome (privado, do certificado) e o apelido público, conferido pela mesma régua do Auth;
 * 2. "O que você quer fazer por aqui?", em cartões na cor de cada parte (organiza o Início);
 * 3. "Como você prefere usar" (Texto maior, Legendas nos vídeos e Menos movimento), aplicado na hora.
 * O nome e o apelido gravam primeiro (`POST /api/familia/boas-vindas`, ordem do `server/welcome.ts`);
 * depois, as preferências mudadas vão por `PUT /api/members/preferences`, em melhor esforço: a falha
 * não prende ninguém, a tela só avisa que dá para ajustar em Conta e segue para o mesmo destino.
 */
export function WelcomeClient({
  viewerId,
  firstName: initialFirst,
  lastName: initialLast,
  identity,
  curso = false,
  returnTo = null,
  esperaDoAviso = AVISO_DAS_PREFERENCIAS_MS,
}: {
  /** Conta que abriu este formulário; o cookie de outra aba não muda o dono do envio. */
  viewerId: string
  /** O retorno já conferido pela página (a entrada das portas): vence o destino da resposta. */
  curso?: boolean
  returnTo?: string | null
  firstName: string
  lastName: string
  /** `null`: o Auth não respondeu; a pessoa ainda pode tentar, e o Auth decide no envio. */
  identity: AdultPublicIdentityView | null
  /** Quanto o aviso das preferências não guardadas fica antes de seguir (os testes encurtam). */
  esperaDoAviso?: number
}) {
  const ids = useId()
  const [firstName, setFirstName] = useState(initialFirst)
  const [lastName, setLastName] = useState(initialLast)
  const [nickname, setNickname] = useState(identity?.nickname ?? '')
  // A ordem do Set é a ordem em que a pessoa marcou; volta como o Auth guardou (lote 6).
  const [purposes, setPurposes] = useState<ReadonlySet<FamilyWelcomePurpose>>(() =>
    purposesForWelcomeAudience(identity?.welcomeAudience ?? null, identity?.welcomePurposes),
  )
  const [later, setLater] = useState(identity?.welcomeAudience === 'child_later')
  const audience = welcomeAudienceForPurposes(purposes, later ? 'child_later' : null)
  function toggle(value: FamilyWelcomePurpose) {
    setPurposes((current) => {
      const next = new Set(current)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })
  }
  // As preferências da conta (quem volta às boas-vindas vê o que já escolheu). Sem leitura, os
  // padrões. Só o que a pessoa mexer aqui é gravado: nada sobrescreve a Conta sem ela tocar.
  const [prefs, setPrefs] = useState<PreferenciasDeUso | null>(null)
  const mudadas = useRef<PreferenciasDeUso>({})
  useEffect(() => {
    let vivo = true
    lerPreferenciasDeUso(viewerId).then((lidas) => {
      if (vivo) setPrefs((atual) => atual ?? lidas ?? {})
    })
    return () => {
      vivo = false
    }
  }, [viewerId])
  function trocarPreferencia(key: PreferenciaDeUso, valor: boolean) {
    const proximas = { ...(prefs ?? {}), [key]: valor }
    mudadas.current = { ...mudadas.current, [key]: valor }
    setPrefs(proximas)
    aplicarPreferenciasDeUso(proximas)
  }
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [avisoDasPreferencias, setAvisoDasPreferencias] = useState(false)

  const nicknameOk =
    nickname.trim() !== '' &&
    adultNicknameIssue(normalizeAdultNickname(nickname), {
      email: '',
      firstName: firstName.trim(),
      lastName: lastName.trim(),
    }) === null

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

  /** O passo 3, depois do nome e do apelido: grava o que mudou; a falha só avisa e segue. */
  async function gravarPreferencias(destino: string) {
    if (Object.keys(mudadas.current).length > 0) {
      const guardou = await gravarPreferenciasDeUso(viewerId, mudadas.current)
      if (!guardou) {
        setAvisoDasPreferencias(true)
        await new Promise((done) => setTimeout(done, esperaDoAviso))
      }
    }
    // Navegação completa: o layout do app relê o apelido, o nome e as preferências.
    window.location.assign(destino)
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
        await gravarPreferencias(returnTo ?? body.next)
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
      className="mx-auto flex w-full max-w-[55rem] flex-col gap-7 px-4 pt-10 pb-16 sm:px-6"
      aria-labelledby={`${ids}-title`}
    >
      <div className="flex flex-col gap-2">
        <span className="sz-kicker">
          {identity?.nickname ? 'Suas preferências' : 'Primeiro acesso'}
        </span>
        <h1 id={`${ids}-title`} className="sz-h1">
          {identity?.nickname
            ? 'Seu Início'
            : curso
              ? `Que bom ter você aqui${initialFirst ? ', ' + initialFirst : ''}!`
              : 'Boas-vindas!'}
        </h1>
        <p className="sz-lead m-0">
          {curso
            ? 'Confira como seu nome vai aparecer no certificado. Você pode estudar sem cadastrar uma criança.'
            : 'Três coisas e a sua área fica do seu jeito.'}
        </p>
      </div>

      <Passo numero={1} titulo="Como você se chama" tituloId={`${ids}-voce`}>
        <p className="m-0 text-muted-foreground text-xs">
          Use o nome que deve aparecer no certificado. Na comunidade, aparece o apelido.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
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
        <div className="flex flex-col gap-1.5">
          <Field id={`${ids}-nickname`} label="Apelido público" error={errors.nickname}>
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
              aria-describedby={[
                describedBy(`${ids}-nickname`, { error: !!errors.nickname }),
                `${ids}-nickname-nota`,
                nicknameOk && !errors.nickname ? `${ids}-nickname-ok` : '',
              ]
                .filter(Boolean)
                .join(' ')}
              className={inputClass(!!errors.nickname)}
            />
          </Field>
          {nicknameOk && !errors.nickname ? (
            <span
              id={`${ids}-nickname-ok`}
              className="flex items-start gap-2 font-extrabold text-(--ok) text-xs"
            >
              <CircleCheck aria-hidden="true" className="mt-0.5 size-4 flex-none" />
              Disponível. É assim que os outros adultos vão ver você.
            </span>
          ) : null}
          <span id={`${ids}-nickname-nota`} className="text-muted-foreground text-xs">
            Seu e-mail e seu nome nunca viram apelido.
          </span>
        </div>
        {identity?.nicknameModerated ? (
          <AuthAlert tone="info" live={false}>
            A equipe tirou o apelido anterior. Escolha outro antes de participar da Comunidade.
          </AuthAlert>
        ) : null}
      </Passo>

      <details open={!curso} className={curso ? 'grid gap-4' : undefined}>
        <summary className={curso ? 'sz-link cursor-pointer py-3' : 'hidden'}>
          Personalizar minha experiência · opcional
        </summary>
        <div className="flex flex-col gap-7">
          <Passo
            numero={2}
            titulo="O que você quer fazer por aqui?"
            tituloId={`${ids}-proposito`}
            grupo
          >
            <p id={`${ids}-proposito-dica`} className="m-0 text-muted-foreground text-xs">
              Marque quantas quiser. Você pode estudar sem cadastrar uma criança e mudar de ideia
              depois.
            </p>
            <div className="grid gap-3.5 md:grid-cols-3">
              {PURPOSES.map(({ value, icon: Icon, label, text, parte }) => {
                const checked = purposes.has(value)
                return (
                  <label
                    key={value}
                    className={cn(
                      parte,
                      'flex cursor-pointer flex-col gap-2.5 rounded-[18px] border-2 bg-(--parte-suave) p-4 transition-colors',
                      'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-2',
                      checked ? 'border-(--parte)' : 'border-transparent',
                    )}
                  >
                    <input
                      type="checkbox"
                      name={`${ids}-purpose`}
                      value={value}
                      checked={checked}
                      onChange={() => toggle(value)}
                      aria-describedby={`${ids}-proposito-dica`}
                      className="peer sr-only"
                    />
                    <span className="flex items-center justify-between gap-3">
                      <span aria-hidden="true" className="sz-ico sz-ico-forte">
                        <Icon />
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          'grid size-6 shrink-0 place-items-center rounded-[7px] border-2',
                          checked
                            ? 'border-(--parte) bg-(--parte) text-(--pen-cartao)'
                            : 'border-input bg-card',
                        )}
                      >
                        {checked ? <Check className="size-4" strokeWidth={3} /> : null}
                      </span>
                    </span>
                    <span className="sz-h4 text-foreground">{label}</span>
                    <span className="text-foreground text-xs">{text}</span>
                  </label>
                )
              })}
            </div>
            {purposes.has('acompanhar') ? (
              <fieldset className="grid gap-1">
                <legend className="font-bold">Quando quer cadastrar a criança?</legend>
                {([false, true] as const).map((depois) => (
                  <label
                    key={String(depois)}
                    className="flex min-h-11 cursor-pointer items-center gap-3"
                  >
                    <input
                      type="radio"
                      name={`${ids}-quando`}
                      checked={later === depois}
                      disabled={busy}
                      onChange={() => setLater(depois)}
                    />
                    {depois ? 'Mais tarde, quero começar por mim' : 'Agora'}
                  </label>
                ))}
              </fieldset>
            ) : null}
          </Passo>

          <Passo numero={3} titulo="Como você prefere usar" tituloId={`${ids}-uso`}>
            <p className="m-0 text-muted-foreground text-xs">
              Vale em todas as telas e nas aulas. Ligue só o que ajudar.
            </p>
            <PreferenciasDeUsoCampos
              opcoes={PREFERENCIAS}
              valores={prefs}
              onChange={trocarPreferencia}
              disabled={busy}
              variante="caixas"
            />
          </Passo>
        </div>
      </details>

      <div className="flex flex-col gap-3">
        {errors.form ? <AuthAlert tone="error">{errors.form}</AuthAlert> : null}
        {avisoDasPreferencias ? (
          <AuthAlert tone="info">
            Não deu para guardar como você prefere usar agora. Dá para ajustar depois, em Conta.
          </AuthAlert>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 min-w-0 flex-[1_1_20rem] text-muted-foreground text-xs">
            {audience === 'child_later'
              ? 'Você pode cadastrar a criança depois, em Minha família.'
              : audience === 'me_and_child_now' && !returnTo
                ? 'Como você marcou “Acompanhar uma criança”, o próximo passo é cadastrar o perfil dela.'
                : null}
          </p>
          <button
            type="submit"
            disabled={busy}
            aria-busy={busy || undefined}
            className="sz-btn min-h-[3rem] px-7 text-[1.05rem] max-sm:w-full"
          >
            {identity?.nickname
              ? 'Salvar alterações'
              : curso
                ? returnTo?.endsWith('/comecar')
                  ? 'Começar a primeira aula'
                  : 'Abrir meu curso'
                : 'Começar'}
          </button>
        </div>
      </div>
    </form>
  )
}

/** Um passo numerado da prancha: o número no marinho, o título e o conteúdo ao lado. */
function Passo({
  numero,
  titulo,
  tituloId,
  grupo = false,
  children,
}: {
  numero: number
  titulo: string
  tituloId: string
  /** O passo é uma pergunta de marcar: vira `role="group"` com o título como nome. */
  grupo?: boolean
  children: ReactNode
}) {
  const conteudo = (
    <>
      <h2 id={tituloId} className="sz-h2 max-sm:pl-12">
        <span className="sr-only">Passo {numero}: </span>
        {titulo}
      </h2>
      {children}
    </>
  )
  return (
    <section
      aria-labelledby={tituloId}
      className="sz-card relative grid grid-cols-[minmax(0,1fr)] gap-3.5 p-4 sm:grid-cols-[2.45rem_minmax(0,1fr)] sm:gap-5 sm:p-7"
    >
      <span
        aria-hidden="true"
        className="grid size-9 place-items-center rounded-full bg-(--parte-conta) max-sm:absolute max-sm:top-4 max-sm:left-4 font-black text-(--pen-cartao) sm:size-10"
      >
        {numero}
      </span>
      {grupo ? (
        <div role="group" aria-labelledby={tituloId} className="flex min-w-0 flex-col gap-4">
          {conteudo}
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-4">{conteudo}</div>
      )}
    </section>
  )
}
