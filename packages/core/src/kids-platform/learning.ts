import type { AgeBand } from '../age-bands'

/** Apoio de apresentação; não altera currículo, requisitos ou autorização. */
const GUIDANCE: Record<
  AgeBand,
  { title: string; steps: readonly string[]; visible: number; view: 'path' | 'list' }
> = {
  faisca: {
    title: 'Escolha e experimente',
    steps: [
      'Veja ou ouça a proposta.',
      'Escolha uma coisa para mudar.',
      'Veja o que aconteceu. Pode pedir ajuda.',
    ],
    visible: 3,
    view: 'path',
  },
  explorador: {
    title: 'Veja, mude e conte',
    steps: [
      'Veja um exemplo.',
      'Siga os passos e mude uma escolha.',
      'Teste e conte o que aconteceu.',
    ],
    visible: 4,
    view: 'path',
  },
  construtor: {
    title: 'Organize uma pequena criação',
    steps: [
      'Conheça a proposta e suas partes.',
      'Monte uma versão pequena e teste uma regra.',
      'Revise o que mudou e explique sua escolha.',
    ],
    visible: 5,
    view: 'path',
  },
  inventor: {
    title: 'Investigue uma parte de cada vez',
    steps: [
      'Divida a ideia em partes.',
      'Escolha uma hipótese e faça um teste.',
      'Registre o resultado e ajuste sua versão.',
    ],
    visible: 6,
    view: 'path',
  },
  arquiteto: {
    title: 'Compare e integre suas soluções',
    steps: [
      'Defina como as partes se conectam.',
      'Compare duas soluções com um critério.',
      'Teste o conjunto e revise a decisão.',
    ],
    visible: 8,
    view: 'list',
  },
  visionario: {
    title: 'Dê um propósito ao projeto',
    steps: [
      'Escolha um objetivo e um público.',
      'Defina uma primeira versão viável.',
      'Teste, justifique escolhas e decida como apresentar.',
    ],
    visible: 8,
    view: 'list',
  },
  realizador: {
    title: 'Construa a partir do seu objetivo',
    steps: [
      'Escolha o que quer desenvolver e os fundamentos que precisa retomar.',
      'Planeje uma versão possível com os recursos disponíveis.',
      'Teste, revise e registre o próximo passo. Os exemplos e o apoio continuam disponíveis.',
    ],
    visible: 8,
    view: 'list',
  },
}

export function kidsLearningGuidance(band: AgeBand | null) {
  return band
    ? GUIDANCE[band]
    : {
        title: 'Escolha seu próximo passo',
        steps: [
          'Conheça a proposta.',
          'Experimente uma parte e teste.',
          'Use o exemplo ou peça ajuda quando precisar.',
        ],
        visible: 4,
        view: 'list' as const,
      }
}
