'use client'

import { Blocks } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'

/**
 * A pergunta da primeira vez do Explorador (proposta visual de 11/12/2026, prancha P2): "Você já
 * montou blocos de programação antes?". O guia: "Já programou antes? A resposta define o ponto de
 * entrada; o nome Explorador não exige experiência." A resposta fica nas preferências da plataforma
 * (`priorBlocks`) e só muda a etapa sugerida no Início; a trilha continua inteira aberta.
 */
export function JaMontouBlocos({
  viewerId,
  resposta,
}: {
  viewerId: string
  resposta: boolean | undefined
}) {
  const router = useRouter()
  const [escolha, setEscolha] = useState(resposta)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)

  async function responder(valor: boolean) {
    setEscolha(valor)
    setErro(false)
    setSalvando(true)
    try {
      await savePlatformPreference(viewerId, { priorBlocks: valor })
      router.refresh()
    } catch {
      setErro(true)
      setEscolha(resposta)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section
      aria-labelledby="ja-montou-blocos"
      className="fx-carta-plana flex flex-wrap items-center gap-5 p-5 md:p-6"
    >
      <span
        aria-hidden
        className="grid size-15 shrink-0 place-items-center rounded-[1.1rem] bg-(--sz-over-action) text-(--sz-action)"
      >
        <Blocks className="size-8" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="ja-montou-blocos" className="font-black text-xl">
          Você já montou blocos de programação antes?
        </h2>
        <p className="font-bold text-(--sz-ink-muted)">
          {erro
            ? 'Não conseguimos guardar agora. Tente de novo.'
            : 'Assim a gente sabe por onde começar.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-3" role="group" aria-label="Sua resposta">
        {[
          { valor: false, texto: 'Ainda não' },
          { valor: true, texto: 'Já montei' },
        ].map(({ valor, texto }) => (
          <button
            key={texto}
            type="button"
            disabled={salvando}
            aria-pressed={escolha === valor}
            onClick={() => responder(valor)}
            className={
              escolha === valor
                ? 'fx-botao fx-botao--ex min-h-12 px-4 text-lg'
                : 'fx-botao fx-botao--ex fx-botao--branco min-h-12 px-4 text-lg'
            }
            style={
              escolha === valor
                ? ({
                    '--fx-cor': 'var(--sz-action)',
                    '--fx-degrau': 'var(--sz-action-step)',
                  } as CSSProperties)
                : undefined
            }
          >
            {texto}
          </button>
        ))}
      </div>
    </section>
  )
}
