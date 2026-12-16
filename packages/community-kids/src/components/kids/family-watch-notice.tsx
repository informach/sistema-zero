import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { HeartHandshake } from 'lucide-react'
import { cn } from '@/lib/cn'

/** A frase curta da Faísca: a mesma promessa, em palavras que uma criança de 5 anos entende. */
export const FAISCA_FAMILY_WATCH_TEXT =
  'Sua família vê o que você faz aqui e quanto tempo você usa.'

/**
 * O aviso, para a criança, de que os responsáveis acompanham (Famílias e Escolas, lote 3; tela C5,
 * "Sua mãe acompanha", pedido pelo ECA Digital). A plataforma não sabe quem é o responsável, então
 * o texto fala de "seus responsáveis". O tempo de uso entrou na frase no lote 4, quando passou a
 * ser gravado.
 *
 * `variante="faisca"` (Início da Faísca, 15/12/2026): uma faixa curta com a frase grande e o
 * Ouvir, dentro do próprio Início (sem a faixa à parte).
 */
export function FamilyWatchNotice({
  className,
  variante,
}: {
  className?: string
  variante?: 'faisca'
}) {
  if (variante === 'faisca')
    return (
      <section
        aria-labelledby="familia-acompanha"
        className={cn(
          'flex items-center gap-3 rounded-[1.4rem] bg-(--band-menta) px-4 py-3 sm:gap-4',
          className,
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-white"
        >
          <HeartHandshake className="size-7 text-[#0b7a54]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="familia-acompanha" className="sr-only">
            Seus responsáveis acompanham
          </h2>
          <p className="font-extrabold text-lg leading-snug md:text-xl">
            {FAISCA_FAMILY_WATCH_TEXT}
          </p>
        </div>
        <ZappyOuvirButton
          textos={[FAISCA_FAMILY_WATCH_TEXT]}
          rotulo="Ouvir o aviso da família"
          compacto
          className="fx-ouvir"
        />
      </section>
    )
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
          Eles veem o que você faz aqui e quanto tempo você usa. É para ajudar você.
        </p>
      </div>
    </section>
  )
}
