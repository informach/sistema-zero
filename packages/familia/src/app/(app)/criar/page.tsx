import { redirect } from 'next/navigation'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * Criar jogos abre na Jornada (a primeira das três abas). Redirecionamento de página, não 308 no
 * `next.config.ts`: a área pode ganhar uma página própria sem um endereço guardado no navegador.
 */
export default function CriarPage(): never {
  redirect(FAMILIA_ROUTES.jornada)
}
