import { AUDIENCES } from '../funnels/registry'

// GETs que tocam banco/gateway e precisam de teto best-effort por IP:
// - oferta/checkout/resultado antigos e multi-funil (`/<audience>/<produto>/...`);
// - /api/checkout/:id, /api/leads e admin;
// - /bolsa/<code> e /embaixador/<token> (cada hit SSR = 1 chamada assinada ao gateway);
// - /kids/vilao-em-aliado e /kids/como-ajudar-seu-filho-autista-nas-frustracoes (as páginas dos
//   cursos para pais leem a oferta e o presente no gateway a cada hit).
// - /i/<código>[/<oferta>][/pagamento] (cada hit = 1 a 2 chamadas assinadas ao gateway).
// As audiências vêm do registry (fonte da verdade) — um público novo entra no teto sozinho.
const RATE_LIMITED_GET = new RegExp(
  `^\\/(?:oferta|checkout|resultado)\\/?$|^\\/(?:${AUDIENCES.join('|')})\\/[^/]+\\/(?:oferta|checkout|resultado)\\/?$|^\\/(?:bolsa|embaixador|i)(?:\\/|$)|^\\/admin(?:\\/|$)|^\\/api\\/(?:leads|checkout|admin)(?:\\/|$)`,
)

export function isRateLimitedGetPath(pathname: string): boolean {
  return (
    RATE_LIMITED_GET.test(pathname) ||
    /^\/obrigado\/?$/.test(pathname) ||
    /^\/familia\/cursos\/[^/]+\/?$/.test(pathname) ||
    /^\/kids\/comunidade-dos-criadores\/oferta\/[^/]+\/?$/.test(pathname) ||
    /^\/kids\/(?:pensar-tambem-se-treina|apoiar-a-preparacao-matematica|educacao-financeira-realizador-responsaveis|tecnologia-para-aprender-a-vida-toda|vilao-em-aliado|como-ajudar-seu-filho-autista-nas-frustracoes)\/?$/.test(
      pathname,
    )
  )
}
