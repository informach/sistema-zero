import Link from 'next/link'
import { entradaCurso } from '@/lib/entrada-curso'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { StudyCourseItem } from '@/lib/home-data'
import type { CapaDeCurso } from '@/lib/inicio'
import { CursoFamilia } from './curso-familia'
import { CapasDeCurso } from './para-voce'

export function ProximoCurso({
  capas,
  cursos,
  avulso = false,
  revisao = false,
}: {
  capas: readonly CapaDeCurso[]
  cursos: readonly StudyCourseItem[]
  avulso?: boolean
  revisao?: boolean
}) {
  if (!capas.length) return null
  const destaque =
    capas.length <= 2 && (avulso || revisao || capas.every((c) => entradaCurso(c.courseSlug)))
  const titulo = revisao
    ? 'Volte às suas aulas'
    : avulso
      ? capas.length === 1
        ? 'Seu curso'
        : 'Seus cursos'
      : 'Escolha o seu próximo curso'
  return (
    <section aria-labelledby="proximo-curso" className="flex min-w-0 flex-col gap-3">
      <h2 id="proximo-curso" className={destaque && capas.length === 1 ? 'sr-only' : 'sz-h2'}>
        {titulo}
      </h2>
      {destaque ? (
        <div className={capas.length === 1 ? 'grid min-w-0' : 'grid gap-4 xl:grid-cols-2'}>
          {capas.map((capa) => (
            <CursoFamilia
              key={capa.courseId}
              capa={capa}
              unico={capas.length === 1}
              item={cursos.find((c) => c.courseId === capa.courseId)}
            />
          ))}
        </div>
      ) : (
        <CapasDeCurso capas={capas} />
      )}
      {avulso && capas.length > 1 ? (
        <Link href={FAMILIA_ROUTES.aprender} prefetch={false} className="sz-btn-quiet self-start">
          Ver todos os cursos
        </Link>
      ) : null}
    </section>
  )
}
