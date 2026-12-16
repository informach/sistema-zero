'use client'

import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { ArrowLeft, KeyRound, LockKeyhole } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  CONNECTION_ERROR,
  enterStudyProfile,
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@/lib/study-access-client'
import { AUTH_CARD } from './auth-card'

/** O fim é exclusivo. À meia-noite, mostre o último dia de uso, como no Família. */
function accessEndLabel(expiresAt: string): string {
  const end = Date.parse(expiresAt)
  const day = (instant: number) =>
    new Date(instant).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      timeZone: 'America/Sao_Paulo',
    })
  const lastDay = day(end - 1)
  return lastDay === day(end) ? lastDay : `${lastDay}, à meia-noite`
}

/** Os links do pé com alvo de toque de 44px, sem perder a cara de link. */
const FOOT_LINK = 'inline-flex min-h-11 items-center underline underline-offset-4'

/**
 * O erro que é do CÓDIGO (fica preso ao campo, com `aria-invalid`) separado do que é da conexão
 * ou do aparelho (aviso geral): "Confira as letras" não ajuda quando a internet caiu.
 */
function isCodeProblem(error: unknown): boolean {
  return (
    error instanceof StudyRequestError &&
    error.code !== CONNECTION_ERROR &&
    error.code !== 'SERVICE_UNAVAILABLE' &&
    error.code !== 'DEVICE_NOT_READY' &&
    error.code !== 'DEVICE_OTHER_FAMILY' &&
    error.code !== 'SESSION_CHANGED'
  )
}

