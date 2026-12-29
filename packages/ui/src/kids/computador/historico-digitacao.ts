import type { TreinoDeDigitacao } from '@sistemazero/core/activity-games/simulador'

export type Resultado = {
  hits: number
  errors: number
  elapsed: number
  chars: number
  counts: Record<string, [number, number]>
}
export type Historico = Record<string, Resultado>
type Missoes = readonly TreinoDeDigitacao[]
const contagem = (n: number) => Number.isSafeInteger(n) && n >= 0

/** Só aceita resultados da faixa e letras da frase. O histórico local não vale como tentativa. */
function valido(r: Resultado, frase: string) {
  if (
    !r ||
    !contagem(r.errors) ||
    !contagem(r.hits) ||
    r.chars !== frase.length ||
    r.hits < r.chars ||
    !Number.isFinite(r.elapsed) ||
    r.elapsed < 0 ||
    !r.counts ||
    typeof r.counts !== 'object' ||
    Array.isArray(r.counts)
  )
    return false
  let acertos = 0
  let erros = 0
  for (const [letra, par] of Object.entries(r.counts)) {
    if (
      letra.length !== 1 ||
      !frase.includes(letra) ||
      !Array.isArray(par) ||
      par.length !== 2 ||
      !par.every(contagem)
    )
      return false
    acertos += par[0]
    erros += par[1]
  }
  return acertos === r.hits && erros === r.errors && [...frase].every((c) => r.counts[c]?.[0])
}

export function lerHistorico(texto: string | null, missoes: Missoes): Historico {
  const dados: Historico = {}
  if (!texto) return dados
  try {
    const salvo = JSON.parse(texto)
    if (!salvo || typeof salvo !== 'object' || Array.isArray(salvo)) return dados
    // A ordem é a em que as rodadas foram feitas: a última é a "Última rodada" da Evolução.
    for (const [id, r] of Object.entries(salvo as Record<string, Resultado>)) {
      const [i, j] = id.split('-').map(Number)
      const frase = missoes[i ?? -1]?.lines[j ?? -1]
      if (frase !== undefined && id === `${i}-${j}` && valido(r, frase)) dados[id] = r
    }
  } catch {
    // Um valor inválido não impede começar um novo treino.
  }
  return dados
}

export function carregar(chave: string | undefined, missoes: Missoes): Historico | null {
  if (!chave) return null
  try {
    return lerHistorico(localStorage.getItem(chave), missoes)
  } catch {
    return null
  }
}

/** Outra aba pode ter concluído uma rodada desde que esta janela abriu. */
export function registrar(
  chave: string | undefined,
  missoes: Missoes,
  anterior: Historico,
  id: string,
  rodada: Resultado,
) {
  const atual = carregar(chave, missoes)
  const dados: Historico = { ...anterior, ...atual }
  // Refeita, ela vai para o fim da fila.
  delete dados[id]
  dados[id] = rodada
  if (chave && atual) {
    try {
      localStorage.setItem(chave, JSON.stringify(dados))
      return { dados, salvo: true }
    } catch {
      // Sem espaço ou sem permissão, a evolução continua na janela aberta.
    }
  }
  return { dados, salvo: false }
}

/** Quantas de cada cem teclas entraram certas de primeira. A frase inteira conta desde o começo. */
export const precisao = (chars: number, erros: number) =>
  Math.round((100 * chars) / (chars + erros))
export function ritmo(chars: number, elapsed: number) {
  return elapsed > 200 && chars >= 2 ? Math.max(1, Math.round((12000 * chars) / elapsed)) : null
}
