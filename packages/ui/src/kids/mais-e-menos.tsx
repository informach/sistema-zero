import { Minus, Plus } from 'lucide-react'
import { BotaoDeDesenho } from './quadrado'

/**
 * Um número que anda de pouco em pouco, com o "menos" e o "mais" dos lados: a largura de um desenho.
 * Quem precisa digitar qualquer número usa o `Campo`.
 */
export function MaisEMenos({
  rotulo,
  valor,
  min,
  max,
  passo = 1,
  onMudar,
}: {
  rotulo: string
  valor: number
  min: number
  max: number
  /** Do 20, de 8 em 8, vai ao 24 e não ao 28: a conta anda pelos múltiplos. */
  passo?: number
  onMudar: (valor: number) => void
}) {
  const mudar = (vizinho: number) => onMudar(Math.max(min, Math.min(max, vizinho * passo)))
  return (
    <div className="kz-mais-e-menos">
      <span className="kz-nome">{rotulo}</span>
      <span className="kz-linha">
        <BotaoDeDesenho
          icone={Minus}
          rotulo={`Diminuir ${rotulo}`}
          disabled={valor <= min}
          onClick={() => mudar(Math.ceil(valor / passo) - 1)}
        />
        <output className="kz-nome" aria-label={rotulo}>
          {valor}
        </output>
        <BotaoDeDesenho
          icone={Plus}
          rotulo={`Aumentar ${rotulo}`}
          disabled={valor >= max}
          onClick={() => mudar(Math.floor(valor / passo) + 1)}
        />
      </span>
    </div>
  )
}
