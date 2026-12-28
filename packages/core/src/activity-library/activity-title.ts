/**
 * O título guardado leva um fim que só interessa à equipe e ao mapa ("A assinatura escondida · Finanças
 * do Inventor · Intermediário"): é por ele que o mapa sabe de que nível é o jogo. O computador das atividades
 * leva o marcador no começo ("Laboratório · Compras na feira"). Quem joga lê só o nome.
 */
const FIM_DA_EQUIPE =
  /(?: · (?:Finanças do [^·]+|Vila das Moedas|Moedinhas e planos|Básico|Intermediário|Avançado))+$/

// O marcador cadastrado separa os treinos extras das paradas originais do mapa.
const PREFIXO = 'Laboratório · '
export const nomeDoLaboratorio = (title: string) =>
  title.startsWith(PREFIXO) ? title.slice(PREFIXO.length).trim() : ''
export const activityLearnerTitle = (title: string): string =>
  (nomeDoLaboratorio(title) || title).replace(FIM_DA_EQUIPE, '')
