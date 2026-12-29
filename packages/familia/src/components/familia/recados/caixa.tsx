'use client'

import type { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import Link from 'next/link'
import { createContext, useContext, useState } from 'react'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { FiltroDosRecados } from '@/lib/recados'
import type { TeacherThreadView } from '@/lib/types'

/** Só os filtros validados seguem no link. O rascunho fica em memória enquanto a caixa está aberta. */
export function comFiltros(href: string, filtro: FiltroDosRecados) {
  const query = new URLSearchParams()
  if (filtro.de) query.set('de', filtro.de)
  if (filtro.assunto) query.set('assunto', filtro.assunto)
  return query.toString() ? `${href}?${query.toString()}` : href
}

export type Rascunho = { texto: string; falado: boolean; operacao: PendingLearningOperation }

export const CaixaContext = createContext<{
  lista: string
  lida: (id: string) => void
  enviada: (thread: TeacherThreadView) => void
  rascunhos: Map<string, Rascunho>
} | null>(null)

export function useCaixa() {
  return useContext(CaixaContext)
}

export function CancelarPedido({
  nome,
  ocupado,
  onConfirmar,
}: {
  nome: string
  ocupado: boolean
  onConfirmar: () => Promise<void>
}) {
  const [confirmar, setConfirmar] = useState(false)
  if (!confirmar)
    return (
      <button
        type="button"
        className="sz-btn-quiet min-h-11 self-start px-1"
        disabled={ocupado}
        onClick={() => setConfirmar(true)}
      >
        Cancelar o pedido
      </button>
    )
  return (
    <div
      className="sz-flat flex flex-col gap-2 p-4"
      role="group"
      aria-label="Confirmar cancelamento"
    >
      <b>Cancelar o pedido de {nome}?</b>
      <p className="text-[0.9rem]">
        Se {nome} ainda precisa de ajuda, mantenha o pedido para receber uma resposta.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="sz-btn-outline min-h-11"
          disabled={ocupado}
          onClick={() => setConfirmar(false)}
        >
          Manter pedido
        </button>
        <button
          type="button"
          className="sz-btn-quiet min-h-11 text-destructive"
          disabled={ocupado}
          onClick={async () => {
            await onConfirmar()
            setConfirmar(false)
          }}
        >
          {ocupado ? 'Cancelando…' : 'Sim, cancelar pedido'}
        </button>
      </div>
    </div>
  )
}

export function OndeEscrever({ comCriancas }: { comCriancas: boolean }) {
  return (
    <section aria-labelledby="onde-escrever" className="flex flex-col gap-4">
      <h2 className="sz-h2" id="onde-escrever">
        Onde começar uma conversa?
      </h2>
      <div className="grid gap-4 md:grid-cols-3">
        {(
          [
            [
              'aprender',
              'Uma dúvida na aula',
              'Na parte em que surgiu a dúvida, toque em “Preciso de ajuda”. Quando a equipe responder, volte aqui para ler.',
              FAMILIA_ROUTES.aprender,
              'Ir para Aprender',
            ],
            [
              'conta',
              'Acesso ou pagamento',
              'Abra um chamado em Ajuda. A resposta fica em “Seus chamados”, na própria Ajuda.',
              `${FAMILIA_ROUTES.ajuda}#falar`,
              'Falar com o suporte',
            ],
            [
              'comunidade',
              'Uma ideia para trocar',
              comCriancas
                ? 'Converse com outros adultos sobre os desafios em casa. Preserve a privacidade das crianças e das mensagens.'
                : 'Converse com outros adultos sobre o que experimentou. Compartilhe a ideia sem expor dados pessoais.',
              FAMILIA_ROUTES.comunidade,
              'Conhecer a Comunidade',
            ],
          ] as const
        ).map(([parte, titulo, texto, href, rotulo]) => (
          <div key={parte} className={`sz-cartao-parte sz-parte-${parte} flex flex-col gap-2 p-5`}>
            <h3 className="sz-h3 text-(--parte)">{titulo}</h3>
            <p className="text-[0.93rem]">{texto}</p>
            <Link
              className="sz-link inline-flex min-h-11 items-center self-start mt-auto"
              prefetch={false}
              href={href}
            >
              {rotulo}
            </Link>
          </div>
        ))}
      </div>
    </section>
  )
}
