'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

/**
 * A grade do Início: uma fileira de quatro no computador; cada toque traz mais duas fileiras. No
 * celular são duas por fileira (no Início, a prateleira desliza), com a peça menor e o nome em
 * mais de uma linha para caber.
 */
const PRIMEIRAS = 4
const POR_TOQUE = 8

/**
 * A grade de Minhas criações do Criar da Faísca com um só "Ver mais criações". Os ladrilhos vêm
 * prontos do servidor (os mesmos do Início). Ao mostrar mais, o foco vai para a primeira criação
 * nova, para quem usa teclado ou leitor de tela não voltar ao começo da lista.
 */
export function MaisCriacoes({ itens }: { itens: readonly ReactNode[] }) {
  const [quantas, setQuantas] = useState(PRIMEIRAS)
  const lista = useRef<HTMLUListElement>(null)
  const primeiraNova = useRef<number | null>(null)
  // biome-ignore lint/correctness/useExhaustiveDependencies: o foco anda quando a grade cresce
  useEffect(() => {
    const indice = primeiraNova.current
    if (indice === null) return
    primeiraNova.current = null
    lista.current?.children[indice]?.querySelector<HTMLElement>('a')?.focus()
  }, [quantas])
  return (
    <>
      <ul
        ref={lista}
        className="m-0 grid list-none grid-cols-2 gap-4 p-0 sm:gap-6 lg:grid-cols-4 max-sm:[&_.fx-peca]:size-16 max-sm:[&_.fx-peca]:rounded-[1.1rem] max-sm:[&_[data-nome]]:whitespace-normal max-sm:[&_[data-nome]]:break-words max-sm:[&_[data-nome]]:text-base max-sm:[&_[data-tool-art]]:size-10"
      >
        {itens.slice(0, quantas).map((item, indice) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a ordem vem do servidor e não muda aqui
          <li key={indice} className="flex min-w-0 flex-col gap-3">
            {item}
          </li>
        ))}
      </ul>
      {itens.length > quantas ? (
        <button
          type="button"
          onClick={() => {
            primeiraNova.current = quantas
            setQuantas((atual) => atual + POR_TOQUE)
          }}
          className="fx-botao fx-botao--branco fx-botao--g self-start"
        >
          Ver mais criações
        </button>
      ) : null}
    </>
  )
}
