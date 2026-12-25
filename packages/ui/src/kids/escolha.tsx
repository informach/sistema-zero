'use client'

import { clsx } from 'clsx'
import type { ReactNode } from 'react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

export interface OpcaoDaEscolha<T extends string> {
  id: T
  texto: ReactNode
  /** Figura colorida (até o Explorador e onde ajuda) ou a letra da alternativa. */
  figura?: { icone: Icone; cor: CorDeFuncao } | ReactNode
  letra?: string
  /** Depois de conferir. */
  resposta?: 'certa' | 'quase'
  desligada?: boolean
}

function ehFigura(valor: unknown): valor is { icone: Icone; cor: CorDeFuncao } {
  return typeof valor === 'object' && valor !== null && 'icone' in valor && 'cor' in valor
}

/**
 * As opções que a pessoa toca para escolher ou responder. A escolhida ganha contorno azul e fundo
 * claro. Uma só (`escolhidas` com um item) ou várias: quem decide é quem chama.
 */
export function Escolhas<T extends string>({
  rotulo,
  opcoes,
  escolhidas,
  onEscolher,
  desligada = false,
  className,
}: {
  rotulo: string
  opcoes: readonly OpcaoDaEscolha<T>[]
  escolhidas: readonly T[]
  onEscolher: (id: T) => void
  desligada?: boolean
  className?: string
}) {
  const comFigura = opcoes.some((o) => o.figura)
  return (
    <fieldset
      aria-label={rotulo}
      className={clsx('kz-escolhas', comFigura && 'kz-escolhas--figura', className)}
    >
      {opcoes.map((opcao) => (
        <button
          key={opcao.id}
          type="button"
          aria-pressed={escolhidas.includes(opcao.id)}
          disabled={desligada || opcao.desligada}
          data-resposta={opcao.resposta}
          onClick={() => onEscolher(opcao.id)}
          className="kz-carta kz-escolha"
        >
          {ehFigura(opcao.figura) ? (
            <Ladrilho icone={opcao.figura.icone} cor={opcao.figura.cor} />
          ) : (
            opcao.figura
          )}
          {opcao.letra ? <b className="kz-nome kz-escolha__letra">{opcao.letra}</b> : null}
          <span>{opcao.texto}</span>
        </button>
      ))}
    </fieldset>
  )
}

/**
 * Troca a lista que aparece, sem sair da página: Caminho e Lista, os níveis, liga e mês. De duas a
 * quatro opções. As setas do teclado andam entre elas.
 */
export function Abas<T extends string>({
  rotulo,
  abas,
  aberta,
  onAbrir,
  className,
}: {
  rotulo: string
  abas: readonly { id: T; nome: string; icone?: Icone }[]
  aberta: T
  onAbrir: (id: T) => void
  className?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={clsx('kz-abas', className)}
      onKeyDown={(evento) => {
        const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0
        if (!passo) return
        evento.preventDefault()
        const atual = abas.findIndex((aba) => aba.id === aberta)
        const seguinte = (atual + passo + abas.length) % abas.length
        const alvo = abas[seguinte]
        if (!alvo) return
        onAbrir(alvo.id)
        evento.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[seguinte]?.focus()
      }}
    >
      {abas.map((aba) => (
        <button
          key={aba.id}
          type="button"
          role="tab"
          aria-selected={aba.id === aberta}
          tabIndex={aba.id === aberta ? 0 : -1}
          onClick={() => onAbrir(aba.id)}
        >
          {aba.icone ? <Desenho icone={aba.icone} /> : null}
          {aba.nome}
        </button>
      ))}
    </div>
  )
}
