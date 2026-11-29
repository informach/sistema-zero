import type { APIRoute } from 'astro'
import { handleCodigoSubmit } from '../../server/codigo-page'

// O envio do campo de `/codigo` (lote 14): normaliza e manda à página do código. Não chama a borda.
export const prerender = false
export const POST: APIRoute = ({ request }) => handleCodigoSubmit(request)
