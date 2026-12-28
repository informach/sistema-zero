'use client'
import { Botao, Janela } from '@sistemazero/ui/kids'
import { FlaskConical } from 'lucide-react'
import Link from 'next/link'
import { createContext, useContext, useState } from 'react'
import { type Missao, useEstrelas } from './estrelas'

type MissaoDoMapa = Missao & { href: string; libraryId: string }
export const Laboratorios = createContext<MissaoDoMapa[]>([])
function Missoes({ list }: { list: MissaoDoMapa[] }) {
  const progress = useEstrelas(list[0]!.libraryId, list)
  return (
    <div className="flex flex-wrap gap-3">
      {list.map((x, i) => {
        const n = progress?.jogos[i]?.estrelas
        return (
          <Botao key={x.href} como={Link} href={x.href} papel="outro" icone={FlaskConical}>
            <span>
              {x.title}
              {n != null && (
                <span role="img" className="block" aria-label={`${n} de 3 estrelas`}>
                  {'★'.repeat(n)}
                  {'☆'.repeat(3 - n)}
                </span>
              )}
            </span>
          </Botao>
        )
      })}
    </div>
  )
}
export function EstacaoDoMapa() {
  const list = useContext(Laboratorios)
  const [open, set] = useState(false)
  if (!list.length) return null
  return (
    <>
      <Botao papel="outro" icone={FlaskConical} onClick={() => set(true)}>
        Laboratórios
      </Botao>
      {open && (
        <Janela titulo="Escolha uma missão" largura="larga" onFechar={() => set(false)}>
          <Missoes list={list} />
        </Janela>
      )}
    </>
  )
}
