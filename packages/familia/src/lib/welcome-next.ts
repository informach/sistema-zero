import type {
  FamilyWelcomeAudience,
  FamilyWelcomePurpose,
} from '@sistemazero/core/family-membership/nickname'
import { FAMILIA_ROUTES } from '@/lib/familia-routes'

// A edição tem origem própria. O parâmetro next é exclusivo da entrada e pularia a edição.
const voltas = {
  inicio: { destino: FAMILIA_ROUTES.inicio, label: 'Início' },
  conta: { destino: '/conta#voce', label: 'Conta' },
  apelido: { destino: '/conta#identidade', label: 'Conta' },
  familia: { destino: FAMILIA_ROUTES.minhaFamilia, label: 'Minha família' },
} as const
export type OrigemDaEdicao = keyof typeof voltas
export function origemDaEdicao(valor: unknown): OrigemDaEdicao {
  return valor === 'conta' || valor === 'familia' || valor === 'apelido' ? valor : 'inicio'
}
export function voltaDaEdicao(origem: OrigemDaEdicao = 'inicio') {
  return voltas[origem]
}

/** O texto do botão e a navegação usam a mesma decisão. O retorno foi validado por safeLoginNext. */
export function proximoPasso({
  origem,
  returnTo,
  editar,
  audience,
  purposes,
}: {
  origem?: OrigemDaEdicao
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
    else if (returnTo === '/aprender?acesso=liberados') acao = 'Ver meus cursos'
    else if (returnTo === '/aprender?aba=minha-lista' || returnTo === '/aprender?acesso=lista')
      acao = 'Abrir minha lista'
    else if (returnTo === FAMILIA_ROUTES.compras) acao = 'Ver compras e assinatura'
    else if (returnTo === FAMILIA_ROUTES.criar) acao = 'Ir para Criar'
    else if (returnTo.startsWith('/comunidade')) acao = 'Ir para a Comunidade'
    else if (returnTo.startsWith('/recados')) acao = 'Ver recados'
    else if (returnTo.startsWith('/ajuda')) acao = 'Ir para Ajuda'
    else if (returnTo === FAMILIA_ROUTES.aprender) acao = 'Ver cursos e trilhas'
    else if (returnTo === FAMILIA_ROUTES.novaCrianca) acao = 'Ir para o cadastro no Kids'
    return { acao, destino: returnTo }
  }
  if (editar) return { acao: 'Salvar alterações', destino: voltaDaEdicao(origem).destino }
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
