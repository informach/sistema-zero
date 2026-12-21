'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import type { ParteDaConta } from '@/lib/conta'

/**
 * O menu lateral da Conta (Mesa da família, lote 6, prancha `Conta`), na ordem da prancha: as
 * partes desta página (âncoras) e, no fim, Compras e "Tenho um código" (outras páginas). Coluna
 * fixa ao lado no computador, faixa que rola de lado no celular. A parte à vista fica marcada (o
 * link ganha `aria-current`); uma parte que mora numa gaveta fechada abre ao ser escolhida
 * (`ContaGaveta` escuta o `hashchange`).
 */
export function ProfileNav({ partes }: { partes: readonly ParteDaConta[] }) {
  const ancoras = partes.filter((parte) => parte.href.startsWith('#'))
  const [active, setActive] = useState(ancoras[0]?.id ?? '')
  const ids = ancoras.map((parte) => parte.id).join(' ')

  useEffect(() => {
    const targets = ids
      .split(' ')
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)
    if (!targets.length) return
    let frame = 0
    // A parte ativa é a última cujo topo já passou de um terço da tela; no fim da página, a
    // última à vista (ela pode nunca chegar a esse terço).
    const update = () => {
      frame = 0
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4
      const line = atBottom ? window.innerHeight : window.innerHeight / 3
      let current = targets[0]
      for (const target of targets) if (target.getBoundingClientRect().top <= line) current = target
      if (current) setActive(current.id)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [ids])

  const classe = (atual: boolean) =>
    cn(
      'flex min-h-11 flex-none items-center whitespace-nowrap rounded-[12px] px-3.5 text-[0.85rem] text-foreground no-underline transition-colors',
      atual
        ? 'bg-(--parte-conta-suave) font-black text-(--parte-conta)'
        : 'font-bold hover:bg-(--chao-2)',
    )

  return (
    // `relative`: o `sr-only` de dentro de uma faixa que rola fica preso nela (lote 5).
    <nav
      aria-label="Partes da conta"
      className="sz-card scrollbar-subtle relative flex gap-0.5 overflow-x-auto p-2.5 lg:sticky lg:top-6 lg:w-[13.4rem] lg:flex-none lg:flex-col lg:overflow-visible"
    >
      {partes.map((parte) => {
        if (!parte.href.startsWith('#'))
          return (
            <Link key={parte.id} href={parte.href} prefetch={false} className={classe(false)}>
              {parte.rotulo}
            </Link>
          )
        const atual = active === parte.id
        return (
          <a
            key={parte.id}
            href={parte.href}
            aria-current={atual ? 'location' : undefined}
            onClick={() => setActive(parte.id)}
            className={classe(atual)}
          >
            {parte.rotulo}
          </a>
        )
      })}
    </nav>
  )
}
