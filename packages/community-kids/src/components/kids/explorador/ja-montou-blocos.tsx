'use client'

import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Blocks } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useState } from 'react'
import { cn } from '@/lib/cn'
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
  faixa = 'explorador',
}: {
  viewerId: string
  resposta: boolean | undefined
  /** O Construtor pergunta pelos jogos com blocos, no tamanho dos botões dele. */
  faixa?: 'explorador' | 'construtor' | 'inventor'
}) {
  const construtor = faixa === 'construtor' || faixa === 'inventor'
  const tam = construtor ? 'fx-botao--co' : 'fx-botao--ex'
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
        className={cn(
          'grid size-15 shrink-0 place-items-center rounded-[1.1rem]',
          construtor
            ? 'bg-(--sz-over-action) text-(--sz-action)'
            : 'bg-(--sz-yellow) text-(--sz-ink) shadow-[inset_0_-4px_0_rgb(0_0_0/0.18)]',
        )}
      >
        <Blocks className="size-8" />
      </span>
      <div className="min-w-0 flex-1">
        <h2
          id="ja-montou-blocos"
          className={construtor ? 'font-black text-xl' : 'sz-display text-2xl leading-tight'}
        >
          {construtor
            ? 'Você já fez jogos com blocos?'
            : 'Você já montou blocos de programação antes?'}
        </h2>
        <p className="font-bold text-(--sz-ink-muted)">
          {erro
            ? 'Não conseguimos guardar agora. Tente de novo.'
            : construtor
              ? 'Com pouca experiência, começamos por um projeto de entrada. Dá para mudar depois.'
              : 'Assim a gente sabe por onde começar.'}
        </p>
      </div>
      {construtor ? null : (
        <ZappyOuvirButton
          textos={['Você já montou blocos de programação antes?']}
          rotulo="Ouvir a pergunta"
          compacto
          className="fx-ouvir"
        />
      )}
      <div className="flex flex-wrap gap-3" role="group" aria-label="Sua resposta">
        {[
          { valor: false, texto: 'Ainda não' },
          { valor: true, texto: construtor ? 'Já fiz' : 'Já montei' },
        ].map(({ valor, texto }) => (
          <button
            key={texto}
            type="button"
            disabled={salvando}
            aria-pressed={escolha === valor}
            onClick={() => responder(valor)}
            className={
              escolha === valor
                ? `fx-botao ${tam} min-h-12 px-4 text-lg`
                : `fx-botao ${tam} fx-botao--branco min-h-12 px-4 text-lg`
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
