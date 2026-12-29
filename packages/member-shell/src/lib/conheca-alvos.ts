/**
 * CONHEÇA A AULA (11/12/2026): onde está cada controle REAL da aula e como saber que a criança o
 * usou. A experiência guiada nunca desenha cópias: ela acha o botão de verdade pelo nome
 * acessível ou pela classe que o player já usa, e observa o efeito (tela cheia, `aria-expanded`,
 * a divisória mudando de valor).
 *
 * ⚠️ Os textos e classes abaixo ESPELHAM os componentes do player. Ao renomear um deles, troque
 * aqui também (o teste `conheca-alvos.test.ts` monta o DOM com os mesmos nomes):
 * - vimeo-player.tsx: "Tela cheia" / "Sair da tela cheia" (aria-label);
 * - scene-workspace.tsx: "Ampliar experiência" / "Voltar à aula", `.sz-scene-workspace--expanded`,
 *   o contador "N de M descobertas";
 * - project-play-activity.tsx: "Ampliar jogo", `.sz-project-play-workspace`;
 * - lesson-video-float.tsx: `.sz-lesson-video-float-size` ("Aumentar o vídeo");
 * - studio/pinta/molda block: "Expandir" e o "Reduzir" marcado com `data-sz-expanded-exit="editor"`;
 * - lesson-sections.tsx: a divisória "Mudar o tamanho dos dois lados" e o `.sz-lesson-nav-help`,
 *   `.sz-lesson-nav-next` e o "Concluir aula" (`.sz-lesson-nav-immersive button.sz-btn-gradient`).
 */
import type { ConhecaAlvo } from '@sistemazero/core/learning'

export const EXPANDED_ACTIVITY = '.sz-activity-workspace--expanded'
const SCENE_EXPANDED = '.sz-scene-workspace--expanded'
const GAME_EXPANDED = `.sz-project-play-workspace${EXPANDED_ACTIVITY}`
const SPLIT_HANDLE = '[role="separator"][aria-label="Mudar o tamanho dos dois lados"]'
/** O "Reduzir" do editor expandido (Estúdio, Pinta, Molda): marcado pelo próprio bloco. */
const EDITOR_REDUZIR = '[data-sz-expanded-exit="editor"]'
/** O botão de tela cheia do NOSSO player de vídeo (o livro e o jogo usam o mesmo nome). */
const VIDEO_PLAYER = '.sz-lesson-block .group\\/player'

/** O elemento aparece na tela (tem caixa e não está escondido)? */
export function visivel(el: Element | null | undefined): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false
  if (el.closest('[hidden], [aria-hidden="true"], [inert]')) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0
}

/** Texto EXATO: "contém" acharia "Reduzir a transmissão" da aula ao vivo no lugar do editor. */
function botaoComTexto(raiz: ParentNode, texto: string): HTMLElement | null {
  for (const el of raiz.querySelectorAll<HTMLElement>('button'))
    if (el.textContent?.replace(/\s+/g, ' ').trim() === texto && visivel(el)) return el
  return null
}

function primeiroVisivel(raiz: ParentNode, seletor: string): HTMLElement | null {
  for (const el of raiz.querySelectorAll(seletor)) if (visivel(el)) return el
  return null
}

/** O lugar onde a experiência pode desenhar e continuar clicável agora. */
export function hospedeDoTour(doc: Document = document): HTMLElement {
  // Em tela cheia só o elemento em tela cheia aparece; a atividade ampliada deixa o resto inerte.
  const cheia = doc.fullscreenElement
  if (cheia instanceof HTMLElement) return cheia
  const ampliada = doc.querySelector<HTMLElement>(`${EXPANDED_ACTIVITY}[aria-modal="true"]`)
  return ampliada ?? doc.body
}

/** O controle real que o passo aponta. `null`: a parte não tem esse controle agora. */
export function encontrarAlvo(alvo: ConhecaAlvo | 'proxima', doc: Document = document) {
  switch (alvo) {
    case 'video-tela-cheia':
      // Só o nosso player tem o botão que dá para observar. Vídeo do YouTube ou nativo: o passo
      // é pulado (o botão deles mora dentro do iframe).
      return primeiroVisivel(doc, `${VIDEO_PLAYER} button[aria-label="Tela cheia"]`)
    case 'video-sair-tela-cheia':
      return primeiroVisivel(doc, `${VIDEO_PLAYER} button[aria-label="Sair da tela cheia"]`)
    case 'experiencia-ampliar':
      return botaoComTexto(doc, 'Ampliar experiência')
    case 'experiencia-descobrir':
      return null
    case 'experiencia-voltar': {
      const aberta = doc.querySelector(SCENE_EXPANDED)
      return aberta ? botaoComTexto(aberta, 'Voltar à aula') : null
    }
    case 'jogo-ampliar':
      return botaoComTexto(doc, 'Ampliar jogo')
    case 'jogo-video-maior':
      return primeiroVisivel(doc, '.sz-lesson-video-float-size[aria-label="Aumentar o vídeo"]')
    case 'jogo-voltar': {
      const aberto = doc.querySelector(GAME_EXPANDED)
      return aberto ? botaoComTexto(aberto, 'Voltar à aula') : null
    }
    case 'editor-expandir': {
      for (const bloco of doc.querySelectorAll('.sz-lesson-block')) {
        const botao = botaoComTexto(bloco, 'Expandir')
        if (botao) return botao
      }
      return null
    }
    case 'editor-mexer':
      return null
    case 'editor-reduzir':
      return primeiroVisivel(doc, EDITOR_REDUZIR)
    case 'divisoria': {
      const alca = primeiroVisivel(doc, SPLIT_HANDLE)
      return alca && alca.getAttribute('aria-disabled') !== 'true' ? alca : null
    }
    case 'ajuda':
      return primeiroVisivel(doc, '.sz-lesson-nav-help')
    case 'proxima':
      // Na última parte quem segue é o "Concluir aula"; um botão desligado não leva a lugar nenhum.
      return (
        primeiroVisivel(doc, '.sz-lesson-nav-immersive button.sz-btn-gradient:not(:disabled)') ??
        primeiroVisivel(doc, '.sz-lesson-nav-next:not(:disabled)')
      )
  }
}

