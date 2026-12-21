/**
 * A sondagem do Realizador (18 anos ou mais), antes de escolher a prova: o objetivo da pessoa e
 * seis perguntas curtas (cinco iguais para todos e a sexta ligada ao objetivo, a "ação pequena
 * ligada ao objetivo" que o guia pede observar antes de concluir sobre o nível), com "Não sei
 * ainda". Sugere um dos três percursos e deixa escolher outro. Não é nota: o members guarda só o
 * objetivo, a sugestão e a escolha, nunca as respostas.
 *
 * Puro e SEM zod: a tela da sondagem roda no navegador. O schema do que se grava mora em
 * `activity-learning/index.ts` (`RealizadorPlacementInputSchema`).
 */

export const REALIZADOR_OBJECTIVES = ['base', 'dia', 'prova', 'interesse'] as const
export type RealizadorObjective = (typeof REALIZADOR_OBJECTIVES)[number]

export const REALIZADOR_OBJECTIVE_LABELS: Readonly<Record<RealizadorObjective, string>> = {
  base: 'Retomar a base',
  dia: 'Usar no trabalho e no dia a dia',
  prova: 'Preparar para o ENCCEJA, o ENEM ou um concurso',
  interesse: 'Por interesse, para ir longe',
}

/** Os três percursos do Realizador. */
export const REALIZADOR_TRACKS = ['base', 'intermediaria', 'olimpica'] as const
export type RealizadorTrack = (typeof REALIZADOR_TRACKS)[number]

export const REALIZADOR_TRACK_TEXTS: Readonly<
  Record<RealizadorTrack, Readonly<{ title: string; text: string }>>
> = {
  base: {
    title: 'Prova de base',
    text: '15 questões de contas do dia a dia: troco, porcentagem, frações, medidas, horários e tabelas. Sem pressa e com calculadora.',
  },
  intermediaria: {
    title: 'Prova intermediária',
    text: '20 questões de comparar e decidir: custos, escalas, gráficos, chances e crescimento, e uma questão aberta. Sem pressa e com calculadora.',
  },
  olimpica: {
    title: 'Prova olímpica',
    text: 'Para quem quer treinar olimpíada: provas no formato da OBMEP nível 3 (as duas fases) e do Canguru S.',
  },
}

/** Uma pergunta: o texto, três alternativas, a certa (0 a 2) e o assunto. */
export type RealizadorPlacementItem = Readonly<{
  question: string
  options: readonly [string, string, string]
  answer: 0 | 1 | 2
  topic: string
}>

/** As cinco perguntas iguais para todos. */
export const REALIZADOR_PLACEMENT_COMMON: readonly RealizadorPlacementItem[] = [
  {
    question: 'Quanto é 25% de R$ 80,00?',
    options: ['R$ 20,00', 'R$ 25,00', 'R$ 32,00'],
    answer: 0,
    topic: 'Porcentagem',
  },
  {
    question: 'Quantos minutos tem 3/4 de hora?',
    options: ['34 minutos', '45 minutos', '75 minutos'],
    answer: 1,
    topic: 'Medidas e tempo',
  },
  {
    question: 'Com R$ 12 compro 3 kg de batata. Quanto pago por 5 kg?',
    options: ['R$ 14', 'R$ 18', 'R$ 20'],
    answer: 2,
    topic: 'Proporção',
  },
  {
    question: 'Quatro contas de luz: R$ 40, R$ 60, R$ 80 e R$ 100. Qual é a média?',
    options: ['R$ 60', 'R$ 70', 'R$ 80'],
    answer: 1,
    topic: 'Dados',
  },
  {
    question: 'Um táxi cobra R$ 5 de saída e R$ 3 por km. Quanto custa uma corrida de 8 km?',
    options: ['R$ 24', 'R$ 29', 'R$ 40'],
    answer: 1,
    topic: 'Relações',
  },
]

/** A sexta pergunta, pelo objetivo (sem objetivo escolhido, vale a de "dia"). */
export const REALIZADOR_PLACEMENT_BY_OBJECTIVE: Readonly<
  Record<RealizadorObjective, RealizadorPlacementItem>
> = {
  base: {
    question: 'Uma compra deu R$ 37,50 e você pagou com R$ 50,00. Qual é o troco?',
    options: ['R$ 12,50', 'R$ 13,50', 'R$ 22,50'],
    answer: 0,
    topic: 'O troco',
  },
  dia: {
    question: 'Um produto de R$ 120 tem 15% de desconto à vista. Quanto se paga à vista?',
    options: ['R$ 102', 'R$ 105', 'R$ 108'],
    answer: 0,
    topic: 'O desconto',
  },
  prova: {
    question: 'Numa rifa de 200 números, você comprou 10. Qual é a sua chance de ganhar?',
    options: ['5%', '10%', '20%'],
    answer: 0,
    topic: 'Chance',
  },
  interesse: {
    question:
      'Na sequência 1, 3, 7, 15, … cada número é o dobro do anterior mais 1. Qual vem depois?',
    options: ['23', '30', '31'],
    answer: 2,
    topic: 'Um padrão',
  },
}

/** "Não sei ainda": uma resposta válida, que só diz por onde começar. */
export const REALIZADOR_PLACEMENT_UNSURE = -1

/** As seis perguntas de quem escolheu o objetivo (null = sem objetivo: a de "dia"). */
export function realizadorPlacementItems(
  objective: RealizadorObjective | null,
): readonly RealizadorPlacementItem[] {
  return [...REALIZADOR_PLACEMENT_COMMON, REALIZADOR_PLACEMENT_BY_OBJECTIVE[objective ?? 'dia']]
}

/**
 * A sugestão (a régua revisada no canvas): um deslize não manda para a base; quem quer retomar a
 * base fica nela até 4 certas; a olímpica só para quem quer ir longe e acerta as 6 (as perguntas
 * são do dia a dia, não de olimpíada); quem prepara ENCCEJA, ENEM ou concurso e vai bem fica na
 * intermediária. `answers` são os índices escolhidos (0 a 2) ou `REALIZADOR_PLACEMENT_UNSURE`.
 */
export function realizadorPlacementSuggestion(
  objective: RealizadorObjective | null,
  answers: readonly number[],
): RealizadorTrack {
  const items = realizadorPlacementItems(objective)
  const correct = items.filter((item, index) => answers[index] === item.answer).length
  if (correct <= 3) return 'base'
  if (objective === 'base' && correct <= 4) return 'base'
  if (objective === 'interesse' && correct === items.length) return 'olimpica'
  return 'intermediaria'
}

export const isRealizadorObjective = (value: unknown): value is RealizadorObjective =>
  (REALIZADOR_OBJECTIVES as readonly unknown[]).includes(value)
export const isRealizadorTrack = (value: unknown): value is RealizadorTrack =>
  (REALIZADOR_TRACKS as readonly unknown[]).includes(value)
