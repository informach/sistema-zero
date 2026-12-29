import { type CorDeFuncao, Selo } from '@sistemazero/member-shell/components/kids'
import {
  Check,
  Clock,
  GraduationCap,
  Hourglass,
  House,
  Lock,
  type LucideIcon,
  Mail,
  Play,
} from 'lucide-react'
import type { EstadoDoPedido, OrigemDoPedido, Pedido } from '@/lib/pedidos'

/** De onde veio o pedido: o mesmo desenho e a mesma cor no selo, no título do grupo e no cartão. */
export const ORIGEM: Record<OrigemDoPedido, { icone: LucideIcon; cor: CorDeFuncao }> = {
  escola: { icone: GraduationCap, cor: 'azul' },
  familia: { icone: House, cor: 'rosa' },
  comecou: { icone: Play, cor: 'verde' },
  feito: { icone: Check, cor: 'amarelo' },
}

const NA_COR: Partial<Record<OrigemDoPedido, string>> = {
  familia: 'bg-(--kz-rosa)/14 text-(--kz-rosa-degrau)',
}

export function SeloDaOrigem({ pedido }: { pedido: Pedido }) {
  return (
    <Selo
      tipo={
        pedido.origem === 'escola' ? 'lembrete' : pedido.origem === 'familia' ? 'neutro' : 'feito'
      }
      icone={ORIGEM[pedido.origem].icone}
      className={NA_COR[pedido.origem]}
    >
      {pedido.de}
    </Selo>
  )
}

const DO_ESTADO: Record<EstadoDoPedido, LucideIcon> = {
  novo: Clock,
  parado: Play,
  esperando: Hourglass,
  'na-escola': Lock,
  feito: Check,
}

export function SeloDoEstado({ pedido }: { pedido: Pedido }) {
  return (
    <Selo tipo={pedido.estado === 'feito' ? 'feito' : 'neutro'} icone={DO_ESTADO[pedido.estado]}>
      {pedido.estadoDito}
    </Selo>
  )
}

export function RecadosDoPedido({ quantos }: { quantos: number }) {
  if (quantos <= 0) return null
  return (
    <Selo tipo="lembrete" icone={Mail}>
      {quantos === 1 ? '1 recado novo' : `${quantos} recados novos`}
    </Selo>
  )
}
