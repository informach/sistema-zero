import { janelaDoJogo } from '@sistemazero/ui/kids/moldura'
import { DO_JOGO } from './regras'

/** Laboratórios e tabelas precisam de espaço mesmo quando abertos dentro de uma atividade. */
const LARGAS =
  '.vGrid, .planGrid, .theater, #seats, .sourcesLab, .trial, .docsV, .riBank, .sheetR, .pixBox, table'
function larguraDaJanela(janela: HTMLElement) {
  if (janela.classList.contains('painelMapa')) return 'inteira'
  if (janela.classList.contains('confirmacaoMapa')) return 'comum'
  if (janela.classList.contains('listaMapa') || janela.querySelector(LARGAS)) return 'larga'
  return 'gaveta'
}

const CAMPO = 'textarea, select, input:not([type=checkbox], [type=radio], [type=range])'

/** Os títulos pequenos vêm em maiúsculas: "MEU PERCURSO · 3 DE 144" vira "Meu percurso · 3 de 144". */
function semGritar(texto: string): string {
  if (texto !== texto.toLocaleUpperCase('pt-BR')) return texto
  return texto
    .toLocaleLowerCase('pt-BR')
    .replace(/(^|· )(\p{L})/gu, (_, antes, letra) => antes + letra.toLocaleUpperCase('pt-BR'))
}

const oX = '.cross[data-do=close]'
const papelDo = (botao: Element) =>
  botao.matches(
    '[data-do="confirmClearR"], [data-do="confirmClear"], [data-do="resetFilm"], [data-do="confirmResetVI"]',
  )
    ? 'tirar'
    : !botao.classList.contains('primary')
      ? 'branco'
      : /^(Conferir|Verificar)/.test(botao.textContent?.trim() ?? '')
        ? 'terminar'
        : 'seguir'

/** Os botões do pé ganham a peça; o resto do miolo segue as regras do palco. */
function vestir(janela: HTMLElement) {
  for (const botao of janela.querySelectorAll('.kz-acoes button:not(.kz-botao)'))
    botao.classList.add('kz-botao', `kz-botao--${papelDo(botao)}`)
  for (const campo of janela.querySelectorAll(`.${DO_JOGO} :is(${CAMPO})`))
    campo.classList.add('kz-campo__caixa')
}

/** Nada vem depois dele. Um resultado que ainda não chegou não segura o pé no meio da janela. */
function fechaAJanela(pe: Element, fora: Element): boolean {
  for (let aqui: Element | null = pe; aqui && aqui !== fora; aqui = aqui.parentElement)
    for (let depois = aqui.nextElementSibling; depois; depois = depois.nextElementSibling)
      if (depois.textContent?.trim() || depois.children.length) return false
  return true
}

/** Troca a janela que o jogo escreveu pela do design system, e devolve a classe dela. */
function montar(janela: HTMLElement): string {
  const doc = janela.ownerDocument
  const cabeca = janela.querySelector('.vHead, .wordTitle')
  const titulo = (cabeca ?? janela).querySelector('h2')
  if (!titulo) return ''
  const pegar = <E extends Element>(onde: Element, qual: string) => onde.querySelector<E>(qual)
  const foco = (janela.getRootNode() as ShadowRoot).activeElement as HTMLElement | null
  const sobra = cabeca ? pegar(cabeca, 'small') : null
  const figura = cabeca ? pegar(cabeca, 'img') : null
  const ouvir = cabeca
    ? Array.from(cabeca.querySelectorAll('button')).filter((botao) => !botao.matches(oX))
    : []
  const { classe, html } = janelaDoJogo({
    largura: larguraDaJanela(janela),
    titulo: ' ',
    frase: sobra ? semGritar(sobra.textContent ?? '') : undefined,
    fechar: { 'data-do': 'close' },
    conteudo: [{ cru: '<div data-miolo></div>' }],
  })
  // Quem vinha depois do cabeçalho muda de lugar inteiro: o que já estava ligado continua ligado.
  cabeca?.remove()
  if (!cabeca) titulo.remove()
  const dentro = Array.from(janela.childNodes)
  const molde = doc.createElement('template')
  molde.innerHTML = html
  janela.replaceChildren(molde.content)
  const miolo = pegar<HTMLElement>(janela, '.kz-janela__miolo')
  const vaga = pegar<HTMLElement>(janela, '[data-miolo]')
  const vago = pegar(janela, '.kz-janela__titulo h2')
  if (!miolo || !vaga || !vago) return classe
  titulo.classList.add('kz-secao')
  vago.replaceWith(titulo)
  if (figura && !janela.matches('.painelMapa, .listaMapa')) titulo.before(figura)
  // Aqui fora as regras do palco não chegam: o botão de ouvir ganha a peça dele.
  for (const botao of ouvir)
    botao.className = botao.textContent?.trim() ? 'kz-ouvir' : 'kz-ouvir kz-ouvir--redondo'
  titulo.after(...ouvir)
  vaga.removeAttribute('data-miolo')
  vaga.className = `${DO_JOGO} janela`
  vaga.append(...dentro)
  const pe = Array.from(vaga.querySelectorAll('.vFoot, .wordActions')).at(-1)
  if (pe) {
    pe.classList.add('kz-acoes')
    if (fechaAJanela(pe, vaga)) miolo.append(pe)
  } else {
    const fim = vaga.lastElementChild
    if (fim?.matches('button.primary')) {
      const novo = doc.createElement('div')
      novo.className = 'kz-acoes'
      novo.append(fim)
      miolo.append(novo)
    }
  }
  if (foco && foco !== janela && janela.contains(foco)) foco.focus({ preventScroll: true })
  return classe
}

/**
 * Os jogos escrevem as suas janelas inteiras de uma vez (Meu projeto, Por objetivo, Revisão, os
 * laboratórios) e mexem nelas depois. Aqui cada uma ganha o cabeçalho, o fechar, os campos e o pé do
 * design system antes de aparecer, sem trocar as peças que o jogo já ligou.
 */
export function arrumarJanela({
  janela,
  sinal,
  aoMontar,
}: {
  janela: HTMLElement
  sinal: AbortSignal
  aoMontar: () => void
}) {
  let classe = ''
  const arrumar = () => {
    if (!janela.firstElementChild) return
    if (!janela.querySelector(':scope > .kz-janela__miolo')) {
      classe = montar(janela)
      aoMontar()
    }
    vestir(janela)
    if (classe && !janela.classList.contains('kz-janela'))
      janela.classList.add(...classe.split(' '))
  }
  const mudancas = new MutationObserver(arrumar)
  mudancas.observe(janela, {
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
    subtree: true,
  })
  sinal.addEventListener('abort', () => mudancas.disconnect())
}
