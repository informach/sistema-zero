import css from '../estilos.css' with { type: 'text' }
import missoes from '../missoes/guia.css' with { type: 'text' }
import tela from '../tela.html' with { type: 'text' }
import hud from './hud.css' with { type: 'text' }
import regua from './regua.json'
export function montarTela(el: HTMLElement, signal: AbortSignal) {
  const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
  const estilo = document.createElement('style')
  estilo.textContent = css + regua.css + hud + missoes
  const tamanho = () => {
    container.dataset.szLargeControls = document.documentElement.dataset.szLargeControls ?? 'false'
  }
  const template = document.createElement('template')
  template.innerHTML = tela
  const elementos = [estilo, ...Array.from(template.content.childNodes)]
  raiz.append(estilo, template.content)
  signal.addEventListener(
    'abort',
    () => {
      for (const no of elementos) no.remove()
    },
    { once: true },
  )
  const elemento = raiz.querySelector('.mundo')
  if (!(elemento instanceof HTMLElement)) throw Error('Faltou o contêiner das ilhas')
  const container = elemento
  tamanho()
  const observador = new MutationObserver(tamanho)
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-sz-large-controls'],
  })
  signal.addEventListener('abort', () => observador.disconnect(), { once: true })
  function ouvir<K extends keyof (WindowEventMap & DocumentEventMap)>(
    alvo: EventTarget,
    nome: K,
    acao: (evento: (WindowEventMap & DocumentEventMap)[K]) => void,
    captura = false,
  ) {
    alvo.addEventListener(nome, acao as EventListener, { signal, capture: captura })
  }
  function $(s: '#view' | '#retrato'): HTMLCanvasElement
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
