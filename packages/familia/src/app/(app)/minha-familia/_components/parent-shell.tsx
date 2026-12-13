import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import { CalendarDays, Handshake, House, MessageCircle, UserPlus, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import { cn } from '@/lib/cn'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import { PARENT_SECTIONS, type ParentSectionId } from '../parent-routes'

const ICONS: Partial<Record<ParentSectionId, typeof Users>> = {
  inicio: House,
  familia: Users,
  recados: MessageCircle,
  oficinas: CalendarDays,
  duplas: Handshake,
}

/**
 * A moldura das páginas de "Minha família" no Família (1.6). O menu do app (Início, Aprender,
 * Comunidade, Criar jogos, Minha família, Conta e Ajuda) é o da casca; aqui fica só a navegação
 * interna da área (Resumo, Crianças, Responsáveis, Recados, Oficinas) e a entrega do aparelho à
 * criança (`KidsHandoffButton`, que fecha a área adulta neste navegador).
 * As props seguem as da moldura antiga do Kids, para as páginas movidas não mudarem de forma.
 */
export function ParentShell({
  active,
  studentNext,
  handoffChild,
  semAreaDaCrianca = false,
  children,
}: {
  /** A parte acesa; `null` nas páginas que não são de uma parte só. */
  active: ParentSectionId | null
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
  const sections = [
    ...PARENT_SECTIONS.slice(0, 1),
    {
      id: 'responsaveis' as const,
      label: 'Responsáveis',
      href: `${FAMILIA_ROUTES.minhaFamilia}/responsaveis`,
    },
    ...PARENT_SECTIONS.slice(1),
  ]
  return (
    <div className="sz-page flex flex-col gap-8 pt-6 pb-16 md:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Minha família" className="-mx-1 flex flex-wrap gap-1.5">
          {sections.map((section) => {
            const Icon = section.id === 'responsaveis' ? UserPlus : ICONS[section.id]
            const current = section.id === active
            return (
              <Link
                key={section.id}
                href={section.href}
                prefetch={false}
                aria-current={current ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-bold text-sm transition-colors',
                  current
                    ? 'bg-(--acao-tint) text-(--acao-texto)'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {Icon ? <Icon className="size-4 shrink-0" aria-hidden /> : null}
                {section.label}
              </Link>
            )
          })}
        </nav>
        {semAreaDaCrianca ? null : (
          <KidsHandoffButton
            profileId={handoffChild?.id}
            childName={handoffChild?.name}
            next={studentNext}
            shortLabel={handoffChild ? 'Abrir o Kids' : 'Área da criança'}
          />
        )}
      </div>
      {children}
    </div>
  )
}
