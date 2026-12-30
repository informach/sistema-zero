import { REGRAS_DA_MOLDURA } from '@sistemazero/ui/kids/moldura/regras'
import { CONTROLES_DO_PALCO } from '../../../../lib/controles-do-palco'
import { TELA_DAS_FINANCAS } from './palco'

/** A marca de tudo o que o jogo desenha: o palco, o miolo das janelas e as peças que voam. */
export const DO_JOGO = 'do-jogo'
const DENTRO = `:where(.${DO_JOGO}, .${DO_JOGO} *)`

/** Onde o texto chega ao fim do bloco que abre em `inicio` (a posição da chave). */
function fimDoBloco(css: string, inicio: number): number {
  let abertas = 0
  for (let i = inicio; i < css.length; i++) {
    if (css[i] === '{') abertas += 1
    else if (css[i] === '}' && --abertas === 0) return i
  }
  return css.length
}

/** Separa nas vírgulas de fora dos parênteses: `:is(a, b), c` são dois. */
function porVirgula(seletores: string): string[] {
  const partes = ['']
  let dentro = 0
  for (const letra of seletores) {
    if (letra === '(' || letra === '[') dentro += 1
    else if (letra === ')' || letra === ']') dentro -= 1
    if (letra === ',' && !dentro) partes.push('')
    else partes[partes.length - 1] += letra
  }
  return partes.map((parte) => parte.trim()).filter(Boolean)
}

const PSEUDO_ELEMENTO = /(?:::[\w-]+(?:\([^)]*\))?|:(?:before|after))(?::[\w-]+)*$/
const soDentro = (seletor: string) => {
  const [fim = ''] = PSEUDO_ELEMENTO.exec(seletor) ?? []
  return `${seletor.slice(0, seletor.length - fim.length) || '*'}${DENTRO}${fim}`
}

/**
 * A largura que os jogos medem é a da tela do jogo, e não a da janela: do lado dela mora o menu da
 * plataforma. Os pedidos que falam de altura continuam com a janela.
 */
const medida = (regra: string) =>
  regra.startsWith('@media') && /-width/.test(regra) && !/height|orientation|prefers/.test(regra)
    ? regra.replace('@media', '@container kz-jogo ')
    : regra

/**
 * O CSS que os jogos já tinham, só para o que está dentro do palco: uma regra solta dele
 * (`button {…}`) não alcança a barra, a fala nem o pé, que são peças do design system.
 */
export function soDentroDoPalco(css: string): string {
  let saida = ''
  let de = 0
  while (de < css.length) {
    const abre = css.indexOf('{', de)
    if (abre < 0) break
    const fecha = fimDoBloco(css, abre)
    const regra = css.slice(de, abre).trim()
    const miolo = css.slice(abre + 1, fecha)
    if (/^@(media|supports)/.test(regra)) saida += `${medida(regra)}{${soDentroDoPalco(miolo)}}`
    else if (regra.startsWith('@')) saida += `${regra}{${miolo}}`
    else if (!regra.startsWith(':host'))
      saida += `${porVirgula(regra).map(soDentro).join(',')}{${miolo}}`
    de = fecha + 1
  }
  return saida
}

/** A letra, as cores e o que todo elemento tem, antes das regras dos jogos e das peças. */
const BASE = `
:host { display: block; }
*, ::before, ::after { box-sizing: border-box; }
#surface { display: flex; height: 100%; color: var(--sz-ink); font-family: var(--font-nunito, Nunito), sans-serif; font-size: var(--fx-texto); font-weight: 700; line-height: 1.4; }
button, input, select, textarea { margin: 0; font: inherit; color: inherit; letter-spacing: inherit; }
button { -webkit-tap-highlight-color: transparent; }
:is(h1, h2, h3, p, ul, ol, dl, dd, figure, fieldset) { margin: 0; padding: 0; }
:is(ul, ol) { list-style: none; }
fieldset { min-width: 0; border: 0; }
img, svg { max-width: 100%; }
[hidden] { display: none !important; }
.contents { display: contents; }
.screenOnly { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`

const semComentarios = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const montarFolha = (cssDoJogo: string, mesa: string) =>
  `@layer base, jogo, palco, components;
@layer base {${BASE}
}
@layer jogo {
${soDentroDoPalco(semComentarios(cssDoJogo))}
}
@layer palco {
${TELA_DAS_FINANCAS}${mesa}
}
${REGRAS_DA_MOLDURA}
@layer components {${CONTROLES_DO_PALCO}}`

const prontas = new Map<string, string>()
/**
 * A folha inteira da tela: o que o jogo já tinha, a mesa nova e as peças por cima, nesta ordem. Cada
 * nível tem um CSS só, e a conta dele fica pronta para o próximo jogo.
 */
export function folhaDaTela(cssDoJogo: string, mesa: string): string {
  const chave = cssDoJogo + mesa
  const folha = prontas.get(chave) ?? montarFolha(cssDoJogo, mesa)
  prontas.set(chave, folha)
  return folha
}
