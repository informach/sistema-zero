import { mostrarBalao, respostaNoBalao } from '../jogo/balao-a-vista'

/**
 * Põe um texto novo no lugar do antigo trocando só o que mudou. Quem está com o foco continua com
 * ele, o leitor de tela ouve a resposta nova e o palco (`data-fica`) nem é tocado: as peças que a
 * pessoa mexeu seguem onde estão. A resposta nova do balão vem para a vista.
 */
export function porNaTela(raiz: Element, html: string) {
  const molde = raiz.ownerDocument.createElement('template')
  molde.innerHTML = html
  const antes = respostaNoBalao(raiz)
  trocarFilhos(raiz, molde.content)
  const agora = respostaNoBalao(raiz)
  if (agora && agora !== antes) mostrarBalao(raiz)
}

const mesmoTipo = (velho: Node, novo: Node) =>
  velho.nodeType === novo.nodeType && velho.nodeName === novo.nodeName

function trocarFilhos(velho: Node, novo: Node) {
  const antigos = Array.from(velho.childNodes)
  const novos = Array.from(novo.childNodes)
  novos.forEach((filho, i) => {
    const antigo = antigos[i]
    if (!antigo) velho.appendChild(filho)
    else if (mesmoTipo(antigo, filho)) trocar(antigo, filho)
    else velho.replaceChild(filho, antigo)
  })
  for (const sobra of antigos.slice(novos.length)) velho.removeChild(sobra)
}

function trocar(velho: Node, novo: Node) {
  if (novo.nodeType !== Node.ELEMENT_NODE) {
    if (velho.nodeValue !== novo.nodeValue) velho.nodeValue = novo.nodeValue
    return
  }
  const [antes, depois] = [velho as Element, novo as Element]
  if (antes.hasAttribute('data-fica') && depois.hasAttribute('data-fica')) return
  for (const { name } of Array.from(antes.attributes))
    if (!depois.hasAttribute(name)) antes.removeAttribute(name)
  for (const { name, value } of Array.from(depois.attributes))
    if (antes.getAttribute(name) !== value) antes.setAttribute(name, value)
  trocarFilhos(antes, depois)
}
