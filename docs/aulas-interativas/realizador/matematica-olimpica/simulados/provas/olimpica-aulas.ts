import type { ProvaDoVisionario } from '../../../../visionario/matematica-olimpica/simulados/provas/tipos'
import type { ProvaDoRealizador } from './tipos'

/**
 * As provas olímpicas do Realizador são as v2 do Visionário (OBMEP 3 1ª e 2ª fase, Canguru S) sem
 * mudar as questões: muda a casca (o id da prova, a aula do curso do Realizador e o "Onde isso
 * aparece" de cada questão). As figuras são as mesmas, com os mesmos ids de desenho.
 *
 * A aula do Visionário (1–42) → a aula do Realizador (1–68) de mesmo tema: o curso do Realizador
 * repete as 42 aulas do Visionário com o mesmo título (conferido pelos manifestos no teste) e
 * acrescenta as 26 de base.
 */
export const AULA_DO_REALIZADOR_PELA_DO_VISIONARIO: Readonly<Record<number, number>> = {
  1: 1, // contar e comparar
  2: 15, // frações
  3: 26, // padrões
  4: 21, // proporção
  5: 24, // fatores, primos e representações
  6: 33, // equações e restrições
  7: 35, // funções
  8: 40, // polinômios
  9: 41, // recorrências
  10: 42, // indução
  11: 38, // combinações
  12: 30, // contagem por casos
  13: 13, // gavetas
  14: 28, // geometria plana
  15: 36, // semelhança
  16: 37, // Pitágoras
  17: 43, // coordenadas no plano
  18: 29, // espaço: construções, vistas e volume
  19: 44, // trigonometria
  20: 45, // probabilidade condicional
  21: 46, // quantificadores e conectivos
  22: 32, // invariantes
  23: 47, // argumentação
  24: 64, // equações funcionais
  25: 65, // analítica no espaço
  26: 66, // área e volume dos sólidos
  27: 48, // códigos
  28: 58, // estatística
  29: 59, // inteiros e racionais
  30: 53, // conjuntos
  31: 63, // sistemas
  32: 61, // algoritmos
  33: 67, // repetição na contagem
  34: 68, // radicais
  35: 49, // operações
  36: 50, // medidas e unidades
  37: 51, // calendário
  38: 52, // extremos
  39: 54, // trocas posicionais
  40: 55, // multiplicar decompondo
  41: 56, // divisão euclidiana
  42: 60, // quadrados mágicos
}

/** A aula do Realizador para a do Visionário; fora da tabela, erro (a prova não pode sair sem aula). */
export function aulaDoRealizadorPelaDoVisionario(aula: number): number {
  const doRealizador = AULA_DO_REALIZADOR_PELA_DO_VISIONARIO[aula]
  if (doRealizador === undefined)
    throw new Error(`aula ${aula} do Visionário sem aula no Realizador`)
  return doRealizador
}

/** O "Onde isso aparece" de uma questão, com o tema dela para conferir a ordem. */
export type OndeDaQuestao = readonly [tema: string, onde: string]

/**
 * A prova do Visionário na casca do Realizador: mesmo título, mesmas pausas e mesmas questões, com a
 * aula do Realizador e o `onde` de cada questão. `onde` vem na ordem das questões, cada um com o tema
 * da questão: se o Visionário mudar a ordem ou o tema, a prova não sai.
 */
export function naCascaDoRealizador(
  prova: ProvaDoVisionario,
  arquivo: string,
  onde: readonly OndeDaQuestao[],
): ProvaDoRealizador {
  if (onde.length !== prova.questoes.length)
    throw new Error(`${arquivo}: ${onde.length} "onde" para ${prova.questoes.length} questões`)
  return {
    arquivo,
    titulo: prova.titulo,
    pausas: prova.pausas,
    questoes: prova.questoes.map((questao, i) => {
      const [tema, texto] = onde[i] ?? ['', '']
      if (tema !== questao.tema)
        throw new Error(
          `${arquivo}, questão ${i + 1}: o "onde" é de "${tema}", não de "${questao.tema}"`,
        )
      return { ...questao, aula: aulaDoRealizadorPelaDoVisionario(questao.aula), onde: texto }
    }),
  }
}
