// `/entrar`: a página do site que leva cada pessoa ao sistema certo antes de entrar. Fonte: a
// proposta Família de 03/12/2026 (`docs/propostas/sistema-zero-familia-2026-12-03/index.html`,
// "Três sistemas. Uma identidade por pessoa."): o Família é dos adultos responsáveis (e-mail e
// senha ou código enviado ao e-mail; cada adulto tem a sua conta) e o Kids é da criança (aparelho
// autorizado pelo responsável, pelo código de vinculação). O Escola é uma etapa posterior e não
// aparece aqui: a página não promete o que ainda não existe.
//
// ⚠️ Transição: enquanto as funções dos pais moram no app Kids (até a etapa 1.7 do plano), o
// cartão do Família leva ao login do responsável no Kids. A ajuda é uma só pelo mesmo motivo.

export const ENTRAR_TEXTOS = {
  /** `<title>`: "Página | Sistema Zero" (regra de títulos do funil). */
  tituloDaPagina: 'Entrar | Sistema Zero',
  descricao:
    'Escolha onde entrar no Sistema Zero: o Família, para os adultos, ou o Kids, para a criança.',
  ajudaLink: 'Preciso de ajuda para entrar',
  titulo: 'Onde você quer entrar?',
  texto:
    'Os adultos e as crianças entram por caminhos diferentes. Cada adulto tem a própria conta, e a criança nunca usa o login de um adulto.',
  familia: {
    selo: 'Adultos responsáveis',
    titulo: 'Sistema Zero Família',
    texto:
      'O que os seus filhos praticam, o acesso deles nos aparelhos e a sua conta. Entre com o seu e-mail e a sua senha ou com o código enviado ao seu e-mail.',
    botao: 'Entrar no Família',
  },
  kids: {
    selo: 'Crianças e adolescentes',
    titulo: 'Sistema Zero Kids',
    texto:
      'Para a criança, no aparelho que o responsável autorizou. Na primeira vez, ela usa o código de acesso que o responsável preparou.',
    botao: 'Entrar no Kids',
  },
  rodape:
    'O código de acesso da criança não é a senha nem o código de entrada do adulto. Ele vale para um aparelho e é preparado pelo responsável.',
  ajuda: {
    titulo: 'Ajuda para entrar',
    texto:
      'Esqueceu a senha, o código não chegou ou o aparelho pede um código novo? Veja como resolver.',
    link: 'Ver a ajuda para entrar',
  },
  /** O link do rodapé do site. */
  rodapeDoSite: 'Entrar',
} as const

export interface EntrarLinks {
  /** O login do responsável (hoje no app Kids, `/login/responsavel`). */
  familia: string
  /** A entrada da criança no aparelho (`/login/aluno`). */
  kids: string
  ajuda: string
}

/** A base do app sem a barra final (como `CadeKidsBody.astro`): nunca `//login`. */
function base(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/** Os destinos pelas URLs que o funil já tem (`KIDS_COMMUNITY_URL`; nenhuma variável nova). */
export function entrarLinks(input: { kidsUrl: string }): EntrarLinks {
  const kids = base(input.kidsUrl)
  return {
    familia: `${kids}/login/responsavel`,
    kids: `${kids}/login/aluno`,
    ajuda: `${kids}/ajuda/entrar`,
  }
}
