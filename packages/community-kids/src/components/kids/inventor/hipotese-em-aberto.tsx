'use client'

import { FlaskConical } from 'lucide-react'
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
 * A hipótese em aberto na retomada do Início do Inventor (prancha P1): a última investigação que a
 * criança começou e ainda não testou, lida da conta (com o que este aparelho ainda não subiu).
 * Sem diário, nada aparece.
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
  const conteudo = (
    <>
      <FlaskConical className="mt-0.5 size-5 shrink-0" aria-hidden />
      <span className="min-w-0">
        <span className="block font-black text-xs uppercase tracking-[0.06em]">
          Sua hipótese em aberto
        </span>
        <span className="block">{aberta.hipotese}</span>
      </span>
    </>
  )
  const classe =
    'flex items-start gap-2.5 rounded-2xl bg-[#eee8fd] px-3.5 py-3 font-extrabold text-[#4b2a9a] text-[0.9375rem]'
  return aberta.href ? (
    <Link href={aberta.href} prefetch={false} className={classe}>
      {conteudo}
    </Link>
  ) : (
    <p className={classe}>{conteudo}</p>
  )
}
