'use client'

import { ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Expansor } from '@/components/familia/expansor'
import { cn } from '@/lib/cn'
import type { ParteDaConta } from '@/lib/conta'

// O menu compacto também abre as seções recolhidas, inclusive ao repetir o mesmo link.
export function ProfileNav({ partes }: { partes: readonly ParteDaConta[] }) {
  const opcoes = useRef<HTMLDetailsElement>(null)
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
      const alvo = targets.find((t) => `#${t.id}` === window.location.hash)
      if (
        alvo &&
        alvo.getBoundingClientRect().top >= 0 &&
        alvo.getBoundingClientRect().top < window.innerHeight * 0.85
      )
        current = alvo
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
      'flex min-h-11 flex-none items-center [overflow-wrap:anywhere] rounded-[12px] px-3.5 text-[0.85rem] text-foreground no-underline transition-colors',
      atual
        ? 'bg-(--parte-conta-suave) font-black text-(--parte-conta)'
        : 'font-bold hover:bg-(--chao-2)',
    )

  return (
    // `relative`: o `sr-only` de dentro de uma faixa que rola fica preso nela (lote 5).
    <nav
      aria-label="Partes da conta"
      className="sz-card relative p-2.5 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
    >
      <Expansor
        ref={opcoes}
        painel="opcoes-conta"
        visibilidade="lg:hidden"
        classe="flex min-h-11 w-full items-center justify-between px-3 font-extrabold"
      >
        Opções da conta <ChevronDown aria-hidden className="group-open:rotate-180" />
      </Expansor>
      <div
        id="opcoes-conta"
        className="hidden gap-1 peer-open:grid sm:grid-cols-2 lg:grid lg:grid-cols-1"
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
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                const alvo = document.getElementById(parte.id)
                if (alvo instanceof HTMLDetailsElement) alvo.open = true
                if (opcoes.current) opcoes.current.open = false
                setActive(parte.id)
                requestAnimationFrame(() => {
                  if (!alvo) return
                  const foco = alvo.querySelector('summary') ?? alvo
                  if (foco === alvo) alvo.tabIndex = -1
                  foco.focus({ preventScroll: true })
                  alvo.scrollIntoView({ block: 'start' })
                })
              }}
              className={classe(atual)}
            >
              {parte.rotulo}
            </a>
          )
        })}
      </div>
    </nav>
  )
}
