// As duas portas do pacote da família (proposta Família, 03/12/2026: "Um único pacote, vendido
// por duas portas: a dos pais e a do Kids"; "Conteúdo e ordem diferentes; o quadro do pacote e o
// preço são idênticos nas duas"). Aqui ficam os textos das duas páginas e o QUADRO, montado uma
// vez só a partir de `FAMILY_PACKAGE_BOARD` (Core, conferido contra a tabela do Catalog). A
// página dos pais destaca cursos, trilhas e comunidade; a do Kids, a Jornada do Criador e as
// ferramentas, com "o pacote também é para você".
//
// Copy para a família: dores, desejos e o que ela encontra em cada lugar. Regras e estratégia
// ficam na proposta. Nada de promessa do que ainda não existe, de cadência mensal, de escassez ou
// de preço vitalício.

import {
  FAMILY_PACKAGE_BOARD,
  type FamilyPackagePlan,
  isFamilyPackagePlan,
} from '@sistemazero/core/family-commerce'

export type FamiliaPorta = 'pais' | 'kids'

const BRL0 = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})
const BRL2 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** Reais inteiros sem centavos ("R$ 297", "R$ 3.190"); com centavos, os dois ("R$ 49,90"). */
export function precoDoQuadro(cents: number): string {
  const formato = cents % 100 === 0 ? BRL0 : BRL2
  return formato.format(cents / 100).replace(/ /g, ' ')
}

const pacote = FAMILY_PACKAGE_BOARD
const extras = pacote.extraChildren

/** O quadro do pacote: o MESMO objeto nas duas portas. */
export const QUADRO_DO_PACOTE = Object.freeze({
  titulo: 'O pacote da família',
  texto:
    'Um pacote só, para os adultos e as crianças da casa. Mesmo preço e mesmos direitos, venha de onde vier.',
  planos: Object.freeze([
    Object.freeze({
      plano: 'mensal' as FamilyPackagePlan,
      nome: 'Por mês',
      preco: precoDoQuadro(pacote.monthlyCents),
      periodo: 'por mês',
      nota: 'Renova todo mês. Dá para pausar a renovação quando quiser.',
      botao: 'Assinar por mês',
    }),
    Object.freeze({
      plano: 'anual' as FamilyPackagePlan,
      nome: 'Por 12 meses',
      preco: precoDoQuadro(pacote.annualCents),
      periodo: 'por 12 meses',
      nota: 'Avisamos 30 e 7 dias antes do fim. Para continuar, você aceita de novo.',
      botao: 'Assinar por 12 meses',
    }),
  ]),
  quem: `${pacote.adults} adultos responsáveis e ${pacote.children} crianças, cada pessoa com a própria conta.`,
  inclui: Object.freeze([
    'Todo o catálogo digital publicado e o que sair durante a assinatura: cursos, bibliotecas de atividades e experiências.',
    'Cursos para os pais em trilhas, com dúvidas dentro de cada aula.',
    'Comunidade entre famílias.',
    'Criação de jogos para adultos e crianças, com Estúdio, Pinta, Molda e Pensa.',
  ]),
  extras: `Mais crianças: até ${extras.max} extras, cada uma por ${precoDoQuadro(extras.monthlyCents)} por mês ou ${precoDoQuadro(extras.annualCents)} por 12 meses, terminando junto com o pacote.`,
  aParte: 'Oficinas ao vivo e presenciais são vendidas à parte, por vaga.',
  credito:
    'Já comprou um curso avulso? O valor dele pode abater a primeira cobrança da assinatura, dentro do limite e do prazo do curso.',
  arrependimento: '7 dias para desistir da compra.',
})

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
          'A criação de jogos está no pacote, para você e para as crianças, quando quiserem. A Jornada de cada pessoa é individual.',
      }),
    ]),
  }),
  kids: Object.freeze({
    tituloDaPagina: 'Sistema Zero Família | Para o seu filho criar jogos',
    descricao:
      'A Jornada do Criador e as ferramentas para a criança criar jogos, num pacote que também é para os pais.',
    sobretitulo: 'Sistema Zero Kids',
    titulo: 'Seu filho aprendendo a criar jogos.',
    texto:
      'A Jornada do Criador leva a criança de um posto a outro, criando de verdade com as ferramentas do Sistema Zero. E o pacote também é para você.',
    botao: 'Ver o pacote da família',
    secoes: Object.freeze([
      Object.freeze({
        id: 'jornada',
        titulo: 'A Jornada do Criador',
        texto:
          'Um mapa de 8 postos, do Faísca à Lenda. A criança avança criando, e você acompanha a Jornada dela pela sua conta.',
      }),
      Object.freeze({
        id: 'ferramentas',
        titulo: 'As ferramentas para criar',
        texto:
          'Estúdio para programar o jogo, Pinta para desenhar, Molda para modelar em 3D e Pensa para planejar.',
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
