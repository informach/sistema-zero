'use client'

import { PalettePicker } from '@sistemazero/member-shell/components/palette-picker'
import { Interruptor } from '@sistemazero/ui/band-controls'
import { Check, Layers, type LucideIcon, Maximize2, Move, Play } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { useState } from 'react'
import { usePlatformSupports } from '../../platform-supports'
import { Ladrilho } from '../pagina'

type Guardar = ReturnType<typeof usePlatformSupports>['save']

/**
 * Do meu jeito (prancha DoMeuJeito): os dois apoios que mais mudam a tela, as cores da plataforma e
 * o que abre no Início. Grava na hora, no mesmo perfil do botão "Apoios". O texto para a família
 * sobre o ranking não aparece aqui: isso fica na área dela.
 */
export function DoMeuJeito({
  viewerId,
  paleta,
}: {
  viewerId: string
  paleta: ComponentProps<typeof PalettePicker>['initial']
}) {
  const { preferences, apoios, readOnly, save } = usePlatformSupports()
  const [ocupado, setOcupado] = useState(false)
  const [recado, setRecado] = useState('')
  const travado = readOnly || ocupado
  async function mudar(patch: Parameters<Guardar>[0]) {
    if (travado) return
    setOcupado(true)
    setRecado('')
    try {
      await save(patch)
      setRecado('Guardado.')
    } catch {
      setRecado('Não guardou agora. Tente de novo.')
    } finally {
      setOcupado(false)
    }
  }
  const inicio = preferences?.goal ?? 'guided'
  return (
    <>
      <div className="grid items-start gap-6 xl:grid-cols-[1.15fr_1fr]">
        <section aria-labelledby="mais-facil" className="fx-carta px-5 pt-6 pb-3 md:px-6">
          <h2 id="mais-facil" className="sz-display m-0 pb-3.5 text-3xl">
            Para ficar mais fácil
          </h2>
          <ul className="m-0 list-none p-0">
            <Apoio
              icone={Maximize2}
              cor="inicio"
              titulo="Botões maiores"
              frase="Tudo fica maior para tocar"
              ligado={apoios.largeControls}
              desligado={travado}
              onMudar={(largeControls) => void mudar({ largeControls })}
            />
            <Apoio
              icone={Move}
              cor="espaco"
              titulo="Menos movimento"
              frase="As coisas ficam paradas"
              ligado={apoios.reducedMotion}
              desligado={travado}
              onMudar={(reducedMotion) => void mudar({ reducedMotion })}
            />
          </ul>
        </section>
        <div className="flex min-w-0 flex-col gap-6">
          <section aria-labelledby="as-cores" className="fx-carta p-5 md:p-6">
            <h2 id="as-cores" className="sz-display m-0 pb-4 text-3xl">
              As cores da plataforma
            </h2>
            {/* A frase de ajuda do seletor é para ler; aqui ela fica só para o leitor de tela. */}
            <div className="[&>fieldset>p]:sr-only">
              <PalettePicker
                viewerId={viewerId}
                initial={paleta}
                readOnly={readOnly}
                labelledBy="as-cores"
                aparencia="cartoes"
                faixa="explorador"
              />
            </div>
          </section>
          <section aria-labelledby="abro-o-inicio" className="fx-carta p-5 md:p-6">
            <h2 id="abro-o-inicio" className="sz-display m-0 pb-4 text-3xl">
              Quando eu abro o Início
            </h2>
            <div role="group" aria-labelledby="abro-o-inicio" className="grid grid-cols-2 gap-3.5">
              <Abrir
                icone={Play}
                marcada={inicio === 'guided'}
                desligada={travado}
                onClick={() => void mudar({ goal: 'guided' })}
              >
                Continuar a aula
              </Abrir>
              <Abrir
                icone={Layers}
                marcada={inicio === 'explore'}
                desligada={travado}
                onClick={() => void mudar({ goal: 'explore' })}
              >
                Ver minhas criações
              </Abrir>
            </div>
          </section>
        </div>
      </div>
      {readOnly ? (
        <p className="m-0 font-extrabold text-lg">Aqui dá só para ver, sem mudar.</p>
      ) : null}
      <p role="status" className="m-0 min-h-7 font-extrabold text-(--sz-ink-muted) text-lg">
        {recado}
      </p>
    </>
  )
}

function Apoio({
  icone,
  cor,
  titulo,
  frase,
  ligado,
  desligado,
  onMudar,
}: {
  icone: LucideIcon
  cor: ComponentProps<typeof Ladrilho>['cor']
  titulo: string
  frase: string
  ligado: boolean
  desligado: boolean
  onMudar: (ligado: boolean) => void
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-(--sz-line) border-t-2 px-1.5 py-4">
      <Ladrilho icone={icone} cor={cor} className="size-13.5" />
      <span className="min-w-0 flex-1 basis-44">
        <span className="sz-display block text-2xl leading-tight">{titulo}</span>
        <span className="block font-extrabold text-(--sz-ink-muted) text-[1.0625rem] leading-snug">
          {frase}
        </span>
      </span>
      <Interruptor
        nome={titulo}
        ligado={ligado}
        desligado={desligado}
        faixa="explorador"
        onMudar={onMudar}
      />
    </li>
  )
}

function Abrir({
  icone,
  marcada,
  desligada,
  onClick,
  children,
}: {
  icone: LucideIcon
  marcada: boolean
  desligada: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={marcada}
      disabled={desligada}
      onClick={onClick}
      className="relative flex min-w-0 flex-col items-center gap-3 rounded-[1.25rem] bg-white px-2.5 py-4.5 text-center font-black text-lg leading-tight shadow-[0_0_0_2px_var(--sz-line)] disabled:opacity-60 aria-pressed:bg-(--sz-over-action) aria-pressed:shadow-[0_0_0_4px_var(--sz-action)]"
    >
      <Ladrilho icone={icone} cor={marcada ? 'inicio' : '#6b7890'} className="size-13.5" />
      {children}
      {marcada ? (
        <Check
          className="absolute top-2.5 right-2.5 size-6 text-(--sz-action)"
          strokeWidth={4}
          aria-hidden
        />
      ) : null}
    </button>
  )
}
