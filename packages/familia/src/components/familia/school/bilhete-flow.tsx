'use client'

import type { ProfileMergeView } from '@sistemazero/core/profile-merge'
import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Check, Info } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ConfirmIdentityForm } from '@/app/(app)/minha-familia/confirmar/confirm-form'
import { AuthAlert, Field, inputClass, LiveMessage } from '@/components/community/auth/auth-fields'
import { firstName } from '@/lib/child-school'
import { cn } from '@/lib/cn'
import { loginWithNext } from '@/lib/login-next'
import {
  birthDateIso,
  keepTicketCode,
  maskBirthDate,
  orderProfileOptions,
  TICKET_STORAGE_KEY,
  type TicketProfileOption,
  ticketCodeFromHash,
  ticketErrorText,
} from '@/lib/school-ticket'
import { ProfileMergeFlow } from './profile-merge-flow'
import { SchoolAgreements } from './school-agreements'
import { SchoolSeesCards } from './school-sees'

type Step = 1 | 2 | 3

interface Checked {
  name: string
  className: string
  institutionName: string
}

interface Done {
  mode: 'link_existing' | 'take_provisional'
  profileId: string
  schoolSynced: boolean
  /** O resgate já tinha sido feito por esta conta (a conferência devolveu `redeemed`). */
  replay: boolean
  className: string
  institutionName: string
  /** O nome que a família deu ao perfil escolhido (ligar), ou o do aluno (assumir). */
  profileName: string | null
}

const STEPS: { step: Step; label: string }[] = [
  { step: 1, label: 'Bilhete' },
  { step: 2, label: 'Perfil' },
  { step: 3, label: 'Pronto' },
]

