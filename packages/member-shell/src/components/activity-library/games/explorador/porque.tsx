'use client'

import { cn } from '../../../../lib/cn'
import { usePedidoDaVez } from './pedido-da-vez'

/**
 * O porquê do Explorador Avançado (canvas “Matemática · Explorador · Avançado”): depois do acerto
 * principal, a pergunta (no balão do Zappy) e três cartões curtos. A config traz os textos
 * (`config.porque`); a escolha vai na jogada (`play.porque`) e decide na hora. O avaliador devolve
 * a marca `porque` para abrir o painel e `porque-<índice>` no cartão errado (ele treme).
 *
 * Uso: `{porqueAberto(marks, play.porque) ? <PainelPorque porque={config.porque} escolha={play.porque}
 * marks={marks} disabled={disabled} onEscolher={(i) => onDecide({ ...play, porque: i })} /> : null}`.
 * Os cartões ficam lado a lado no computador e empilhados no celular em pé (cada um com 3.75rem
 * de altura, no mínimo, e a largura toda).
 */
export function PainelPorque({
  porque,
  escolha,
  marks,
  onEscolher,
  disabled,
  className,
}: Readonly<{
  porque: Readonly<{ pergunta: string; itens: readonly string[] }>
  escolha: number | null | undefined
  marks: ReadonlySet<string>
  onEscolher: (indice: number) => void
  disabled?: boolean
  className?: string
}>) {
  const noBalao = usePedidoDaVez(porque.pergunta, 'porque')
  return (
    <section
      aria-label={porque.pergunta}
      className={cn(
        'fg-porque flex flex-col gap-3 rounded-[1.6rem] bg-[#fffdf6] p-3 sm:p-4',
        className,
      )}
      style={{ boxShadow: '0 0 0 3px var(--fg-ilha-linha, #a9c0f0)' }}
    >
      {noBalao ? null : (
        <p
          className="sz-display text-xl leading-tight sm:text-3xl"
          style={{ color: 'var(--fg-ilha-escura, #0a2a7a)' }}
        >
          {porque.pergunta}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {porque.itens.map((texto, indice) => {
          const errado = escolha === indice && marks.has(`porque-${indice}`)
          return (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: os três cartões são fixos
              key={indice}
              type="button"
              disabled={disabled}
              aria-pressed={escolha === indice}
              onClick={() => onEscolher(indice)}
              className={cn(
                'sz-display flex min-h-[3.75rem] min-w-[15rem] flex-1 basis-0 items-center gap-3 rounded-[1.4rem] px-4 py-2 text-left text-lg leading-tight text-slate-900 transition active:translate-y-1 disabled:opacity-60 sm:min-h-24 sm:text-2xl',
                errado ? 'fg-wrong bg-[#fde8e6]' : 'bg-white',
              )}
              style={{
                boxShadow: errado
                  ? '0 0 0 4px #cf3f36, 0 6px 0 4px #9e2a22'
                  : '0 0 0 3px #d6deea, 0 6px 0 3px #b9c6d9',
              }}
            >
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full text-lg text-white sm:size-10"
                style={{ background: 'var(--fg-ilha, #1b5cf3)' }}
              >
                {indice + 1}
              </span>
              {texto}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** O painel do porquê está aberto: a conferência pediu o porquê, ou a criança já escolheu um. */
export function porqueAberto(marks: ReadonlySet<string>, escolha: number | null | undefined) {
  return marks.has('porque') || escolha != null
}
