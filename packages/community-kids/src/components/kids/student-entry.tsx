'use client'

import { Botao, Lembrete, tinta } from '@sistemazero/member-shell/components/kids'
import { UserAvatar } from '@sistemazero/member-shell/components/user-avatar'
import type { StudyProfile } from '@sistemazero/member-shell/lib/study-access'
import {
  ArrowLeft,
  DoorOpen,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  TriangleAlert,
  WifiOff,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { corDaPessoa } from '@/lib/cor-da-pessoa'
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
import { CartaoDaPorta, ChamarDaEntrada, PeDaPorta, QuemEEsse, TopoDaPorta } from './entrada/porta'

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
  familia = '/login/responsavel',
  unavailable = false,
  destination = '/',
  preferredProfileId,
}: {
  profiles: StudyProfile[]
  familia?: string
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
  // O HTML chega antes dos cliques do React. As ações locais já funcionam
  // após a montagem, mesmo se o preparo do aparelho demorar ou falhar.
  const [interativa, setInterativa] = useState(false)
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
    setInterativa(true)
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
    if (showCode || pinTarget || !returnFocus.current) return
    gridRef.current
      ?.querySelector<HTMLElement>(`[data-entry-focus="${returnFocus.current}"]`)
      ?.focus()
    returnFocus.current = null
  }, [showCode, pinTarget])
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
    if (!ready || busy) return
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
  const foto = (profile: { name?: string; photoUrl?: string | null } | null | undefined) =>
    profile?.name ? (
      <UserAvatar avatarUrl={profile.photoUrl ?? null} firstName={profile.name} size="xl" />
    ) : undefined

  // Voltar do PIN não deve navegar para a mesma rota nem perder a aula de destino.
  const sairDoNumero = () => {
    if (busy) return
    // O código já foi resgatado. Releia os perfis para incluir o que acaba de ser autorizado.
    if (showCode) {
      window.location.assign(
        destination === '/'
          ? '/login/aluno'
          : `/login/aluno?next=${encodeURIComponent(destination)}`,
      )
      return
    }
    returnFocus.current = pinTarget?.id ?? null
    setPinTarget(null)
    setPinRefused(null)
    setPin('')
    setError('')
  }
  const voltarDoNumero = (
    <PeDaPorta
      voltar={null}
      antes={
        <Botao papel="outro" icone={ArrowLeft} disabled={busy} onClick={sairDoNumero}>
          Voltar
        </Botao>
      }
    />
  )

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
          <Botao ref={tentarRef} papel="denovo" cheio onClick={() => setPinRefused(null)}>
            Tentar de novo
          </Botao>
          <ChamarDaEntrada cheio />
        </CartaoDaPorta>
        {voltarDoNumero}
      </>
    )

  if (pinTarget) {
    const pronto = pin.length === 4 || pin.length === 6
    return (
      <>
        <CartaoDaPorta titulo="pin-title" estreita>
          <TopoDaPorta
            id="pin-title"
            titulo={
              pinTarget.name ? `Oi, ${pinTarget.name}! Seu número secreto` : 'Seu número secreto'
            }
            figura={foto({ ...profiles.find((p) => p.id === pinTarget.id), name: pinTarget.name })}
            ouvir={['Digite o seu número secreto.', 'Se esqueceu, chame um adulto.']}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!busy && pronto) void enter(pinTarget, pin)
            }}
          >
            <CasasDoNumero quantos={pin.length}>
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
              />
            </CasasDoNumero>
            <p id="pin-help" className="sr-only">
              São 4 ou 6 números. Se esqueceu, chame um adulto.
            </p>
            <TecladoDoNumero
              desligado={busy}
              onNumero={(numero) => setPin((atual) => (atual + numero).slice(0, 6))}
              onApagar={() => setPin((atual) => atual.slice(0, -1))}
            />
            {error ? (
              <Lembrete icone={TriangleAlert} urgente>
                {error}
              </Lembrete>
            ) : null}
            <Botao
              type="submit"
              papel="projeto"
              icone={DoorOpen}
              cheio
              ocupado={busy && 'Entrando…'}
              disabled={!pronto}
            >
              Entrar
            </Botao>
          </form>
        </CartaoDaPorta>
        {voltarDoNumero}
      </>
    )
  }

  // A conexão ou o aparelho: não é culpa do código nem do número.
  const tentarOutraVez =
    unavailable || !ready ? (
      <Botao
        papel="denovo"
        cheio
        onClick={() => (unavailable ? window.location.reload() : void prepare())}
      >
        Tentar de novo
      </Botao>
    ) : null
  const avisoGeral =
    error || unavailable ? (
      <div className="kz-entrada__aviso">
        {unavailable ? (
          <Lembrete icone={WifiOff} urgente>
            Não conseguimos buscar os perfis.
          </Lembrete>
        ) : null}
        {error ? (
          <Lembrete icone={TriangleAlert} urgente>
            {error}
          </Lembrete>
        ) : null}
        {tentarOutraVez}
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
              figura={foto(selected)}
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
          >
            <CasasDoCodigo
              campoRef={codeRef}
              valor={code}
              erro={Boolean(codeError)}
              // Antes da hidratação, colar no HTML inicial perde o código ao preparar o aparelho.
              desligado={!ready || busy}
              descritoPor={codeError ? 'study-code-error' : 'study-code-help'}
              onChange={(valor) => {
                setCode(valor)
                setCodeError('')
              }}
            />
            <Botao
              type="submit"
              papel={codeError ? 'denovo' : 'projeto'}
              icone={codeError ? RefreshCw : DoorOpen}
              cheio
              ocupado={busy && 'Entrando…'}
              disabled={!ready || !completo}
            >
              {codeError ? 'Tentar de novo' : 'Entrar'}
            </Botao>
          </form>
          {avisoGeral}
          <div className="kz-entrada__lado">
            {profiles.length > 0 ? (
              <Botao
                papel="outro"
                icone={ArrowLeft}
                onClick={() => {
                  setShowCode(false)
                  setSelected(null)
                  setCode('')
                  setError('')
                  setCodeError('')
                }}
                disabled={!interativa || busy}
              >
                Voltar aos perfis
              </Botao>
            ) : null}
            <ChamarDaEntrada desligado={!interativa} />
          </div>
        </CartaoDaPorta>
        <PeDaPorta voltar={null} familia={familia} />
      </>
    )
  }

  return (
    <div ref={gridRef} className="contents">
      <QuemEEsse
        id="student-entry-title"
        titulo="Quem vai criar hoje?"
        ouvir={['Quem vai criar hoje?', 'Aperte o seu nome.']}
        cartoes={profiles.map((profile, indice) => (
          <li key={profile.id}>
            <button
              type="button"
              data-entry-focus={profile.id}
              disabled={busy || !ready}
              aria-busy={entering === profile.id || undefined}
              onClick={() => void choose(profile)}
              style={tinta(corDaPessoa(indice))}
              className="kz-entrada__cartao"
            >
              <span className="kz-entrada__figura">
                <UserAvatar
                  avatarUrl={profile.photoUrl ?? null}
                  firstName={profile.name}
                  size="xl"
                  className="size-full border-0"
                />
              </span>
              <strong className="kz-titulo">{profile.name}</strong>
              {entering === profile.id ? (
                <span>Entrando…</span>
              ) : profile.available ? null : (
                <span className="kz-entrada__etiqueta">
                  <LockKeyhole strokeWidth={2.5} aria-hidden />
                  Pedir código
                </span>
              )}
              {profile.lastUsed && profiles.length > 1 ? <span>Entrou por último</span> : null}
              {profile.available &&
              profile.expiresAt &&
              new Date(profile.expiresAt).getTime() - Date.now() < 3 * 86400000 ? (
                <span>
                  O acesso termina em {accessEndLabel(profile.expiresAt)}. Peça para um adulto
                  renovar.
                </span>
              ) : !profile.available && profile.expiresAt ? (
                <span>
                  {profile.revoked
                    ? 'Acesso encerrado neste aparelho.'
                    : 'O prazo deste acesso terminou.'}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      >
        {avisoGeral}
        <div className="kz-entrada__lado">
          <Botao
            papel="outro"
            icone={KeyRound}
            data-entry-focus="code"
            onClick={() => openCode(null, 'code')}
            disabled={!interativa || busy}
          >
            Tenho um código
          </Botao>
          <ChamarDaEntrada desligado={!interativa} />
        </div>
      </QuemEEsse>
      <PeDaPorta voltar={null} familia={familia} />
    </div>
  )
}
