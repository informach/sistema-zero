// Mantém o botão focado quando muda um contador no mesmo painel.
// Algumas atividades também escrevem neste elemento. Nesses casos a
// assinatura do DOM deixa de coincidir e o painel precisa ser restaurado.
const versoes = new WeakMap<HTMLElement, { html: string; dom: string }>()
export function atualizarTrecho(el: HTMLElement, html: string) {
  const anterior = versoes.get(el)
  if (anterior?.html === html && anterior.dom === el.innerHTML) return
  const raiz = el.getRootNode() as Document | ShadowRoot
  const foco = raiz.activeElement
  const acao = foco instanceof HTMLElement && el.contains(foco) ? foco.dataset.id : undefined
  const rolagem = el.scrollTop
  el.innerHTML = html
  versoes.set(el, { html, dom: el.innerHTML })
  if (acao) {
    el.scrollTop = rolagem
    for (const botao of Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-id]'))) {
      if (botao.dataset.id === acao && !botao.disabled) {
        botao.focus({ preventScroll: true })
        return
      }
    }
    el.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true })
  }
}
