'use client'

import { Check, Hand, Pause, SlidersHorizontal, X } from 'lucide-react'
import { type ReactNode, useId, useRef, useState } from 'react'
import { usePlatformSupports } from '../platform-supports'
import { corDa } from './faisca-parts'

/**
 * O botão "Apoios" do cabeçalho das páginas da Faísca e a janela que ele abre (proposta visual de
 * 11/12/2026, prancha P11). São os apoios que a plataforma guarda no perfil (`PlatformSupports`):
 * botões maiores e menos movimento. O botão de ouvir e as palavras junto das figuras já aparecem
 * sempre nas telas da Faísca; nos editores, cada ferramenta tem o próprio menu "Apoios de uso".
 */
export function FaiscaApoios() {
  const { preferences, readOnly, save } = usePlatformSupports()
  const janela = useRef<HTMLDialogElement>(null)
  const titulo = useId()
  const [pendente, setPendente] = useState(false)
  const [aviso, setAviso] = useState('')

  async function mudar(patch: Parameters<typeof save>[0]) {
    setPendente(true)
    setAviso('')
    try {
      await save(patch)
    } catch {
      setAviso('Não deu para guardar agora. Chame um adulto ou tente de novo.')
    } finally {
      setPendente(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => janela.current?.showModal()}
        className="fx-botao fx-botao--branco min-h-14 px-5 text-lg text-(--sz-ink)"
      >
        <SlidersHorizontal className="size-6" aria-hidden />
        Apoios
      </button>
      <dialog
        ref={janela}
        aria-labelledby={titulo}
        className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-[2rem] bg-white p-7 text-(--sz-ink) shadow-[0_0_0_2px_var(--sz-line),0_8px_0_2px_var(--sz-card-step)] backdrop:bg-[rgb(15_26_51/0.55)]"
      >
        <div className="flex items-center gap-3">
          <h2 id={titulo} className="sz-display flex-1 text-4xl">
            Apoios
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={() => janela.current?.close()}
            className="fx-botao fx-botao--branco size-16 p-0 text-(--sz-ink)"
          >
            <X className="size-7" strokeWidth={3} aria-hidden />
          </button>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <Linha
            icone={<Hand className="size-9" aria-hidden />}
            cor="#6d3bf5"
            nome="Botões maiores"
            ligado={preferences?.largeControls ?? false}
            desligado={readOnly || pendente}
            onMudar={(ligado) => void mudar({ largeControls: ligado })}
          />
          <Linha
            icone={<Pause className="size-9" aria-hidden />}
            cor="#b55a00"
            nome="Menos movimento"
            ligado={preferences?.reducedMotion ?? false}
            desligado={readOnly || pendente}
            onMudar={(ligado) => void mudar({ reducedMotion: ligado })}
          />
        </div>
        <p className="mt-4 font-bold text-(--sz-ink-muted) text-base">
          Para os adultos: estas escolhas ficam guardadas neste perfil.
        </p>
        <p role="status" aria-live="polite" className="mt-2 font-bold">
          {readOnly ? 'Esta sessão só permite consultar.' : aviso}
        </p>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => janela.current?.close()}
            className="fx-botao"
            style={corDa('inicio')}
          >
            <Check className="size-7" strokeWidth={3} aria-hidden />
            Pronto
          </button>
        </div>
      </dialog>
    </>
  )
}

function Linha({
  icone,
  cor,
  nome,
  ligado,
  desligado,
  onMudar,
}: {
  icone: ReactNode
  cor: string
  nome: string
  ligado: boolean
  desligado: boolean
  onMudar: (ligado: boolean) => void
}) {
  return (
    <label className="grid min-h-24 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-[1.5rem] bg-(--sz-surface-2) px-4 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-5 sm:px-5">
      <span
        aria-hidden
        className="grid size-14 place-items-center rounded-[1.25rem] text-white sm:size-18"
        style={{ background: cor }}
      >
        {icone}
      </span>
      <span className="sz-display min-w-0 break-words text-2xl md:text-3xl">{nome}</span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={ligado}
        checked={ligado}
        disabled={desligado}
        onChange={(event) => onMudar(event.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative col-span-2 h-14 w-24 justify-self-end rounded-full bg-[#c9d3e3] transition-colors after:absolute after:top-[5px] after:left-[5px] after:size-[2.875rem] after:rounded-full after:bg-white after:shadow-[0_2px_0_rgb(0_0_0/0.15)] after:transition-[left] peer-checked:bg-(--sz-green) peer-checked:after:left-[2.625rem] peer-focus-visible:outline-4 peer-focus-visible:outline-(--sz-ink) peer-focus-visible:outline-offset-2 sm:col-span-1"
      />
    </label>
  )
}
