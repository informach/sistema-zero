import Link from 'next/link'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'
import type { CapaDeCurso } from '@/lib/inicio'
import { CapasDeCurso } from './para-voce'

function OutrosCursos() {
  return (
    <Link
      className="sz-btn-outline self-start max-sm:w-full"
      href={`${FAMILIA_ROUTES.aprender}#escola-de-pais`}
      prefetch={false}
    >
      Conhecer outros cursos
    </Link>
  )
}

/**
 * "Escolha o seu próximo curso" (prancha InicioSemCurso), no lugar do "Continue de onde parou"
 * quando a pessoa não tem curso em andamento: três capas na ordem das trilhas (`proximosCursos`).
 * ⚠️ A prancha diz qual curso terminou, quando, e oferece "Ver o certificado": Meus cursos não
 * traz a data da conclusão nem se o curso tem certificado, então essa frase e o botão só entram
 * quando o dado existir (não inventar).
 */
export function ProximoCurso({
  capas,
  avulso,
}: {
  capas: readonly CapaDeCurso[]
  avulso?: boolean
}) {
  const first = capas[0]
  if (!first) return null
  if (avulso && capas.length === 1) {
    return (
      <section
        aria-labelledby="proximo-curso"
        className="sz-card flex flex-col items-start gap-4 p-5"
      >
        <span className="sz-h4 text-muted-foreground">Seu curso avulso</span>
        <h2 id="proximo-curso" className="sz-h2">
          {first.title}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="sz-btn max-sm:w-full" href={first.href} prefetch={false}>
            Começar o curso
          </Link>
          <OutrosCursos />
        </div>
      </section>
    )
  }
  return (
    <section aria-labelledby="proximo-curso" className="sz-card flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="proximo-curso" className="sz-h2">
          {avulso ? 'Seus cursos avulsos' : 'Escolha o seu próximo curso'}
        </h2>
        <span className="text-[0.85rem] text-muted-foreground">
          Você pode começar por qualquer um destes cursos.
        </span>
      </div>
      <CapasDeCurso capas={capas} />
      {avulso ? <OutrosCursos /> : null}
    </section>
  )
}
