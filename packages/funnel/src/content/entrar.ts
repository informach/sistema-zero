// `/entrar` (D6, "Escolher a área"; Famílias e Escolas, lote 19; contrato
// `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 2.1 e 12.1): a página do site que
// leva cada pessoa à área certa antes de entrar. A área dos pais e a área da instituição são dois
// aplicativos (o Kids e a comunidade adulta), e quem entra num não fica dentro do outro.
//
// ⚠️ No lote 19 o cartão do trabalho fala só das instituições parceiras (clínicas e projetos). O
// texto da proposta, com escola, turmas, tarefas, recados e formação, volta quando a escola tiver
// área (lotes 24, 25 e 27; regra adotada 110).

export const ENTRAR_TEXTOS = {
  /** `<title>`: "Página | Sistema Zero" (regra de títulos do funil). */
  tituloDaPagina: 'Entrar | Sistema Zero',
  descricao:
    'Escolha onde entrar no Sistema Zero: a área dos pais ou a área da instituição parceira.',
  ajudaLink: 'Preciso de ajuda para entrar',
  titulo: 'Onde você quer entrar?',
  texto:
    'Quem trabalha numa instituição parceira e também tem filhos no Sistema Zero usa a mesma conta nas duas áreas. Uma não mostra o que é da outra.',
  familia: {
    selo: 'Sua família',
    titulo: 'Área dos pais',
    texto: 'O que os seus filhos praticam, o tempo de uso, os cursos para pais e a sua conta.',
    botao: 'Entrar na área dos pais',
  },
  trabalho: {
    selo: 'Seu trabalho',
    titulo: 'Área da instituição',
    texto:
      'Para a coordenação e os profissionais das instituições parceiras: as crianças acompanhadas, os planos combinados e a equipe.',
    botao: 'Entrar na área da instituição',
  },
  rodape:
    'É a mesma conta, com o mesmo e-mail e a mesma senha. Cada área pede a senha quando você entra nela. Quem trabalha em duas instituições escolhe a instituição depois de entrar.',
  ajuda: {
    titulo: 'Ajuda para entrar',
    texto: 'Esqueceu a senha ou o código não chegou? Cada área tem a sua ajuda.',
    familia: 'Ajuda da área dos pais',
    trabalho: 'Ajuda da área da instituição',
  },
  /** O link do rodapé do site (o único lugar que leva à D6 neste lote). */
  rodapeDoSite: 'Entrar',
} as const

export interface EntrarLinks {
  /** O login do responsável no Kids (`/login/responsavel`). */
  familia: string
  /** O login da comunidade adulta, que volta para a área da instituição. */
  trabalho: string
  ajudaFamilia: string
  ajudaTrabalho: string
}

/** A base do app sem a barra final (como `CadeKidsBody.astro`): nunca `//login`. */
function base(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/**
 * Os destinos da D6 pelas URLs que o funil já tem (`KIDS_COMMUNITY_URL` e `COMMUNITY_URL`; nenhuma
 * variável nova). A área da instituição entra pelo login da comunidade com `voltar=/instituicao`
 * (a comunidade só aceita a volta para a área e para o convite).
 */
export function entrarLinks(input: { kidsUrl: string; communityUrl: string }): EntrarLinks {
  const kids = base(input.kidsUrl)
  const community = base(input.communityUrl)
  return {
    familia: `${kids}/login/responsavel`,
    trabalho: `${community}/login?voltar=${encodeURIComponent('/instituicao')}`,
    ajudaFamilia: `${kids}/ajuda/entrar`,
    ajudaTrabalho: `${community}/ajuda/entrar`,
  }
}
