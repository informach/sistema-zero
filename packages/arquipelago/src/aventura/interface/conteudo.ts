import { restaurarFoco } from './despacho'

// A chave inclui o argumento. Botões de destinos diferentes não podem
// herdar o foco um do outro só porque ocupam a mesma posição na lista.
const versoes = new WeakMap<HTMLElement, { html: string; dom: string }>()
function atualizarFilhos(atual: Node, novo: Node) {
  let anterior = atual.firstChild
  for (const item of Array.from(novo.childNodes)) {
    if (!anterior) {
      atual.appendChild(item)
      continue
    }
    const proximo: ChildNode | null = anterior.nextSibling
    if (!anterior.isEqualNode(item)) {
      if (
        item instanceof Element &&
        anterior instanceof Element &&
        item.localName === anterior.localName &&
        item.namespaceURI === anterior.namespaceURI &&
        item.id === anterior.id &&
        item.getAttribute('data-id') === anterior.getAttribute('data-id') &&
        !item.matches('canvas, input, textarea, select, video, audio')
      ) {
        for (const nome of anterior.getAttributeNames())
          if (!item.hasAttribute(nome)) anterior.removeAttribute(nome)
        for (const atributo of Array.from(item.attributes)) {
          if (anterior.getAttribute(atributo.name) !== atributo.value)
            anterior.setAttributeNS(atributo.namespaceURI, atributo.name, atributo.value)
        }
        atualizarFilhos(anterior, item)
      } else if (anterior.nodeType === Node.TEXT_NODE && item.nodeType === Node.TEXT_NODE) {
        anterior.nodeValue = item.nodeValue
      } else anterior.replaceWith(item)
    }
    anterior = proximo
  }
  while (anterior) {
    const proximo: ChildNode | null = anterior.nextSibling
    anterior.remove()
    anterior = proximo
  }
}

export function atualizarTrecho(el: HTMLElement, html: string) {
  const anterior = versoes.get(el)
  if (anterior?.html === html && anterior.dom === el.innerHTML) return
  const raiz = el.getRootNode() as Document | ShadowRoot
  const foco = raiz.activeElement
  const acao = foco instanceof HTMLElement && el.contains(foco) ? foco.dataset.id : undefined
  const rolagem = el.scrollTop
  const modelo = el.ownerDocument.createElement('template')
  modelo.innerHTML = html
  atualizarFilhos(el, modelo.content)
  versoes.set(el, { html, dom: el.innerHTML })
  if (acao) {
    el.scrollTop = rolagem
    if (foco !== raiz.activeElement || foco?.matches(':disabled')) restaurarFoco(el, acao)
  }
}
