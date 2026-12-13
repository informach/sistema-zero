import {
  Award,
  ChartNoAxesColumn,
  ChevronRight,
  CircleHelp,
  Mail,
  Radio,
  Receipt,
  UserRound,
  Users,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { PageBand, PageBody } from '@/components/community/page'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

export const metadata: Metadata = { title: 'Mais' }

/**
 * A aba Mais do celular (redesenho pelo perfil Realizador, 12/12/2026): o que não cabe nas quatro
 * abas de baixo, numa lista só. No computador tudo isso já está no menu lateral e no menu do perfil.
 */
const LUGARES = [
  { href: FAMILIA_ROUTES.recados, label: 'Recados', hint: 'Conversas com a equipe', icon: Mail },
  {
    href: FAMILIA_ROUTES.comunidade,
    label: 'Comunidade',
    hint: 'Conversas, Mural, Tema do mês e ranking',
    icon: Users,
  },
  {
    href: '/progresso',
    label: 'Seu progresso',
    hint: 'O seu ritmo e o que você já fez',
    icon: ChartNoAxesColumn,
  },
  { href: '/oficinas', label: 'Oficinas ao vivo', hint: 'Os seus encontros', icon: Radio },
  {
    href: FAMILIA_ROUTES.certificados,
    label: 'Meus certificados',
    hint: 'Os cursos que você concluiu',
    icon: Award,
  },
  {
    href: FAMILIA_ROUTES.compras,
    label: 'Compras e assinatura',
    hint: 'O que você comprou e como pagou',
    icon: Receipt,
  },
  {
    href: FAMILIA_ROUTES.conta,
    label: 'Conta',
    hint: 'Seus dados e como prefere usar',
    icon: UserRound,
  },
  {
    href: FAMILIA_ROUTES.ajuda,
    label: 'Ajuda',
    hint: 'Como fazer e falar com a equipe',
    icon: CircleHelp,
  },
] as const

export default function MaisPage() {
  return (
    <>
      <PageBand title="Mais" compact />
      <PageBody>
        <nav aria-label="Mais lugares" className="sz-card flex flex-col overflow-hidden p-0">
          {LUGARES.map(({ href, label, hint, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch={false}
              className="flex min-h-14 items-center gap-3.5 border-border border-b px-4 py-3 text-foreground no-underline last:border-b-0 hover:bg-muted"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <strong className="font-bold">{label}</strong>
                <span className="text-muted-foreground text-sm">{hint}</span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          ))}
        </nav>
      </PageBody>
    </>
  )
}
