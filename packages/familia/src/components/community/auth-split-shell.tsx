import { SystemLogo } from '@sistemazero/ui/system-logo'
import { CircleHelp, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** No celular, a marca fica acima do formulário. Sem painel, a folha é centrada em toda largura. */
export function AuthSplitShell({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col bg-background lg:flex-row">
      {aside ? (
        <aside className="sz-palco hidden w-[47%] flex-none flex-col lg:flex">
          <div className="mx-auto flex w-full max-w-[41rem] flex-1 flex-col px-[min(5vw,5rem)] pt-[clamp(2rem,7vh,5rem)]">
            <AuthLogo />
            <div className="flex flex-1 items-center py-7">{aside}</div>
          </div>
          {/* A estrela ocupa sua própria faixa, mesmo com texto ampliado ou uma janela baixa. */}
          <div className="relative h-[clamp(6rem,22vh,17rem)] overflow-hidden" aria-hidden="true">
            <svg
              viewBox="0 0 260 200"
              className="absolute right-[1%] -bottom-[16%] h-[116%] max-w-[68%]"
            >
              <circle cx="23" cy="32" r="18" fill="var(--sz-community-blue)" />
              <path
                d="M160 0l27.5 72.5L260 100l-72.5 27.5L160 200l-27.5-72.5L60 100l72.5-27.5Z"
                fill="var(--estrela)"
              />
            </svg>
          </div>
        </aside>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn('sz-palco flex justify-center py-3', aside && 'lg:hidden')}>
          <AuthLogo />
        </div>
        <div className="flex flex-1 items-start justify-center px-3 py-5 sm:items-center sm:px-6 sm:py-6">
          <div className="sz-card w-full min-w-0 max-w-[28rem] px-4 py-6 sm:p-8">{children}</div>
        </div>
      </div>
    </main>
  )
}

function AuthLogo() {
  return (
    <Link
      href="/login"
      aria-label="Sistema Zero Família: ir para Entrar"
      className="inline-flex min-h-11 items-center self-start rounded-md focus-visible:outline-3 focus-visible:outline-ring focus-visible:outline-offset-2"
    >
      <SystemLogo
        system="familia"
        surface="escuro"
        priority
        className="w-[12rem] max-w-full lg:w-[16rem]"
      />
    </Link>
  )
}

export interface AuthAsideItem {
  /** A etapa numerada é o padrão das instruções. Os destaques do login têm ícones. */
  icon?: LucideIcon
  title?: string
  text: ReactNode
}

export function AuthAside({
  label,
  kicker,
  title,
  lead,
  items,
}: {
  label: string
  kicker?: string
  title: string
  lead?: string
  items: AuthAsideItem[]
}) {
  return (
    <section aria-label={label} className="flex max-w-[26rem] flex-col gap-8">
      <div className="flex flex-col gap-3">
        {kicker ? <span className="sz-kicker">{kicker}</span> : null}
        <h2 className="sz-h1 text-[clamp(2.15rem,3.7vw,3.2rem)] text-white">{title}</h2>
        {lead ? <p className="sz-lead text-(--texto-claro) text-[1.08rem]">{lead}</p> : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {items.map((item, i) => {
          const Icon = item.icon
          return (
            <li key={item.title ?? i} className="flex items-center gap-3.5">
              <span
                aria-hidden="true"
                className="grid size-10 flex-none place-items-center rounded-[0.8rem] bg-white/10 font-extrabold text-(--estrela)"
              >
                {Icon ? <Icon className="size-5" /> : i + 1}
              </span>
              <span className="font-bold">
                {item.title ? <strong className="text-white">{item.title} </strong> : null}
                {item.text}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** O atalho para a ajuda pública de quem não consegue entrar. */
export function AuthHelpLink({ children }: { children: ReactNode }) {
  return (
    <Link href="/ajuda/entrar" className="sz-link inline-flex min-h-12 items-center gap-2.5">
      <CircleHelp aria-hidden="true" className="size-5 flex-none" />
      {children}
    </Link>
  )
}

/** Título e frase de apoio de cada página de entrada. */
export function AuthHeading({
  kicker,
  title,
  lead,
  as = 'h1',
}: {
  kicker?: string
  title: string
  lead?: ReactNode
  as?: 'h1' | 'h2'
}) {
  const Heading = as
  return (
    <div className="flex flex-col gap-2">
      {kicker ? <span className="sz-kicker">{kicker}</span> : null}
      <Heading className="sz-h2">{title}</Heading>
      {lead ? <p className="m-0 text-muted-foreground">{lead}</p> : null}
    </div>
  )
}
