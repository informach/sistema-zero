import { type PensaBoardSave, PensaBoardSaveSchema } from '@sistemazero/core/pensa'

/** A cópia é só desta aba e deste aluno. Nunca procura quadros pelo armazenamento
 * local. A leitura só acontece depois de a conta abrir o quadro pelo servidor. */
function chave(aluno: string, quadro: string) {
  return `sz:pensa:pendente:${JSON.stringify([aluno, quadro])}`
}

export function guardarNaAba(aluno: string, quadro: string, pedido: PensaBoardSave) {
  try {
    sessionStorage.setItem(chave(aluno, quadro), JSON.stringify(pedido))
    return true
  } catch {
    // Sem espaço ou sem permissão, a tela avisa que só há a cópia em memória.
    return false
  }
}

export function lerDaAba(aluno: string, quadro: string) {
  try {
    const bruto = sessionStorage.getItem(chave(aluno, quadro))
    return bruto ? PensaBoardSaveSchema.parse(JSON.parse(bruto)) : null
  } catch {
    return null
  }
}

export function tirarDaAba(aluno: string, quadro: string) {
  try {
    sessionStorage.removeItem(chave(aluno, quadro))
  } catch {
    // A conta já confirmou a versão. Reabrir confere o documento antes de repetir.
  }
}
