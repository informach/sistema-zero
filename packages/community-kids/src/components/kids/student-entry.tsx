'use client'

import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import { ArrowLeft, DoorOpen, KeyRound, LockKeyhole, RefreshCw } from 'lucide-react'
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import {
  CONNECTION_ERROR,
  enterStudyProfile,
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@/lib/study-access-client'
import {
  CasasDoCodigo,
  CasasDoNumero,
  letrasDoCodigo,
  TAMANHO_DO_CODIGO,
  TecladoDoNumero,
} from './entrada/casas'
import { CartaoDaPorta, PeDaPorta, TopoDaPorta } from './entrada/porta'
import { ChameUmAdulto } from './faisca/chame-um-adulto'
import { corDa } from './faisca/faisca-parts'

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

/** A cor de cada cartão de criança, na ordem em que aparecem. */
const CORES = ['#1b5cf3', '#0e7c86', '#6d3bf5', '#b55a00', '#c8246f', '#0b7a54'] as const
const corDoCartao = (indice: number) => {
  const cor = CORES[indice % CORES.length] ?? CORES[0]
  return {
    '--fx-cor': cor,
    '--fx-degrau': `color-mix(in oklab, ${cor} 72%, black)`,
  } as CSSProperties
}
const AVISO =
  'm-0 rounded-2xl bg-(--sz-yellow-surface) px-4 py-3 font-extrabold text-[#5b3a00] text-lg'

/** Tentativas demais: o Auth pede uma pausa de alguns minutos. */
const MUITAS_VEZES = new Set(['TOO_MANY_ATTEMPTS', 'TOO_MANY_REQUESTS'])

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
    error.code !== 'SESSION_CHANGED' &&
    !MUITAS_VEZES.has(error.code)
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
  /** O número que não foi aceito: a tela para e deixa tentar de novo com calma. */
  const [pinRefused, setPinRefused] = useState<'errado' | 'espera' | null>(null)
  const [error, setError] = useState('')
  const [codeError, setCodeError] = useState('')
  const codeRef = useRef<HTMLInputElement>(null)
  const pinRef = useRef<HTMLInputElement>(null)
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
    if (showCode && ready) codeRef.current?.focus()
  }, [showCode, ready])
  const tentarRef = useRef<HTMLButtonElement>(null)
  const pedindoNumero = pinTarget !== null && pinRefused === null
  useEffect(() => {
    if (pedindoNumero) pinRef.current?.focus()
  }, [pedindoNumero])
  // O campo sai da tela com o número recusado: o foco segue para o próximo passo.
  useEffect(() => {
    if (pinRefused) tentarRef.current?.focus()
  }, [pinRefused])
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
        if (err.code === 'STUDY_PIN_INVALID') setPinRefused('errado')
        return
      }
      if (value !== undefined && err instanceof StudyRequestError && MUITAS_VEZES.has(err.code)) {
        setPinRefused('espera')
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
  const botaoG = 'fx-botao fx-botao--ex fx-botao--g w-full disabled:opacity-55'
  const branco = 'fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)! flex-1'

  if (pinTarget && pinRefused)
    return (
      <>
        <CartaoDaPorta titulo="pin-title">
          <TopoDaPorta
            id="pin-title"
            pose="thinking"
            alerta
            titulo={
              pinRefused === 'errado' ? 'Não foi esse número.' : 'Vamos esperar um pouquinho.'
            }
            texto={
              pinRefused === 'errado'
                ? 'Tente de novo com calma.'
                : 'Foram muitas tentativas. Espere 10 minutos e tente de novo.'
            }
            ouvir={
              pinRefused === 'errado'
                ? ['Não foi esse número.', 'Tente de novo com calma.']
                : ['Vamos esperar um pouquinho.', 'Espere 10 minutos e tente de novo.']
            }
          />
          <CasasDoNumero quantos={0} erro />
          <button
            ref={tentarRef}
            type="button"
            onClick={() => setPinRefused(null)}
            className={botaoG}
            style={corDa('inicio')}
          >
            <RefreshCw className="size-7" strokeWidth={2.75} aria-hidden />
            Tentar de novo
          </button>
          <ChameUmAdulto branco grande={false} className="fx-botao--ex w-full" />
        </CartaoDaPorta>
        <PeDaPorta voltar="/login/aluno" />
      </>
    )

  if (pinTarget) {
    const pronto = pin.length === 4 || pin.length === 6
    return (
      <>
        <CartaoDaPorta titulo="pin-title" className="max-w-[35rem]">
          <TopoDaPorta
            id="pin-title"
            titulo={
              pinTarget.name ? `Oi, ${pinTarget.name}! Seu número secreto` : 'Seu número secreto'
            }
            figura={
              pinTarget.name ? (
                <UserAvatar
                  avatarUrl={profiles.find((p) => p.id === pinTarget.id)?.photoUrl ?? null}
                  firstName={pinTarget.name}
                  size="xl"
                />
              ) : undefined
            }
            ouvir={['Digite o seu número secreto.', 'Se esqueceu, chame um adulto.']}
          />
          <form
            className="flex flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (!busy && pronto) void enter(pinTarget, pin)
            }}
          >
            <div className="relative">
              <input
                ref={pinRef}
                id="study-pin"
                type="password"
                aria-label="Seu número secreto"
                aria-describedby="pin-help"
                autoComplete="off"
                // O teclado da tela é o da página: o do aparelho não sobe por cima dele.
                inputMode="none"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                disabled={busy}
                className="peer absolute inset-0 z-10 size-full bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
              />
              <div className="rounded-3xl p-1 peer-focus-visible:outline-3 peer-focus-visible:outline-(--sz-action) peer-focus-visible:outline-offset-4">
                <CasasDoNumero quantos={pin.length} />
              </div>
            </div>
            <p id="pin-help" className="sr-only">
              São 4 ou 6 números. Se esqueceu, chame um adulto.
            </p>
            <TecladoDoNumero
              desligado={busy}
              onNumero={(numero) => setPin((atual) => (atual + numero).slice(0, 6))}
              onApagar={() => setPin((atual) => atual.slice(0, -1))}
            />
            {error ? (
              <p role="alert" className={AVISO}>
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy || !pronto}
              className={botaoG}
              style={corDa('inicio')}
            >
              <DoorOpen className="size-7" strokeWidth={2.5} aria-hidden />
              {busy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
        </CartaoDaPorta>
        <PeDaPorta voltar="/login/aluno" />
      </>
    )
  }

  // A conexão ou o aparelho: não é culpa do código nem do número.
  const avisoGeral =
    error || unavailable ? (
      <div className="flex w-full flex-wrap items-center gap-3">
        {unavailable ? (
          <p role="alert" className={cn(AVISO, 'flex-1 basis-64')}>
            Não conseguimos buscar os perfis.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className={cn(AVISO, 'flex-1 basis-64')}>
            {error}
          </p>
        ) : null}
        {unavailable || !ready ? (
          <button
            type="button"
            onClick={() => (unavailable ? window.location.reload() : void prepare())}
            className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)! max-sm:w-full"
          >
            <RefreshCw className="size-6" strokeWidth={2.75} aria-hidden />
            Tentar novamente
          </button>
        ) : null}
      </div>
    ) : null

  if (showCode) {
    const completo = letrasDoCodigo(code).length === TAMANHO_DO_CODIGO
    return (
      <>
        <CartaoDaPorta titulo="student-entry-title">
          {codeError ? (
            <TopoDaPorta
              id="student-entry-title"
              textoId="study-code-error"
              pose="thinking"
              alerta
              titulo="Esse código não abriu."
              texto="Confira cada letra. Se ele for antigo, peça outro para um adulto."
              ouvir={[
                'Esse código não abriu.',
                'Confira cada letra. Se ele for antigo, peça outro para um adulto.',
              ]}
            />
          ) : (
            <TopoDaPorta
              id="student-entry-title"
              textoId="study-code-help"
              titulo="Digite o seu código"
              texto={
                <>
                  {selected
                    ? `Digite o código para entrar como ${selected.name}. `
                    : unknownPreferred
                      ? 'Este aparelho ainda não está liberado para você. '
                      : null}
                  Alguém da sua família pega o código no Sistema Zero Família.
                </>
              }
              figura={
                selected ? (
                  <UserAvatar
                    avatarUrl={selected.photoUrl ?? null}
                    firstName={selected.name}
                    size="xl"
                  />
                ) : undefined
              }
              ouvir={[
                'Digite o seu código.',
                'Alguém da sua família pega o código no Sistema Zero Família.',
              ]}
            />
          )}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (codeError) {
                setCodeError('')
                codeRef.current?.focus()
              } else void redeem()
            }}
            className="flex flex-col gap-5"
          >
            <CasasDoCodigo
              campoRef={codeRef}
              valor={code}
              erro={Boolean(codeError)}
              desligado={busy}
              descritoPor={codeError ? 'study-code-error' : 'study-code-help'}
              onChange={(valor) => {
                setCode(valor)
                setCodeError('')
              }}
            />
            <button
              type="submit"
              disabled={busy || !ready || !completo}
              className={botaoG}
              style={corDa('inicio')}
            >
              {codeError ? (
                <RefreshCw className="size-7" strokeWidth={2.75} aria-hidden />
              ) : (
                <DoorOpen className="size-7" strokeWidth={2.5} aria-hidden />
              )}
              {codeError ? 'Tentar de novo' : busy ? 'Entrando…' : 'Entrar'}
            </button>
          </form>
          {avisoGeral}
          <div className="flex flex-wrap gap-3">
            {profiles.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setShowCode(false)
                  setSelected(null)
                  setCode('')
                  setError('')
                  setCodeError('')
                }}
                disabled={busy}
                className={branco}
              >
                <ArrowLeft className="size-6" strokeWidth={2.75} aria-hidden />
                Voltar aos perfis
              </button>
            ) : null}
            <ChameUmAdulto branco grande={false} className="fx-botao--ex flex-1" />
          </div>
        </CartaoDaPorta>
        <PeDaPorta />
      </>
    )
  }

  return (
    <section
      aria-labelledby="student-entry-title"
      className="flex w-full max-w-5xl flex-col items-center gap-8"
    >
      <div className="flex items-center gap-4">
        <h1
          id="student-entry-title"
          className="sz-display m-0 text-center text-4xl text-white md:text-[3.375rem]"
        >
          Quem vai criar hoje?
        </h1>
        <ZappyOuvirButton
          textos={['Quem vai criar hoje?', 'Aperte o seu nome.']}
          compacto
          className="fx-ouvir shrink-0"
        />
      </div>
      <div ref={gridRef} className="flex w-full flex-col items-center gap-8">
        <ul className="m-0 flex list-none flex-wrap justify-center gap-4 p-0 md:gap-7">
          {profiles.map((profile, indice) => (
            <li key={profile.id} className="w-[calc(50%-0.5rem)] max-w-[17rem] sm:w-[17rem]">
              <button
                type="button"
                data-entry-focus={profile.id}
                disabled={busy || !ready}
                aria-busy={entering === profile.id || undefined}
                onClick={() => void choose(profile)}
                style={corDoCartao(indice)}
                className="flex h-full w-full flex-col items-center gap-3 rounded-[2rem] bg-(--fx-cor) px-3 pt-6 pb-5 text-white shadow-[0_8px_0_var(--fx-degrau)] transition-transform hover:-translate-y-1 focus-visible:outline-4 focus-visible:outline-white focus-visible:outline-offset-4 disabled:opacity-60 md:px-5 md:pt-7"
              >
                <span className="grid place-items-center rounded-full bg-white p-1.5">
                  <UserAvatar
                    avatarUrl={profile.photoUrl ?? null}
                    firstName={profile.name}
                    size="xl"
                    className="size-24 border-0 text-4xl md:size-40 md:text-6xl"
                  />
                </span>
                <strong className="sz-display w-full text-2xl leading-tight break-words md:text-4xl">
                  {profile.name}
                </strong>
                {entering === profile.id ? (
                  <span className="font-black text-lg">Entrando…</span>
                ) : profile.available ? null : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-black/22 px-4 py-1 font-black">
                    <LockKeyhole className="size-5" strokeWidth={2.5} aria-hidden />
                    Pedir código
                  </span>
                )}
                {profile.lastUsed && profiles.length > 1 ? (
                  <span className="font-extrabold">Entrou por último</span>
                ) : null}
                {profile.available &&
                profile.expiresAt &&
                new Date(profile.expiresAt).getTime() - Date.now() < 3 * 86400000 ? (
                  <span className="font-bold leading-snug">
                    O acesso termina em {accessEndLabel(profile.expiresAt)}. Peça para um adulto
                    renovar.
                  </span>
                ) : !profile.available && profile.expiresAt ? (
                  <span className="font-bold leading-snug">
                    {profile.revoked
                      ? 'Acesso encerrado neste aparelho.'
                      : 'O prazo deste acesso terminou.'}
                  </span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
        {avisoGeral}
        <div className="flex w-full flex-wrap justify-center gap-3.5">
          <button
            type="button"
            data-entry-focus="code"
            onClick={() => openCode(null, 'code')}
            disabled={busy}
            className="fx-botao fx-botao--ex fx-botao--branco text-(--sz-ink)! max-sm:w-full"
          >
            <KeyRound className="size-6" strokeWidth={2.5} aria-hidden />
            Tenho um código
          </button>
          <ChameUmAdulto branco grande={false} className="fx-botao--ex max-sm:w-full" />
        </div>
      </div>
      <PeDaPorta />
    </section>
  )
}
