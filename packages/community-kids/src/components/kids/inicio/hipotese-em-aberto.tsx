'use client'

import { Nota } from '@sistemazero/member-shell/components/kids'
import { Lightbulb } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  chaveDoDiario,
  type EntradaDoDiario,
  hipoteseEmAberto,
  lerDiario,
} from '@/lib/diario-de-testes'
import { diarioDaCrianca } from '@/lib/diario-na-conta'

/**
 * A última investigação que a pessoa começou e ainda não testou, lida da conta (com o que este
 * aparelho ainda não subiu). Sem diário, nada aparece.
 */
export function HipoteseEmAberto({ viewerId }: { viewerId: string | null }) {
  const [aberta, setAberta] = useState<EntradaDoDiario | null>(null)
  useEffect(() => {
    const chave = chaveDoDiario(viewerId)
    const ler = () => {
      try {
        setAberta(hipoteseEmAberto(lerDiario(window.localStorage, chave)))
      } catch {
        setAberta(null)
      }
    }
    ler()
    // A conta: o que subiu de outro aparelho também aparece (e o deste sobe, se faltava).
    let vivo = true
    if (viewerId)
      void diarioDaCrianca(viewerId).then(({ diario }) => {
        if (vivo) setAberta(hipoteseEmAberto(diario))
      })
    // Outra aba gravou no diário (a aula aberta ao lado): o Início acompanha.
    const aoMudar = (evento: StorageEvent) => {
      if (evento.key === chave) ler()
    }
    window.addEventListener('storage', aoMudar)
    return () => {
      vivo = false
      window.removeEventListener('storage', aoMudar)
    }
  }, [viewerId])
  if (!aberta) return null
  return (
    <Nota icone={Lightbulb} cor="roxo">
      <b className="block">Sua hipótese em aberto</b>
      {aberta.href ? (
        <Link
          href={aberta.href}
          prefetch={false}
          className="inline-flex min-h-11 items-center underline"
        >
          {aberta.hipotese}
        </Link>
      ) : (
        aberta.hipotese
      )}
    </Nota>
  )
}
