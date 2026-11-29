import { AUDIENCES } from '../funnels/registry'

// GETs que tocam banco/gateway e precisam de teto best-effort por IP:
// - oferta/checkout/resultado antigos e multi-funil (`/<audience>/<produto>/...`);
// - /api/checkout/:id, /api/leads e admin;
// - /bolsa/<code> e /embaixador/<token> (cada hit SSR = 1 chamada assinada ao gateway);
// - /kids/vilao-em-aliado e /kids/como-ajudar-seu-filho-autista-nas-frustracoes (as páginas dos
//   cursos para pais leem a oferta e o presente no gateway a cada hit).
// - /i/<código>[/<oferta>][/pagamento] (cada hit = 1 a 2 chamadas assinadas ao gateway).
// - /codigo e /codigo/<código> (lote 14: cada SSR do código faz uma chamada assinada à borda e
//   duas ao catálogo; o POST /api/codigo não chama a borda).
// As audiências vêm do registry (fonte da verdade) — um público novo entra no teto sozinho.
const RATE_LIMITED_GET = new RegExp(
  `^\\/(?:oferta|checkout|resultado)\\/?$|^\\/(?:${AUDIENCES.join('|')})\\/[^/]+\\/(?:oferta|checkout|resultado)\\/?$|^\\/(?:bolsa|embaixador|i|codigo)(?:\\/|$)|^\\/admin(?:\\/|$)|^\\/api\\/(?:leads|checkout|admin)(?:\\/|$)`,
)

export function isRateLimitedGetPath(pathname: string): boolean {
  return (
    RATE_LIMITED_GET.test(pathname) ||
    /^\/kids\/comunidade-dos-criadores\/oferta\/[^/]+\/?$/.test(pathname) ||
    /^\/kids\/(?:vilao-em-aliado|como-ajudar-seu-filho-autista-nas-frustracoes)\/?$/.test(pathname)
  )
}
