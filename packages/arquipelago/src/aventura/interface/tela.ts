import css from '../estilos.css' with { type: 'text' }
import tela from '../tela.html' with { type: 'text' }
export function montarTela(el: HTMLElement, signal: AbortSignal) {
  const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
  const estilo = document.createElement('style')
  estilo.textContent = css
  const template = document.createElement('template')
  template.innerHTML = tela
  raiz.append(estilo, template.content)
  const elemento = raiz.querySelector('.mundo')
  if (!(elemento instanceof HTMLElement)) throw Error('Faltou o contêiner das ilhas')
  const container = elemento
  function ouvir<K extends keyof (WindowEventMap & DocumentEventMap)>(
    alvo: EventTarget,
    nome: K,
    acao: (evento: (WindowEventMap & DocumentEventMap)[K]) => void,
  ) {
    alvo.addEventListener(nome, acao as EventListener, { signal })
  }
  function $(s: '#view'): HTMLCanvasElement
  function $(s: 'dialog'): HTMLDialogElement
  function $(s: '#zappy'): HTMLImageElement
  function $(s: string): HTMLElement
  function $(s: string) {
    const no = raiz.querySelector(s)
    if (!(no instanceof HTMLElement)) throw Error('Elemento ausente na Aventura ' + s)
    return no
  }
  return { raiz, container, ouvir, $ }
}
