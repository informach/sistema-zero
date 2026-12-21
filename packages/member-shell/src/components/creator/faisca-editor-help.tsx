'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { Dialog } from '@sistemazero/ui/dialog'
import { ArrowUp, Cone, ExternalLink, Move, PaintBucket, RotateCw, Shapes } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import { useFaiscaToolHost } from './faisca-tool-host'

const tips = {
  pinta: [
    [Shapes, 'Toque em Formas e escolha uma.'],
    [PaintBucket, 'Toque no Balde, escolha uma cor e toque dentro da forma.'],
    [Move, 'Toque em Mexer e na forma. Toque em Levar e no novo lugar.'],
  ],
  molda: [
    [Cone, 'Toque no Cone para colocar uma peça na mesa.'],
    [ArrowUp, 'Toque na peça e depois em Subir.'],
    [RotateCw, 'Toque em Virar para deitar o cone. Use Girar para mudar a direção.'],
  ],
} as const

/** Mantém a obra e a seleção abertas. A biblioteca geral tem instruções do editor completo. */
export function useFaiscaEditorHost(
  tool: keyof typeof tips,
  band: AgeBand | null | undefined,
  editorOpen: boolean,
) {
  const { askHelp, askGuidance, faisca } = useFaiscaToolHost(band, editorOpen)
  const [open, setOpen] = useState(false)
  const enabled = faisca && editorOpen
  useEffect(() => {
    if (!enabled) setOpen(false)
  }, [enabled])
  const help = useMemo(
    () => (enabled && askHelp ? { ...askHelp, onNavigate: () => setOpen(true) } : askHelp),
    [enabled, askHelp],
  )
  const close = () => setOpen(false)
  const title = tool === 'pinta' ? 'Vamos desenhar?' : 'Vamos montar?'
  const helpDialog =
    enabled && open && askHelp ? (
      <Dialog open onClose={close} title={title}>
        <div className="flex flex-col gap-4">
          {tips[tool].map(([Icon, text]) => (
            <p key={text} className="flex items-center gap-3 font-bold text-lg">
              <Icon aria-hidden className="size-8 shrink-0 text-primary" />
              {text}
            </p>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ZappyOuvirButton
              textos={tips[tool].map(([, text]) => text)}
              className="min-h-14 px-5"
            />
            <button
              type="button"
              onClick={close}
              className="min-h-14 rounded-full bg-primary px-6 font-bold text-lg text-primary-foreground"
            >
              {tool === 'pinta' ? 'Voltar ao desenho' : 'Voltar à mesa'}
            </button>
          </div>
          <a
            href={askHelp.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 font-bold underline"
          >
            Ajuda para o adulto <ExternalLink aria-hidden className="size-5" />
            <span className="sr-only">Abre em outra aba</span>
          </a>
        </div>
      </Dialog>
    ) : null
  return { askHelp: help, askGuidance, helpDialog }
}
