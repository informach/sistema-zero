'use client'

import { type EditorFrameInfo, EditorFrameNav } from '@sistemazero/ui/editor-frame'
import { useRouter } from 'next/navigation'
import { type ReactNode, useMemo } from 'react'

/**
 * O Pinta, o Molda e o Estúdio no Família (18/12/2026): só a faixa marinha de cima, com a seta de
 * voltar para Criar e o seletor das ferramentas. Embaixo, a ferramenta ORIGINAL, inteira e com a
 * barra dela (o client recebe `hostBack={false}` para a seta não aparecer duas vezes). O Pensa do
 * Família continua com a moldura completa (`frame`).
 */
export function CabecalhoDaFerramenta({
  frame,
  children,
}: {
  frame: Omit<EditorFrameInfo, 'onNavigate'>
  children: ReactNode
}) {
  const router = useRouter()
  const info = useMemo<EditorFrameInfo>(
    () => ({ ...frame, onNavigate: (href) => router.push(href) }),
    [frame, router],
  )
  const back = useMemo(
    () => ({ label: 'Voltar para Criar', href: '/criar', onNavigate: () => router.push('/criar') }),
    [router],
  )
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col" data-sz-ferramenta={frame.tool}>
      <EditorFrameNav frame={info} back={back} />
      <div className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">{children}</div>
    </div>
  )
}
