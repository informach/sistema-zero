import type { ReactNode } from 'react'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import type { ParentSectionId } from '../parent-routes'

/**
 * A moldura das páginas de "Minha família" que ainda não passaram para a mesa (recados das
 * crianças, o convite, o cadastro antigo). Mesa da família, lote 3 (16/12/2026): sem as pílulas de
 * navegação da área; o menu da moldura do app (lote 1) já leva a Minha família e a cada criança.
 * Fica só a largura da página e, na página de um filho, a entrega do aparelho
 * (`KidsHandoffButton`, que fecha a área adulta neste navegador).
 * As props seguem as da moldura antiga, para as páginas movidas não mudarem de forma.
 */
export function ParentShell({
  studentNext,
  handoffChild,
  semAreaDaCrianca = false,
  children,
}: {
  /** A parte acesa (de antes das pílulas saírem); sem efeito na tela. */
  active?: ParentSectionId | null
  /** Na página de um filho (a moldura antiga acendia o nome dele no menu). */
  activeChildId?: string
  parentName?: string
  /** A aula do link que trouxe o responsável (`?aluno=`): abre no Kids depois que a criança entra. */
  studentNext?: string
  /** Na página de um filho, a entrega do aparelho já vai com ele ("Abrir o Kids de <nome>"). */
  handoffChild?: { id: string; name: string }
  variant?: 'page' | 'lesson'
  /** Quem comprou só um curso para pais: sem filho cadastrado, não há área da criança para abrir. */
  semAreaDaCrianca?: boolean
  children: ReactNode
}) {
  return (
    <div className="sz-page flex flex-col gap-8 pt-6 pb-16 md:pt-8">
      {handoffChild && !semAreaDaCrianca ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <KidsHandoffButton
            profileId={handoffChild.id}
            childName={handoffChild.name}
            next={studentNext}
            shortLabel="Abrir o Kids"
          />
        </div>
      ) : null}
      {children}
    </div>
  )
}
