import { HeartHandshake } from 'lucide-react'
import { cn } from '@/lib/cn'

/**
 * O aviso, para a criança, de que os responsáveis acompanham (Famílias e Escolas, lote 3; tela C5,
 * "Sua mãe acompanha", pedido pelo ECA Digital). A plataforma não sabe quem é o responsável, então
 * o texto fala de "seus responsáveis". O tempo de uso entra no texto quando ele passar a ser
 * gravado (lote 4): até lá a frase só promete o que os pais veem de verdade.
 */
export function FamilyWatchNotice({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="familia-acompanha"
      className={cn('kids-carta flex items-start gap-4 p-5 md:px-7 md:py-6', className)}
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-(--band-creme)"
      >
        <HeartHandshake className="size-6 text-primary" />
      </span>
      <div className="min-w-0">
        <h2 id="familia-acompanha" className="sz-display text-lg md:text-xl">
          Seus responsáveis acompanham
        </h2>
        <p className="mt-1 font-medium text-[0.9375rem] text-muted-foreground">
          Eles veem o que você faz aqui. É para ajudar você.
        </p>
      </div>
    </section>
  )
}
