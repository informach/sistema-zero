'use client'

import {
  Accessibility,
  BookOpen,
  ClipboardCheck,
  Eye,
  Flag,
  Folder,
  Gamepad2,
  History,
  Layers,
  ListChecks,
  Send,
  Users,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { PainelDaPlataforma } from './lugar-do-painel'
import { PainelDoEditor } from './painel'
import type { Icone } from './tipos'

/** Os painéis que uma ferramenta pode ter: a mesma palavra e o mesmo desenho em todas elas. */
export const PAINEIS_DA_FERRAMENTA = {
  proposta: { nome: 'Proposta', icone: Flag },
  plano: { nome: 'Plano', icone: ListChecks },
  conferir: { nome: 'Conferir', icone: ClipboardCheck },
  'no-jogo': { nome: 'Conferir no jogo', icone: Gamepad2 },
  contextos: { nome: 'Contextos', icone: Eye },
  testar: { nome: 'Testar', icone: Users },
  comparar: { nome: 'Comparar', icone: Layers },
  decisoes: { nome: 'Decisões', icone: ClipboardCheck },
  versoes: { nome: 'Versões', icone: History },
  registro: { nome: 'Registro', icone: BookOpen },
  arquivo: { nome: 'Arquivo', icone: Folder },
  entrega: { nome: 'Entrega', icone: Send },
  apoios: { nome: 'Apoios', icone: Accessibility },
} satisfies Record<string, { nome: string; icone: Icone }>

export type IdDoPainel = keyof typeof PAINEIS_DA_FERRAMENTA

/** Os botões da barra que abrem um painel. Tocar no que está aberto fecha. */
export interface PaineisDaBarra {
  /** Na ordem da barra. Com `apoios`, o painel deles toma o lugar do botão da plataforma. */
  ids: readonly IdDoPainel[]
  aberto: string | null
  trocar(id: IdDoPainel): void
}

/** O painel aberto por um botão da barra, no lugar da coluna da direita. Um de cada vez. */
export function PainelDaFerramenta({
  titulo,
  ouvir,
  largo,
  quieto,
  selo,
  pe,
  onFechar,
  children,
}: {
  titulo: string
  ouvir?: ReactNode
  largo?: boolean
  /** O foco vai para um campo de dentro, ou fica onde está. */
  quieto?: boolean
  /** Embaixo do título: "Guardadas 3 de 12". */
  selo?: ReactNode
  /** No fim do painel: "Guardar a ideia". */
  pe?: ReactNode
  onFechar: () => void
  children: ReactNode
}) {
  return (
    <PainelDaPlataforma aoCeder={onFechar}>
      <PainelDoEditor
        titulo={titulo}
        ouvir={ouvir}
        largo={largo}
        quieto={quieto}
        pe={pe}
        onFechar={onFechar}
      >
        {selo}
        {children}
      </PainelDoEditor>
    </PainelDaPlataforma>
  )
}
