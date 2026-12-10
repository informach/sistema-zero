'use client'

import type {
  SchoolBadgePreviewView,
  SchoolTabletDeviceView,
} from '@sistemazero/member-shell/lib/school-tablet'
import { Info } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { nicknameInitial, schoolTabletErrorText } from '@/lib/school-tablet'
import { resetSchoolWork } from '@/lib/school-tablet-work'
import { BadgeCamera } from './badge-camera'
import { SchoolFullFrame } from './school-full-frame'
import { useSchoolApi } from './school-session'

type Credential = { code: string } | { qr: string }

const CARD = 'flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-sm'
const BUTTON =
  'kids-marca inline-flex min-h-14 items-center justify-center rounded-2xl px-6 font-bold text-lg disabled:opacity-60'
const BUTTON2 =
  'inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-border bg-card px-5 font-bold'
const INPUT =
  'min-h-16 w-full rounded-2xl border-2 border-border bg-card px-4 text-center font-bold text-3xl uppercase tracking-[0.3em]'

const LEFT_TEXT = {
  parado: 'O tablet saiu sozinho depois de 10 minutos parado.',
  fim: 'A sua vez neste tablet acabou. Entre de novo com o crachá.',
} as const

/**
 * Lote K (K1): entrar com o crachá no tablet da escola (`/escola/entrar`), separado do
 * `/login/aluno` da família. Sem o tablet preparado, um adulto da escola digita o código de 10
 * minutos do app Escola (G11). Preparado, o aluno aponta o crachá para a câmera (QR) ou digita o
 * código, e o tablet pergunta "É você?" antes de abrir a sessão.
 */
