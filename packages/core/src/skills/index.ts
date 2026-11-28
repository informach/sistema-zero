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
}

export const SKILLS: Readonly<Record<SkillId, SkillInfo>> = Object.freeze({
  planejar: {
    id: 'planejar',
    title: 'Planejar',
    inGame: 'Decide o que o jogo vai ter antes de começar a montar.',
    inLife: 'Organiza um trabalho da escola antes de sair fazendo.',
    records: 'As partes de planejamento das aulas e o plano feito no Pensa.',
    bncc: [],
  },
  dividir: {
    id: 'dividir',
    title: 'Dividir o problema',
    inGame:
      'Separa o jogo em personagem, regras, cenário e pontuação, e resolve uma parte de cada vez.',
    inLife: 'Quebra uma tarefa grande em pedaços que dá para fazer.',
    records: 'As partes da aula concluídas e os objetivos cumpridos um a um.',
    bncc: ['EF15CO04'],
  },
  passos: {
    id: 'passos',
    title: 'Pensar em passos',
    inGame: 'Monta sequências, condições e repetições para o jogo obedecer.',
    inLife: 'Explica um caminho, segue e cria instruções claras.',
    records: 'Os objetivos de lógica conferidos no projeto e os quizzes.',
    bncc: ['EF15CO02', 'EF69CO02', 'EF69CO03', 'EF69CO04', 'EF06CO06', 'EF09CO03'],
  },
  testar: {
    id: 'testar',
    title: 'Testar e corrigir',
    inGame: 'Roda, vê o que não funcionou, acha o erro e conserta.',
    inLife: 'Revisa o próprio trabalho antes de entregar.',
    records:
      'As tentativas até cumprir os objetivos e as verificações que passaram depois de falhar.',
    bncc: ['EF07CO02'],
  },
  persistir: {
    id: 'persistir',
    title: 'Persistir',
    inGame: 'Volta no dia seguinte e termina o que começou.',
    inLife: 'Não larga na primeira dificuldade.',
    records: 'As retomadas depois de uma tentativa que falhou e os projetos levados até o fim.',
    bncc: [],
  },
  criar: {
    id: 'criar',
    title: 'Criar e mostrar',
    inGame: 'Muda o jogo do seu jeito, publica e conta o que fez.',
    inLife: 'Apresenta um trabalho e defende uma ideia.',
    records: 'Os projetos próprios, as publicações no mural e o recado que acompanha a entrega.',
    bncc: ['EF07CO11', 'EF09CO09'],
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
