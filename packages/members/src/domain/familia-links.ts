/**
 * Endereços dos e-mails ao responsável no app Família (corte da área dos pais do Kids, fase 2,
 * proposta Família de 03/12/2026). A área dos pais saiu do Kids na fase 1; os endereços antigos
 * (`/pais/...`, `/login/responsavel`) ainda redirecionam ao Família, mas o e-mail leva direto.
 *
 * Sem a URL do Família (`COMMUNITY_URL`), o e-mail mantém o endereço antigo do Kids, que continua
 * redirecionando: nada deixa de sair por falta da variável.
 */
export function familiaLink(
  familiaUrl: string | undefined,
  path: string,
  legacy: { kidsUrl: string | undefined; path: string },
): string {
  const base = (familiaUrl || legacy.kidsUrl || '').replace(/\/+$/, '')
  return `${base}${familiaUrl ? path : legacy.path}`
}

/** A Conta › Compras do Família, onde a família vê, troca e renova o plano. */
export const FAMILIA_PLANS_PATH = '/conta/compras'
