'use client'

import { Camera, CameraOff, MessageCircle } from 'lucide-react'
import { useEffect, useState } from 'react'

export const JEITOS_DE_PARTICIPAR = ['camera', 'sem-camera', 'chat'] as const
export type JeitoDeParticipar = (typeof JEITOS_DE_PARTICIPAR)[number]

const OPCOES: readonly {
  valor: JeitoDeParticipar
  titulo: string
  frase: string
  Icone: typeof Camera
}[] = [
  { valor: 'camera', titulo: 'Com câmera', frase: 'Quem está na oficina vê você.', Icone: Camera },
  {
    valor: 'sem-camera',
    titulo: 'Sem câmera',
    frase: 'Você ouve, fala e usa a conversa.',
    Icone: CameraOff,
  },
  {
    valor: 'chat',
    titulo: 'Só pela conversa',
    frase: 'Microfone e câmera ficam desligados.',
    Icone: MessageCircle,
  },
]

export function chaveDoJeito(viewerId: string | null) {
  return viewerId ? `sz:oficina:jeito:${viewerId}` : null
}

/**
 * "Como você quer participar" das Oficinas do Inventor (proposta visual de 11/12/2026, prancha
 * P12). O guia pede conversar sobre exposição e formas de receber ajuda. A escolha fica neste
 * aparelho e serve de lembrete: a sala já começa com câmera e microfone desligados, quem liga é a
 * criança, e o "Pedir ajuda" da sala chama só quem conduz.
 */
export function ComoParticipar({ viewerId }: { viewerId: string | null }) {
  const chave = chaveDoJeito(viewerId)
  const [jeito, setJeito] = useState<JeitoDeParticipar | null>(null)
  useEffect(() => {
    if (!chave) return
    try {
      const salvo = window.localStorage.getItem(chave)
      setJeito(JEITOS_DE_PARTICIPAR.find((valor) => valor === salvo) ?? null)
    } catch {
      setJeito(null)
    }
  }, [chave])
  function escolher(valor: JeitoDeParticipar) {
    setJeito(valor)
    if (!chave) return
    try {
      window.localStorage.setItem(chave, valor)
    } catch {
      // Sem espaço no aparelho: a escolha vale nesta tela.
    }
  }
  return (
    <section aria-labelledby="como-participar" className="fx-carta flex flex-col gap-4 p-5 md:p-6">
      <div>
        <h2 id="como-participar" className="sz-display text-2xl">
          Como você quer participar
        </h2>
        <p className="font-bold text-(--sz-ink-muted)">
          A sala começa com a câmera e o microfone desligados. Você liga se quiser.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-3" role="group" aria-label="Seu jeito de participar">
        {OPCOES.map(({ valor, titulo, frase, Icone }) => {
          const marcado = jeito === valor
          return (
            <button
              key={valor}
              type="button"
              aria-pressed={marcado}
              onClick={() => escolher(valor)}
              className={
                marcado
                  ? 'flex items-start gap-3 rounded-2xl bg-[#ddf1f2] p-4 text-left shadow-[0_0_0_3px_#0e7c86]'
                  : 'flex items-start gap-3 rounded-2xl bg-white p-4 text-left shadow-[0_0_0_2px_var(--sz-line)]'
              }
            >
              <Icone className="mt-0.5 size-6 shrink-0 text-[#0e7c86]" aria-hidden />
              <span className="flex flex-col">
                <b className="font-black">{titulo}</b>
                <span className="font-bold text-(--sz-ink-muted) text-sm">{frase}</span>
              </span>
            </button>
          )
        })}
      </div>
      <p className="flex items-start gap-2 rounded-2xl bg-(--sz-ground-alt) px-4 py-3 font-bold text-[0.9375rem]">
        <MessageCircle className="mt-0.5 size-5 shrink-0 text-[#0e7c86]" aria-hidden />
        Durante a oficina, o botão Pedir ajuda chama só quem está conduzindo.
      </p>
      {jeito ? (
        <p role="status" className="font-bold text-(--sz-ink-muted) text-sm">
          Guardado neste aparelho. Na sala, use os botões da câmera e do microfone do seu jeito.
        </p>
      ) : null}
    </section>
  )
}
