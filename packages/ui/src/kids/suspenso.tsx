'use client'

import { clsx } from 'clsx'
import { useEffect, useRef } from 'react'
import { useDialogoAberto } from './dialogo'
import { Desenho } from './icone'
import type { Icone } from './tipos'

export interface OpcaoSuspensa {
  id: string
  icone: Icone
  nome: string
  aoEscolher: () => unknown
}

/**
 * O menu pequeno que abre junto do botão "⋯", do Construtor em diante. Fecha no Esc, com um toque
 * fora e quando a página rola e o botão sai do lugar; o foco volta para o botão. Quem chama só monta
 * enquanto está aberto.
 */
export function Suspenso({
  rotulo,
  de,
  opcoes,
  onFechar,
  className,
}: {
  /** "Mais opções de Dragão verde" */
  rotulo: string
  /** O botão que abriu. */
  de: HTMLElement
  opcoes: readonly OpcaoSuspensa[]
  onFechar: () => void
  className?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useDialogoAberto(ref)
  // Depois de aberto: fechado, o menu não tem tamanho.
  useEffect(() => {
    const menu = ref.current
    if (!menu) return
    const botao = de.getBoundingClientRect()
    const { offsetHeight: altura, offsetWidth: largura } = menu
    const cabe = botao.bottom + 6 + altura <= window.innerHeight
    menu.style.left = `${Math.max(8, botao.right - largura)}px`
    menu.style.top = `${cabe ? botao.bottom + 6 : Math.max(8, botao.top - 6 - altura)}px`
    const fechar = () => menu.close()
    // No celular, o aviso de rolagem ainda chega depois do toque que abriu: sem o botão sair do
    // lugar, não é para fechar.
    const rolou = () => {
      const agora = de.getBoundingClientRect()
      if (Math.abs(agora.top - botao.top) > 1 || Math.abs(agora.left - botao.left) > 1) fechar()
    }
    window.addEventListener('scroll', rolou, true)
    window.addEventListener('resize', fechar)
    return () => {
      window.removeEventListener('scroll', rolou, true)
      window.removeEventListener('resize', fechar)
    }
  }, [de])
  return (
    <dialog
      ref={ref}
      aria-label={rotulo}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) evento.currentTarget.close()
      }}
      onClose={(evento) => {
        if (!evento.currentTarget.open) onFechar()
      }}
      className={clsx('kz-suspenso', className)}
    >
      <ul>
        {opcoes.map(({ id, icone, nome, aoEscolher }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                ref.current?.close()
                aoEscolher()
              }}
            >
              <Desenho icone={icone} />
              {nome}
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  )
}
