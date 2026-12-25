import type { Ganho } from '@sistemazero/member-shell/components/kids'
import { Coins, Zap } from 'lucide-react'
import { ZappyCoin } from '../zappy-coin'

/** O XP e as moedas que entraram, para as `Ganhos` da festa e do baú. */
export const ganhosDoPremio = (
  premio: { readonly xp: number; readonly coins: number },
  detalheDoXp?: string,
): Ganho[] => [
  { icone: Zap, cor: 'azul', texto: `+${premio.xp} XP`, detalhe: detalheDoXp },
  // As moedas têm um limite por dia: vale o número que entrou.
  ...(premio.coins > 0
    ? [
        {
          icone: Coins,
          cor: 'amarelo' as const,
          figura: <ZappyCoin className="size-full" />,
          texto: premio.coins === 1 ? '+1 moeda' : `+${premio.coins} moedas`,
        },
      ]
    : []),
]
