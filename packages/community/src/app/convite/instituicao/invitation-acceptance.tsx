'use client'

import {
  AREA_TEXTS,
  INSTITUTION_INVITATION_TTL_DAYS,
  INSTITUTION_KIND_LABELS,
  INSTITUTION_STAFF_ROLE_LABELS,
  type InstitutionKind,
  type InstitutionStaffRole,
  isInstitutionAreaKind,
} from '@sistemazero/core/institutions'
import { Check, Clock, LinkIcon, RefreshCw, Unlink } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import {
  AuthAlert,
  LiveMessage,
  NETWORK_ERROR,
  postJson,
  TextButton,
} from '@/components/community/auth/auth-fields'
import { AuthHeading, AuthHelpLink } from '@/components/community/auth-split-shell'
import { areaHref, INSTITUTION_AREA_PATH } from '@/lib/institution-area'
import {
  emailMatchesHint,
  type InvitationRead,
  invitationPagePath,
  loginForInvitation,
} from '@/lib/institution-invitation'
import { InvitedSignupForm } from './invited-signup-form'

/** Quem está no navegador: só o e-mail e se é a conta adulta própria (sem suporte nem perfil). */
export interface InvitationViewer {
  email: string
  own: boolean
}

/**
 * As telas de fim: o convite não pode mais ser aceito por este link (ou já foi). `unavailable` é
 * "não deu para abrir o convite agora" (a leitura falhou); a instituição pausada ou encerrada é
 * `institution-unavailable` (o estado público `unavailable`).
 */
type EndScreen =
  | 'missing'
  | 'not-found'
  | 'rate-limited'
  | 'unavailable'
  | 'expired'
  | 'used'
  | 'revoked'
  | 'ended'
  | 'institution-unavailable'
  | 'gone'

type Screen =
  /** `message`: a frase do servidor, quando o aceite explicou o motivo. */
  | { kind: 'end'; end: EndScreen; message?: string }
  | { kind: 'valid' }
  | {
      kind: 'accepted'
      institutionName: string
      role: InstitutionStaffRole
      /** O id que o aceite devolve (lote 19); `null` com o serviço de antes. */
      institutionId: string | null
      institutionKind: InstitutionKind
    }

/** O estado público do convite (fora o `valid`) → a tela de fim dele. */
const END_BY_STATE: Readonly<Record<string, EndScreen>> = {
  expired: 'expired',
  used: 'used',
  revoked: 'revoked',
  ended: 'ended',
  unavailable: 'institution-unavailable',
}

function initialScreen(token: string, read: InvitationRead | null): Screen {
  if (!token || !read) return { kind: 'end', end: 'missing' }
  if (read.kind !== 'ok') return { kind: 'end', end: read.kind }
  const { state } = read.invitation
  if (state === 'valid') return { kind: 'valid' }
  // Estado que esta tela ainda não conhece (o serviço à frente): nada de prometer aceite.
  return { kind: 'end', end: END_BY_STATE[state] ?? 'gone' }
}

/** Lê o envelope `{ error: { code, message } }` do BFF. */
async function errorOf(res: Response): Promise<{ code: string; message?: string }> {
  const data = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string }
  } | null
  return { code: data?.error?.code ?? '', message: data?.error?.message }
}

/**
 * O aceite do convite para trabalhar numa instituição (Famílias e Escolas, lote 11; contrato em
 * `docs/familias-e-escolas/contratos/lote-11-api.md`). Sem sessão: entrar (o login volta para cá)
 * ou criar a conta com o e-mail do convite. Com a sessão do e-mail certo: aceitar. Com outro
 * e-mail: explica e oferece sair e entrar com o certo. Vencido, usado e cancelado têm recado
 * próprio, e o aceite termina em "Convite aceito" com a porta da área (clínica e projeto, lote 19).
 */
