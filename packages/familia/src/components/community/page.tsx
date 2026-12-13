import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * O cabeçalho de toda página do Família (`sz-band`): sobre o fundo branco da página, o
 * sobretítulo, o título em Nunito 800 e a frase de apoio (Realizador, 12/12/2026).
 */
export function PageBand({
  kicker,
  title,
  lead,
  back,
  actions,
  children,
  compact = false,
  ouvir,
}: {
  kicker?: ReactNode
  title: ReactNode
  lead?: ReactNode
  back?: { href: string; label: string }
  actions?: ReactNode
  children?: ReactNode
  compact?: boolean
  /** O que o "Ouvir esta página" lê (o título e a frase de apoio, em geral). Sem ele, sem botão. */
  ouvir?: readonly string[]
}) {
  return (
    <section className="sz-band">
      <div
        className={cn(
          'sz-page flex flex-col gap-3',
          // A faixa é clara como a página: embaixo, só o respiro até o corpo (que tem o próprio).
          compact ? 'pt-6 pb-1' : 'pt-8 pb-1 md:pt-10 md:pb-2',
        )}
      >
        {back ? <BackLink href={back.href} label={back.label} /> : null}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex min-w-0 max-w-4xl flex-1 basis-[28rem] flex-col gap-2.5">
            {kicker ? <span className="sz-kicker">{kicker}</span> : null}
            <h1 className={compact ? 'sz-h1-sm' : 'sz-h1'}>{title}</h1>
            {lead ? <p className="sz-lead">{lead}</p> : null}
          </div>
          {actions || ouvir?.length ? (
            <div className="flex flex-wrap items-center gap-3">
              {ouvir?.length ? (
                <ZappyOuvirButton
                  textos={ouvir}
                  rotulo="Ouvir esta página"
                  className="sz-ouvir-pagina"
                />
              ) : null}
              {actions}
            </div>
          ) : null}
        </div>
        {children}
      </div>
    </section>
  )
}

/** O conteúdo da página, abaixo da faixa. */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('sz-page flex flex-col gap-10 pt-7 pb-16', className)}>{children}</div>
}

/** "Voltar a …" com a seta: texto sempre visível e alvo de 48 px. */
export function BackLink({
  href,
  label,
  className,
}: {
  href: string
  label: string
  className?: string
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={cn(
        'inline-flex min-h-[2.4rem] items-center gap-2 self-start font-bold text-foreground hover:text-(--link)',
        className,
      )}
    >
      <ArrowLeft className="size-5" aria-hidden />
      {label}
    </Link>
  )
}

/** Cabeçalho de seção: título à esquerda e, opcional, um link ou ação à direita. */
export function SectionHeader({
  title,
  id,
  action,
  as: Heading = 'h2',
}: {
  title: ReactNode
  id?: string
  action?: ReactNode
  as?: 'h2' | 'h3'
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <Heading id={id} className={Heading === 'h2' ? 'sz-h2' : 'sz-h3'}>
        {title}
      </Heading>
      {action}
    </div>
  )
}
