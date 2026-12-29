import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

/**
 * O bloco do esqueleto (prancha `Estados`, padrão 1): o chão mais fundo, com o pulso só para quem
 * não pediu menos movimento. "Menos movimento" da conta (`html[data-sz-reduced-motion]`, de
 * `aplicarPreferenciasDeUso`) e o `prefers-reduced-motion` do aparelho tiram o pulso. Só pista
 * visual (`aria-hidden`): quem anuncia é o `Carregando` em volta.
 */
export function Bloco({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      data-sz-bloco=""
      style={style}
      className={cn(
        'block rounded-[10px] bg-(--chao-2) motion-safe:animate-pulse [html[data-sz-reduced-motion]_&]:animate-none',
        className,
      )}
    />
  )
}

/** As chaves estáveis das linhas-fantasma. */
const chaves = (n: number) => Array.from({ length: Math.max(1, n) }, (_, i) => `l${i}`)

/**
 * "Carregando" (padrão 1): o desenho tem o tamanho do cartão pronto, então nada pula quando os
 * dados chegam. `aria-busy` e o aviso `sr-only` dizem o que está vindo.
 *
 * - `cartao`: o cartão da criança da prancha (o topo tingido com a bolinha e o nome, um bloco
 *   grande, duas pílulas e a barra);
 * - `linhas`: uma lista (uma linha por item, com a bolinha e duas falas);
 * - `tabela`: as linhas de uma tabela (cinco colunas no computador, duas no celular).
 */
export function Carregando({
  forma = 'cartao',
  linhas = 3,
  rotulo = 'Carregando…',
  className,
}: {
  forma?: 'cartao' | 'linhas' | 'tabela'
  /** Quantas linhas (`linhas`/`tabela`). */
  linhas?: number
  /** O aviso para o leitor de tela ("Carregando os recados…"). */
  rotulo?: string
  className?: string
}) {
  return (
    <div aria-busy="true" data-sz-carregando={forma} className={cn('min-w-0', className)}>
      <span className="sr-only" role="status">
        {rotulo}
      </span>
      {forma === 'cartao' ? (
        <div className="sz-card overflow-hidden p-0">
          <div className="flex items-center gap-3.5 bg-(--chao-2) px-5 py-4">
            <Bloco className="size-11 shrink-0 rounded-full bg-(--linha-forte)" />
            <span className="flex flex-1 flex-col gap-2">
              <Bloco className="h-4 w-30 max-w-full bg-(--linha-forte)" />
              <Bloco className="h-3 w-45 max-w-full bg-(--linha-forte)" />
            </span>
          </div>
          <div className="flex flex-col gap-3 px-5 py-4.5">
            <Bloco className="h-21" />
            <span className="flex flex-wrap gap-2">
              <Bloco className="h-6.5 w-30 rounded-full" />
              <Bloco className="h-6.5 w-40 max-w-full rounded-full" />
            </span>
            <Bloco className="h-2.5" />
          </div>
        </div>
      ) : forma === 'linhas' ? (
        <ul className="m-0 flex list-none flex-col p-0">
          {chaves(linhas).map((chave) => (
            <li
              key={chave}
              className="flex items-center gap-3 border-border border-b py-3 last:border-b-0"
            >
              <Bloco className="size-10 shrink-0 rounded-full" />
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <Bloco className="h-4 w-2/3" />
                <Bloco className="h-3 w-1/2" />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col">
          {chaves(linhas).map((chave) => (
            <div
              key={chave}
              className="grid grid-cols-2 items-center gap-4 border-border border-b py-3.5 last:border-b-0 md:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]"
            >
              <Bloco className="h-4 w-3/4" />
              <Bloco className="h-4 w-1/2" />
              <Bloco className="hidden h-4 w-2/3 md:block" />
              <Bloco className="hidden h-6 w-16 rounded-full md:block" />
              <Bloco className="hidden h-4 w-1/2 md:block" />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
