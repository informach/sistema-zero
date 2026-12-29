import { BookOpen } from 'lucide-react'
import type { ReactNode } from 'react'
import { PageBand } from '@/components/community/page'
import { type LearnTab, LearnTabs } from '@/components/familia/learn/learn-tabs'

/**
 * O topo das abas de Aprender do lote 4 (Mesa da família, pranchas Bibliotecas, Oficinas,
 * Certificados e Percurso): o cabeçalho tingido de Aprender, com o ladrilho do livro, e as cinco
 * abas logo embaixo. A página e a prova de navegador montam o mesmo.
 */
export function CabecalhoAprender({
  atual,
  titulo,
  lead,
  temCrianca = true,
}: {
  atual: LearnTab
  titulo: string
  lead: ReactNode
  /** Sem criança, a aba Bibliotecas some (a não ser nela mesma). */
  temCrianca?: boolean
}) {
  return (
    <PageBand tone="aprender" icon={BookOpen} kicker="Aprender" title={titulo} lead={lead}>
      <LearnTabs current={atual} temCrianca={temCrianca} />
    </PageBand>
  )
}