export function StudentEntry({
  profiles: deviceProfiles,
  unavailable = false,
  destination = '/',
  preferredProfileId,
}: {
  profiles: StudyProfile[]
  unavailable?: boolean
  destination?: string
  /**
   * A criança que o responsável escolheu ao entregar o aparelho no Sistema Zero Família ("Abrir o
   * Kids de <nome>", `?perfil=`). Não é credencial: só põe o perfil dela primeiro. Sem acesso
   * neste aparelho, abre direto o código; perfil que o aparelho não conhece, o código sem nome.
   */
  preferredProfileId?: string
}) {
  const preferred = deviceProfiles.find((profile) => profile.id === preferredProfileId) ?? null
  const profiles = preferred
    ? [preferred, ...deviceProfiles.filter((profile) => profile !== preferred)]
    : deviceProfiles
  /** Veio do Família com uma criança que este aparelho ainda não conhece. */
  const unknownPreferred = Boolean(preferredProfileId) && !preferred
  const [selected, setSelected] = useState<StudyProfile | null>(
    preferred && !preferred.available ? preferred : null,
  )
  const [showCode, setShowCode] = useState(
    profiles.length === 0 || unknownPreferred || Boolean(preferred && !preferred.available),
  )
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [entering, setEntering] = useState<string | null>(null)
  const [pinTarget, setPinTarget] = useState<{ id: string; name?: string } | null>(null)
  const [pin, setPin] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [codeError, setCodeError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  /** Quem abriu o campo do código: a volta para a grade devolve o foco a ele. */
  const returnFocus = useRef<string | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const prepare = useCallback(async () => {
    try {
      await studyRequest('/api/study/prepare', {})
      setReady(true)
      setError('')
    } catch {
      setError('Não conseguimos preparar o acesso. Confira a conexão e tente novamente.')
    }
  }, [])
  useEffect(() => {
    void prepare()
  }, [prepare])
  useEffect(() => {
    if (showCode && ready) formRef.current?.querySelector('input')?.focus()
  }, [showCode, ready])
  // Do Família com a criança já escolhida e o acesso deste aparelho em dia: o foco vai ao cartão
  // dela, e um Enter entra.
  const preferredId = preferred?.available ? preferred.id : null
  useEffect(() => {
    if (!preferredId || showCode || !ready) return
    gridRef.current?.querySelector<HTMLElement>(`[data-entry-focus="${preferredId}"]`)?.focus()
  }, [preferredId, showCode, ready])
  useEffect(() => {
    if (showCode || !returnFocus.current) return
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-entry-focus="${returnFocus.current}"]`)
      ?.focus()
    returnFocus.current = null
  }, [showCode])
  function openCode(profile: StudyProfile | null, opener: string) {
    returnFocus.current = opener
    setSelected(profile)
    setCodeError('')
    setShowCode(true)
  }
  async function choose(profile: StudyProfile) {
    if (busy) return
    setError('')
    if (!profile.available) {
      openCode(profile, profile.id)
      return
    }
    if (profile.pinRequired) {
      setPinTarget(profile)
      return
    }
    await enter(profile)
  }
  async function enter(profile: { id: string; name?: string }, value?: string) {
    if (busy && pinTarget) return
    setError('')
    setBusy(true)
    setEntering(profile.id)
    try {
      await enterStudyProfile(profile.id, destination, value)
    } catch (err) {
      setBusy(false)
      setEntering(null)
      setPin('')
      if (
        err instanceof StudyRequestError &&
        (err.code === 'STUDY_PIN_REQUIRED' || err.code === 'STUDY_PIN_INVALID')
      ) {
        setPinTarget(profile)
        if (err.code === 'STUDY_PIN_INVALID') setError(studyErrorMessage(err))
        return
      }
      // O prazo acabou entre abrir a página e escolher: o caminho é o código deste perfil.
      if (err instanceof StudyRequestError && err.code === 'STUDY_ACCESS_REQUIRED') {
        setPinTarget(null)
        const known = profiles.find((p) => p.id === profile.id)
        openCode(known ? { ...known, available: false } : null, profile.id)
        return
      }
      setError(studyErrorMessage(err))
    }
  }
  async function redeem() {
    if (busy) return
    setBusy(true)
    setError('')
    setCodeError('')
    try {
      const result = await studyRequest<{ profileId: string }>('/api/study/redeem', {
        code,
        expectedProfileId: selected?.id,
      })
      setCode('')
      await enter(profiles.find((p) => p.id === result.profileId) ?? { id: result.profileId })
    } catch (err) {
      if (isCodeProblem(err)) setCodeError(studyErrorMessage(err))
      else setError(studyErrorMessage(err))
      setBusy(false)
    }
  }
  if (pinTarget)
    return (
      <section className={`${AUTH_CARD} w-full p-6 sm:p-8`} aria-labelledby="pin-title">
        <h1 id="pin-title" className="sz-display text-3xl">
          {pinTarget.name ? `Olá, ${pinTarget.name}!` : 'Quase lá!'}
        </h1>
        <form
          className="mt-5 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!busy && (pin.length === 4 || pin.length === 6)) void enter(pinTarget, pin)
          }}
        >
          <Field label="PIN do perfil" htmlFor="study-pin">
            <Input
              id="study-pin"
              type="password"
              autoComplete="off"
              inputMode="numeric"
              required
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
              disabled={busy}
              aria-describedby="pin-help"
            />
          </Field>
          <p id="pin-help" className="text-sm">
            São 4 ou 6 números. Esqueceu? Peça ao responsável para trocar seu PIN no Família.
          </p>
          {error ? <p role="alert">{error}</p> : null}
          <Button disabled={busy || !(pin.length === 4 || pin.length === 6)} type="submit">
            {busy ? 'Entrando…' : 'Entrar'}
          </Button>
          <button
            className={FOOT_LINK}
            type="button"
            disabled={busy}
            onClick={() => window.location.replace('/login/aluno')}
          >
            Voltar aos perfis
          </button>
        </form>
      </section>
    )
  return (
    <section className={`${AUTH_CARD} w-full p-6 sm:p-8`} aria-labelledby="student-entry-title">
      {/* Na escolha de perfil tudo fica no eixo do meio (o cartão de um perfil só nasce
          centrado, e o título à esquerda o deixava "torto"); o formulário do código segue
          alinhado à esquerda, como os outros formulários da entrada. */}
      <h1
        id="student-entry-title"
        className={cn('sz-display text-3xl', !showCode && 'text-center')}
      >
        {showCode
          ? selected
            ? `Vamos entrar, ${selected.name}?`
            : 'Vamos começar?'
          : 'Quem vai criar hoje?'}
      </h1>
      {unavailable ? (
        <p role="alert" className="mt-4 text-sm">
          Não conseguimos buscar os perfis.{' '}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-11 items-center underline"
          >
            Tentar novamente
          </button>
        </p>
      ) : null}
      {showCode ? (
        <>
          {selected ? (
            <div className="mt-4 flex items-center gap-3">
              <UserAvatar
                avatarUrl={selected.photoUrl ?? null}
                firstName={selected.name}
                size="lg"
              />
              <strong className="break-words">{selected.name}</strong>
            </div>
          ) : null}
          <p id="study-code-help" className="mt-3 text-muted-foreground">
            {selected
              ? `Digite o código para entrar como ${selected.name}. Se não tiver um, peça ao responsável.`
              : unknownPreferred
                ? 'Este aparelho ainda não está liberado para você. Digite o código que o seu responsável gerou em Minha família, na parte de Aparelhos.'
                : 'Peça ao seu responsável o código para entrar neste aparelho.'}{' '}
            Você só precisa dele na primeira vez, até o acesso vencer.
          </p>
          <form
            ref={formRef}
            onSubmit={(event) => {
              event.preventDefault()
              void redeem()
            }}
            className="mt-6 flex flex-col gap-4"
          >
            <Field label="Código de acesso" htmlFor="study-code" error={codeError || undefined}>
              <Input
                id="study-code"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9 -]/g, ''))
                  setCodeError('')
                }}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={21}
                placeholder="ABCDE-FGHJK"
                aria-describedby="study-code-help"
                className="h-14 text-center font-mono text-xl tracking-widest"
              />
            </Field>
            <Button
              type="submit"
              disabled={busy || !ready || code.replace(/[ -]/g, '').length !== 10}
              className="min-h-12 rounded-full"
            >
              {busy ? 'Entrando…' : 'Entrar para criar'}
            </Button>
          </form>
          {profiles.length > 0 ? (
            <Button
              variant="ghost"
              onClick={() => {
                setShowCode(false)
                setSelected(null)
                setCode('')
                setError('')
                setCodeError('')
              }}
              disabled={busy}
              className="mt-3 min-h-11 rounded-full"
            >
              <ArrowLeft className="size-4" />
              Voltar aos perfis
            </Button>
          ) : null}
        </>
      ) : (
        <div ref={gridRef}>
          <p className="mt-2 text-center text-muted-foreground">
            Clique no seu nome para continuar.
          </p>
          <ul className="mt-6 kids-grade-centrada [--grade-vao:0.75rem] sm:[--grade-colunas:2]">
            {profiles.map((profile) => (
              <li key={profile.id}>
                <button
                  type="button"
                  data-entry-focus={profile.id}
                  disabled={busy || !ready}
                  aria-busy={entering === profile.id || undefined}
                  onClick={() => void choose(profile)}
                  className="kid-pop flex h-full min-h-32 w-full flex-col items-center justify-start gap-2 rounded-2xl border-2 border-border bg-card px-4 pt-5 pb-4 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  <UserAvatar
                    avatarUrl={profile.photoUrl ?? null}
                    firstName={profile.name}
                    size="xl"
                  />
                  <strong className="sz-display break-words text-xl leading-tight">
                    {profile.name}
                  </strong>
                  {/* O que o clique faz, com cara de ação: "Entrar" na cor de ação, o
                      "Pedir código" em cinza com o cadeado. Os dois em pílula, para não
                      lerem como rótulo desligado, e logo depois do nome: assim as ações de
                      cartões vizinhos ficam na mesma altura (os avisos vêm embaixo). */}
                  <span
                    className={cn(
                      'mt-1 inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold text-sm',
                      profile.available
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {entering === profile.id ? (
                      'Entrando…'
                    ) : profile.available ? (
                      'Entrar'
                    ) : (
                      <>
                        <LockKeyhole className="size-3" />
                        Pedir código
                      </>
                    )}
                  </span>
                  {profile.lastUsed ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs">
                      Último perfil usado
                    </span>
                  ) : null}
                  {profile.available &&
                  profile.expiresAt &&
                  new Date(profile.expiresAt).getTime() - Date.now() < 3 * 86400000 ? (
                    <span className="text-xs text-muted-foreground">
                      O acesso termina em {accessEndLabel(profile.expiresAt)}. Peça ao responsável
                      para renovar.
                    </span>
                  ) : !profile.available && profile.expiresAt ? (
                    <span className="text-xs text-muted-foreground">
                      {profile.revoked
                        ? 'Acesso encerrado neste aparelho.'
                        : 'O prazo deste acesso terminou.'}
                    </span>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex justify-center">
            <Button
              variant="outline"
              data-entry-focus="code"
              className="min-h-11 rounded-full px-5"
              onClick={() => openCode(null, 'code')}
              disabled={busy}
            >
              <KeyRound className="size-4" />
              Tenho um código
            </Button>
          </div>
        </div>
      )}
      {error ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {!ready && error ? (
        <Button
          variant="secondary"
          className="mt-3 min-h-11 rounded-full"
          onClick={() => void prepare()}
        >
          Tentar novamente
        </Button>
      ) : null}
      <div className="mt-4 flex flex-wrap justify-center gap-x-5 text-sm">
        <Link href="/login" className={FOOT_LINK}>
          Voltar
        </Link>
        <Link href="/ajuda/entrar" className={FOOT_LINK}>
          Preciso de ajuda
        </Link>
      </div>
    </section>
  )
}
