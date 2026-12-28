/**
 * O título guardado leva um fim que só interessa à equipe e ao mapa ("A assinatura escondida · Finanças
 * do Inventor · Intermediário"): é por ele que o mapa sabe de que nível é o jogo. O computador das atividades
 * leva o marcador no começo, com a posição na ilha ("Laboratório 1 · Compras na feira"): a lista vem em
 * ordem alfabética, e é o número que põe as três paradas na ordem certa. Quem joga lê só o nome.
 */
const FIM_DA_EQUIPE =
  /(?: · (?:Finanças do [^·]+|Vila das Moedas|Moedinhas e planos|Básico|Intermediário|Avançado))+$/

// O marcador cadastrado separa os treinos extras das paradas originais do mapa.
const PREFIXO = /^Laboratório(?: \d)? · /
export const nomeDoLaboratorio = (title: string) =>
  PREFIXO.test(title) ? title.replace(PREFIXO, '').trim() : ''
export const activityLearnerTitle = (title: string): string =>
  (nomeDoLaboratorio(title) || title).replace(FIM_DA_EQUIPE, '')
