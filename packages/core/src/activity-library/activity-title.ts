/**
 * O título guardado leva um fim que só interessa à equipe e ao mapa ("A assinatura escondida · Finanças
 * do Inventor · Intermediário"): é por ele que o mapa sabe de que nível é o jogo. Quem joga lê só o nome.
 */
const FIM_DA_EQUIPE =
  /(?: · (?:Finanças do [^·]+|Vila das Moedas|Moedinhas e planos|Básico|Intermediário|Avançado))+$/

export const activityLearnerTitle = (title: string): string => title.replace(FIM_DA_EQUIPE, '')
