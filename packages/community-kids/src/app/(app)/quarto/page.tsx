import { RoomBuilder } from '@/components/kids/room/room-builder'

export const dynamic = 'force-dynamic'

/**
 * "Meu quarto": a tela inteira é a mesa de montar, como em `/meu-avatar`. O menu nasce recolhido
 * (`FOCUS_ONLY_PREFIXES`).
 */
export default function QuartoPage() {
  return <RoomBuilder />
}
