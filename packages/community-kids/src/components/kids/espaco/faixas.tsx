'use client'

import { Cartao, type CorDeFuncao, Ladrilho } from '@sistemazero/member-shell/components/kids'
import { Check, Compass, Lock, type LucideIcon } from 'lucide-react'
import type { FaixaDoCaminho } from '@/lib/minhas-faixas'
import { useFaixa } from '../moldura/faixa'
import { Parte } from '../moldura/parte'
import { frases } from './conquistas'

const DESENHO: Readonly<Record<FaixaDoCaminho['estado'], [LucideIcon, CorDeFuncao]>> = {
  passou: [Check, 'verde'],
  agora: [Compass, 'amarelo'],
  proxima: [Lock, 'cinza'],
}

/**
 * O caminho de faixa em faixa: por onde a pessoa passou, onde está e qual é a próxima. Na Faísca o
 * título mora dentro do cartão, como nas outras partes da página dela.
 */
export function MinhasFaixas({ faixas }: { faixas: readonly FaixaDoCaminho[] }) {
  const faixa = useFaixa()
  const naFaisca = faixa === 'faisca'
  if (!faixas.length) return null
  const lista = faixas.map(({ faixa: id, nome, estado, frase }) => {
    const [icone, cor] = DESENHO[estado]
    return (
      <li key={id} aria-current={estado === 'agora' ? 'step' : undefined}>
        <Ladrilho icone={icone} cor={cor} />
        <span>
          <b className="kz-nome">{nome}</b>
          <span className="kz-apoio">{frase}</span>
        </span>
      </li>
    )
  })
  const parte = (
    <Parte
      id="minhas-faixas"
      titulo="Minhas faixas"
      ouvir={frases(faixa, 'Minhas faixas', 'Quando você fizer aniversário, a próxima faixa abre.')}
    >
      {naFaisca ? (
        <ol className="kz-numeros-grandes p-0">{lista}</ol>
      ) : (
        <Cartao como="ol" className="kz-numeros-grandes">
          {lista}
        </Cartao>
      )}
    </Parte>
  )
  return naFaisca ? <Cartao className="kz-parte-no-cartao">{parte}</Cartao> : parte
}
