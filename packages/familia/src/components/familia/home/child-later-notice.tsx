'use client'

import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { Gamepad2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NEW_CHILD_HREF } from '@/app/(app)/minha-familia/parent-routes'

const DISMISSED_KEY = 'sz:familia:aviso-crianca-depois'

/**
 * Para quem respondeu nas boas-vindas "Para meu filho, mais tarde" (proposta Família 1.8): um aviso
 * que dá para fechar, lembrando que a criança entra pela Minha família quando a família quiser.
 * Fechar é lembrado neste aparelho. Antes de montar não desenha nada (a leitura é do navegador).
 */
export function ChildLaterNotice() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    try {
      setVisible(window.localStorage.getItem(DISMISSED_KEY) === null)
    } catch {
      setVisible(true)
    }
  }, [])
  if (!visible) return null
  function dismiss() {
    setVisible(false)
    try {
      window.localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    } catch {
      // Sem armazenamento: some só nesta visita.
    }
  }
  return (
    <aside
      aria-labelledby="aviso-crianca-depois"
      className="relative flex flex-col gap-3 rounded-[1.25rem] bg-(--aviso-tint) p-5 pr-14 text-(--aviso-texto) sm:p-6 sm:pr-16"
    >
      <h2 id="aviso-crianca-depois" className="sz-h4 flex items-center gap-2 text-(--aviso-texto)">
        <Gamepad2 className="size-5 shrink-0" aria-hidden />
        Quando quiser, seu filho também pode criar jogos
      </h2>
      <p>
        A criança tem a área dela, o Sistema Zero Kids, e você acompanha tudo por aqui, em Minha
        família.
      </p>
      <Link href={NEW_CHILD_HREF} prefetch={false} className="sz-btn-outline self-start">
        Cadastrar uma criança
      </Link>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Fechar o aviso"
        className="absolute top-3 right-3 inline-flex size-11 items-center justify-center rounded-full hover:bg-black/5"
      >
        <X className="size-5" aria-hidden />
      </button>
    </aside>
  )
}
