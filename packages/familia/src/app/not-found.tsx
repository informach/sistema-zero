import Link from 'next/link'
import { StatusScreen } from '@/components/community/status-screen'

/** Página 404 (prancha `Estados`, padrão 8): o recado e a saída para o Início. */
export default function NotFound() {
  return (
    <StatusScreen
      big="404"
      title="Esta página saiu do mapa."
      text="O endereço pode ter mudado. O que você procurava deve estar no menu."
    >
      <Link href="/" prefetch={false} className="sz-btn-outline min-h-11 px-4">
        Ir para o Início
      </Link>
    </StatusScreen>
  )
}
