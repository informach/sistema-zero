import type { Arranjo } from '@sistemazero/core/activity-games/sonora'

type Nota = NonNullable<Arranjo['partes'][number]['piano']>['notes'][number]

// Só a mesma altura, no mesmo instante e na mesma pista, ocupa a casa.
// Uma coincidência anterior fora da seleção não impede editar outras notas.
export function conflitoDeNotas(notas: readonly Nota[], ids: ReadonlySet<string>, pista: number) {
  const casas = new Map<number, boolean>()
  for (const n of notas) {
    if (n.track !== pista) continue
    // A altura é um inteiro de 0 a 255 inclusive para os efeitos pessoais.
    const casa = n.start * 256 + n.pitch
    const selecionada = ids.has(n.id)
    const anterior = casas.get(casa)
    if (anterior !== undefined && (anterior || selecionada)) return true
    casas.set(casa, selecionada)
  }
  return false
}

// Os extremos da seleção não mudam durante o gesto. Calcular uma vez ao pegar a nota.
export function limitesDoGesto(notas: readonly Nota[], ids: ReadonlySet<string>) {
  let inicio = Infinity,
    fim = -Infinity,
    grave = Infinity,
    aguda = -Infinity
  for (const n of notas) {
    if (!ids.has(n.id)) continue
    inicio = Math.min(inicio, n.start)
    fim = Math.max(fim, n.start + n.duration)
    grave = Math.min(grave, n.pitch)
    aguda = Math.max(aguda, n.pitch)
  }
  return { inicio, fim, grave, aguda }
}

// Pular a tecla preta pode ultrapassar o limite de outra nota do grupo.
export function ajustarSalto(delta: number, minimo: number, maximo: number) {
  const proxima = delta + Math.sign(delta)
  return proxima < minimo || proxima > maximo ? delta - Math.sign(delta) : proxima
}
