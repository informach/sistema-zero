import type { ReactNode } from 'react'
import { EscolaIcon, type EscolaIconName } from './escola-icon'

/**
 * As peças das telas da gestão (A2), no desenho do canvas: cabeçalho, selo com texto, número,
 * linha de rótulo e valor, dica, lista com ícone e os estados vazio e de erro. Sem estado nem
 * efeito: servem às páginas do servidor e às partes do cliente.
 */

export type ChipTone = 'ok' | 'run' | 'wait' | 'bad' | 'mute' | 'brand'

export function Chip({ tone, children }: { tone: ChipTone; children: ReactNode }) {
  return (
    <span className="escola-chip" data-tone={tone}>
      {children}
    </span>
  )
}

export function PageHead({
  title,
  subtitle,
  crumb,
  actions,
}: {
  title: string
  subtitle?: ReactNode
  crumb?: { href: string; label: string }
  actions?: ReactNode
}) {
  return (
    <header className="escola-head">
      <div className="escola-head-text">
        {crumb ? (
          <a className="escola-crumb" href={crumb.href}>
            {crumb.label}
          </a>
        ) : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="escola-actions">{actions}</div> : null}
    </header>
  )
}

export function Kpi({ cap, value, note }: { cap?: string; value: ReactNode; note: ReactNode }) {
  return (
    <section className="escola-card escola-kpi-card">
      {cap ? <span className="escola-cap">{cap}</span> : null}
      <span className="escola-kpi">{value}</span>
      <p className="escola-sm escola-sub">{note}</p>
    </section>
  )
}

export function Line({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="escola-line">
      <span>{label}</span>
      {typeof children === 'string' || typeof children === 'number' ? <b>{children}</b> : children}
    </div>
  )
}

export function Tip({
  tone,
  icon = 'info',
  children,
}: {
  tone?: 'brand' | 'action' | 'wait'
  icon?: EscolaIconName
  children: ReactNode
}) {
  return (
    <div className="escola-tip" data-tone={tone}>
      <EscolaIcon name={icon} />
      <p className="escola-sm">{children}</p>
    </div>
  )
}

export function IconList({
  items,
  icon,
  tone,
}: {
  items: readonly ReactNode[]
  icon: EscolaIconName
  tone?: 'ok' | 'no'
}) {
  return (
    <ul className="escola-list escola-sm">
      {items.map((item, index) => (
        // A lista é fixa e não muda de ordem.
        // biome-ignore lint/suspicious/noArrayIndexKey: lista estática de frases
        <li key={index}>
          <span
            style={{
              color:
                tone === 'ok'
                  ? 'var(--sz-escola-success)'
                  : tone === 'no'
                    ? 'var(--sz-escola-danger)'
                    : undefined,
              display: 'inline-flex',
            }}
          >
            <EscolaIcon name={icon} className="escola-icon escola-icon-sm" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** O cartão de quando algo não carregou: a frase e o próximo passo. */
export function ErrorCard({ title, text }: { title: string; text?: string }) {
  return (
    <section className="escola-card" role="alert">
      <h2>{title}</h2>
      <p className="escola-sub">
        {text ?? 'O Escola não conseguiu ler esta parte agora. Recarregue a página em instantes.'}
      </p>
    </section>
  )
}

/** O cartão de quando ainda não há nada: a frase e o caminho para começar. */
export function EmptyCard({
  title,
  text,
  action,
}: {
  title: string
  text: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="escola-card escola-empty">
      <h2>{title}</h2>
      <p className="escola-sub">{text}</p>
      {action}
    </section>
  )
}

/** A barra de andamento, com o texto ao lado para quem lê a tela. */
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div
      className="escola-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
    >
      <i style={{ width: `${pct}%` }} />
    </div>
  )
}
