import Link from 'next/link'
import { libraryChildHref } from '@/lib/activity-libraries'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
export function VisaoBibliotecas({ id, acompanhar }: { id: string; acompanhar: boolean }) {
  return (
    <nav aria-label="Bibliotecas de atividades" className="flex flex-wrap gap-2">
      {['Explorar atividades', 'Acompanhamento'].map((nome, i) => (
        <Link
          key={nome}
          prefetch={false}
          aria-current={acompanhar === (i === 1) ? 'page' : undefined}
          className="sz-filtro min-h-11 text-[0.85rem] max-sm:flex-1 max-sm:justify-center max-sm:whitespace-normal max-sm:text-center max-sm:leading-tight"
          href={
            libraryChildHref(FAMILIA_ROUTES.bibliotecas, id) +
            (i === 1 ? '&visao=acompanhamento' : '')
          }
        >
          {nome}
        </Link>
      ))}
    </nav>
  )
}
