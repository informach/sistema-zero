'use client'

import { Botao, Selo } from '@sistemazero/member-shell/components/kids'
import {
  Flame,
  Gift,
  Hand,
  Heart,
  type LucideIcon,
  Smile,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react'
import { useState } from 'react'
import type { HubReaction } from '@/lib/types'
import type { AlvoNoHub, Reagir } from './tipos'

/** As oito reações, na ordem de sempre. O hub guarda o emoji; a tela mostra o desenho. */
const REACOES: readonly { emoji: string; nome: string; icone: LucideIcon }[] = [
  { emoji: '👍', nome: 'Joinha', icone: ThumbsUp },
  { emoji: '❤️', nome: 'Coração', icone: Heart },
  { emoji: '😂', nome: 'Risada', icone: Smile },
  { emoji: '🎉', nome: 'Festa', icone: Gift },
  { emoji: '🔥', nome: 'Fogo', icone: Flame },
  { emoji: '⭐', nome: 'Estrela', icone: Star },
  { emoji: '🤩', nome: 'Encantado', icone: Sparkles },
  { emoji: '👏', nome: 'Palmas', icone: Hand },
]

export const totalDeReacoes = (reacoes: readonly HubReaction[]) =>
  reacoes.reduce((total, { count }) => total + count, 0)

type DoAlvo = {
  alvo: AlvoNoHub
  id: string
  reacoes: readonly HubReaction[]
  onReagir: Reagir
}

/** As oito, com quantas pessoas tocaram em cada uma. Tocar de novo tira. */
export function Reacoes({ alvo, id, reacoes, onReagir }: DoAlvo) {
  if (!onReagir) return <SoOsNumeros reacoes={reacoes} />
  return (
    <div
      role="group"
      aria-label="Reações"
      className="grid w-full max-w-[41.25rem] grid-cols-4 gap-[calc(var(--fx-vao)*.35)] sm:grid-cols-8"
    >
      {REACOES.map(({ emoji, nome, icone }) => {
        const reacao = reacoes.find((item) => item.emoji === emoji)
        const total = reacao?.count ?? 0
        const minha = reacao?.reactedByMe === true
        return (
          <Botao
            key={emoji}
            papel="outro"
            icone={icone}
            className="px-0 [&>span:empty]:hidden"
            aria-pressed={minha}
            aria-label={`${nome}: ${total}`}
            onClick={() => onReagir(alvo, id, emoji, minha)}
          >
            {total > 0 ? total : null}
          </Botao>
        )
      })}
    </div>
  )
}

function SoOsNumeros({ reacoes }: { reacoes: readonly HubReaction[] }) {
  const comAlguem = REACOES.flatMap((reacao) => {
    const total = reacoes.find(({ emoji }) => emoji === reacao.emoji)?.count ?? 0
    return total > 0 ? [{ ...reacao, total }] : []
  })
  if (comAlguem.length === 0) return null
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Reações">
      {comAlguem.map(({ emoji, nome, icone, total }) => (
        <li key={emoji}>
          <Selo icone={icone}>
            <span className="sr-only">{nome}:</span> {total}
          </Selo>
        </li>
      ))}
    </ul>
  )
}

/**
 * Embaixo de uma mensagem: só as reações que alguém já usou e o "Reagir", que abre as oito. Assim
 * uma conversa longa não vira uma parede de botões.
 */
export function ReacoesDaMensagem({
  alvo,
  id,
  reacoes,
  onReagir,
  quem,
}: DoAlvo & { quem: string }) {
  const [abertas, setAbertas] = useState(false)
  if (!onReagir) return <SoOsNumeros reacoes={reacoes} />
  if (abertas)
    return (
      <Reacoes
        alvo={alvo}
        id={id}
        reacoes={reacoes}
        onReagir={(...toque) => {
          onReagir(...toque)
          setAbertas(false)
        }}
      />
    )
  return (
    <div className="flex flex-wrap items-center gap-2">
      {REACOES.map(({ emoji, nome, icone }) => {
        const reacao = reacoes.find((item) => item.emoji === emoji)
        if (!reacao || reacao.count <= 0) return null
        return (
          <Botao
            key={emoji}
            papel="outro"
            icone={icone}
            aria-pressed={reacao.reactedByMe}
            aria-label={`${nome}: ${reacao.count}`}
            onClick={() => onReagir(alvo, id, emoji, reacao.reactedByMe)}
          >
            {reacao.count}
          </Botao>
        )
      })}
      <Botao
        papel="outro"
        icone={Smile}
        aria-label={`Reagir à mensagem de ${quem}`}
        onClick={() => setAbertas(true)}
      >
        Reagir
      </Botao>
    </div>
  )
}
