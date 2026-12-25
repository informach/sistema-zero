import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import { Desenho } from './icone'

/**
 * Onde a pessoa está numa tarefa de poucos passos que troca de tela: "Escolher, Combinar, Pedir". O
 * que já foi feito fica verde com o desenho de certo; o de agora, azul com o número.
 */
export function Passos({
  nomes,
  atual,
  className,
}: {
  nomes: readonly string[]
  /** A posição do passo de agora, a partir do zero. */
  atual: number
  className?: string
}) {
  return (
    <ol
      aria-label={`Passo ${atual + 1} de ${nomes.length}`}
      className={clsx('kz-passos', className)}
    >
      {nomes.map((nome, i) => (
        <li
          key={nome}
          aria-current={i === atual ? 'step' : undefined}
          data-feito={i < atual || undefined}
        >
          <span className="kz-passos__bola" aria-hidden>
            {i < atual ? <Desenho icone={Check} traco={3} /> : i + 1}
          </span>
          {nome}
          {i < atual ? <span className="kz-so-leitor">, feito</span> : null}
        </li>
      ))}
    </ol>
  )
}

/** A bola azul com o número, ao lado de cada passo de uma explicação que está toda à vista. */
export function Numero({ numero }: { numero: number }) {
  return (
    <span className="kz-nome kz-passos__bola kz-passos__bola--cheia" aria-hidden>
      {numero}
    </span>
  )
}
