// Transições de teclado entre dois passos podem incluir pressionar e soltar
// a mesma tecla. Damos ao toque curto pelo menos um passo, sem repetir ações.
export const teclas = [
  'arrowleft',
  'arrowright',
  'arrowup',
  'arrowdown',
  'a',
  's',
  'd',
  'w',
  'q',
  'r',
] as const
export type Tecla = (typeof teclas)[number]
export type Comando = { tecla: Tecla; ativa: boolean }
export function teclado() {
  const fila: Comando[] = []
  const estado: Partial<Record<Tecla, number>> = {}
  function limpar() {
    fila.length = 0
    for (const k of teclas) delete estado[k]
  }
  return {
    receber(k: string, ativa: boolean) {
      if (!teclas.includes(k as Tecla)) return false
      if (fila.length >= 512) limpar()
      fila.push({ tecla: k as Tecla, ativa })
      return true
    },
    limpar,
    get mantida() {
      for (const tecla of teclas) if (estado[tecla]) return true
      return false
    },
    get pendente() {
      return fila.length > 0
    },
    consumir() {
      if (!fila.length) return estado
      let bits = 0,
        i = 0
      for (const { tecla, ativa } of fila) {
        const bit = 1 << teclas.indexOf(tecla)
        if (bits & bit) break
        if (ativa) estado[tecla] = 1
        else delete estado[tecla]
        bits |= bit
        i++
      }
      fila.splice(0, i)
      return estado
    },
  }
}
