import { clsx } from 'clsx'
import { Check } from 'lucide-react'
import { Desenho } from './icone'
import { Ladrilho } from './ladrilho'
import type { CorDeFuncao } from './regua'
import type { Icone } from './tipos'

/**
 * Onde a pessoa está numa tarefa de poucos passos que troca de tela: "Escolher, Combinar, Pedir". O
 * que já foi feito fica verde com o desenho de certo; o de agora, azul com o número.
 */
export function Passos({
  nomes,
  atual,
  emPe = false,
  className,
}: {
  nomes: readonly string[]
  /** A posição do passo de agora, a partir do zero. */
  atual: number
  /** Um embaixo do outro, em lugar estreito: o jogo abrindo ao lado do código. */
  emPe?: boolean
  className?: string
}) {
  return (
    <ol
      aria-label={`Passo ${atual + 1} de ${nomes.length}`}
      className={clsx('kz-passos', emPe && 'kz-passos--em-pe', className)}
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

/** Em uma janela de poucas perguntas: "Passo 2 de 3" e uma barrinha para cada uma. */
export function QualPasso({ atual, total }: { atual: number; total: number }) {
  return (
    <div className="kz-qual-passo">
      <p className="kz-apoio">
        Passo {atual} de {total}
      </p>
      <span aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: os passos não mudam de ordem.
          <i key={i} data-feito={i < atual || undefined} />
        ))}
      </span>
    </div>
  )
}

/** A bola azul com o número, ao lado de cada passo de uma explicação que está toda à vista. */
export function Numero({
  numero,
  suave = false,
}: {
  numero: number
  /** Azul claro: a ordem de uma lista em que cada item abre uma explicação. */
  suave?: boolean
}) {
  return (
    <span
      className={clsx(
        'kz-nome kz-passos__bola',
        suave ? 'kz-passos__bola--suave' : 'kz-passos__bola--cheia',
      )}
      aria-hidden
    >
      {numero}
    </span>
  )
}

export interface PassoDaExplicacao {
  /** O desenho e a cor do botão de que o passo fala. */
  icone: Icone
  cor: CorDeFuncao
  texto: string
}

/**
 * Uma explicação curta com todos os passos à vista: o botão de cada um, o número e o que fazer.
 * `ladoALado`: na janela, um cartão por passo; no celular, um embaixo do outro.
 */
export function PassoAPasso({
  passos,
  ladoALado = false,
}: {
  passos: readonly PassoDaExplicacao[]
  ladoALado?: boolean
}) {
  return (
    <ol
      className="kz-lista kz-lista--juntas kz-explicacao"
      data-lado-a-lado={ladoALado || undefined}
    >
      {passos.map(({ icone, cor, texto }, i) => (
        <li key={texto} className="kz-item">
          <Ladrilho icone={icone} cor={cor} />
          <b className="kz-nome" aria-hidden>
            {i + 1}
          </b>
          <span className="kz-item__texto">{texto}</span>
        </li>
      ))}
    </ol>
  )
}