export function SchoolEntry({
  device: initialDevice,
  unavailable = false,
  left = null,
  navigate = (href: string) => window.location.assign(href),
}: {
  device: SchoolTabletDeviceView | null
  /** O Auth não respondeu ao conferir o tablet. */
  unavailable?: boolean
  left?: keyof typeof LEFT_TEXT | null
  navigate?: (href: string) => void
}) {
  const { call } = useSchoolApi()
  const [device, setDevice] = useState(initialDevice)
  const [code, setCode] = useState('')
  const [deviceCode, setDeviceCode] = useState('')
  const [badge, setBadge] = useState<{ preview: SchoolBadgePreviewView; with: Credential } | null>(
    null,
  )
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(
    unavailable ? schoolTabletErrorText(503) : null,
  )

  function lostDevice(result: { status: number; code: string | null }) {
    if (result.code !== 'SCHOOL_DEVICE_REQUIRED') return false
    setDevice(null)
    setBadge(null)
    setMessage(schoolTabletErrorText(result.status, result.code))
    return true
  }

  async function prepare(event: FormEvent) {
    event.preventDefault()
    if (!deviceCode.trim()) return setMessage('Digite o código que aparece no app Escola.')
    setBusy(true)
    setMessage(null)
    const result = await call<{ device?: SchoolTabletDeviceView }>('/api/escola/tablet', {
      method: 'POST',
      body: { code: deviceCode.trim() },
    })
    setBusy(false)
    if (result.status === 201 && result.body?.device) {
      setDevice(result.body.device)
      setDeviceCode('')
      return
    }
    setMessage(schoolTabletErrorText(result.status, result.code))
  }

  async function check(credential: Credential) {
    setBusy(true)
    setMessage(null)
    const result = await call<{ badge?: SchoolBadgePreviewView }>('/api/escola/cracha', {
      method: 'POST',
      body: credential,
    })
    setBusy(false)
    if (result.status === 200 && result.body?.badge) {
      setBadge({ preview: result.body.badge, with: credential })
      return
    }
    if (!lostDevice(result)) setMessage(schoolTabletErrorText(result.status, result.code))
  }

  async function enter() {
    if (!badge) return
    setBusy(true)
    setMessage(null)
    const result = await call('/api/escola/entrar', { method: 'POST', body: badge.with })
    if (result.status === 200) {
      // O que ficou na memória da página de antes não passa para quem entra.
      resetSchoolWork()
      navigate('/escola')
      return
    }
    setBusy(false)
    if (!lostDevice(result)) setMessage(schoolTabletErrorText(result.status, result.code))
  }

  const institutionName = device?.institutionName ?? null
  return (
    <SchoolFullFrame institutionName={institutionName} deviceLabel={device?.label ?? null} wide>
      {left && !badge ? (
        <p role="status" className="rounded-2xl bg-(--band-amarelo) px-4 py-3 font-bold">
          {LEFT_TEXT[left]}
        </p>
      ) : null}
      {message ? (
        <p role="alert" className="rounded-2xl bg-(--band-creme) px-4 py-3 font-bold">
          {message}
        </p>
      ) : null}
      {!device ? (
        <section
          className="mx-auto flex w-full max-w-2xl flex-col gap-5"
          aria-labelledby="k1-preparar"
        >
          <div className="flex flex-col gap-2">
            <h1 id="k1-preparar" className="sz-display text-[clamp(2rem,4vw,3rem)]">
              Este tablet ainda não está pronto
            </h1>
            <p className="text-lg text-muted-foreground">
              Um adulto da escola prepara o tablet uma vez. No app Escola, em Tablets da escola, ele
              gera um código que vale 10 minutos.
            </p>
          </div>
          <form className={CARD} onSubmit={(event) => void prepare(event)}>
            <label htmlFor="k1-codigo-tablet" className="font-bold text-lg">
              Código do tablet
            </label>
            <input
              id="k1-codigo-tablet"
              className={INPUT}
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={12}
              value={deviceCode}
              onChange={(event) => setDeviceCode(event.target.value)}
            />
            <button type="submit" className={BUTTON} disabled={busy}>
              {busy ? 'Preparando' : 'Preparar o tablet'}
            </button>
          </form>
        </section>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <h1 className="sz-display text-[clamp(2rem,4.4vw,3rem)]">Oi! Mostre o seu crachá</h1>
            <p className="text-muted-foreground text-xl">
              Aponte o crachá para a câmera ou digite o código dele.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className={CARD}>
              <BadgeCamera onQr={(qr) => void check({ qr })} />
              <form
                className="flex flex-col gap-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (code.trim()) void check({ code: code.trim() })
                }}
              >
                <label htmlFor="k1-codigo-cracha" className="font-bold text-lg">
                  Ou digite o código
                </label>
                <input
                  id="k1-codigo-cracha"
                  className={INPUT}
                  autoComplete="off"
                  autoCapitalize="characters"
                  maxLength={9}
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                />
                <button type="submit" className={BUTTON2} disabled={busy || !code.trim()}>
                  Conferir o código
                </button>
              </form>
            </div>
            <div className="flex flex-col gap-4">
              {badge ? (
                <section
                  className={`${CARD} items-center border-(--band-menta) text-center`}
                  aria-labelledby="k1-e-voce"
                >
                  <p id="k1-e-voce" className="font-bold text-muted-foreground uppercase">
                    É você?
                  </p>
                  <span
                    aria-hidden
                    className="flex size-24 items-center justify-center rounded-full bg-(--sz-kids-amarelo) font-bold text-(--sz-kids-navy) text-4xl"
                  >
                    {nicknameInitial(badge.preview.nickname)}
                  </span>
                  <h2 className="sz-display text-3xl">{badge.preview.nickname}</h2>
                  <p className="text-muted-foreground">{`${badge.preview.className} · ${badge.preview.institutionName}`}</p>
                  <button
                    type="button"
                    className={`${BUTTON} w-full`}
                    disabled={busy}
                    onClick={() => void enter()}
                  >
                    {busy ? 'Entrando' : 'Sou eu, entrar'}
                  </button>
                  <button
                    type="button"
                    className={`${BUTTON2} w-full`}
                    onClick={() => {
                      setBadge(null)
                      setCode('')
                    }}
                  >
                    Não sou eu
                  </button>
                </section>
              ) : null}
              <p className="flex items-start gap-2 rounded-2xl bg-card px-4 py-3 text-sm">
                <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                {institutionName
                  ? `Este tablet é da escola. Só entra quem tem crachá da ${institutionName}.`
                  : 'Este tablet é da escola. Só entra quem tem crachá desta escola.'}
              </p>
            </div>
          </div>
        </>
      )}
    </SchoolFullFrame>
  )
}
