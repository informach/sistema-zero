import type { Sala } from '@sistemazero/arquipelago-contracts/patio/planta'
import { ativa, type Estado } from '@sistemazero/arquipelago-contracts/patio/regras'

// A fala acompanha os mecanismos confirmados, inclusive depois de desfazer ou retomar.
export function objetivo(r: Sala, e: Estado) {
  if (r.nivel === 4 && e.memoria) {
    if (e.s === 2 * r.w + 3) return 'Fique no círculo azul tracejado e empurre o sol pela passagem.'
    return 'A grade ficou aberta! Dê a volta e leve o sol até a marca.'
  }
  if (r.nivel === 5 && e.memoria) return 'A grade ficou aberta! Empurre o sol até a marca no piso.'
  const pendente = r.travas.find((t) => !ativa(t, e))
  if (r.nivel === 8) {
    if (pendente?.peca === 'a') return 'Leve o bloco azul até o losango.'
    if (pendente?.peca === 'b') return 'O losango abriu o caminho. Leve o roxo até o triângulo.'
    return 'Traga o sol de volta pela passagem roxa.'
  }
  if (r.nivel === 9) {
    if (pendente?.peca === 'b' && r.travas.some((t) => ativa(t, e)))
      return 'Falta o triângulo. Empurre o bloco roxo até ele.'
    if (!pendente) return 'Leve o sol até a marca para abrir a última saída.'
  }
  if (!pendente && r.nivel >= 6) return 'Deixe o peso no lugar e leve o sol até a marca.'
  return r.texto
}
