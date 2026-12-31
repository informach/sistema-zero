/** Guarda que a pessoa já mexeu na câmera (a dica do Zappy não volta). */
const CHAVE_DA_DICA = 'arquipelago:camera-dica'

export function lerDica(): boolean {
  try {
    return localStorage.getItem(CHAVE_DA_DICA) === '1'
  } catch {
    return false
  }
}

export function gravarDica() {
  try {
    localStorage.setItem(CHAVE_DA_DICA, '1')
  } catch {
    // Sem armazenamento (aba anônima): a dica só pode voltar na próxima vez.
  }
}
