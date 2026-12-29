/**
 * O `index.html` da execução leve do Pro (`lightProBuild.ts`), lido como DOCUMENTO.
 *
 * No navegador é o `DOMParser` de sempre. Sem DOM (o serviço de salas monta a foto do mundo do Pro
 * no servidor, MP-44, 29/12/2026), é o parse5, o MESMO leitor de HTML do navegador (o algoritmo da
 * especificação), com só o pedaço da API que a execução leve usa: os seletores de etiqueta e de
 * atributo, os atributos, o texto, trocar um elemento por outro, pôr no começo e no fim do `head` e
 * o `outerHTML` do documento. O mesmo nó volta sempre o mesmo objeto (a execução leve guarda os
 * elementos que já tratou num `Set`).
 */
import { type DefaultTreeAdapterMap, parse, serializeOuter } from 'parse5'

type P5Node = DefaultTreeAdapterMap['node']
type P5Element = DefaultTreeAdapterMap['element']
type P5Parent = DefaultTreeAdapterMap['parentNode']
type P5Text = DefaultTreeAdapterMap['textNode']

/** O pedaço do `Element` que a execução leve usa. */
export interface LightElement {
  readonly tagName: string
  getAttribute(name: string): string | null
  setAttribute(name: string, value: string): void
  removeAttribute(name: string): void
  hasAttribute(name: string): boolean
  textContent: string | null
  replaceWith(other: LightElement): void
  after(...siblings: LightElement[]): void
  append(...children: LightElement[]): void
  prepend(...children: LightElement[]): void
}

/** O pedaço do `Document` que a execução leve usa. */
export interface LightDocument {
  querySelector(selector: string): LightElement | null
  querySelectorAll(selector: string): Iterable<LightElement>
  createElement(tagName: string): LightElement
  readonly head: LightElement
  readonly documentElement: { readonly outerHTML: string }
}

/** O documento do `index.html`: o do navegador, ou o do parse5 sem DOM. */
export function parseLightHtml(html: string): LightDocument {
  if (typeof DOMParser !== 'undefined')
    return new DOMParser().parseFromString(html, 'text/html') as unknown as LightDocument
  return parse5Document(html)
}

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml' as P5Element['namespaceURI']

const isElement = (node: P5Node): node is P5Element => 'tagName' in node

/** Um seletor simples: `etiqueta` ou `[atributo]`, separados por vírgula. */
function matcher(selector: string): (element: P5Element) => boolean {
  const parts = selector.split(',').map((part) => part.trim())
  const tests = parts.map((part) => {
    const attribute = /^\[([a-z-]+)\]$/i.exec(part)
    if (attribute) {
      const name = attribute[1]!.toLowerCase()
      return (element: P5Element) => element.attrs.some((item) => item.name === name)
    }
    if (/^[a-z][a-z0-9-]*$/i.test(part)) {
      const tag = part.toLowerCase()
      return (element: P5Element) => element.tagName === tag
    }
    throw new Error(`Seletor que a execução leve não usa: ${part}`)
  })
  return (element) => tests.some((test) => test(element))
}

/** Os elementos em ordem de documento (sem entrar no conteúdo de `template`, como o DOM). */
function* elements(node: P5Node): Generator<P5Element> {
  if (!('childNodes' in node)) return
  for (const child of node.childNodes) {
    if (isElement(child)) yield child
    yield* elements(child)
  }
}

function textOf(node: P5Node): string {
  if (node.nodeName === '#text') return (node as P5Text).value
  if (!('childNodes' in node)) return ''
  return node.childNodes.map(textOf).join('')
}

function parse5Document(source: string): LightDocument {
  const root = parse(source)
  const wrappers = new WeakMap<P5Element, LightElement>()
  const wrap = (element: P5Element): LightElement => {
    const known = wrappers.get(element)
    if (known) return known
    const unwrap = (other: LightElement): P5Element => {
      const node = nodes.get(other)
      if (!node) throw new Error('O elemento não é deste documento.')
      return node
    }
    const detach = (node: P5Element) => {
      const parent = node.parentNode
      if (parent) parent.childNodes.splice(parent.childNodes.indexOf(node), 1)
      node.parentNode = null
    }
    const wrapper: LightElement = {
      get tagName() {
        return element.tagName.toUpperCase()
      },
      getAttribute: (name) =>
        element.attrs.find((item) => item.name === name.toLowerCase())?.value ?? null,
      setAttribute(name, value) {
        const lower = name.toLowerCase()
        const found = element.attrs.find((item) => item.name === lower)
        if (found) found.value = String(value)
        else element.attrs.push({ name: lower, value: String(value) })
      },
      removeAttribute(name) {
        const lower = name.toLowerCase()
        element.attrs = element.attrs.filter((item) => item.name !== lower)
      },
      hasAttribute: (name) => element.attrs.some((item) => item.name === name.toLowerCase()),
      get textContent() {
        return textOf(element)
      },
      set textContent(value) {
        const text: P5Text = {
          nodeName: '#text',
          value: value ?? '',
          parentNode: element as P5Parent,
        }
        element.childNodes = value ? [text] : []
      },
      replaceWith(other) {
        const parent = element.parentNode
        const node = unwrap(other)
        if (!parent) return
        detach(node)
        parent.childNodes[parent.childNodes.indexOf(element)] = node
        node.parentNode = parent
        element.parentNode = null
      },
      after(...siblings) {
        const parent = element.parentNode
        if (!parent) return
        const list = siblings.map(unwrap)
        for (const node of list) detach(node)
        parent.childNodes.splice(parent.childNodes.indexOf(element) + 1, 0, ...list)
        for (const node of list) node.parentNode = parent
      },
      append(...children) {
        for (const child of children) {
          const node = unwrap(child)
          detach(node)
          element.childNodes.push(node)
          node.parentNode = element as P5Parent
        }
      },
      prepend(...children) {
        const list = children.map(unwrap)
        for (const node of list) detach(node)
        element.childNodes.unshift(...list)
        for (const node of list) node.parentNode = element as P5Parent
      },
    }
    wrappers.set(element, wrapper)
    nodes.set(wrapper, element)
    return wrapper
  }
  const nodes = new WeakMap<LightElement, P5Element>()
  const html = [...elements(root)].find((element) => element.tagName === 'html')
  const head = html?.childNodes.find(
    (node): node is P5Element => isElement(node) && node.tagName === 'head',
  )
  if (!html || !head) throw new Error('O index.html não virou um documento.')
  return {
    querySelector(selector) {
      const test = matcher(selector)
      for (const element of elements(root)) if (test(element)) return wrap(element)
      return null
    },
    querySelectorAll(selector) {
      const test = matcher(selector)
      return [...elements(root)].filter(test).map(wrap)
    },
    createElement(tagName) {
      const tag = tagName.toLowerCase()
      return wrap({
        nodeName: tag,
        tagName: tag,
        attrs: [],
        namespaceURI: HTML_NAMESPACE,
        childNodes: [],
        parentNode: null,
      })
    },
    head: wrap(head),
    documentElement: {
      get outerHTML() {
        return serializeOuter(html)
      },
    },
  }
}
