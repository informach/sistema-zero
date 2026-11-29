/**
 * As seis habilidades do Mapa de habilidades (Famílias e Escolas, lote 5; prancha "Aprender a
 * pensar"). Uma lista só, cadastrada aqui, com os códigos da BNCC Computação ligados a cada uma.
 * As aulas marcam o que cada parte, objetivo e questão praticam (`skills` no manifesto), e a soma
 * vem dos registros que a plataforma já grava. Planejar e Persistir se ligam às competências gerais
 * da BNCC, que não têm código de Computação.
 *
 * ⚠️ Os ids viajam dentro dos manifestos e das aulas publicadas: id nunca muda nem sai (habilidade
 * nova é acréscimo). A ligação de cada código com as aulas é proposta e passa pela equipe
 * pedagógica antes do relatório da escola (lote 31).
 */
export const SKILL_IDS = ['planejar', 'dividir', 'passos', 'testar', 'persistir', 'criar'] as const

export type SkillId = (typeof SKILL_IDS)[number]

export interface SkillInfo {
  readonly id: SkillId
  /** O nome que a família, a escola e o profissional leem. */
  readonly title: string
  /** O que a criança faz no jogo. */
  readonly inGame: string
  /** Onde isso aparece na vida. */
  readonly inLife: string
  /** O que a plataforma registra (de onde vem a soma). */
  readonly records: string
  /** Os códigos da BNCC Computação ligados (vazio = competências gerais, sem código de Computação). */
  readonly bncc: readonly string[]
  /** A dica para a família ("Como apoiar"), sem pronome: serve para qualquer criança. */
  readonly support: string
  /** A aula do curso para pais que trata do assunto com calma (a dica leva até ela). */
  readonly parentLesson: ParentSkillLesson
}

/** Uma aula de um curso para pais (Kids, `learner: 'parents'`), pelo slug do curso. */
export interface ParentSkillLesson {
  readonly courseSlug: string
  readonly courseTitle: string
  /** O número da aula no curso (1 = a primeira). */
  readonly number: number
  readonly title: string
}

/**
 * O curso para pais de entrada (lote 14): o que o plano da família libera para o responsável e a
 * tela "pronto" da inscrição pelo código (B4) indica em "Comece o seu curso". É também o curso das
 * dicas "Como apoiar" do Mapa.
 */
export const PARENT_ENTRY_COURSE: Readonly<Pick<ParentSkillLesson, 'courseSlug' | 'courseTitle'>> =
  Object.freeze({
    courseSlug: 'transformando-o-vilao-em-aliado',
    courseTitle: 'Transformando o vilão em aliado',
  })

const VILAO = PARENT_ENTRY_COURSE

export const SKILLS: Readonly<Record<SkillId, SkillInfo>> = Object.freeze({
  planejar: {
    id: 'planejar',
    title: 'Planejar',
    inGame: 'Decide o que o jogo vai ter antes de começar a montar.',
    inLife: 'Organiza um trabalho da escola antes de sair fazendo.',
    records: 'As partes de planejamento das aulas e o plano feito no Pensa.',
    bncc: [],
    support: 'Antes de começar, pergunte o que o jogo vai ter e o que vem primeiro.',
    parentLesson: { ...VILAO, number: 6, title: 'Como nasce um jogo' },
  },
  dividir: {
    id: 'dividir',
    title: 'Dividir o problema',
    inGame:
      'Separa o jogo em personagem, regras, cenário e pontuação, e resolve uma parte de cada vez.',
    inLife: 'Quebra uma tarefa grande em pedaços que dá para fazer.',
    records: 'As partes da aula concluídas e os objetivos cumpridos um a um.',
    bncc: ['EF15CO04'],
    support: 'Peça para mostrar uma parte do jogo de cada vez e contar o que ainda falta montar.',
    parentLesson: { ...VILAO, number: 6, title: 'Como nasce um jogo' },
  },
  passos: {
    id: 'passos',
    title: 'Pensar em passos',
    inGame: 'Monta sequências, condições e repetições para o jogo obedecer.',
    inLife: 'Explica um caminho, segue e cria instruções claras.',
    records: 'Os objetivos de lógica conferidos no projeto e os quizzes.',
    bncc: ['EF15CO02', 'EF69CO02', 'EF69CO03', 'EF69CO04', 'EF06CO06', 'EF09CO03'],
    support: 'Peça para explicar, em ordem, o que o jogo faz quando uma tecla é apertada.',
    parentLesson: { ...VILAO, number: 4, title: 'Programar não é um bicho de sete cabeças' },
  },
  testar: {
    id: 'testar',
    title: 'Testar e corrigir',
    inGame: 'Roda, vê o que não funcionou, acha o erro e conserta.',
    inLife: 'Revisa o próprio trabalho antes de entregar.',
    records:
      'As tentativas até cumprir os objetivos e as verificações que passaram depois de falhar.',
    bncc: ['EF07CO02'],
    support: 'Pergunte o que mudou entre uma tentativa e a outra.',
    parentLesson: { ...VILAO, number: 5, title: 'Será que meu filho consegue?' },
  },
  persistir: {
    id: 'persistir',
    title: 'Persistir',
    inGame: 'Volta no dia seguinte e termina o que começou.',
    inLife: 'Não larga na primeira dificuldade.',
    records: 'As retomadas depois de uma tentativa que falhou e os projetos levados até o fim.',
    bncc: [],
    support: 'Quando der errado, pergunte o que já funciona e qual é o próximo pedaço.',
    parentLesson: { ...VILAO, number: 5, title: 'Será que meu filho consegue?' },
  },
  criar: {
    id: 'criar',
    title: 'Criar e mostrar',
    inGame: 'Muda o jogo do seu jeito, publica e conta o que fez.',
    inLife: 'Apresenta um trabalho e defende uma ideia.',
    records: 'Os projetos próprios, as publicações no mural e o recado que acompanha a entrega.',
    bncc: ['EF07CO11', 'EF09CO09'],
    support: 'Peça para jogar junto e ouvir a ideia que está por trás do jogo.',
    parentLesson: { ...VILAO, number: 2, title: 'Assistir, jogar ou criar' },
  },
})

