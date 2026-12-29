'use client'
import { Maximize2, X } from 'lucide-react'
import { useRef } from 'react'
import { FERRAMENTA, type FerramentaDeCriar } from '@/lib/criar'

const exemplos: Record<FerramentaDeCriar, readonly [arquivo: string, descricao: string]> = {
  pensa: ['825a73660197a65d', 'Um plano para organizar personagens, desafios e regras.'],
  pinta: ['bd70473837c5ad76', 'Um cenário de praia com sol e estrela feito com formas simples.'],
  molda: ['8e9b839d809e653f', 'Uma casa em três dimensões montada peça por peça.'],
  estudio: ['6853576ed4a4d4f8', 'Blocos que movimentam um gato na praia para coletar estrelas.'],
  sonora: ['8ad40e0277142819', 'Uma melodia no sintetizador, com uma nota em cada passo.'],
  'meu-computador': [
    '483041b831279516',
    'A mesa do computador com os programas para abrir e um deles em uso.',
  ],
}
export function ExemploFerramenta({ tipo }: { tipo: FerramentaDeCriar }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [arquivo, descricao] = exemplos[tipo]
  const src = `/criar/${arquivo}.webp`
  const nome = FERRAMENTA[tipo].nome
  return (
    <>
      <button
        type="button"
        aria-label={`Ampliar exemplo do ${nome}`}
        aria-haspopup="dialog"
        className="relative w-full cursor-zoom-in overflow-hidden rounded-xl border border-border"
        onClick={() => dialog.current?.showModal()}
      >
        <img src={src} className="aspect-video w-full object-contain" alt="" />
        <span className="absolute right-1 bottom-1 grid size-8 place-items-center rounded-lg bg-card shadow">
          <Maximize2 className="size-4" aria-hidden />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={`Exemplo do ${nome}`}
        className="m-auto max-h-[96dvh] w-[min(94vw,75rem)] rounded-2xl bg-card p-4 text-foreground backdrop:bg-black/60"
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <b>{nome}</b>
          <button
            className="sz-btn-outline min-h-11"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden />
            Fechar
          </button>
        </div>
        <img src={src} className="max-h-[70dvh] w-full object-contain" alt={descricao} />
        <p className="mt-2 text-[0.9rem]">{descricao}</p>
      </dialog>
    </>
  )
}
