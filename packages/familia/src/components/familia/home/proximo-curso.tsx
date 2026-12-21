import type { CapaDeCurso } from '@/lib/inicio'
import { CapasDeCurso } from './para-voce'

/**
 * "Escolha o seu próximo curso" (prancha InicioSemCurso), no lugar do "Continue de onde parou"
 * quando a pessoa não tem curso em andamento: três capas na ordem das trilhas (`proximosCursos`).
 * ⚠️ A prancha diz qual curso terminou, quando, e oferece "Ver o certificado": Meus cursos não
 * traz a data da conclusão nem se o curso tem certificado, então essa frase e o botão só entram
 * quando o dado existir (não inventar).
 */
export function ProximoCurso({ capas }: { capas: readonly CapaDeCurso[] }) {
  if (!capas.length) return null
  return (
    <section aria-labelledby="proximo-curso" className="sz-card flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 id="proximo-curso" className="sz-h2">
          Escolha o seu próximo curso
        </h2>
        <span className="text-[0.85rem] text-muted-foreground">
          Na ordem da sua trilha. Você pode começar qualquer um.
        </span>
      </div>
      <CapasDeCurso capas={capas} />
    </section>
  )
}
