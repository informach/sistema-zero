import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/**
 * "Voltar sem assinar" (Mesa da família, lote 6, prancha `Assinar`): volta para onde a pessoa
 * estava. Vale o `?de=` (posto por quem leva ao Assinar, `assinarHref`) e, sem ele, o `Referer`
 * da mesma origem; os dois só como caminho interno do app (nada de outro site, de `/api`, do
 * próprio Assinar ou do login). Sem nenhum, Compras. Puro: roda no servidor e nos testes.
 */
export function voltaDoAssinar(
  de: string | string[] | undefined,
  referer: string | null,
  origem: string | null,
): string {
  const pedido = Array.isArray(de) ? de[0] : de
  const doDe = caminhoInterno(pedido)
  if (doDe) return doDe
  if (referer && origem) {
    try {
      const url = new URL(referer)
      if (url.origin === origem) {
        const doReferer = caminhoInterno(`${url.pathname}${url.search}`)
        if (doReferer) return doReferer
      }
    } catch {
      // Referer que não é URL: fica com Compras.
    }
  }
  return FAMILIA_ROUTES.compras
}

const BASE = 'https://familia.invalid'
const FORA = ['/api', '/login', '/_next', FAMILIA_ROUTES.assinar]

function caminhoInterno(valor: string | undefined): string | null {
  if (typeof valor !== 'string' || valor.length > 512 || /[\r\n\t\\]/u.test(valor)) return null
  if (!valor.startsWith('/') || valor.startsWith('//')) return null
  let url: URL
  try {
    url = new URL(valor, BASE)
  } catch {
    return null
  }
  if (url.origin !== BASE) return null
  if (FORA.some((fora) => url.pathname === fora || url.pathname.startsWith(`${fora}/`))) return null
  return `${url.pathname}${url.search}`
}
