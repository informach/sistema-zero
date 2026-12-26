import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react'

/**
 * As mesmas peças `kids`, escritas como texto. Os jogos das bibliotecas que não são React (a tela
 * inteira é um `innerHTML`) usam as peças de verdade por aqui, em vez de cada um ter a sua cópia.
 *
 * Serve às peças que só recebem propriedades. As que guardam estado (a `Janela`, a `Festa`) têm a
 * parte de dentro separada, e quem abre o `<dialog>` é o jogo.
 */

const SEM_FIM = new Set(['br', 'hr', 'img', 'input', 'source', 'path', 'circle', 'rect', 'line'])

/** Os atributos que o React escreve de outro jeito. O resto (`viewBox`, `data-*`) vai como está. */
const ATRIBUTO: Readonly<Record<string, string>> = {
  className: 'class',
  htmlFor: 'for',
  tabIndex: 'tabindex',
  readOnly: 'readonly',
  maxLength: 'maxlength',
  inputMode: 'inputmode',
  autoComplete: 'autocomplete',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray',
  fillRule: 'fill-rule',
  clipRule: 'clip-rule',
  clipPath: 'clip-path',
}

export const escapar = (texto: string) =>
  texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

const estilo = (regras: Readonly<Record<string, unknown>>) =>
  Object.entries(regras)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([nome, valor]) => {
      const propriedade = nome.startsWith('--')
        ? nome
        : nome.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`)
      return `${propriedade}:${valor}`
    })
    .join(';')

function atributos(props: Readonly<Record<string, unknown>>): string {
  let texto = ''
  for (const [nome, valor] of Object.entries(props)) {
    if (nome === 'children' || nome === 'dangerouslySetInnerHTML' || nome === 'ref') continue
    if (valor === undefined || valor === null || typeof valor === 'function') continue
    // `aria-*` e `data-*` escrevem "true" e "false"; os demais aparecem ou somem.
    const porExtenso = nome.startsWith('aria-') || nome.startsWith('data-')
    if (valor === false && !porExtenso) continue
    const escrito =
      nome === 'style'
        ? estilo(valor as Record<string, unknown>)
        : valor === true && !porExtenso
          ? ''
          : String(valor)
    if (nome === 'style' && !escrito) continue
    texto += ` ${ATRIBUTO[nome] ?? nome}="${escapar(escrito)}"`
  }
  return texto
}

type Funcao = (props: unknown) => ReactNode

function daPeca({ type, props }: ReactElement<Record<string, unknown>>): string {
  if (type === Fragment) return emTexto(props.children as ReactNode)
  if (typeof type === 'function') return emTexto((type as Funcao)(props))
  // `forwardRef`, que os ícones usam.
  if (typeof type === 'object') {
    const { render } = type as { render?: (props: unknown, ref: null) => ReactNode }
    if (!render) throw new Error('Peça que não dá para escrever como texto.')
    return emTexto(render(props, null))
  }
  const cru = props.dangerouslySetInnerHTML as { __html: string } | undefined
  const dentro = cru ? cru.__html : emTexto(props.children as ReactNode)
  const abre = `<${type}${atributos(props)}>`
  return SEM_FIM.has(type) && !dentro ? abre.replace(/>$/, '/>') : `${abre}${dentro}</${type}>`
}

export function emTexto(no: ReactNode): string {
  if (no === null || no === undefined || typeof no === 'boolean') return ''
  if (typeof no === 'string') return escapar(no)
  if (typeof no === 'number' || typeof no === 'bigint') return String(no)
  if (isValidElement<Record<string, unknown>>(no)) return daPeca(no)
  if (typeof no === 'object' && Symbol.iterator in no) return Array.from(no, emTexto).join('')
  throw new Error('Conteúdo que não dá para escrever como texto.')
}
