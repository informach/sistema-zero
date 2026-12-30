import type { PerfilDoJogo } from '@sistemazero/arquipelago-contracts'

export type Faixa = NonNullable<PerfilDoJogo['faixa']>
interface Proposta {
  nome: string
  tamanho: 0 | 1 | 2
  objetivo: string
  dica: string
}
export const propostas = {
  faisca: {
    nome: 'Faísca',
    tamanho: 0,
    objetivo: 'Escolha uma seta para levar o filhote até a casa.',
    dica: 'Toque na seta da esquerda. A Capi faz a outra curva.',
  },
  explorador: {
    nome: 'Explorador',
    tamanho: 0,
    objetivo: 'Escolha uma curva de cada vez e leve o filhote ao abrigo.',
    dica: 'Primeiro, vá à esquerda. Depois, vire à direita.',
  },
  construtor: {
    nome: 'Construtor',
    tamanho: 1,
    objetivo: 'Escolha um símbolo e monte a sequência das duas placas.',
    dica: 'Marque esquerda e depois direita. Teste as placas.',
  },
  inventor: {
    nome: 'Inventor',
    tamanho: 1,
    objetivo: 'Descubra qual placa está errada e conserte a rota.',
    dica: 'A primeira placa evita a pedra. Corrija a segunda para voltar ao centro.',
  },
  arquiteto: {
    nome: 'Arquiteto',
    tamanho: 1,
    objetivo: 'Planeje uma rota e refaça o percurso se a trilha fechar.',
    dica: 'O segundo caminho começa do lado oposto e volta ao centro.',
  },
  visionario: {
    nome: 'Visionário',
    tamanho: 2,
    objetivo: 'Adapte o percurso para quem não vê cores ou não ouve o aviso.',
    dica: 'Marque a passagem fechada com um X e inverta as duas curvas.',
  },
  realizador: {
    nome: 'Realizador',
    tamanho: 2,
    objetivo: 'Valide o desvio e escolha um aviso que funcione sem som e sem cor.',
    dica: 'Use um símbolo de bloqueio. Na última etapa, combine direção e texto.',
  },
} as const satisfies Record<Faixa, Proposta>

export function avaliarRota(dirs: readonly number[], desvio: boolean) {
  const inicio = desvio ? 1 : -1
  if (dirs[0] !== inicio) return 1
  return dirs[1] === -inicio ? 0 : 2
}
