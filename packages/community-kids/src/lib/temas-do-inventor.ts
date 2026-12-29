/**
 * Os temas do primeiro projeto do Inventor (proposta visual de 11/12/2026, prancha P2): o mesmo
 * projeto de três partes (controle, placar e o desafio), com o nome e as peças do tema escolhido.
 * O tema só muda o que o Início sugere; a trilha e as aulas continuam as mesmas.
 */
export const TEMAS_DO_INVENTOR = [
  {
    valor: 'espaco',
    titulo: 'Espaço',
    projeto: 'Estação Órbita',
    partes: ['Controle do robô', 'Placar de células', 'Drones de patrulha'],
  },
  {
    valor: 'floresta',
    titulo: 'Floresta',
    projeto: 'Trilha da Floresta',
    partes: ['Controle da exploradora', 'Placar de sementes', 'Javalis de patrulha'],
  },
  {
    valor: 'cidade',
    titulo: 'Cidade',
    projeto: 'Entregas na Cidade',
    partes: ['Controle da bicicleta', 'Placar de pacotes', 'Carros no cruzamento'],
  },
  {
    valor: 'fundo-do-mar',
    titulo: 'Fundo do mar',
    projeto: 'Base Submarina',
    partes: ['Controle do submarino', 'Placar de pérolas', 'Águas-vivas de patrulha'],
  },
] as const

export type TemaDoInventor = (typeof TEMAS_DO_INVENTOR)[number]['valor']

export function temaDoInventor(valor: string | undefined) {
  return TEMAS_DO_INVENTOR.find((tema) => tema.valor === valor) ?? null
}
