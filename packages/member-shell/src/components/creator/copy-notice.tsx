'use client'

import { Copy, X } from 'lucide-react'

const place = {
  estudio: 'Meus jogos',
  molda: 'Meus modelos',
  sonora: 'Minhas músicas',
}

/** A cópia já existe aqui. Só o selo da conta confirma que o envio terminou. */
export function CopyNotice({
  tool,
  name,
  close,
}: {
  tool: keyof typeof place
  name: string
  close: () => void
}) {
  return (
    <div className="fixed inset-x-3 bottom-4 z-50 mx-auto flex w-fit max-w-[min(34rem,calc(100vw-1.5rem))] items-start gap-3 rounded-2xl bg-(--sz-community-blue-deep) p-4 text-left text-white shadow-lg">
      <Copy aria-hidden="true" className="mt-1 size-5 shrink-0 text-(color:--sz-community-mint)" />
      <div role="status" className="min-w-0 text-sm leading-snug">
        <strong className="block text-base">Duas versões na galeria</strong>
        {tool === 'sonora' ? 'Você continua na sua cópia.' : 'A criação mudou em duas telas.'} Em{' '}
        {place[tool]}, procure a cópia{' '}
        <strong className="[overflow-wrap:anywhere]">“{name}”</strong>.
      </div>
      <button
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 text-white hover:bg-white/25"
        type="button"
        onClick={close}
        aria-label="Fechar aviso de cópia"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </div>
  )
}
