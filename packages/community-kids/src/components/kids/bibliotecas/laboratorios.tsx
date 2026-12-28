'use client'
import { Botao, Janela } from '@sistemazero/ui/kids'
import { FlaskConical } from 'lucide-react'
import Link from 'next/link'
import { createContext, useContext, useState } from 'react'
export const Laboratorios = createContext<{ title: string; href: string }[]>([])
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
          <div className="flex flex-wrap gap-3">
            {list.map((x) => (
              <Botao key={x.href} como={Link} href={x.href} papel="outro" icone={FlaskConical}>
                {x.title}
              </Botao>
            ))}
          </div>
        </Janela>
      )}
    </>
  )
}
