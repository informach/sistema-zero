'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { savePlatformPreference } from '@/lib/save-platform-preference'

export type JaProgramouResposta = 'nunca' | 'blocos' | 'codigo'

/** A resposta guardada nas preferências (`priorBlocks` e `priorCode`); ausente = não respondeu. */
export function jaProgramouDe(
  preference: { priorBlocks?: boolean; priorCode?: boolean } | null | undefined,
): JaProgramouResposta | undefined {
  if (preference?.priorBlocks === undefined) return undefined
  if (!preference.priorBlocks) return 'nunca'
  return preference.priorCode ? 'codigo' : 'blocos'
}

const OPCOES: ReadonlyArray<{ valor: JaProgramouResposta; titulo: string; frase: string }> = [
  { valor: 'nunca', titulo: 'Nunca programei', frase: 'Começamos pelos blocos, com exemplos.' },
  {
    valor: 'blocos',
    titulo: 'Já montei jogos com blocos',
    frase: 'Você vai comparar e integrar soluções.',
  },
  {
    valor: 'codigo',
    titulo: 'Já escrevi código',
    frase: 'Os blocos mostram o código, e o Estúdio Pro fica à mão.',
  },
]

/**
 * A pergunta da primeira vez do Arquiteto (proposta visual de 11/12/2026, prancha P2): "O que você
 * já criou até aqui?". O guia: a resposta define o ponto de entrada, nada fica trancado. Grava nas
 * preferências da plataforma (a mesma `priorBlocks` do Explorador, mais `priorCode`).
 */
export function JaProgramou({
  viewerId,
  resposta,
}: {
  viewerId: string
  resposta: JaProgramouResposta | undefined
}) {
  const router = useRouter()
  const [escolha, setEscolha] = useState(resposta)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)

  async function responder(valor: JaProgramouResposta) {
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
      setEscolha(resposta)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section
      aria-labelledby="aq-ja-programou"
      className="aq-carta flex flex-col gap-3.5 p-5 md:p-6"
    >
      <div>
        <h2 id="aq-ja-programou" className="sz-display text-[1.3125rem]">
          O que você já criou até aqui?
        </h2>
        <p className="mt-1 font-bold text-(--sz-ink-muted) text-[0.9375rem]" aria-live="polite">
          {erro
            ? 'Não conseguimos guardar agora. Tente de novo.'
            : 'Ajuda a escolher por onde começar. Dá para mudar depois em Meu espaço.'}
        </p>
      </div>
      <div role="group" aria-label="Sua resposta" className="grid gap-3.5 md:grid-cols-3">
        {OPCOES.map((opcao) => (
          <button
            key={opcao.valor}
            type="button"
            disabled={salvando}
            aria-pressed={escolha === opcao.valor}
            onClick={() => responder(opcao.valor)}
            className={cn('aq-opcao', escolha === opcao.valor && 'aq-opcao--on')}
          >
            <b>{opcao.titulo}</b>
            <span>{opcao.frase}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
