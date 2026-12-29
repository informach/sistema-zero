'use client'

import { Botao, Campo, Lembrete } from '@sistemazero/member-shell/components/kids'
import type {
  SchoolBadgePreviewView,
  SchoolTabletDeviceView,
} from '@sistemazero/member-shell/lib/school-tablet'
import { ArrowLeft, Check, Clock, LogIn, Tablet, TriangleAlert } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { schoolTabletErrorText } from '@/lib/school-tablet'
import { resetSchoolWork } from '@/lib/school-tablet-work'
import { CartaoDaPorta, TopoDaPorta } from '../kids/entrada/porta'
import { KidsAvatar } from '../kids/kids-avatar'
import { BadgeCamera } from './badge-camera'
import { SchoolFullFrame } from './school-full-frame'
import { useSchoolApi } from './school-session'

type Credential = { code: string } | { qr: string }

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
    <SchoolFullFrame institutionName={institutionName} deviceLabel={device?.label ?? null}>
      {(left && !badge) || message ? (
        <div className="kz-entrada__aviso">
          {left && !badge ? <Lembrete icone={Clock}>{LEFT_TEXT[left]}</Lembrete> : null}
          {message ? (
            <Lembrete urgente icone={TriangleAlert}>
              {message}
            </Lembrete>
          ) : null}
        </div>
      ) : null}
      {!device ? (
        <CartaoDaPorta titulo="k1-preparar">
          <TopoDaPorta
            id="k1-preparar"
            pose="thinking"
            titulo="Este tablet ainda não está pronto"
            texto="Um adulto da escola prepara o tablet uma vez. No app Escola, em Tablets da escola, ele gera um código que vale 10 minutos."
            ouvir={null}
          />
          <form onSubmit={(event) => void prepare(event)}>
            <Campo
              rotulo="Código do tablet"
              className="kz-entrada__letras"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={12}
              value={deviceCode}
              onChange={(event) => setDeviceCode(event.target.value)}
            />
            <Botao
              papel="seguir"
              icone={Tablet}
              grande
              cheio
              type="submit"
              ocupado={busy && 'Preparando'}
            >
              Preparar o tablet
            </Botao>
          </form>
        </CartaoDaPorta>
      ) : badge ? (
        // Uma pergunta por vez: com o crachá lido, a câmera sai e fica só o "É você?".
        <CartaoDaPorta titulo="k1-e-voce" estreita>
          <h1 id="k1-e-voce" className="kz-titulo text-center">
            É você?
          </h1>
          <div className="flex flex-col items-center gap-2 text-center">
            <span aria-hidden>
              <KidsAvatar name={badge.preview.nickname} size="xl" />
            </span>
            <h2 className="kz-titulo">{badge.preview.nickname}</h2>
            <p>{`${badge.preview.className} · ${badge.preview.institutionName}`}</p>
          </div>
          <Botao
            papel="seguir"
            icone={LogIn}
            grande
            cheio
            ocupado={busy && 'Entrando'}
            onClick={() => void enter()}
          >
            Sou eu, entrar
          </Botao>
          <Botao
            papel="outro"
            icone={ArrowLeft}
            cheio
            onClick={() => {
              setBadge(null)
              setCode('')
            }}
          >
            Não sou eu
          </Botao>
        </CartaoDaPorta>
      ) : (
        <CartaoDaPorta titulo="k1-cracha">
          <TopoDaPorta
            id="k1-cracha"
            titulo="Oi! Mostre o seu crachá"
            texto="Aponte o crachá para a câmera ou digite o código dele."
            ouvir={null}
          />
          <BadgeCamera onQr={(qr) => void check({ qr })} />
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (code.trim()) void check({ code: code.trim() })
            }}
          >
            <Campo
              rotulo="Ou digite o código"
              className="kz-entrada__letras"
              autoComplete="off"
              autoCapitalize="characters"
              maxLength={9}
              value={code}
              onChange={(event) => setCode(event.target.value)}
            />
            <Botao
              papel="projeto"
              icone={Check}
              cheio
              type="submit"
              disabled={!code.trim()}
              ocupado={busy && 'Conferindo'}
            >
              Conferir o código
            </Botao>
          </form>
        </CartaoDaPorta>
      )}
      {device ? (
        <p className="kz-texto text-center text-balance">
          {institutionName
            ? `Este tablet é da escola. Só entra quem tem crachá da ${institutionName}.`
            : 'Este tablet é da escola. Só entra quem tem crachá desta escola.'}
        </p>
      ) : null}
    </SchoolFullFrame>
  )
}
