import {
  Award,
  ChartNoAxesColumn,
  ChevronRight,
  CircleHelp,
  Gift,
  type LucideIcon,
  Mail,
  Radio,
  Receipt,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { LogoutButton } from '@/components/community/logout-button'
import { PersonAvatar } from '@/components/community/user-menu'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { getUserDisplayName } from '@/lib/user-display'
import { getAvatarReadonly, getTeacherThreadsUnreadReadonly } from '@/server/members'
import { isOwnAdultAccountSession } from '@/server/own-account'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'

export const metadata: Metadata = { title: 'Você' }
export const dynamic = 'force-dynamic'

interface Lugar {
  href: string
  label: string
  hint: string
  icon: LucideIcon
  parte: 'aprender' | 'conta'
}

/**
 * "Você" (Mesa da família, 15/12/2026, prancha MaisCelular): o que o avatar da barra do topo do
 * celular abre. A pessoa (nome e apelido público), Mensagens, Aprender, Conta, Ajuda e Sair. No
 * computador, tudo isso está no trilho e no menu do perfil.
 */
const GRUPOS: readonly { titulo: string; lugares: readonly Lugar[] }[] = [
  {
    titulo: 'Mensagens',
    lugares: [
      {
        href: FAMILIA_ROUTES.recados,
        label: 'Recados',
        hint: 'Seus e os das crianças, com a equipe',
        icon: Mail,
        parte: 'conta',
      },
    ],
  },
  {
    titulo: 'Aprender',
    lugares: [
      {
        href: FAMILIA_ROUTES.percurso,
        label: 'Seu percurso',
        hint: 'O que você já estudou e criou',
        icon: ChartNoAxesColumn,
        parte: 'aprender',
      },
      {
        href: FAMILIA_ROUTES.certificados,
        label: 'Certificados',
        hint: 'Os cursos que você concluiu',
        icon: Award,
        parte: 'aprender',
      },
      {
        href: FAMILIA_ROUTES.oficinas,
        label: 'Oficinas ao vivo',
        hint: 'Seus encontros e os das crianças',
        icon: Radio,
        parte: 'aprender',
      },
    ],
  },
  {
    titulo: 'Conta',
    lugares: [
      {
        href: `${FAMILIA_ROUTES.conta}#dados`,
        label: 'Dados pessoais',
        hint: 'Nome, apelido, telefone e senha',
        icon: UserRound,
        parte: 'conta',
      },
      {
        href: `${FAMILIA_ROUTES.conta}#como-prefiro-usar`,
        label: 'Como prefiro usar',
        hint: 'Texto maior, Ouvir e menos movimento',
        icon: SlidersHorizontal,
        parte: 'conta',
      },
      {
        href: FAMILIA_ROUTES.compras,
        label: 'Compras e assinatura',
        hint: 'Pacote da família, cobranças e recibos',
        icon: Receipt,
        parte: 'conta',
      },
      {
        href: `${FAMILIA_ROUTES.conta}#embaixador`,
        label: 'Indicações',
        hint: 'Convide outra família',
        icon: Gift,
        parte: 'conta',
      },
    ],
  },
  {
    titulo: 'Ajuda',
    lugares: [
      {
        href: FAMILIA_ROUTES.ajuda,
        label: 'Ajuda e passo a passo',
        hint: 'Busque um assunto ou fale com a equipe',
        icon: CircleHelp,
        parte: 'conta',
      },
    ],
  },
]

export default async function MaisPage() {
  const session = await getSession()
  const ownAccount = session ? isOwnAdultAccountSession(session) : false
  const [avatar, unread, identity] = await Promise.all([
    getAvatarReadonly().catch(() => null),
    getTeacherThreadsUnreadReadonly().catch(() => null),
    ownAccount ? readPublicIdentityReadonly() : null,
  ])
  const avatarUrl = avatar?.status === 200 ? (avatar.body?.photoUrl ?? null) : null
  const novos = unread?.status === 200 ? (unread.body?.count ?? 0) : 0
  const name = session
    ? getUserDisplayName(session.firstName, session.lastName, session.email)
    : 'Você'

  return (
    <div className="sz-page flex flex-col gap-4 py-5">
      <h1 className="sr-only">Você</h1>
      {session ? (
        <section className="sz-card flex items-center gap-3.5 p-4">
          <PersonAvatar
            user={{ ...session, avatarUrl }}
            tone="estrela"
            className="size-[3.55rem] text-[1.33rem]"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="sz-h3 truncate">{name}</h2>
            {identity?.nickname ? (
              <span className="truncate text-muted-foreground text-sm">
                Apelido público: {identity.nickname}
              </span>
            ) : null}
          </div>
        </section>
      ) : null}
      {GRUPOS.map((grupo) => (
        <div key={grupo.titulo} className="flex flex-col gap-2">
          <span className="sz-kicker pl-1">{grupo.titulo}</span>
          <nav
            aria-label={grupo.titulo}
            className="overflow-hidden rounded-[18px] border border-border bg-card"
          >
            {grupo.lugares.map(({ href, label, hint, icon: Icon, parte }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="grid min-h-[3.35rem] grid-cols-[2.2rem_minmax(0,1fr)_auto] items-center gap-3 border-border border-t px-3.5 py-3 text-foreground no-underline first:border-t-0 hover:bg-muted"
              >
                <span
                  className={cn(
                    'sz-ico',
                    parte === 'aprender' ? 'sz-parte-aprender' : 'sz-parte-conta',
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-col">
                  <strong className="text-[0.9rem]">{label}</strong>
                  <span className="text-muted-foreground text-xs">{hint}</span>
                </span>
                {href === FAMILIA_ROUTES.recados && novos > 0 ? (
                  <span className="sz-tag sz-tag-estrela">
                    {novos === 1 ? '1 novo' : `${novos} novos`}
                  </span>
                ) : (
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                )}
              </Link>
            ))}
          </nav>
        </div>
      ))}
      <LogoutButton className="w-full" />
    </div>
  )
}
