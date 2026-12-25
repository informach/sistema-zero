import { BotaoDePainel, type Icone, usePecasDoKids, ZappyDaCasa } from '@sistemazero/ui/kids'
import type { ComponentPropsWithoutRef, JSX } from 'react'
import { IconSparkles } from '#ui'

/**
 * O painel do Zappy no Kids usa as peças do design system (prancha `EdEstudioZappy`); nos outros
 * apps continua como sempre foi. Cada lugar do painel tem as duas caras aqui, e a do Kids mora em
 * `styles/kids.css` (`.sz-zappy__*`).
 */
const CARAS = {
  alto: ['sz-zappy__alto', 'flex items-center gap-3 border-b border-sz-border px-4 py-3'],
  titulo: ['sz-zappy__titulo', 'font-bold text-base'],
  lema: ['sz-zappy__pequeno', 'truncate text-sz-fg-mute text-xs'],
  aviso: ['sz-zappy__linha', 'border-sz-border border-b px-4 py-1.5 text-xs text-sz-fg-mute'],
  conversa: ['sz-zappy__conversa', 'min-h-0 flex-1 space-y-3 overflow-y-auto p-4'],
  ola: ['sz-zappy__fala', 'rounded-2xl bg-sz-bg p-4 text-sm leading-relaxed'],
  botoes: ['sz-zappy__botoes', 'mt-3 flex flex-wrap gap-1.5'],
  minha: [
    'sz-zappy__fala sz-zappy__fala--minha',
    'max-w-[92%] rounded-2xl px-3.5 py-3 text-sm leading-relaxed ml-auto bg-sz-accent text-sz-bg',
  ],
  limite: [
    'sz-zappy__fala sz-zappy__fala--limite',
    'max-w-[92%] rounded-2xl px-3.5 py-3 text-sm leading-relaxed mr-auto border border-sz-warn/40 bg-sz-warn/10 text-sz-fg',
  ],
  dele: [
    'sz-zappy__fala',
    'max-w-[92%] rounded-2xl px-3.5 py-3 text-sm leading-relaxed mr-auto border border-sz-border bg-sz-bg text-sz-fg',
  ],
  bloco: [
    'sz-zappy__bloco',
    'flex flex-col items-start rounded-lg border border-sz-accent/40 bg-sz-accent/10 px-2.5 py-1 text-left text-sz-accent hover:bg-sz-accent/20',
  ],
  blocoNome: ['', 'font-semibold text-xs'],
  blocoOnde: ['sz-zappy__pequeno', 'text-[0.6875rem] text-sz-accent/70'],
  confira: [
    'sz-zappy__confira',
    'mt-3 rounded-xl border-2 border-dashed border-[#8b5cf6] bg-[#8b5cf6]/10 px-3 py-2 text-xs text-sz-fg',
  ],
  confiraTitulo: ['sz-zappy__conta', 'm-0 font-bold'],
  confiraLista: ['', 'm-0 mt-1 list-decimal pl-4'],
  confiraNota: ['', 'm-0 mt-1 text-sz-fg-soft'],
  ajudou: ['sz-zappy__botoes', 'mt-2 flex gap-1 text-sz-fg-mute text-xs'],
  espera: ['sz-zappy__espera', 'text-sz-fg-mute text-sm'],
  erro: ['sz-zappy__erro', 'rounded-xl bg-sz-error/10 p-3 text-sz-error text-sm'],
  ideias: [
    'sz-zappy__ideias',
    'm-0 flex flex-wrap gap-1.5 border-0 border-sz-border border-t p-0 px-3 pt-2',
  ],
  pergunta: ['sz-zappy__pergunta', 'border-t border-sz-border p-3'],
  rotulo: ['sz-zappy__rotulo', 'sr-only'],
  campo: [
    'kz-campo__caixa sz-zappy__campo',
    'w-full resize-none rounded-xl border border-sz-border bg-sz-bg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sz-accent/60',
  ],
  envio: ['sz-zappy__envio', 'mt-2 flex items-center justify-between gap-3'],
  recado: ['sz-zappy__pequeno', 'text-sz-fg-mute text-xs'],
} as const satisfies Record<string, readonly [string, string]>

/** A classe de cada lugar do painel, na cara do app onde ele abriu. */
export function useCaraDoZappy(): (lugar: keyof typeof CARAS) => string {
  const kids = usePecasDoKids()
  return (lugar) => CARAS[lugar][kids ? 0 : 1]
}

/** Um botão pequeno do painel: a peça do Kids ou, fora dele, o de `className`. */
export function BotaoDoZappy({
  icone,
  className,
  children,
  ...resto
}: { icone?: Icone } & ComponentPropsWithoutRef<'button'>): JSX.Element {
  if (usePecasDoKids())
    return (
      <BotaoDePainel icone={icone} {...resto}>
        {children}
      </BotaoDePainel>
    )
  return (
    <button type="button" className={className} {...resto}>
      {children}
    </button>
  )
}

/** O Zappy do cabeçalho: ele mesmo no Kids, as estrelinhas nos outros apps. */
export function RostoDoZappy(): JSX.Element {
  if (usePecasDoKids())
    return (
      <span className="sz-zappy__rosto" aria-hidden>
        <ZappyDaCasa jeito="happy" />
      </span>
    )
  return (
    <span className="grid h-10 w-10 place-items-center rounded-2xl bg-sz-accent/15 text-sz-accent">
      <IconSparkles size={22} />
    </span>
  )
}
