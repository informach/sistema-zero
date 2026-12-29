'use client'

import { X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { familyHref, NEW_CHILD_HREF } from '@/app/(app)/minha-familia/parent-routes'

/** Onde fica, neste aparelho, que a pessoa dispensou o aviso. */
const DISPENSADO = 'sz-familia:vaga-para-crianca-dispensada'

/**
 * O cartão discreto de quem tem vaga no plano e ainda não cadastrou criança (prancha
 * InicioSemCrianca): a única porta para a experiência com crianças, sem presumir que a pessoa tem
 * uma. "Dispensar este aviso" esconde o cartão neste aparelho; cadastrar continua em Minha família.
 */
export function VagaParaCrianca({ viewerId }: { viewerId?: string }) {
  const chave = viewerId ? `${DISPENSADO}:${viewerId}` : null
  const [dispensado, setDispensado] = useState(false)
  useEffect(() => {
    try {
      setDispensado(chave !== null && window.localStorage.getItem(chave) === '1')
    } catch {
      // Sem o armazenamento do navegador, o aviso continua à vista.
    }
  }, [chave])
  if (dispensado) return null
  return (
    <section aria-labelledby="vaga-para-crianca" className="sz-card-sm flex flex-col gap-2.5 p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 id="vaga-para-crianca" className="sz-h3 text-[0.95rem]">
          Seu plano tem vaga para crianças
        </h3>
        <button
          type="button"
          aria-label="Dispensar este aviso"
          className="sz-btn-quiet -mt-2 -mr-2 min-w-11 px-1.5"
          onClick={() => {
            setDispensado(true)
            try {
              if (chave) window.localStorage.setItem(chave, '1')
            } catch {
              // Dispensado só nesta visita.
            }
          }}
        >
          <X aria-hidden />
        </button>
      </div>
      <p className="text-[0.85rem] text-muted-foreground">
        Quando quiser, cadastre um perfil. Nada muda na sua área até lá.
      </p>
      <Link
        href={NEW_CHILD_HREF}
        prefetch={false}
        className="inline-flex min-h-11 items-center self-start font-bold text-(--link) text-[0.85rem]"
      >
        Cadastrar uma criança
      </Link>
      <Link
        href={familyHref()}
        prefetch={false}
        className="sz-link inline-flex min-h-11 items-center self-start text-[0.85rem]"
      >
        Como funciona o acompanhamento
      </Link>
    </section>
  )
}
