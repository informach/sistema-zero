// As duas portas do pacote da família (proposta Família, 03/12/2026: "Um único pacote, vendido
// por duas portas: a dos pais e a do Kids"; "Conteúdo e ordem diferentes; o quadro do pacote e o
// preço são idênticos nas duas"). Aqui ficam os textos das duas páginas e o QUADRO, montado uma
// vez só a partir de `FAMILY_PACKAGE_BOARD` (Core, conferido contra a tabela do Catalog). A
// página dos pais destaca cursos, trilhas e comunidade; a do Kids, as trilhas por faixa e as
// ferramentas, com "o pacote também é para você".
//
// Copy para a família: dores, desejos e o que ela encontra em cada lugar. Regras e estratégia
// ficam na proposta. Nada de promessa do que ainda não existe, de cadência mensal, de escassez ou
// de preço vitalício.

import { type FamilyPackagePlan, isFamilyPackagePlan } from '@sistemazero/core/family-commerce'

// O quadro e o preço por extenso moram no Core (`family-commerce/package-board.ts`): o cadeado do
// app Família mostra o MESMO quadro. Os nomes de antes seguem exportados daqui.
export {
  FAMILY_PACKAGE_BOARD_TEXT as QUADRO_DO_PACOTE,
  familyPackagePrice as precoDoQuadro,
} from '@sistemazero/core/family-commerce'

export type FamiliaPorta = 'pais' | 'kids'

/** Os textos de cada porta, na ordem em que a página mostra. */
export const PORTAS = Object.freeze({
  pais: Object.freeze({
    tituloDaPagina: 'Sistema Zero Família | Para os pais',
    descricao:
      'Cursos para os pais em trilhas, comunidade entre famílias e criação de jogos para adultos e crianças, num pacote só para a família.',
    sobretitulo: 'Sistema Zero Família',
    titulo: 'Aprender e encontrar recursos para a sua família.',
    texto:
      'Cursos para você, organizados em trilhas, uma comunidade de famílias e criação de jogos para quando vocês quiserem. Funciona mesmo sem filho cadastrado.',
    botao: 'Ver o pacote da família',
    secoes: Object.freeze([
      Object.freeze({
        id: 'cursos',
        titulo: 'Cursos em prateleiras, no seu ritmo',
        texto:
          'Os cursos dos pais ficam organizados por trilha, como numa plataforma de streaming. Sem calendário do mês e sem passo a passo semanal: você escolhe o que assistir.',
      }),
      Object.freeze({
        id: 'duvidas',
        titulo: 'Dúvidas na aula ou na comunidade',
        texto:
          'A pergunta fica dentro de cada aula. Você também pode conversar com outras famílias na comunidade.',
      }),
      Object.freeze({
        id: 'comunidade',
        titulo: 'Uma comunidade entre famílias',
        texto:
          'Canais para o dia a dia em casa, para telas e aparelhos e para quem está criando jogos, com os recados da equipe.',
      }),
      Object.freeze({
        id: 'criar',
        titulo: 'Criação de jogos incluída',
        texto:
          'A criação de jogos está no pacote, para você e para as crianças, quando quiserem. Cada pessoa segue suas próprias trilhas e mantém seu progresso.',
      }),
    ]),
  }),
  kids: Object.freeze({
    tituloDaPagina: 'Sistema Zero Família | Para o seu filho criar jogos',
    descricao:
      'Trilhas por faixa e ferramentas para a criança criar jogos, num pacote que também é para os pais.',
    sobretitulo: 'Sistema Zero Kids',
    titulo: 'Seu filho aprendendo a criar jogos.',
    texto:
      'Seu filho encontra trilhas por faixa para explorar, aprender e criar jogos com as ferramentas do Sistema Zero. E o pacote também é para você.',
    botao: 'Ver o pacote da família',
    secoes: Object.freeze([
      Object.freeze({
        id: 'faixas',
        titulo: 'Trilhas por faixa',
        texto:
          'Trilhas organizadas por faixa, com propostas de criação e ferramentas adequadas a cada etapa. Na sua conta, você acompanha os estudos das crianças.',
      }),
      Object.freeze({
        id: 'ferramentas',
        titulo: 'As ferramentas para criar',
        texto:
          'Estúdio para programar o jogo, Pinta para desenhar e Molda para modelar em 3D, com recursos adequados à faixa. O Pensa ajuda a planejar a partir do Construtor.',
      }),
      Object.freeze({
        id: 'aparelho',
        titulo: 'A criança entra pelo aparelho que você autorizou',
        texto:
          'A criança nunca usa o login de um adulto. Você prepara o acesso dela no aparelho da casa.',
      }),
      Object.freeze({
        id: 'para-voce',
        titulo: 'E tem mais: o pacote também é para você',
        texto:
          'Cursos para os pais em trilhas, uma comunidade de famílias e criação de jogos para adultos. Dois adultos responsáveis, cada um com a própria conta.',
      }),
    ]),
  }),
})

/** A base do app sem a barra final: nunca `//conta`. */
function base(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/**
 * Para onde vai o botão de cada condição: a entrada da assinatura no app Família, com a condição e
 * a porta (só para a atribuição; o preço é sempre o da cotação do Catalog). Nada de cupom, token ou
 * dado da pessoa na URL.
 */
export function assinarHref(input: {
  communityUrl: string
  porta: FamiliaPorta
  plano: FamilyPackagePlan
}): string {
  if (!isFamilyPackagePlan(input.plano)) throw new Error('Condição do pacote desconhecida.')
  const query = new URLSearchParams({ plano: input.plano, porta: input.porta })
  return `${base(input.communityUrl)}/conta/assinar?${query.toString()}`
}
