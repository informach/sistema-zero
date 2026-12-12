import { Bug, Check, Flag, FlaskConical, Gamepad2, Zap } from 'lucide-react'
import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import type { ParteDaAula } from '../explorador/explorador-parts'

/**
 * As peças do Início do Inventor (11–12 anos, proposta visual de 11/12/2026, pranchas P1 e P2).
 * O Inventor usa o Início do Construtor um passo mais denso e acrescenta o que é dele: as partes
 * em grade com o estado de cada uma, a hipótese em aberto do diário e a meta do dia em anel.
 */

/** O roxo da faixa Inventor (`AGE_BANDS.inventor.defaultColor` no core). */
export const INVENTOR_ROXO = '#6b3fd1'
export const INVENTOR_ROXO_DEGRAU = '#4a2a9c'
export const INVENTOR_ROXO_FUNDO = '#eee8fd'
export const INVENTOR_ROXO_TEXTO = '#4b2a9a'

const ESTADO = {
  feito: { texto: 'Feito', cor: '#0b7a54', fundo: '#dcf0e4' },
  agora: { texto: 'Testando', cor: INVENTOR_ROXO_TEXTO, fundo: INVENTOR_ROXO_FUNDO },
  depois: { texto: 'A fazer', cor: '#46536e', fundo: '#eff3f9' },
} as const

const ICONES = [Gamepad2, Zap, Bug, Flag] as const
const CORES = ['#1b5cf3', '#0b7a54', '#cf3f36', '#b55a00'] as const

/**
 * As partes da aula de retomada como peças do projeto (prancha P1): uma grade com o nome e o estado
 * (Feito, Testando, A fazer). A de agora fica contornada no roxo da faixa.
 */
export function PartesEmGrade({ partes }: { partes: readonly ParteDaAula[] }) {
  if (!partes.length) return null
  return (
    <ol
      aria-label="Partes desta aula"
      className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 lg:grid-cols-4"
    >
      {partes.map((parte, index) => {
        const Icone = ICONES[index % ICONES.length] ?? Gamepad2
        const estado = ESTADO[parte.estado]
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das partes é fixa na aula
            key={index}
            aria-current={parte.estado === 'agora' ? 'step' : undefined}
            className={cn(
              'flex min-w-0 items-center gap-2.5 rounded-2xl bg-white p-2.5',
              parte.estado === 'agora'
                ? 'shadow-[0_0_0_3px_#6b3fd1,0_4px_0_3px_#4a2a9c]'
                : 'shadow-[0_0_0_2px_var(--sz-line),0_4px_0_2px_var(--sz-card-step)]',
            )}
          >
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-[0.7rem] text-white"
              style={{ background: CORES[index % CORES.length] }}
            >
              {parte.estado === 'feito' ? (
                <Check className="size-5" strokeWidth={3} />
              ) : (
                <Icone className="size-5" />
              )}
            </span>
            <span className="flex min-w-0 flex-col items-start gap-1">
              <span className="line-clamp-2 font-extrabold text-[0.9375rem] leading-tight">
                {parte.titulo}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 font-black text-xs"
                style={{ color: estado.cor, background: estado.fundo }}
              >
                {estado.texto}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** O selo roxo de uma investigação (o diário, a hipótese). */
export function SeloDaInvestigacao({ texto }: { texto: string }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-black text-sm"
      style={{ color: INVENTOR_ROXO_TEXTO, background: INVENTOR_ROXO_FUNDO } as CSSProperties}
    >
      <FlaskConical className="size-4" aria-hidden />
      {texto}
    </span>
  )
}
