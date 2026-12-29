/**
 * No navegador o aviso `close` do `<dialog>` chega numa tarefa depois; o happy-dom avisa na hora. Com
 * o `StrictMode`, que monta, desmonta e monta de novo, a janela se fechava sozinha só no teste.
 */
export function dialogoDoNavegador(): () => void {
  const original = HTMLDialogElement.prototype.close
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.open) return
    this.removeAttribute('open')
    setTimeout(() => this.dispatchEvent(new Event('close')), 0)
  }
  return () => {
    HTMLDialogElement.prototype.close = original
  }
}
