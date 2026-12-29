/** O tamanho do jogo na telinha: começa em 0,75 do palco e diminui aos poucos. */
const MAIOR = 75
const MENOR = 30

/**
 * Do Construtor em diante a telinha da abertura mostra o palco da rodada, só para olhar. Aqui ele
 * diminui até aparecer inteiro. `folhas` são as partes que também não podem passar do tamanho delas.
 * Fora da telinha o palco volta ao tamanho dele.
 */
export function caberNaTelinha(palco: HTMLElement, ...folhas: HTMLElement[]) {
  palco.style.removeProperty('zoom')
  if (!palco.closest('.kz-telinha')) return
  const passa = () =>
    [palco, ...folhas].some(
      (folha) =>
        folha.scrollHeight > folha.clientHeight + 1 || folha.scrollWidth > folha.clientWidth + 1,
    )
  for (let z = MAIOR; z >= MENOR; z -= 5) {
    palco.style.setProperty('zoom', (z / 100).toFixed(2))
    if (!passa()) return
  }
}
