/**
 * Os nomes dos jogos da Faísca (galeria do Estúdio da Faísca, 18/12/2026, decisão dela no canvas
 * "Galeria do Estúdio da Faísca"): o jogo nasce com o nome da escolha ("Zappy na praia" no palco,
 * "Zappy na mesa" na mesa 3D, o nome do modelo) e não "Meu projeto N", que a criança de 5 e 6 anos
 * não lê nem distingue. Repetido ganha o número ("Zappy na praia 2"). Quem muda o nome depois é o
 * adulto, no Família.
 *
 * Módulo leve de propósito: entra no pacote inicial da lista (`initialBundleBudget.test.ts`).
 */

/** O nome de um jogo novo da Cena Viva pela escolha do palco. */
export const FAISCA_STAGE_GAME_NAME: Readonly<Record<'2d' | '3d', string>> = {
  '2d': 'Zappy na praia',
  '3d': 'Zappy na mesa',
}

/** O nome mais longo que o Estúdio guarda (`sanitizeProjectName` corta em 200). */
const NAME_MAX = 200

/**
 * `base` se ninguém usa; senão `base 2`, `base 3`… o primeiro livre. Compara pelo nome inteiro e
 * sem diferença de maiúsculas (a criança não distingue "zappy" de "Zappy").
 */
export function faiscaUniqueName(base: string, taken: Iterable<string>): string {
  const clean =
    base
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, NAME_MAX - 4) || 'Meu jogo'
  const used = new Set<string>()
  for (const name of taken) used.add(name.trim().toLocaleLowerCase('pt-BR'))
  if (!used.has(clean.toLocaleLowerCase('pt-BR'))) return clean
  for (let n = 2; ; n++) {
    const candidate = `${clean} ${n}`
    if (!used.has(candidate.toLocaleLowerCase('pt-BR'))) return candidate
  }
}

/**
 * O nome da cópia na Faísca: o mesmo nome com o próximo número livre ("Zappy na praia 2"), no lugar
 * do "(cópia)" das outras faixas. Um número no fim do nome de origem é trocado, não somado
 * ("Zappy na praia 2" copiado vira "Zappy na praia 3").
 */
export function faiscaCopyName(name: string, taken: Iterable<string>): string {
  const base = name.trim().replace(/\s+\d+$/, '')
  return faiscaUniqueName(base || name, taken)
}