export function InvitationAcceptance({
  token,
  read,
  viewer: initialViewer,
}: {
  token: string
  read: InvitationRead | null
  viewer: InvitationViewer | null
}) {
  const invitation = read?.kind === 'ok' ? read.invitation : null
  const [screen, setScreen] = useState<Screen>(() => initialScreen(token, read))
  const [viewer, setViewer] = useState(initialViewer)
  const [mismatch, setMismatch] = useState<string | null>(null)
  const [refused, setRefused] = useState(false)
  const [error, setError] = useState<ReactNode>(null)
  const [busy, setBusy] = useState(false)
  const [signupOpen, setSignupOpen] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  function end(next: EndScreen, message?: string) {
    setAnnouncement(END_COPY[next].title)
    setScreen({ kind: 'end', end: next, ...(message ? { message } : {}) })
  }

  /** O que o aceite (ou o cadastro) respondeu que muda a tela inteira. */
  function invitationGone(code: string, message?: string): boolean {
    if (code === 'INVITATION_EXPIRED') end('expired')
    else if (code === 'INVITATION_UNAVAILABLE') end('gone')
    else if (code === 'INVITATION_NOT_FOUND') end('not-found')
    // Instituição pausada ou encerrada: a frase do servidor vai na tela.
    else if (code === 'INSTITUTION_UNAVAILABLE') end('institution-unavailable', message)
    else return false
    return true
  }

  async function accept() {
    setBusy(true)
    setError(null)
    try {
      const res = await postJson('/api/convite/instituicao/aceitar', { token })
      if (res.ok) {
        const body = (await res.json().catch(() => null)) as {
          institutionId?: string
          institutionName?: string
          institutionKind?: InstitutionKind
          role?: InstitutionStaffRole
        } | null
        const role = body?.role ?? invitation?.role ?? 'professor'
        setAnnouncement('Convite aceito.')
        setScreen({
          kind: 'accepted',
          institutionName: body?.institutionName ?? invitation?.institutionName ?? '',
          role,
          institutionId: typeof body?.institutionId === 'string' ? body.institutionId : null,
          // A resposta do aceite manda o tipo (revisão do lote 19); sem ela, o convite lido e,
          // por fim, o papel (o profissional só existe na clínica e no projeto).
          institutionKind:
            body?.institutionKind ??
            invitation?.institutionKind ??
            (role === 'profissional' ? 'clinica' : 'escola'),
        })
        return
      }
      const { code, message } = await errorOf(res)
      if (invitationGone(code, message)) return
      if (code === 'INVITATION_EMAIL_MISMATCH') {
        setMismatch(message ?? null)
        return
      }
      if (code === 'UNAUTHENTICATED') {
        setError(
          <>
            <strong>A sua sessão terminou.</strong>{' '}
            <Link href={loginForInvitation(token)} className="sz-link">
              Entre de novo
            </Link>{' '}
            para aceitar o convite.
          </>,
        )
        return
      }
      if (
        code === 'FORBIDDEN' ||
        code === 'IMPERSONATION_FORBIDDEN' ||
        code === 'OWN_ACCOUNT_REQUIRED'
      ) {
        setRefused(true)
        return
      }
      setError(
        code === 'TOO_MANY_ATTEMPTS'
          ? 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
          : 'Não deu para registrar o convite agora. Ele continua valendo: tente de novo em instantes.',
      )
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      setBusy(false)
    }
  }

  async function signOutAndLogin() {
    setBusy(true)
    setError(null)
    try {
      const res = await postJson('/api/auth/logout', {})
      if (!res.ok) {
        setError('Não foi possível sair agora. Tente de novo.')
        return
      }
      // Navegação de documento: a sessão mudou nos cookies HttpOnly.
      window.location.replace(loginForInvitation(token))
    } catch {
      setError(NETWORK_ERROR)
    } finally {
      setBusy(false)
    }
  }

  if (screen.kind === 'accepted') {
    return (
      <>
        <AcceptedCard
          institutionName={screen.institutionName}
          role={screen.role}
          institutionId={screen.institutionId}
          institutionKind={screen.institutionKind}
        />
        <LiveMessage message={announcement} />
      </>
    )
  }

  if (screen.kind === 'end' || !invitation) {
    const which = screen.kind === 'end' ? screen.end : 'missing'
    return (
      <>
        <EndCard
          end={which}
          token={token}
          institutionName={invitation?.institutionName ?? null}
          signedIn={Boolean(viewer)}
          message={screen.kind === 'end' ? screen.message : undefined}
        />
        <LiveMessage message={announcement} />
      </>
    )
  }

  const kindLabel = INSTITUTION_KIND_LABELS[invitation.institutionKind]
  const roleLabel = INSTITUTION_STAFF_ROLE_LABELS[invitation.role]
  const hint = invitation.emailHint
  const view = !viewer
    ? 'guest'
    : !viewer.own || refused
      ? 'not-own'
      : mismatch !== null || !emailMatchesHint(viewer.email, hint)
        ? 'mismatch'
        : 'ready'

  return (
    <div className="flex flex-col gap-6">
      <AuthHeading
        kicker="CONVITE"
        title={`${invitation.institutionName} convidou você para trabalhar no Sistema Zero`}
      />
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[0.8rem] bg-muted px-5 py-4">
        <dt className="font-bold">Tipo</dt>
        <dd className="m-0">{kindLabel}</dd>
        <dt className="font-bold">Papel</dt>
        <dd className="m-0">{roleLabel}</dd>
        <dt className="font-bold">E-mail do convite</dt>
        <dd className="m-0 break-all">{hint}</dd>
      </dl>

      {view === 'guest' ? (
        <div className="flex flex-col gap-5">
          <p className="m-0">
            Para aceitar, entre com o e-mail que recebeu o convite. Ainda não tem conta no Sistema
            Zero? Crie a sua com esse e-mail.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={loginForInvitation(token)}
              className="sz-btn min-h-[3rem] flex-1 basis-[10rem]"
            >
              Entrar
            </Link>
            {signupOpen ? null : (
              <button
                type="button"
                onClick={() => setSignupOpen(true)}
                className="sz-btn-outline min-h-[3rem] flex-1 basis-[12rem]"
              >
                Criar minha conta
              </button>
            )}
          </div>
          {signupOpen ? (
            <InvitedSignupForm
              token={token}
              emailHint={hint}
              onCreated={(email) => {
                setViewer({ email, own: true })
                setSignupOpen(false)
                void accept()
              }}
              onInvitationGone={invitationGone}
            />
          ) : null}
        </div>
      ) : view === 'ready' && viewer ? (
        <div className="flex flex-col gap-5">
          <AuthAlert tone="info" live={false}>
            Você entrou como <strong className="break-all">{viewer.email}</strong>.
          </AuthAlert>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
          <button
            type="button"
            onClick={() => void accept()}
            disabled={busy}
            aria-busy={busy || undefined}
            className="sz-btn min-h-[3rem] w-full text-[1.05rem]"
          >
            Aceitar o convite
          </button>
          <p className="m-0 text-muted-foreground text-sm">
            Não é você?{' '}
            <TextButton onClick={() => void signOutAndLogin()} disabled={busy}>
              Sair e entrar com outra conta
            </TextButton>
          </p>
        </div>
      ) : view === 'mismatch' && viewer ? (
        <div className="flex flex-col gap-5">
          <AuthAlert tone="error" live={mismatch !== null}>
            <strong>Este convite é de outro e-mail.</strong>{' '}
            {mismatch ?? `Ele foi enviado para ${hint}, e você entrou como ${viewer.email}.`} Para
            aceitar, saia e entre com o e-mail do convite.
          </AuthAlert>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
          <button
            type="button"
            onClick={() => void signOutAndLogin()}
            disabled={busy}
            aria-busy={busy || undefined}
            className="sz-btn min-h-[3rem] w-full"
          >
            Sair e entrar com o e-mail certo
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          <AuthAlert tone="info" live={refused}>
            <strong>Entre com a sua própria conta para aceitar.</strong> O convite não pode ser
            aceito numa sessão de suporte da equipe.
          </AuthAlert>
          {error ? <AuthAlert tone="error">{error}</AuthAlert> : null}
          <button
            type="button"
            onClick={() => void signOutAndLogin()}
            disabled={busy}
            aria-busy={busy || undefined}
            className="sz-btn min-h-[3rem] w-full"
          >
            Sair e entrar com a minha conta
          </button>
        </div>
      )}

      <p className="m-0 text-muted-foreground text-xs">
        O convite vale por {INSTITUTION_INVITATION_TTL_DAYS} dias a partir do envio.
      </p>
      <AuthHelpLink>Precisa de ajuda? Veja a ajuda para entrar</AuthHelpLink>
      <LiveMessage message={announcement} />
    </div>
  )
}

