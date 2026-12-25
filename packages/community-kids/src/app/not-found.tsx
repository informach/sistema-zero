import { PaginaNaoExiste } from '@/components/kids/moldura/estados-do-app'

/**
 * Página 404 fora do menu (um endereço digitado errado); a de dentro é o `(app)/not-found.tsx`. Fora
 * da área da criança não se sabe a faixa: vale a frase de todas.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col justify-center bg-(--chao)">
      <PaginaNaoExiste />
    </main>
  )
}
