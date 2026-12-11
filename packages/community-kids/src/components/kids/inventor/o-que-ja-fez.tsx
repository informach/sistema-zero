'use client'

import { Code2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'

type Resposta = 'nunca' | 'blocos' | 'codigo'

const OPCOES: readonly { valor: Resposta; titulo: string; frase: string }[] = [
  {
    valor: 'nunca',
    titulo: 'Nunca criei um jogo',
    frase: 'Começa pelos blocos, com a explicação de cada parte.',
  },
  {
    valor: 'blocos',
    titulo: 'Já montei jogos com blocos',
    frase: 'Começa pelo projeto e mostra a Ponte quando ajudar.',
  },
  {
    valor: 'codigo',
    titulo: 'Já escrevi código',
    frase: 'Começa pelo projeto com a Ponte sugerida desde a primeira aula.',
  },
]

function respostaAtual(priorBlocks: boolean | undefined, priorCode: boolean | undefined) {
  if (priorCode) return 'codigo'
  if (priorBlocks === true) return 'blocos'
  if (priorBlocks === false) return 'nunca'
  return undefined
}

/**
 * A pergunta da primeira vez do Inventor (proposta visual de 11/12/2026, prancha P2): "O que você
 * já fez?". O guia: não pressupor experiência anterior em código. A resposta só escolhe o ponto de
 * entrada (`priorBlocks`) e se a Ponte é sugerida (`priorCode`); a trilha continua inteira aberta.
 */
export function OQueJaFez({
  viewerId,
  priorBlocks,
  priorCode,
}: {
  viewerId: string
  priorBlocks: boolean | undefined
  priorCode: boolean | undefined
}) {
  const router = useRouter()
  const inicial = respostaAtual(priorBlocks, priorCode)
  const [escolha, setEscolha] = useState<Resposta | undefined>(inicial)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)

  async function responder(valor: Resposta) {
    setEscolha(valor)
    setErro(false)
    setSalvando(true)
    try {
      await savePlatformPreference(viewerId, {
        priorBlocks: valor !== 'nunca',
        priorCode: valor === 'codigo',
      })
      router.refresh()
    } catch {
      setErro(true)
      setEscolha(inicial)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section aria-labelledby="o-que-ja-fez" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h2 id="o-que-ja-fez" className="sz-display text-2xl">
          O que você já fez?
        </h2>
        <p className="font-bold text-(--sz-ink-muted) text-sm">
          {erro
            ? 'Não conseguimos guardar agora. Tente de novo.'
            : 'Qualquer resposta serve. Ela só escolhe o primeiro projeto.'}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3" role="group" aria-label="Sua experiência">
        {OPCOES.map((opcao) => {
          const marcada = escolha === opcao.valor
          return (
            <button
              key={opcao.valor}
              type="button"
              disabled={salvando}
              aria-pressed={marcada}
              onClick={() => responder(opcao.valor)}
              className={
                marcada
                  ? 'flex flex-col items-start gap-1.5 rounded-3xl bg-[#eee8fd] p-5 text-left text-[#4b2a9a] shadow-[0_0_0_3px_#6b3fd1,0_5px_0_3px_#4a2a9c]'
                  : 'flex flex-col items-start gap-1.5 rounded-3xl bg-white p-5 text-left shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]'
              }
            >
              <span className="flex items-center gap-2 font-black text-lg">
                {opcao.valor === 'codigo' ? <Code2 className="size-5" aria-hidden /> : null}
                {opcao.titulo}
              </span>
              <span className="font-bold text-(--sz-ink-muted) text-sm">{opcao.frase}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
