import type {
  FamilyWelcomeAudience,
  FamilyWelcomePurpose,
} from '@sistemazero/core/family-membership/nickname'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

/** O texto do botão e a navegação usam a mesma decisão. O retorno foi validado por safeLoginNext. */
export function proximoPasso({
  returnTo,
  editar,
  audience,
  purposes,
}: {
  returnTo: string | null
  editar: boolean
  audience: FamilyWelcomeAudience | null
  purposes: ReadonlySet<FamilyWelcomePurpose>
}) {
  if (returnTo) {
    let acao = 'Continuar'
    if (returnTo.startsWith('/cursos/')) {
      acao =
        returnTo.endsWith('/comecar') || returnTo.includes('/aulas/')
          ? 'Ir para a aula'
          : 'Abrir meu curso'
    } else if (returnTo.startsWith('/conta/assinar')) acao = 'Continuar para a assinatura'
    else if (returnTo === FAMILIA_ROUTES.aprender) acao = 'Ver cursos e trilhas'
    else if (returnTo === FAMILIA_ROUTES.novaCrianca) acao = 'Ir para o cadastro no Kids'
    return { acao, destino: returnTo }
  }
  if (editar) return { acao: 'Salvar alterações', destino: FAMILIA_ROUTES.inicio }
  if (audience === 'me_and_child_now') {
    return { acao: 'Ir para o cadastro no Kids', destino: FAMILIA_ROUTES.novaCrianca }
  }
  // Quem deixou o Kids para depois começa pelo primeiro interesse pessoal que marcou.
  for (const purpose of purposes) {
    if (purpose === 'aprender')
      return { acao: 'Ver cursos e trilhas', destino: FAMILIA_ROUTES.aprender }
    if (purpose === 'criar') return { acao: 'Explorar ferramentas', destino: FAMILIA_ROUTES.criar }
  }
  return { acao: 'Ir para o Início', destino: FAMILIA_ROUTES.inicio }
}