const END_COPY: Record<
  EndScreen,
  {
    icon: typeof LinkIcon
    title: string
    paragraphs: (name: string | null) => string[]
  }
> = {
  missing: {
    icon: LinkIcon,
    title: 'Este link está incompleto',
    paragraphs: () => [
      'Às vezes o e-mail quebra o link em duas linhas. Abra o e-mail do convite de novo e toque no botão, em vez de copiar o endereço.',
    ],
  },
  'not-found': {
    icon: Unlink,
    title: 'Não encontramos este convite',
    paragraphs: () => [
      'O link pode ter chegado quebrado, ou o convite foi reenviado e este link deu lugar a um mais novo. Abra o e-mail mais recente do convite e toque no botão.',
      'Se não der certo, peça um convite novo a quem convidou você.',
    ],
  },
  'rate-limited': {
    icon: Clock,
    title: 'Muitas tentativas seguidas',
    paragraphs: () => ['Espere um minuto e abra o link do convite de novo.'],
  },
  unavailable: {
    icon: RefreshCw,
    title: 'Não conseguimos abrir o convite agora',
    paragraphs: () => ['Isso costuma passar em instantes. Tente de novo daqui a pouco.'],
  },
  expired: {
    icon: Clock,
    title: 'Este convite venceu',
    paragraphs: (name) => [
      `O convite${name ? ` de ${name}` : ''} vale por ${INSTITUTION_INVITATION_TTL_DAYS} dias. Peça um convite novo a quem convidou você: o link novo chega por e-mail.`,
    ],
  },
  used: {
    icon: Check,
    title: 'Este convite já foi aceito',
    paragraphs: () => [
      'Se foi você, o convite já está registrado na sua conta. Cada convite é aceito uma vez só.',
    ],
  },
  ended: {
    icon: Unlink,
    title: 'Este convite não vale mais',
    paragraphs: (name) => [
      `Ele já foi aceito, e depois a participação na equipe${name ? ` de ${name}` : ''} foi encerrada.`,
      'Se você acha que é um engano, fale com quem convidou você.',
    ],
  },
  'institution-unavailable': {
    icon: Clock,
    title: 'Este espaço não está recebendo pessoas agora',
    paragraphs: (name) => [
      `${name ? `O espaço de ${name}` : 'O espaço da instituição'} está pausado ou foi encerrado, e o convite não pode ser aceito por enquanto.`,
      'Se você esperava começar agora, fale com quem convidou você.',
    ],
  },
  revoked: {
    icon: Unlink,
    title: 'Este convite foi cancelado',
    paragraphs: (name) => [
      `Quem convidou cancelou este convite. Se você esperava trabalhar${name ? ` com ${name}` : ''} no Sistema Zero, peça um convite novo.`,
    ],
  },
  gone: {
    icon: Unlink,
    title: 'Este convite não está mais disponível',
    paragraphs: (name) => [
      `Ele já foi aceito ou foi cancelado. Se você esperava trabalhar${name ? ` com ${name}` : ''} no Sistema Zero, fale com quem convidou você.`,
    ],
  },
}

