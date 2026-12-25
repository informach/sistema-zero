import { Cartao, type CorDeFuncao, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Check, Compass, Lock, type LucideIcon } from 'lucide-react'
import type { FaixaDoCaminho } from '@/lib/minhas-faixas'
import { Parte } from '../moldura/parte'

const DESENHO: Readonly<Record<FaixaDoCaminho['estado'], [LucideIcon, CorDeFuncao]>> = {
  passou: [Check, 'verde'],
  agora: [Compass, 'amarelo'],
  proxima: [Lock, 'cinza'],
}

/** O caminho de faixa em faixa: por onde a pessoa passou, onde está e qual é a próxima. */
export function MinhasFaixas({
  faixas,
  ouvir = null,
}: {
  faixas: readonly FaixaDoCaminho[]
  ouvir?: readonly string[] | null
}) {
  if (!faixas.length) return null
  return (
    <Parte id="minhas-faixas" titulo="Minhas faixas" ouvir={ouvir}>
      <Cartao como="ol" className="kz-numeros-grandes">
        {faixas.map(({ faixa, nome, estado, frase }) => {
          const [icone, cor] = DESENHO[estado]
          return (
            <li key={faixa} aria-current={estado === 'agora' ? 'step' : undefined}>
              <Ladrilho icone={icone} cor={cor} />
              <span>
                <b className="kz-nome">{nome}</b>
                <span className="kz-apoio">{frase}</span>
              </span>
            </li>
          )
        })}
      </Cartao>
    </Parte>
  )
}
