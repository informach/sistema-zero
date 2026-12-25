/** Copia um texto. `false`: não deu, e a tela mostra o texto para copiar à mão. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    // Sem a Clipboard API (por exemplo, em http na rede local).
    try {
      const caixa = document.createElement('textarea')
      caixa.value = texto
      caixa.setAttribute('readonly', '')
      caixa.style.position = 'fixed'
      caixa.style.opacity = '0'
      document.body.appendChild(caixa)
      caixa.select()
      const deu = document.execCommand('copy')
      caixa.remove()
      return deu
    } catch {
      return false
    }
  }
}
