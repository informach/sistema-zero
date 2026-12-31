'use client'

import type { AdultPublicIdentityView } from '@sistemazero/core/family-membership'
import {
  ADULT_NICKNAME_ISSUES,
  ADULT_NICKNAME_MAX,
  ADULT_NICKNAME_MIN,
  adultNicknameIssue,
  type FamilyWelcomePurpose,
  normalizeAdultNickname,
  purposesForWelcomeAudience,
  welcomeAudienceForPurposes,
} from '@sistemazero/core/family-membership/nickname'
import { BookOpen, Check, ChevronDown, type LucideIcon, Sparkles, Users } from 'lucide-react'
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
import type { boasVindasCurso } from '@/lib/entrada-curso'
import { useInterativo } from '@/lib/use-interativo'
import { type OrigemDaEdicao, proximoPasso, voltaDaEdicao } from '@/lib/welcome-next'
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
    text: 'Estudar no meu ritmo e descobrir como lidar com as frustrações e os combinados sobre telas.',
    parte: 'sz-parte-aprender',
  },
  {
    value: 'criar',
    icon: Sparkles,
    label: WELCOME_PURPOSE_LABELS.criar,
    text: 'Dar vida a uma ideia, desenhar uma rotina ou inventar um jogo em família.',
    parte: 'sz-parte-criar',
  },
  {
    value: 'acompanhar',
    icon: Users,
    label: WELCOME_PURPOSE_LABELS.acompanhar,
    text: 'Ver o que meu filho aprende e conversar com ele sobre como resolveu cada desafio.',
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
 * 2. "Por onde você quer começar?", em cartões na cor de cada parte (organiza o Início);
 * 3. "Leitura e vídeos" (Texto maior, Legendas nos vídeos e Menos movimento), aplicado na hora.
 * O nome e o apelido gravam primeiro (`POST /api/familia/boas-vindas`, ordem do `server/welcome.ts`);
 * depois, as preferências mudadas vão por `PUT /api/members/preferences`, em melhor esforço: a falha
 * não prende ninguém, a tela só avisa que dá para ajustar em Conta e segue para o mesmo destino.
 */
export function WelcomeClient({
  viewerId,
  firstName: initialFirst,
  lastName: initialLast,
  identity,
  origem = 'inicio',
  curso = null,
  returnTo = null,
  esperaDoAviso = AVISO_DAS_PREFERENCIAS_MS,
}: {
  /** Conta que abriu este formulário; o cookie de outra aba não muda o dono do envio. */
  viewerId: string
  origem?: OrigemDaEdicao
  curso?: ReturnType<typeof boasVindasCurso>
  /** O retorno já conferido pela página tem prioridade sobre as preferências. */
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
  const editar = Boolean(identity?.nickname)
  const { acao, destino } = proximoPasso({ origem, returnTo, editar, purposes, audience })
  const assinatura = returnTo?.startsWith('/conta/assinar')
  const primeiroNome = initialFirst.trim().split(/\s+/u)[0]
  function toggle(value: FamilyWelcomePurpose) {
    setPurposes((current) => {
      const next = new Set(current)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })
  }
  // As preferências da conta (quem volta às boas-vindas vê o que já escolheu). Sem leitura, os
  // controles indisponíveis até uma nova tentativa. Só o que a pessoa mexer aqui é gravado: nada sobrescreve a Conta sem ela tocar.
  const [prefs, setPrefs] = useState<PreferenciasDeUso | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [tentativa, tentar] = useState(0)
  const mudadas = useRef<PreferenciasDeUso>({})
  useEffect(() => {
    let vivo = true
    void tentativa
    setFalhou(false)
    lerPreferenciasDeUso(viewerId).then((lidas) => {
      if (!vivo) return
      if (lidas) aplicarPreferenciasDeUso(lidas)
      setFalhou(!lidas)
      setPrefs(lidas)
    })
    return () => {
      vivo = false
    }
  }, [viewerId, tentativa])
  function trocarPreferencia(key: PreferenciaDeUso, valor: boolean) {
    const proximas = { ...(prefs ?? {}), [key]: valor }
    mudadas.current = { ...mudadas.current, [key]: valor }
    setPrefs(proximas)
    aplicarPreferenciasDeUso(proximas)
  }
  const [errors, setErrors] = useState<Errors>({})
  const pronto = useInterativo()
  const [busy, setBusy] = useState(false)
  const [avisoDasPreferencias, setAvisoDasPreferencias] = useState(false)

  const apelido = normalizeAdultNickname(nickname)
  const problema = adultNicknameIssue(apelido, {
    email: '',
    firstName: firstName.trim(),
    lastName: lastName.trim(),
  })

  /** O erro de um campo sai assim que a pessoa mexe nele (o recado velho não fica na tela). */
  function clearError(field: keyof Errors) {
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
  }

  function validate(): Errors {
    const next: Errors = {}
    if (!firstName.trim()) next.firstName = 'Escreva o seu nome.'
    if (!lastName.trim()) next.lastName = 'Escreva o seu sobrenome.'
    if (!apelido) next.nickname = 'Escolha um apelido para continuar.'
    else if (problema) next.nickname = ADULT_NICKNAME_ISSUES[problema]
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
          nickname: apelido,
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
        await gravarPreferencias(returnTo || editar ? destino : body.next)
        return
      }
      const code = body?.error?.code ?? ''
      if (code === 'ADULT_NICKNAME_REFUSED') {
        setErrors({ nickname: body?.error?.message ?? ADULT_NICKNAME_ISSUES.characters })
        requestAnimationFrame(() => document.getElementById(`${ids}-nickname`)?.focus())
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

  const preferencias = (
    <Passo numero={returnTo ? 2 : 3} titulo="Leitura e vídeos" tituloId={`${ids}-uso`}>
      <p className="m-0 text-muted-foreground text-[0.85rem]">
        Ative só o que ajudar. Você pode mudar esses ajustes em Conta.
      </p>
      {falhou ? (
        <div className="flex flex-wrap items-center gap-3">
          <p role="alert" className="text-[0.9rem]">
            Não foi possível consultar suas preferências. Você pode continuar e conferir esses
            ajustes depois em Conta.
          </p>
          <button
            type="button"
            className="sz-btn-outline min-h-11"
            disabled={!pronto || busy}
            onClick={() => tentar((n) => n + 1)}
          >
            Tentar de novo
          </button>
        </div>
      ) : (
        <PreferenciasDeUsoCampos
          opcoes={PREFERENCIAS}
          valores={prefs}
          onChange={trocarPreferencia}
          disabled={!pronto || busy}
          variante="caixas"
        />
      )}
    </Passo>
  )

  return (
    <form
      noValidate
      onSubmit={submit}
      className="mx-auto flex w-full max-w-[55rem] flex-col gap-5 px-4 pt-6 pb-10 [overflow-wrap:anywhere] sm:gap-7 sm:px-6 sm:pt-9 sm:pb-16"
      aria-labelledby={`${ids}-title`}
    >
      <div className="flex flex-col gap-2">
        {editar && !busy ? (
          <a
            className="sz-link inline-flex min-h-11 items-center self-start text-[0.9rem]"
            href={voltaDaEdicao(origem).destino}
          >
            ← Voltar para {voltaDaEdicao(origem).label} sem salvar
          </a>
        ) : null}
        <span className="sz-kicker">{editar ? 'Suas preferências' : 'Primeiro acesso'}</span>
        <h1 id={`${ids}-title`} className="sz-h1 max-sm:text-[1.55rem]">
          {editar
            ? origem === 'apelido'
              ? 'Confira seu apelido público'
              : 'Personalize seu Início'
            : `Boas-vindas${primeiroNome ? `, ${primeiroNome}` : ''}!`}
        </h1>
        {curso ? (
          <div className="mt-2 flex items-center gap-3 rounded-[18px] bg-card p-3 sm:gap-6 sm:p-4">
            <img src={curso.capa} alt="" className="w-20 shrink-0 rounded-xl sm:w-40" />
            <div className="grid gap-1">
              <span className="sz-kicker">Com {curso.nome}</span>
              <h2 className="sz-h2 max-sm:text-base">{curso.titulo}</h2>
              <p className="m-0 text-muted-foreground text-[0.85rem] max-sm:hidden">
                Confira seus dados para seguir direto para o curso.
              </p>
            </div>
          </div>
        ) : (
          <p className="sz-lead m-0">
            {editar
              ? origem === 'apelido'
                ? 'Seu apelido identifica você na Comunidade. Ao salvar, você volta à Conta para conferir quem pode ver seu perfil.'
                : 'Revise seus dados e escolha o que você quer ver primeiro.'
              : assinatura
                ? 'Confira seus dados para seguir para a assinatura. Você poderá revisar o plano antes de pagar.'
                : returnTo
                  ? 'Confira seus dados para continuar de onde parou.'
                  : 'Aqui você pode fazer seus cursos, criar projetos e trocar experiências com outras famílias. Para começar, não precisa cadastrar ninguém no Kids.'}
          </p>
        )}
      </div>

      <Passo numero={1} titulo="Seu nome e seu apelido" tituloId={`${ids}-voce`}>
        <p className="m-0 text-muted-foreground text-[0.85rem]">
          Use o nome que deve aparecer nos certificados. Na Comunidade, você se apresenta pelo
          apelido.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id={`${ids}-firstName`} label="Nome" error={errors.firstName}>
            <input
              id={`${ids}-firstName`}
              required
              readOnly={!pronto || busy}
              value={firstName}
              autoComplete="given-name"
              maxLength={100}
              onChange={(event) => {
                setFirstName(event.target.value)
                clearError('firstName')
                if (errors.nickname === ADULT_NICKNAME_ISSUES.fullName) clearError('nickname')
              }}
              aria-invalid={errors.firstName ? true : undefined}
              aria-describedby={describedBy(`${ids}-firstName`, { error: !!errors.firstName })}
              className={inputClass(!!errors.firstName)}
            />
          </Field>
          <Field id={`${ids}-lastName`} label="Sobrenome" error={errors.lastName}>
            <input
              id={`${ids}-lastName`}
              required
              readOnly={!pronto || busy}
              value={lastName}
              autoComplete="family-name"
              maxLength={100}
              onChange={(event) => {
                setLastName(event.target.value)
                clearError('lastName')
                if (errors.nickname === ADULT_NICKNAME_ISSUES.fullName) clearError('nickname')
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
              required
              readOnly={!pronto || busy}
              value={nickname}
              autoComplete="nickname"
              placeholder="Ex. Lua Azul"
              maxLength={ADULT_NICKNAME_MAX + 8}
              onChange={(event) => {
                setNickname(event.target.value)
                clearError('nickname')
              }}
              aria-invalid={errors.nickname ? true : undefined}
              aria-describedby={[
                describedBy(`${ids}-nickname`, { error: !!errors.nickname }),
                `${ids}-nickname-nota`,
              ]
                .filter(Boolean)
                .join(' ')}
              className={inputClass(!!errors.nickname)}
            />
          </Field>
          <span id={`${ids}-nickname-nota`} className="text-muted-foreground text-[0.85rem]">
            {!problema && !errors.nickname ? (
              <>
                Prévia na Comunidade · <strong>{apelido}</strong>
              </>
            ) : (
              <>
                Use de {ADULT_NICKNAME_MIN} a {ADULT_NICKNAME_MAX} caracteres. Não use nome
                completo, e-mail ou telefone.
              </>
            )}
          </span>
        </div>
        {identity?.nicknameModerated ? (
          <AuthAlert tone="info" live={false}>
            Seu apelido anterior foi removido pela equipe. Escolha outro para continuar.
          </AuthAlert>
        ) : null}
      </Passo>

      {!returnTo ? (
        <Passo numero={2} titulo="Por onde você quer começar?" tituloId={`${ids}-proposito`} grupo>
          <p id={`${ids}-proposito-dica`} className="m-0 text-muted-foreground text-[0.85rem]">
            {editar && identity?.welcomeAudience && !purposes.size
              ? 'Sem uma nova escolha, você mantém as preferências anteriores.'
              : 'Marque quantas opções quiser, em ordem de preferência. Esta etapa é opcional.'}
          </p>
          <div className="grid gap-3.5 md:grid-cols-3">
            {PURPOSES.map(({ value, icon: Icon, label, text, parte }) => {
              const checked = purposes.has(value)
              const ordem = checked && purposes.size > 1 ? [...purposes].indexOf(value) + 1 : null
              return (
                <label
                  key={value}
                  className={cn(
                    parte,
                    'flex cursor-pointer flex-col gap-2 rounded-[18px] border-2 bg-(--parte-suave) p-4 transition-colors max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:items-center max-md:gap-x-3',
                    'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-ring has-[:focus-visible]:outline-offset-2',
                    checked ? 'border-(--parte)' : 'border-transparent',
                  )}
                >
                  <input
                    disabled={!pronto || busy}
                    type="checkbox"
                    name={`${ids}-purpose`}
                    value={value}
                    checked={checked}
                    onChange={() => toggle(value)}
                    aria-describedby={`${ids}-proposito-dica`}
                    className="peer sr-only"
                  />
                  <span className="flex items-center justify-between gap-3 max-md:contents">
                    <span aria-hidden="true" className="sz-ico sz-ico-forte">
                      <Icon />
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-6 shrink-0 place-items-center rounded-[7px] border-2 max-md:col-start-3 max-md:row-start-1',
                        checked
                          ? 'border-(--parte) bg-(--parte) text-(--pen-cartao)'
                          : 'border-input bg-card',
                      )}
                    >
                      {ordem ? (
                        <strong className="text-xs">{ordem}</strong>
                      ) : checked ? (
                        <Check className="size-4" strokeWidth={3} />
                      ) : null}
                    </span>
                  </span>
                  <span className="sz-h4 text-foreground max-md:col-start-2 max-md:row-start-1">
                    <span>{label}</span>
                    {ordem ? <span className="sr-only">, opção {ordem}</span> : null}
                  </span>
                  <span className="text-foreground text-xs max-md:col-span-3">{text}</span>
                </label>
              )
            })}
          </div>
          {purposes.has('acompanhar') ? (
            <fieldset className="grid min-w-0 gap-1">
              <legend className="mb-1 font-extrabold">
                {editar
                  ? 'Quando quer acompanhar no Kids?'
                  : 'Quando você quer criar o perfil no Kids?'}
              </legend>
              {([false, true] as const).map((depois) => (
                <label
                  key={String(depois)}
                  className="flex min-h-11 cursor-pointer items-center gap-3"
                >
                  <input
                    type="radio"
                    className="size-5 shrink-0 accent-(--parte-conta)"
                    name={`${ids}-quando`}
                    checked={later === depois}
                    disabled={!pronto || busy}
                    onChange={() => setLater(depois)}
                  />
                  {depois ? 'Mais tarde, quero começar por mim' : 'Agora'}
                </label>
              ))}
            </fieldset>
          ) : null}
        </Passo>
      ) : null}

      {returnTo ? (
        <details className="group">
          <summary className="sz-link flex min-h-11 cursor-pointer list-none items-center gap-2 py-2">
            <ChevronDown aria-hidden className="size-5 shrink-0 group-open:rotate-180" />
            Ajustar texto, legendas e movimento (opcional)
          </summary>
          <div className="pt-3">{preferencias}</div>
        </details>
      ) : (
        preferencias
      )}

      <div className="flex flex-col gap-3">
        {errors.form ? <AuthAlert tone="error">{errors.form}</AuthAlert> : null}
        {avisoDasPreferencias ? (
          <AuthAlert tone="info">
            Não deu para guardar como você prefere usar agora. Dá para ajustar depois, em Conta.
          </AuthAlert>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="status"
            className="min-w-0 text-muted-foreground text-[0.85rem] empty:hidden sm:flex-1"
          >
            {returnTo || editar
              ? editar
                ? `Depois de salvar, você volta para ${voltaDaEdicao(origem).label}.`
                : null
              : audience === 'child_later'
                ? 'Quando quiser, crie o perfil no Kids em Minha família.'
                : audience === 'me_and_child_now'
                  ? 'Na próxima tela, você pode conferir o acesso ao Kids e criar um perfil para seu filho.'
                  : purposes.size === 0
                    ? 'Ainda em dúvida? Explore o Família no seu ritmo.'
                    : null}
          </div>
          <button
            type="submit"
            disabled={!pronto || busy}
            aria-busy={busy || undefined}
            className="sz-btn ml-auto min-h-[3rem] max-w-full whitespace-normal px-5 text-center text-[1.05rem] max-sm:w-full"
          >
            {!pronto ? 'Preparando…' : busy ? 'Salvando…' : acao}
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
