import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import {
  CircleHelp,
  Gamepad2,
  Lightbulb,
  Lock,
  type LucideIcon,
  Megaphone,
  MessageCircle,
  MessagesSquare,
} from 'lucide-react'
import type { HubChannelView } from '@/lib/types'

/** Os assuntos do Clube: a figura de cada um e o que há de novo. */

interface FiguraDoCanal {
  icone: LucideIcon
  cor: CorDeFuncao
}
const CONHECIDAS: Readonly<Record<string, FiguraDoCanal>> = {
  geral: { icone: MessageCircle, cor: 'azul' },
  'recados-da-equipe': { icone: Megaphone, cor: 'rosa' },
}
const SOLTAS: readonly FiguraDoCanal[] = [
  { icone: Gamepad2, cor: 'azul' },
  { icone: Lightbulb, cor: 'amarelo' },
  { icone: CircleHelp, cor: 'roxo' },
]

/** A figura do assunto: a dos canais conhecidos ou, nos que a equipe criou, uma pela posição. */
export function figuraDoCanal(slug: string, posicao: number): FiguraDoCanal {
  return CONHECIDAS[slug] ?? (SOLTAS[posicao % SOLTAS.length] as FiguraDoCanal)
}

export const soDaEquipe = (canal: Pick<HubChannelView, 'postingPolicy'>) =>
  canal.postingPolicy === 'staff_only'

/** Na aba, do Construtor em diante: a conversa ou o cadeado de quem só lê. */
export const iconeDaAba = (canal: HubChannelView) => (soDaEquipe(canal) ? Lock : MessagesSquare)

export function novidadeDoCanal({
  hasUnread,
  unreadCount,
}: Pick<HubChannelView, 'hasUnread' | 'unreadCount'>): string | null {
  if (!hasUnread) return null
  if (!unreadCount) return 'Tem novidade'
  return unreadCount === 1 ? '1 nova' : `${unreadCount} novas`
}

export const quantasRespostas = (total: number) =>
  total === 0 ? 'Ninguém respondeu ainda' : total === 1 ? '1 resposta' : `${total} respostas`