function useFocusOnMount() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus(), [])
  return heading
}

function EndCard({
  end,
  token,
  institutionName,
  signedIn,
  message,
}: {
  end: EndScreen
  token: string
  institutionName: string | null
  signedIn: boolean
  /** A frase do servidor: entra no lugar da primeira frase da tela (o motivo dito por ele). */
  message?: string
}) {
  const copy = END_COPY[end]
  const Icon = copy.icon
  const heading = useFocusOnMount()
  const written = copy.paragraphs(institutionName)
  const paragraphs = message ? [message, ...written.slice(1)] : written
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="convite-fim" className="flex flex-col gap-4">
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-2xl bg-(--aviso-tint) text-(--aviso-texto)"
        >
          <Icon className="size-7" />
        </span>
        <h1 id="convite-fim" ref={heading} tabIndex={-1} className="sz-h1-sm outline-none">
          {copy.title}
        </h1>
        {paragraphs.map((p) => (
          <p key={p} className="m-0">
            {p}
          </p>
        ))}
        {end === 'unavailable' || end === 'rate-limited' ? (
          // Link de documento: a página lê o convite de novo no servidor.
          <a href={invitationPagePath(token)} className="sz-btn min-h-[3rem] w-full">
            Tentar de novo
          </a>
        ) : end === 'used' ? (
          signedIn ? (
            <a href="/" className="sz-btn min-h-[3rem] w-full">
              Ir para o Início
            </a>
          ) : (
            <Link href="/login" className="sz-btn min-h-[3rem] w-full">
              Entrar
            </Link>
          )
        ) : null}
      </section>
      <AuthHelpLink>Precisa de ajuda? Veja a ajuda para entrar</AuthHelpLink>
    </div>
  )
}

