import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * As peças de página da área das instituições (lote 19), no vocabulário do "Estúdio à noite": a
 * faixa do palco no alto (`sz-band`) e a bancada clara embaixo (`sz-card`). Sem estado: servem às
 * páginas do servidor e aos componentes do navegador.
 */

/** A faixa do alto da página da área (o mesmo gesto da `PageBand` da comunidade). */
export function AreaHead({
  kicker,
  title,
  lead,
  actions,
  back,
}: {
  kicker?: ReactNode
  title: ReactNode
  lead?: ReactNode
  actions?: ReactNode
  back?: { href: string; label: string }
}) {
  return (
    <section className="sz-band">
      <div className="sz-page flex flex-col gap-3 pt-9 pb-8">
        {back ? (
          <Link
            href={back.href}
            prefetch={false}
            className="inline-flex min-h-[2.4rem] items-center gap-2 self-start font-bold text-foreground hover:text-(--link)"
          >
            <ArrowLeft className="size-5" aria-hidden />
            {back.label}
          </Link>
        ) : null}
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="flex min-w-0 max-w-4xl flex-1 basis-[24rem] flex-col gap-2">
            {kicker ? <span className="sz-kicker">{kicker}</span> : null}
            <h1 className="sz-h1-sm">{title}</h1>
            {lead ? <p className="sz-lead">{lead}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  )
}

/** O conteúdo da página, abaixo da faixa. */
export function AreaBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('sz-page flex flex-col gap-8 pt-8 pb-16', className)}>{children}</div>
}

/** Uma seção da bancada: o título, a ação à direita e o cartão. */
export function AreaSection({
  title,
  id,
  action,
  children,
  className,
}: {
  title: ReactNode
  id?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const headingId = id ? `${id}-titulo` : undefined
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn('sz-card flex scroll-mt-6 flex-col gap-4 p-6', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={headingId} className="sz-h3">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** O recado que fica na tela (sucesso ou erro de uma ação). */
export function AreaNotice({
  tone = 'ok',
  children,
}: {
  tone?: 'ok' | 'error' | 'info'
  children: ReactNode
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      data-tone={tone}
      className={cn(
        'm-0 rounded-[0.8rem] px-4 py-3 font-bold',
        tone === 'error'
          ? 'bg-(--aviso-tint) text-(--aviso-texto)'
          : tone === 'ok'
            ? 'bg-(--sucesso-tint) text-(--pen-ok-texto)'
            : 'bg-muted text-foreground',
      )}
    >
      {children}
    </p>
  )
}

/** Um número do Início da coordenação: o valor grande e o rótulo embaixo. */
export function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <div className="sz-card-sm flex flex-col gap-1 p-5">
      <span className="font-extrabold text-[2.2rem] leading-none [font-family:var(--font-display)]">
        {value}
      </span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  )
}

/** Uma tabela da bancada, que rola de lado no tablet em vez de empurrar a página. */
export function AreaTable({ head, children }: { head: readonly string[]; children: ReactNode }) {
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[34rem] border-collapse text-left">
        <thead>
          <tr className="border-(--border) border-b text-muted-foreground">
            {head.map((label) => (
              <th key={label} scope="col" className="px-2 py-2 font-bold">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

/**
 * A tela mínima da área (sem a moldura da instituição): a escolha da instituição, quem não tem
 * área, a recusa do serviço e a leitura que falhou. A faixa do palco ocupa a tela inteira.
 */
export function AreaMessage({
  kicker,
  title,
  children,
  actions,
}: {
  kicker?: ReactNode
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
}) {
  return (
    <div className="sz-app flex min-h-screen flex-col bg-background">
      <main id="conteudo" className="sz-band flex flex-1 items-center">
        <div className="sz-page flex max-w-[44rem] flex-col gap-5 py-14">
          {kicker ? <span className="sz-kicker">{kicker}</span> : null}
          <h1 className="sz-h1-sm">{title}</h1>
          {children}
          {actions ? <div className="flex flex-wrap items-center gap-3">{actions}</div> : null}
        </div>
      </main>
    </div>
  )
}
