'use client'

import { RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { TentarDeNovo } from '@/components/familia/home/inicio-ilhas'
import { cn } from '@/lib/cn'
import type { TomDaEtiqueta } from '@/lib/crianca-autorizacoes'

/**
 * Peças pequenas da página da criança (Mesa da família, lote 3), repetidas pelas abas.
 */

/** "Não deu para ler agora": a leitura que falhou nunca vira zero nem "nada aqui". */
export function NaoDeuParaLer({
  children,
  className,
  onRetry,
  retrying = false,
}: {
  /** A frase de apoio ("Os limites continuam valendo."). */
  children?: ReactNode
  className?: string
  /** Lê de novo só a parte (sem ele, a página inteira é lida de novo). */
  onRetry?: () => void
  retrying?: boolean
}) {
  return (
    <div className={cn('flex flex-col items-start gap-2.5', className)}>
      <span className="sz-tag sz-tag-erro">Não deu para ler agora</span>
      {children ? <p className="text-[0.85rem] text-muted-foreground">{children}</p> : null}
      {onRetry ? (
        <button
          type="button"
          className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem] gap-2"
          disabled={retrying}
          aria-busy={retrying || undefined}
          onClick={onRetry}
        >
          <RotateCw aria-hidden />
          {retrying ? 'Lendo de novo…' : 'Tentar de novo'}
        </button>
      ) : (
        <TentarDeNovo className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem] gap-2" />
      )}
    </div>
  )
}

/** O cartão de uma seção com o título (h2 ou h3) e a frase de apoio embaixo. */
export function Secao({
  id,
  titulo,
  apoio,
  nivel = 2,
  acao,
  className,
  children,
}: {
  id: string
  titulo: ReactNode
  apoio?: ReactNode
  nivel?: 2 | 3
  /** O que fica à direita do título (o botão, a contagem). */
  acao?: ReactNode
  className?: string
  children?: ReactNode
}) {
  const Titulo = nivel === 2 ? 'h2' : 'h3'
  return (
    <section
      aria-labelledby={id}
      className={cn('sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4', className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <Titulo
            id={id}
            className={cn(nivel === 2 ? 'sz-h2' : 'sz-h3', '[overflow-wrap:anywhere]')}
          >
            {titulo}
          </Titulo>
          {apoio ? <span className="text-[0.85rem] text-muted-foreground">{apoio}</span> : null}
        </div>
        {acao}
      </div>
      {children}
    </section>
  )
}

const TOM: Record<TomDaEtiqueta, string> = {
  ok: 'sz-tag-ok',
  atencao: 'sz-tag-atencao',
  erro: 'sz-tag-erro',
  neutro: '',
}

/** A etiqueta com texto na cor do estado (nunca só cor). */
export function Etiqueta({
  tom,
  children,
  className,
}: {
  tom: TomDaEtiqueta | 'azul' | 'marinho' | 'parte'
  children: ReactNode
  className?: string
}) {
  const classe =
    tom === 'azul'
      ? 'sz-tag-azul'
      : tom === 'marinho'
        ? 'sz-tag-marinho'
        : tom === 'parte'
          ? 'sz-tag-parte'
          : TOM[tom]
  return <span className={cn('sz-tag', classe, className)}>{children}</span>
}

/**
 * A linha de uma chave (prancha CriancaLimites, `.sw`): o título e a frase do estado à esquerda,
 * o interruptor à direita, com a linha fria em cima.
 */
export function LinhaDaChave({
  titulo,
  frase,
  on,
  disabled = false,
  onChange,
  label,
  first = false,
}: {
  titulo: string
  frase: ReactNode
  on: boolean
  disabled?: boolean
  onChange: (on: boolean) => void
  /** O nome para o leitor de tela; sem ele, o título. */
  label?: string
  first?: boolean
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 py-3.5',
        !first && 'border-border border-t',
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <b className="[overflow-wrap:anywhere]">{titulo}</b>
        <span className="text-[0.85rem] text-muted-foreground">{frase}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label ?? titulo}
        disabled={disabled}
        onClick={() => onChange(!on)}
        // O alvo do toque passa de 44 px pela borda invisível (o desenho segue o da peça).
        className="sz-switch before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] disabled:cursor-wait disabled:opacity-60"
      />
    </div>
  )
}