export function isSkillId(value: unknown): value is SkillId {
  return typeof value === 'string' && (SKILL_IDS as readonly string[]).includes(value)
}

/**
 * A marcação de uma parte, objetivo ou questão: lista sem repetição, só ids conhecidos, de 1 a 6.
 * Lista vazia não é marcação (não grave `skills: []`; omita o campo).
 */
export function isSkillList(value: unknown): value is SkillId[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= SKILL_IDS.length &&
    value.every(isSkillId) &&
    new Set(value).size === value.length
  )
}

/** A mensagem única de recusa, para o validador do manifesto e o do rascunho. */
export const SKILL_LIST_ISSUE =
  'As habilidades precisam ser de 1 a 6, sem repetir, entre: planejar, dividir, passos, testar, persistir, criar.'

/** A contagem de uma habilidade num período (quantas vezes a criança a praticou). */
export interface SkillCount {
  skill: SkillId
  count: number
}

/**
 * O fato que conta a habilidade da semana para a família. `objective`: um objetivo ligado à
 * habilidade cumprido na semana, com quantas verificações do projeto foram até ele; `sections`:
 * as partes de aula ligadas a ela concluídas na semana (a aula da mais recente).
 */
export type SkillHighlight =
  | { skill: SkillId; kind: 'objective'; label: string; attempts: number; lessonTitle: string }
  | { skill: SkillId; kind: 'sections'; count: number; lessonTitle: string }

/**
 * O Mapa de uma criança para a área dos pais (Famílias e Escolas, lote 6; telas B5 e B6): a semana
 * (segunda até agora, em São Paulo) e o mês civil, cada um da habilidade mais praticada para a
 * menos, só com as que apareceram. Conta as partes de aula concluídas e os objetivos cumpridos que
 * a aula marca com a habilidade. Mostra o que a criança fez, e não mede o quanto ela sabe.
 */
export interface ChildSkillsView {
  week: SkillCount[]
  month: SkillCount[]
  highlight: SkillHighlight | null
}

/** Da mais praticada para a menos, só as que apareceram; empate segue a ordem da lista. */
export function sortSkillCounts(counts: Partial<Record<SkillId, number>>): SkillCount[] {
  return SKILL_IDS.map((skill) => ({ skill, count: counts[skill] ?? 0 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || SKILL_IDS.indexOf(a.skill) - SKILL_IDS.indexOf(b.skill))
}

/** O nome no meio da frase ("pensar em passos", "testar e corrigir"). */
export function skillPhrase(skill: SkillId): string {
  const title = SKILLS[skill].title
  return title.charAt(0).toLocaleLowerCase('pt-BR') + title.slice(1)
}

function joinPt(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}

/** As habilidades mais praticadas, no meio da frase ("testar e corrigir e pensar em passos"). */
export function skillPracticeText(counts: readonly SkillCount[], max = 2): string | null {
  const top = counts.slice(0, max).map((item) => skillPhrase(item.skill))
  return top.length ? joinPt(top) : null
}

/** "1 vez", "9 vezes". */
export function skillTimesLabel(count: number): string {
  return `${count} ${count === 1 ? 'vez' : 'vezes'}`
}

/** O fato da habilidade da semana, com o nome da criança (nunca pronome). */
export function skillHighlightSentence(name: string, highlight: SkillHighlight): string {
  if (highlight.kind === 'objective')
    return highlight.attempts > 1
      ? `${name} verificou o projeto ${highlight.attempts} vezes até cumprir “${highlight.label}”, e conseguiu.`
      : `${name} cumpriu “${highlight.label}” na primeira verificação do projeto.`
  return highlight.count > 1
    ? `${name} concluiu ${highlight.count} partes de aula que praticam esta habilidade, a última em “${highlight.lessonTitle}”.`
    : `${name} concluiu uma parte de aula que pratica esta habilidade, em “${highlight.lessonTitle}”.`
}
