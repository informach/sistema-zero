import { Check } from 'lucide-react'
import { Desenho } from './icone'

/** O que a pessoa conseguiu, com um certo em cada linha. No fim da aula e onde ela volta depois. */
export function Feitos({
  titulo = 'O que você fez',
  itens,
}: {
  titulo?: string
  itens: readonly string[]
}) {
  if (!itens.length) return null
  return (
    <section className="kz-feitos">
      <h3 className="kz-nome">{titulo}</h3>
      <ul>
        {itens.map((item) => (
          <li key={item} className="kz-linha">
            <Desenho icone={Check} traco={3.6} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