/** O passo de agora no topo: número, nome e estado em texto (nunca só a cor). */
export function TicketSteps({ current }: { current: Step }) {
  return (
    <ol className="m-0 flex list-none flex-wrap items-center gap-x-3 gap-y-2 p-0">
      {STEPS.map((item, index) => {
        const done = item.step < current
        const now = item.step === current
        return (
          <li key={item.step} className="flex items-center gap-3">
            {index > 0 ? (
              <span aria-hidden="true" className="hidden h-0.5 w-8 bg-border sm:block" />
            ) : null}
            <span
              className="flex items-center gap-2 font-bold text-sm"
              aria-current={now ? 'step' : undefined}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-8 items-center justify-center rounded-full border-2 text-sm',
                  done && 'border-(--pen-ok-texto) bg-(--sucesso-tint) text-(--pen-ok-texto)',
                  now && 'border-primary bg-primary text-primary-foreground',
                  !done && !now && 'border-border text-muted-foreground',
                )}
              >
                {done ? <Check className="size-4" /> : item.step}
              </span>
              {item.label}
              <span className="sr-only">{done ? ' (feito)' : now ? ' (agora)' : ''}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * O primeiro acesso com o bilhete da escola (lote F, telas F1, F2 e F3 do canvas):
 * 1. o código (do papel ou do QR, que traz o código depois de `#`) e a data de nascimento: só depois
 *    de os dois conferirem aparecem o nome, a turma e a escola;
 * 2. qual perfil segue: ligar um perfil que a família já tem (o da escola é arquivado, sem somar) ou
 *    assumir o perfil que a escola criou, como mais um filho. Nada se junta sozinho. Revisão final:
 *    se o perfil da escola já tem atividades, o Auth recusa ligar (`SCHOOL_PROVISIONAL_HAS_WORK`) e a
 *    tela oferece usar o perfil da escola;
 * 3. pronto: o que a escola vê e não vê e os combinados com a escola ("Feita antes" desligado até a
 *    família ligar; a conversa com o Zappy pela regra da escola).
 * O resgate pede login recente: o "entre de novo" abre a confirmação aqui mesmo e refaz o pedido sem
 * perder o que foi digitado. Revisão do lote F: os filhos que não deu para ler (`profiles: null`) são
 * um estado próprio, nunca uma lista vazia (sem "assumir o perfil da escola"); a sessão que acabou
 * leva ao login com a volta ao bilhete, e o código fica guardado só nesta aba.
 */
export function BilheteFlow({
  parentName,
  profiles,
}: {
  parentName: string
  /** Os perfis que o adulto organiza (os que a escola pode usar); `null` = não deu para ler agora. */
  profiles: readonly TicketProfileOption[] | null
}) {
  const [step, setStep] = useState<Step>(1)
  const [code, setCode] = useState('')
  const [birth, setBirth] = useState('')
  const [codeError, setCodeError] = useState('')
  const [birthError, setBirthError] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState<Checked | null>(null)
  const [choice, setChoice] = useState<string | null>(null)
  const [reauth, setReauth] = useState(false)
  /** Revisão final: o perfil da escola já tem atividades; só ele pode seguir (nada se perde). */
  const [schoolHasWork, setSchoolHasWork] = useState(false)
  // Lote M: o perfil da escola com trabalho abre a junção com a prévia (o bilhete segue aberto até o
  // passo do vínculo).
  const [merge, setMerge] = useState<ProfileMergeView | null>(null)
  /** A conferência disse que a junção está ligada (desligada, a tela fica igual à de antes). */
  const [mergeAvailable, setMergeAvailable] = useState(false)
  const [done, setDone] = useState<Done | null>(null)
  const [live, setLive] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  // O código do QR (depois de `#`) ou o guardado nesta aba antes de entrar. Sai do endereço na hora.
  useEffect(() => {
    let found = ticketCodeFromHash(window.location.hash)
    if (window.location.hash) window.history.replaceState(window.history.state, '', '/bilhete')
    try {
      const kept = window.sessionStorage.getItem(TICKET_STORAGE_KEY)
      window.sessionStorage.removeItem(TICKET_STORAGE_KEY)
      found ??= kept ? ticketCodeFromHash(`codigo=${kept}`) : null
    } catch {
      // Sem armazenamento (aba privada, bloqueio): segue sem o código guardado.
    }
    if (found) setCode(found)
  }, [])

  useEffect(() => {
    if (step > 1) headingRef.current?.focus()
  }, [step])

  const birthIso = birthDateIso(birth)
  const options = checked && birthIso && profiles ? orderProfileOptions(profiles, birthIso) : []
  const matches = options.filter((option) => option.sameBirthDate).length
  const student = checked ? firstName(checked.name) : ''

  /** A sessão acabou: o código fica só nesta aba e o login volta ao bilhete (nunca na URL). */
  function goToLogin() {
    try {
      keepTicketCode(window.sessionStorage, code)
    } catch {
      // Sem armazenamento: a pessoa digita o código de novo depois de entrar.
    }
    window.location.replace(loginWithNext('/bilhete'))
  }

  /** Ler os filhos de novo: o código fica nesta aba e a página é lida outra vez. */
  function retryProfiles() {
    try {
      keepTicketCode(window.sessionStorage, code)
    } catch {
      // Sem armazenamento: a pessoa digita o código de novo.
    }
    window.location.reload()
  }

  async function check(event: React.FormEvent) {
    event.preventDefault()
    // Lote M: um bilhete conferido de novo nunca herda a junção do anterior.
    setMerge(null)
    setError('')
    setCodeError('')
    setBirthError('')
    const compact = code.replace(/[\s-]/g, '')
    if (compact.length !== 8) setCodeError('Digite as oito letras e números do bilhete.')
    if (!birthIso) setBirthError('Digite a data como está no cadastro da escola: dia/mês/ano.')
    if (compact.length !== 8 || !birthIso) return
    setBusy(true)
    try {
      const res = await fetch('/api/familia/bilhete/conferir', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code, birthDate: birthIso }),
      })
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null
      if (!res.ok) {
        const errorCode = (body?.error as { code?: string } | undefined)?.code ?? ''
        if (errorCode === 'UNAUTHENTICATED') return goToLogin()
        setError(ticketErrorText(errorCode))
        return
      }
      const found = body?.student as Checked | undefined
      if (body?.status === 'redeemed' && typeof body.profileId === 'string' && found) {
        // O mesmo adulto já tinha feito este primeiro acesso: mostra o que já vale, com o resultado
        // de verdade da correção da matrícula (o BFF a refaz ao ligar o perfil da família).
        setDone({
          mode: body.mode === 'take_provisional' ? 'take_provisional' : 'link_existing',
          profileId: body.profileId,
          schoolSynced: body.schoolSynced === true,
          replay: true,
          className: found.className,
          institutionName: found.institutionName,
          profileName: profiles?.find((p) => p.id === body.profileId)?.name ?? null,
        })
        setStep(3)
        setLive('Este bilhete já foi usado por você. Veja o que já vale.')
        return
      }
      if (!found) {
        setError(ticketErrorText(''))
        return
      }
      setChecked(found)
      // Lote M: só a conferência com a junção ligada no Auth muda a frase do "O que acontece".
      setMergeAvailable(body?.profileMergeAvailable === true)
      // Sem os filhos lidos, nada é escolhido (nem o perfil da escola): a tela pede para tentar de novo.
      const sameBirth = profiles
        ? orderProfileOptions(profiles, birthIso).filter((option) => option.sameBirthDate)
        : []
      setChoice(
        profiles === null
          ? null
          : profiles.length === 0
            ? 'novo'
            : sameBirth.length === 1
              ? (sameBirth[0]?.id ?? null)
              : null,
      )
      setStep(2)
      setLive(`O bilhete conferiu: ${found.name}, ${found.className}.`)
    } catch {
      setError('Não foi possível conectar. Confira a internet e tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  /** `chosen` vem do botão "Usar o perfil da escola" (a escolha nova ainda não está no estado). */
  async function redeem(chosen: string | null = choice) {
    if (!checked || !birthIso || !chosen || profiles === null) return
    setError('')
    setBusy(true)
    try {
      const linking = chosen !== 'novo'
      const res = await fetch('/api/familia/bilhete/resgatar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          code,
          birthDate: birthIso,
          mode: linking ? 'link_existing' : 'take_provisional',
          ...(linking ? { profileId: chosen } : {}),
        }),
      })
      const body = (await res.json().catch(() => null)) as Record<string, unknown> | null
      if (!res.ok) {
        const errorCode = (body?.error as { code?: string } | undefined)?.code ?? ''
        if (errorCode === 'UNAUTHENTICATED') return goToLogin()
        if (errorCode === 'PARENT_REAUTH_REQUIRED') {
          setReauth(true)
          setLive('Para fazer o primeiro acesso, confirme que é você.')
          return
        }
        // O perfil da escola já tem atividades: ligar outro perfil deixaria o trabalho preso a ele.
        // A tela explica e oferece usar o perfil da escola (a escolha passa para ele).
        if (errorCode === 'SCHOOL_PROVISIONAL_HAS_WORK') {
          setReauth(false)
          setSchoolHasWork(true)
          setChoice('novo')
          setLive(`O perfil da escola já tem atividades de ${student}. Use o perfil da escola.`)
          return
        }
        // Qualquer outra recusa (também depois de confirmar que é você): a confirmação sai e a frase
        // aparece junto da escolha, que continua marcada.
        setReauth(false)
        // Lote M: o nascimento diferente e a junção em andamento chegam com a frase do Auth.
        const message = (body?.error as { message?: string } | undefined)?.message
        setError(ticketErrorText(errorCode, message))
        return
      }
      setReauth(false)
      if (body?.merge && typeof body.merge === 'object') {
        setSchoolHasWork(false)
        setMerge(body.merge as ProfileMergeView)
        setLive(
          `O perfil da escola já tem atividades de ${student}. Veja o que vem dele antes de juntar.`,
        )
        return
      }
      setDone({
        mode: body?.mode === 'take_provisional' ? 'take_provisional' : 'link_existing',
        profileId: String(body?.profileId ?? ''),
        schoolSynced: body?.schoolSynced !== false,
        replay: false,
        className: checked.className,
        institutionName: checked.institutionName,
        profileName: linking ? (profiles.find((p) => p.id === chosen)?.name ?? null) : null,
      })
      setStep(3)
      setLive(`Pronto: ${student} está na escola.`)
    } catch {
      setReauth(false)
      setError('Não foi possível conectar. Confira a internet e tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  /**
   * Lote M: a junção que não deu (ou que não anda mais) oferece o caminho de antes: usar o perfil
   * que a escola criou, como mais um filho. A junção sai da tela antes do resgate.
   */
  function takeSchoolProfile() {
    setMerge(null)
    setChoice('novo')
    void redeem('novo')
  }

  function another() {
    setMerge(null)
    setStep(1)
    setCode('')
    setBirth('')
    setChecked(null)
    setChoice(null)
    setSchoolHasWork(false)
    setDone(null)
    setError('')
    setLive('Pronto para outro bilhete.')
  }

  return (
    <div className="flex flex-col gap-6">
      <LiveMessage message={live} />
      <TicketSteps current={step} />
      {step === 1 ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <form onSubmit={check} noValidate className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-col gap-2">
              <h1 className="sz-h1">Bilhete da escola</h1>
              <p className="sz-lead">
                Digite o código que veio no bilhete e a data de nascimento do aluno.
              </p>
            </div>
            <div className="sz-card flex flex-col gap-5 p-5 sm:p-6">
              {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
              <Field
                id="bilhete-codigo"
                label="Código do bilhete"
                hint="Oito letras e números, como está no papel. Pode digitar sem o traço."
                error={codeError || undefined}
              >
                <input
                  id="bilhete-codigo"
                  name="codigo"
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase().slice(0, 12))}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-invalid={Boolean(codeError) || undefined}
                  aria-describedby={`bilhete-codigo-dica${codeError ? ' bilhete-codigo-erro' : ''}`}
                  className={cn(
                    inputClass(Boolean(codeError)),
                    'font-[family-name:var(--font-display)] text-2xl tracking-[0.08em]',
                  )}
                />
              </Field>
              <Field
                id="bilhete-nascimento"
                label="Data de nascimento do aluno"
                hint="A mesma que a escola tem no cadastro."
                error={birthError || undefined}
              >
                <input
                  id="bilhete-nascimento"
                  name="nascimento"
                  value={birth}
                  onChange={(event) => setBirth(maskBirthDate(event.target.value))}
                  inputMode="numeric"
                  placeholder="dd/mm/aaaa"
                  autoComplete="off"
                  aria-invalid={Boolean(birthError) || undefined}
                  aria-describedby={`bilhete-nascimento-dica${birthError ? ' bilhete-nascimento-erro' : ''}`}
                  className={inputClass(Boolean(birthError))}
                />
              </Field>
              <p className="flex items-start gap-3 rounded-2xl bg-(--acao-tint) px-4 py-3 text-sm">
                <Info className="mt-0.5 size-5 shrink-0 text-(--acao-texto)" aria-hidden="true" />O
                nome do aluno só aparece depois que os dois conferem. Assim, um bilhete perdido não
                mostra a criança a ninguém.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-muted-foreground text-sm">
                Perdeu o bilhete? Peça outro à secretaria da escola.
              </p>
              <button
                type="submit"
                disabled={busy}
                aria-busy={busy || undefined}
                className="sz-btn min-h-12 px-6"
              >
                Continuar
              </button>
            </div>
          </form>
          <aside className="sz-palco flex flex-col gap-4 rounded-[1.4rem] p-6">
            <span className="sz-chip sz-chip-novo self-start">Para a família</span>
            <h2 className="sz-h2">Com o primeiro acesso, você</h2>
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {[
                'Vê as atividades da escola e como o seu filho está indo',
                'Lê os recados da professora',
                'Decide o que a escola pode saber do que ele faz em casa',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 size-5 shrink-0 text-(--cta)" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <hr className="sz-divider" />
            <p className="text-sm opacity-90">
              O acesso da escola já está pago pela escola. Ninguém precisa comprar nada.
            </p>
          </aside>
        </div>
      ) : null}

      {step === 2 && checked ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="flex flex-col gap-2">
              <span className="sz-chip sz-chip-acao self-start">
                {checked.institutionName} · {checked.className}
              </span>
              <h1 ref={headingRef} tabIndex={-1} className="sz-h1 outline-none">
                Bilhete de {checked.name}
              </h1>
              <p className="sz-lead">
                {profiles === null
                  ? `Para escolher o perfil de ${student}, a página precisa dos perfis da sua família.`
                  : profiles.length === 0
                    ? `O perfil que a escola criou para ${student} passa a fazer parte da sua família.`
                    : matches === 1
                      ? `Na sua família já existe um perfil que pode ser o de ${student}. Qual deles a escola deve usar?`
                      : `Se ${student} já tem um perfil na sua família, escolha qual a escola deve usar.`}
              </p>
            </div>
            {merge ? (
              <ProfileMergeFlow
                key={merge.runId}
                initial={merge}
                confirmNext="/minha-familia"
                onRestart={() => {
                  setMerge(null)
                  void redeem()
                }}
                onUseSchoolProfile={takeSchoolProfile}
              />
            ) : profiles === null ? (
              <div className="sz-card flex flex-col items-start gap-4 p-5 sm:p-6">
                <AuthAlert tone="error">
                  Não deu para carregar os seus filhos agora. Tente de novo.
                </AuthAlert>
                <button type="button" onClick={retryProfiles} className="sz-btn min-h-12 px-6">
                  Tentar de novo
                </button>
              </div>
            ) : reauth ? (
              <div className="sz-card flex flex-col gap-4 p-5 sm:p-6">
                <h2 className="sz-h3">Confirme que é você</h2>
                <p className="text-muted-foreground text-sm">
                  O primeiro acesso mexe no perfil de uma criança. Por isso pedimos a sua senha ou
                  um código no seu e-mail. O que você escolheu continua aqui.
                </p>
                <ConfirmIdentityForm next="/bilhete" onConfirmed={() => void redeem()} />
              </div>
            ) : (
              <fieldset className="sz-card m-0 flex flex-col gap-3 p-5 sm:p-6">
                <legend className="sr-only">Qual perfil a escola deve usar</legend>
                {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
                {schoolHasWork ? (
                  <div className="flex flex-col items-start gap-3">
                    <AuthAlert tone="info">
                      O perfil que a escola criou para {student} já tem atividades feitas na escola.
                      Se outro perfil seguir, essas atividades ficam presas no perfil da escola.
                      Para não perder nada, use o perfil da escola.
                    </AuthAlert>
                    <button
                      type="button"
                      disabled={busy}
                      aria-busy={busy || undefined}
                      onClick={() => void redeem('novo')}
                      className="sz-btn min-h-12 px-6"
                    >
                      Usar o perfil da escola
                    </button>
                  </div>
                ) : null}
                {options.map((option) => (
                  <ProfileRadio
                    key={option.id}
                    id={option.id}
                    disabled={schoolHasWork}
                    checked={choice === option.id}
                    onChange={setChoice}
                    title={`${option.nickname ?? option.name} · perfil ${option.sameBirthDate ? `de ${student} ` : ''}na família`}
                    text={[
                      option.nickname ? option.name : null,
                      option.age !== null
                        ? `${option.age} ${option.age === 1 ? 'ano' : 'anos'}`
                        : null,
                      `${student} continua com um perfil só: as atividades da escola entram nele, e o que faz em casa continua só da família.`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                    initial={(option.nickname ?? option.name).slice(0, 1).toUpperCase()}
                  />
                ))}
                <ProfileRadio
                  id="novo"
                  checked={choice === 'novo'}
                  onChange={setChoice}
                  title={
                    profiles.length === 0 ? `Usar o perfil da escola` : `Nenhum destes é ${student}`
                  }
                  text={`O perfil que a escola criou passa a fazer parte da sua família, como mais um filho. Ele passa a contar entre os filhos da sua conta.`}
                  initial="+"
                />
              </fieldset>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep(1)
                  setReauth(false)
                  setSchoolHasWork(false)
                  // Lote M: voltar ao bilhete tira a junção da tela (ela segue no Auth até vencer).
                  setMerge(null)
                  setError('')
                }}
                className="sz-btn-outline min-h-12 px-6"
              >
                Voltar
              </button>
              {/* Com a junção na tela, quem decide é ela (o "Continuar" do bilhete sai). */}
              {reauth || profiles === null || merge ? null : (
                <button
                  type="button"
                  disabled={busy || !choice}
                  aria-busy={busy || undefined}
                  onClick={() => void redeem()}
                  className="sz-btn min-h-12 px-6"
                >
                  {choice && choice !== 'novo'
                    ? `Continuar com ${options.find((o) => o.id === choice)?.nickname ?? options.find((o) => o.id === choice)?.name ?? 'este perfil'}`
                    : choice === 'novo'
                      ? 'Continuar com o perfil da escola'
                      : 'Escolha um perfil para continuar'}
                </button>
              )}
            </div>
          </div>
          <aside className="flex flex-col gap-4">
            {profiles === null ? null : (
              <section aria-labelledby="o-que-acontece" className="sz-card flex flex-col gap-3 p-5">
                <h2 id="o-que-acontece" className="sz-h3">
                  O que acontece
                </h2>
                <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
                  {(choice === 'novo'
                    ? [
                        `O perfil que a escola criou passa a ser da sua família, com o que ${student} já fez para a escola`,
                        'Você fica responsável pelo perfil. A escola não passa a mandar nele',
                        'Ele passa a contar entre os filhos da sua conta',
                      ]
                    : [
                        `${student} fica com um perfil só, na escola e em casa`,
                        // Lote M: a frase nova só com a junção ligada; desligada, a de antes.
                        mergeAvailable
                          ? `O perfil que a escola criou é arquivado. Se ${student} já fez atividades nele na escola, mostramos antes o que vem dele e você decide, sem perder nada`
                          : `O perfil que a escola criou é arquivado. Se ${student} já fez atividades nele na escola, avisamos antes e você usa o perfil da escola, para não perder nada`,
                        'Você continua responsável pelo perfil. A escola não passa a mandar nele',
                        'Cursos, conquistas e projetos de casa continuam como estão',
                      ]
                  ).map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-(--pen-ok-texto)"
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="flex items-start gap-3 rounded-2xl bg-(--acao-tint) px-4 py-3 text-sm">
              <Info className="mt-0.5 size-5 shrink-0 text-(--acao-texto)" aria-hidden="true" />
              Tem outro filho com bilhete da escola? Você faz o dele em seguida, com o código que
              veio no papel dele.
            </p>
          </aside>
        </div>
      ) : null}

      {step === 3 && done ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 ref={headingRef} tabIndex={-1} className="sz-h1 outline-none">
              {done.replay
                ? 'Este bilhete já foi usado por você'
                : `Pronto: ${student || 'seu filho'} está na escola`}
            </h1>
            <p className="sz-lead">
              {done.mode === 'link_existing'
                ? `${done.profileName ?? 'O perfil escolhido'} agora faz as atividades da ${done.institutionName}, ${done.className}, no mesmo perfil de casa.`
                : `O perfil que a escola criou agora é da sua família e segue nas atividades da ${done.institutionName}, ${done.className}.`}
            </p>
          </div>
          {done.schoolSynced ? null : (
            <AuthAlert tone="info">
              A escola ainda vai atualizar a matrícula para este perfil. As atividades e os recados
              aparecem em Minha família assim que ela atualizar.
            </AuthAlert>
          )}
          <SchoolSeesCards name={student || 'seu filho'} />
          <SchoolAgreements profileId={done.profileId} name={student || 'seu filho'} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={another} className="sz-btn-outline min-h-12 px-6">
              Fazer outro bilhete
            </button>
            <Link
              href={`/minha-familia/crianca/${encodeURIComponent(done.profileId)}?aba=escola`}
              className="sz-btn min-h-12 px-6"
            >
              Ir para Minha família
            </Link>
          </div>
        </div>
      ) : null}
      <span className="sr-only">Conta de {parentName}</span>
    </div>
  )
}

function ProfileRadio({
  id,
  checked,
  onChange,
  title,
  text,
  initial,
  disabled = false,
}: {
  id: string
  checked: boolean
  onChange: (id: string) => void
  title: string
  text: string
  initial: string
  disabled?: boolean
}) {
  return (
    <label
      className={cn(
        'flex items-start gap-4 rounded-2xl border-2 p-4',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        checked ? 'border-primary bg-(--acao-tint)' : 'border-border',
      )}
    >
      <input
        type="radio"
        name="perfil-da-escola"
        value={id}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(id)}
        className="mt-1 size-5 shrink-0 accent-(--primary)"
      />
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted font-extrabold"
      >
        {initial}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="mt-1 block text-muted-foreground text-sm">{text}</span>
      </span>
    </label>
  )
}
