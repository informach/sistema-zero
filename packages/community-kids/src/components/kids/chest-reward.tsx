'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import { Sparkles } from 'lucide-react'
import { bandVisual } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { corDa } from './faisca/faisca-parts'
import { KidsConfetti } from './kids-confetti'
import { KidsMascotAnimated } from './mascot-animated'
import { usePlatformBand } from './platform-supports'
import { ZappyCoin } from './zappy-coin'

/**
 * Festa de abrir o baú. É prima da celebração de aula, mas não reusa aquele
 * componente: lá o assunto é progresso de curso (barra antes/depois, próxima
 * aula, publicação no Mural) e aqui é só "você ganhou isto".
 */
export function ChestReward({
  unitNumber,
  xp,
  coins,
  onClose,
  label,
  message,
}: {
  unitNumber: number
  xp: number
  coins: number
  onClose: () => void
  /** Marco B (B4): o nome do diálogo dos baús da trilha (no lugar de "Baú do Módulo N aberto"). */
  label?: string
  /** Marco B (B4): a frase dos baús da trilha (no lugar de "Você terminou o Módulo N"). */
  message?: string
}) {
  const grande = bandVisual(usePlatformBand()) === 'explorador'
  const cardRef = useModalA11y<HTMLDivElement>({ open: true, onClose })
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={label ?? `Baú do Módulo ${unitNumber} aberto`}
    >
      <KidsConfetti />
      <div
        ref={cardRef}
        tabIndex={-1}
        className={cn(
          'sz-modal w-full rounded-3xl bg-card p-6 text-center shadow-xl outline-none md:p-8',
          grande ? 'max-w-xl' : 'max-w-sm',
        )}
      >
        <KidsMascotAnimated
          expression="celebrating"
          className={cn('mx-auto', grande ? 'size-40' : 'size-24')}
          stillClassName="kid-wiggle"
        />
        <h2 className={cn('sz-display mt-3', grande ? 'text-5xl' : 'text-2xl')}>Baú aberto!</h2>
        <p
          className={grande ? 'mt-3 font-extrabold text-xl' : 'mt-1 text-muted-foreground text-sm'}
        >
          {message ?? `Você terminou o Módulo ${unitNumber}. Olha o que estava lá dentro:`}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span
            className={cn(
              'kid-pop inline-flex items-center rounded-full [font-family:var(--font-display)] font-bold',
              grande
                ? 'min-h-14 gap-2 bg-[#dde7fb] px-6 text-[#1343b8] text-xl'
                : 'gap-1.5 px-4 py-1.5 [background-image:var(--sz-gradient)] text-(--sz-primary-fg) text-base',
            )}
          >
            <Sparkles className={grande ? 'size-6' : 'size-4'} />+{xp} XP
          </span>
          {coins > 0 ? (
            <span
              className={cn(
                'kid-pop inline-flex items-center rounded-full [font-family:var(--font-display)] font-bold',
                grande
                  ? 'min-h-14 gap-2 bg-[#fff3c4] px-6 text-[#5b3a00] text-xl'
                  : 'gap-1.5 bg-(--kids-lime-tint) px-4 py-1.5 text-base text-foreground',
              )}
            >
              <ZappyCoin className={grande ? 'size-7' : 'size-4'} />+{coins}
            </span>
          ) : null}
        </div>
        {grande ? (
          <div className="mt-7 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="fx-botao fx-botao--ex fx-botao--g flex-1"
              style={corDa('aprender')}
            >
              Continuar
            </button>
            <ZappyOuvirButton
              textos={[
                'Baú aberto!',
                message ?? `Você terminou o Módulo ${unitNumber}.`,
                `${xp} XP${coins > 0 ? ` e ${coins} ${coins === 1 ? 'moeda' : 'moedas'}` : ''}.`,
              ]}
              compacto
              className="fx-ouvir shrink-0"
            />
          </div>
        ) : (
          <button type="button" onClick={onClose} className="sz-btn-gradient mt-6 w-full">
            Continuar
          </button>
        )}
      </div>
    </div>
  )
}