/**
 * O fim do aceite (lote 19, seção 3.7). Clínica e projeto: "Abrir a área da instituição" (link de
 * documento: a sessão acabou de ser renovada com o vínculo novo, ou nasceu aqui) e "Ir para a
 * Comunidade". Escola: só "Ir para o Início" (a área da escola é de outro lote).
 */
function AcceptedCard({
  institutionName,
  role,
  institutionId,
  institutionKind,
}: {
  institutionName: string
  role: InstitutionStaffRole
  institutionId: string | null
  institutionKind: InstitutionKind
}) {
  const heading = useFocusOnMount()
  const area = isInstitutionAreaKind(institutionKind)
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="convite-aceito" className="flex flex-col gap-4">
        <span
          aria-hidden="true"
          className="inline-flex size-14 items-center justify-center rounded-full bg-(--sucesso-tint) text-(--pen-ok-texto)"
        >
          <Check className="size-8" strokeWidth={2.6} />
        </span>
        <h1 id="convite-aceito" ref={heading} tabIndex={-1} className="sz-h1-sm outline-none">
          {AREA_TEXTS.acceptTitle}
        </h1>
        <p className="m-0">
          Você agora faz parte da equipe de <strong>{institutionName}</strong> no Sistema Zero, com
          o papel {INSTITUTION_STAFF_ROLE_LABELS[role]}.
        </p>
        {/* Links de documento: a sessão pode ter acabado de nascer (conta criada aqui) ou de ser
            renovada com o vínculo novo. */}
        {area ? (
          <>
            <a
              href={institutionId ? areaHref(institutionId) : INSTITUTION_AREA_PATH}
              className="sz-btn min-h-[3rem] w-full"
            >
              {AREA_TEXTS.acceptOpenArea}
            </a>
            <a href="/" className="sz-link self-center">
              {AREA_TEXTS.acceptGoCommunity}
            </a>
          </>
        ) : (
          <a href="/" className="sz-btn min-h-[3rem] w-full">
            {AREA_TEXTS.acceptGoHome}
          </a>
        )}
      </section>
      <AuthHelpLink>Precisa de ajuda? Veja a ajuda para entrar</AuthHelpLink>
    </div>
  )
}