/**
 * O passo pode acontecer sem um botão para apontar? (Descobrir na cena e mexer no projeto são
 * gestos livres: o cartão fala, sem destaque.) Os demais são pulados quando o controle não existe.
 */
export function passoSemAlvo(alvo: ConhecaAlvo): boolean {
  return alvo === 'experiencia-descobrir' || alvo === 'editor-mexer'
}

/** O passo pode começar agora? (Ex.: "Reduzir" só faz sentido com a ferramenta expandida.) */
export function passoPossivel(alvo: ConhecaAlvo, doc: Document = document): boolean {
  if (alvo === 'experiencia-descobrir') return doc.querySelector(SCENE_EXPANDED) !== null
  if (alvo === 'editor-mexer') return doc.querySelector(EDITOR_REDUZIR) !== null
  if (alvo === 'video-sair-tela-cheia')
    return doc.fullscreenElement !== null || encontrarAlvo(alvo, doc) !== null
  return encontrarAlvo(alvo, doc) !== null
}

function descobertas(doc: Document): number | null {
  const contador = doc.querySelector(`${SCENE_EXPANDED} [aria-label$="descobertas"]`)
  const numero = Number.parseInt(contador?.getAttribute('aria-label') ?? '', 10)
  return Number.isFinite(numero) ? numero : null
}

/**
 * Observa o gesto do passo e chama `feito` UMA vez. Devolve a função que para de observar.
 * Tudo é lido do DOM (e do evento de tela cheia): nada aqui muda o player.
 */
export function observarPasso(
  alvo: ConhecaAlvo,
  feito: () => void,
  doc: Document = document,
): () => void {
  let acabou = false
  const concluir = () => {
    if (acabou) return
    acabou = true
    parar()
    feito()
  }
  const inicio = {
    descobertas: descobertas(doc) ?? 0,
    divisoria: encontrarAlvo('divisoria', doc)?.getAttribute('aria-valuenow') ?? null,
  }
  const conferir = () => {
    switch (alvo) {
      case 'video-tela-cheia':
        if (doc.fullscreenElement) concluir()
        return
      case 'video-sair-tela-cheia':
        if (!doc.fullscreenElement) concluir()
        return
      case 'experiencia-ampliar':
        if (doc.querySelector(SCENE_EXPANDED)) concluir()
        return
      case 'experiencia-descobrir':
        if ((descobertas(doc) ?? 0) > inicio.descobertas || !doc.querySelector(SCENE_EXPANDED))
          concluir()
        return
      case 'experiencia-voltar':
        if (!doc.querySelector(SCENE_EXPANDED)) concluir()
        return
      case 'jogo-ampliar':
        if (doc.querySelector(GAME_EXPANDED)) concluir()
        return
      case 'jogo-voltar':
        if (!doc.querySelector(GAME_EXPANDED)) concluir()
        return
      case 'editor-expandir':
        if (doc.querySelector(EDITOR_REDUZIR)) concluir()
        return
      case 'editor-reduzir':
        if (!doc.querySelector(EDITOR_REDUZIR)) concluir()
        return
      case 'divisoria': {
        const agora = encontrarAlvo('divisoria', doc)?.getAttribute('aria-valuenow') ?? null
        if (agora !== null && inicio.divisoria !== null && agora !== inicio.divisoria) concluir()
        return
      }
      case 'ajuda':
        if (encontrarAlvo('ajuda', doc)?.getAttribute('aria-expanded') === 'true') concluir()
        return
      default:
        return
    }
  }
  // Toques que não mudam o DOM de um jeito observável: o "+" do vídeo e mexer no projeto.
  const aoTocar = (event: Event) => {
    const el = event.target instanceof Element ? event.target : null
    if (!el) return
    if (alvo === 'jogo-video-maior' && el.closest('.sz-lesson-video-float-size')) concluir()
    if (alvo === 'editor-mexer') {
      const reduzir = doc.querySelector(EDITOR_REDUZIR)
      const raiz = reduzir?.closest('.fixed') ?? null
      if (raiz?.contains(el) && !reduzir?.contains(el) && !el.closest('[data-sz-conheca]'))
        concluir()
    }
  }
  // O editor (Blockly) muda classes o tempo todo: confere no máximo uma vez por quadro.
  let agendado = false
  const observer = new MutationObserver(() => {
    if (agendado) return
    agendado = true
    requestAnimationFrame(() => {
      agendado = false
      if (!acabou) conferir()
    })
  })
  observer.observe(doc.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['aria-expanded', 'aria-valuenow', 'aria-label', 'class'],
  })
  doc.addEventListener('fullscreenchange', conferir)
  doc.addEventListener('click', aoTocar, true)
  doc.addEventListener('pointerup', aoTocar, true)
  function parar() {
    observer.disconnect()
    doc.removeEventListener('fullscreenchange', conferir)
    doc.removeEventListener('click', aoTocar, true)
    doc.removeEventListener('pointerup', aoTocar, true)
  }
  conferir()
  return () => {
    acabou = true
    parar()
  }
}
