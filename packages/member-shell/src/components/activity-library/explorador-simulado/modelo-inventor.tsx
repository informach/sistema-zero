// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`). Puro: sem React.

/**
 * O Simulado do Inventor (11 e 12 anos) em regras puras, para o player, o gerador das provas e os
 * testes: os 25 jogos do Básico do Inventor e a tabela que leva cada aula do curso (32 aulas) ao
 * jogo do mesmo tema, que o "Treinar: jogo NN" da correção abre.
 */

/** Os 25 jogos do mapa do Básico do Inventor, pelo número (`mapa-basico.json`). */
export const JOGOS_DO_INVENTOR: Readonly<Record<number, string>> = {
  1: 'Fitas e frações',
  2: 'O que falta?',
  3: 'Escalas da régua',
  4: 'Razões e descontos',
  5: 'Pares e grupos',
  6: 'Casas e trocas',
  7: 'Dividir e decompor',
  8: 'O que sobra?',
  9: 'Caixas e divisores',
  10: 'Ciclos e potências',
  11: 'Ache a regra',
  12: 'Balança de valores',
  13: 'Máquinas e somas',
  14: 'Pistas e conclusões',
  15: 'Pontos no plano',
  16: 'Rotas e giros',
  17: 'Contorno e área',
  18: 'Cortes e ângulos',
  19: 'Círculos e eixos',
  20: 'Espelhos',
  21: 'Chance em jogo',
  22: 'Dentro da urna',
  23: 'Dados e amostras',
  24: 'Camadas de cubos',
  25: 'Oficina de peças',
}

/**
 * Aula do curso do Inventor (1–32) → jogo do Básico do Inventor (1–25) do mesmo tema. O Básico tem
 * menos jogos que o curso tem aulas, então várias aulas levam ao mesmo jogo. O gerador das provas
 * confere que cada questão aponta para o jogo desta tabela.
 */
export const JOGO_DA_AULA_DO_INVENTOR: Readonly<Record<number, number>> = {
  1: 5, // contar e comparar → Pares e grupos
  2: 1, // frações → Fitas e frações
  3: 4, // porcentagem → Razões e descontos
  4: 4, // proporção → Razões e descontos
  5: 7, // restos → Dividir e decompor
  6: 8, // paridade → O que sobra?
  7: 6, // estruturas numéricas → Casas e trocas
  8: 12, // equações → Balança de valores
  9: 11, // padrões → Ache a regra
  10: 15, // coordenadas → Pontos no plano
  11: 18, // geometria plana → Cortes e ângulos
  12: 17, // medidas → Contorno e área
  13: 25, // espaço → Oficina de peças
  14: 5, // contagem de casos → Pares e grupos
  15: 9, // gavetas → Caixas e divisores
  16: 22, // probabilidade → Dentro da urna
  17: 14, // lógica → Pistas e conclusões
  18: 8, // invariantes → O que sobra?
  19: 5, // códigos → Pares e grupos
  20: 23, // estatística → Dados e amostras
  21: 3, // inteiros e racionais → Escalas da régua
  22: 5, // conjuntos → Pares e grupos
  23: 6, // trocas posicionais → Casas e trocas
  24: 7, // multiplicar decompondo → Dividir e decompor
  25: 7, // divisão euclidiana → Dividir e decompor
  26: 18, // polígonos → Cortes e ângulos
  27: 13, // quadrados mágicos → Máquinas e somas
  28: 13, // algoritmos → Máquinas e somas
  29: 5, // operações → Pares e grupos
  30: 3, // medidas e unidades → Escalas da régua
  31: 10, // calendário → Ciclos e potências
  32: 17, // extremos → Contorno e área
}

/** O jogo do Básico do Inventor para a aula do curso; fora da tabela, nada. */
export function jogoDaAulaDoInventor(aula: number | null | undefined): number | null {
  if (typeof aula !== 'number') return null
  return JOGO_DA_AULA_DO_INVENTOR[aula] ?? null
}
