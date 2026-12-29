/** Sons desligados na Vila das Moedas: vale na aba inteira, no mapa e dentro dos jogos. */
const CHAVE = 'vila.silencio'

export function vilaEmSilencio(): boolean {
  try {
    return sessionStorage.getItem(CHAVE) === '1'
  } catch {
    // Sem armazenamento (aba privada), a preferência só vale até sair do jogo.
    return false
  }
}

export function guardarSilencioDaVila(silencio: boolean): void {
  try {
    sessionStorage.setItem(CHAVE, silencio ? '1' : '0')
  } catch {}
}
