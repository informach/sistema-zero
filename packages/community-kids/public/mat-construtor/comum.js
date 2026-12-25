// O fim comum dos 15 mapas de Matemática: `gameDocument` (`tela.ts`) junta este arquivo depois do
// mapa.js, do desenhos.js e do jogos.js do nível. Só entra aqui o que vale igual para todos.

// O jogo pedido no endereço (`?jogo=NN`). Os Básicos já abrem sozinhos no `jogos.js`; aqui só entra
// quem ainda está no mapa depois da primeira mensagem.
window.addEventListener('message', ({ source, data }) => {
  const n = data?.jogo
  if (
    source === parent &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= games.length &&
    !get('trail').hidden
  )
    resumeGame(n - 1)
})

// A página de fora só mostra a saída da trilha com o mapa na tela: no jogo, a seta volta ao mapa.
new MutationObserver(() => port?.postMessage({ type: 'tela', jogo: !get('play').hidden })).observe(
  get('play'),
  { attributes: true, attributeFilter: ['hidden'] },
)

// A pergunta fica no `#normal` do começo ao fim. O que o Zappy responde mora no `#reply`, que diz de
// que tipo é (`data-resposta`: dica, certa ou quase) para a tela e para quem usa leitor de tela.
{
  const partes = [get('hint'), get('feedback')]
  const dito = () => partes.find((el) => !el.hidden && el.textContent.trim())
  let dica = null
  const mostrar = showHint
  showHint = (...args) => {
    dica = null
    mostrar(...args)
    dica = dito()?.textContent ?? null
  }
  const conferir = verify
  verify = (...args) => {
    dica = null
    return conferir(...args)
  }
  const olhar = new MutationObserver(() => {
    const el = dito()
    if (!el) delete get('reply').dataset.resposta
    else
      get('reply').dataset.resposta = el.classList.contains('good')
        ? 'certa'
        : el.id === 'hint' || el.textContent === dica
          ? 'dica'
          : 'quase'
  })
  for (const el of partes)
    olhar.observe(el, {
      attributes: true,
      attributeFilter: ['hidden', 'class'],
      childList: true,
      characterData: true,
      subtree: true,
    })
}

// Nenhuma palavra parte no meio dentro de um botão ("Depend-e"): quando a maior não cabe, a letra da
// fila inteira encolhe até caber. A troca de pergunta refaz os botões, então nada fica guardado.
{
  const menor = 13
  const partida = (botao) => {
    const alcance = document.createRange()
    const textos = document.createTreeWalker(botao, NodeFilter.SHOW_TEXT)
    while (textos.nextNode()) {
      const no = textos.currentNode
      for (const { 0: palavra, index } of no.data.matchAll(/\p{L}{3,}/gu)) {
        alcance.setStart(no, index)
        alcance.setEnd(no, index + palavra.length)
        const linhas = [...alcance.getClientRects()].map((r) => r.top)
        if (Math.max(...linhas) - Math.min(...linhas) > 4) return true
      }
    }
    return false
  }
  const caber = (area) => {
    const filas = new Map()
    for (const botao of area.querySelectorAll('button')) {
      botao.style.removeProperty('font-size')
      const fila = filas.get(botao.parentElement) ?? []
      filas.set(botao.parentElement, [...fila, botao])
    }
    for (const fila of filas.values()) {
      let letra = Math.min(...fila.map((b) => Number.parseFloat(getComputedStyle(b).fontSize)))
      while (letra > menor && fila.some(partida)) {
        letra -= 1
        for (const botao of fila) botao.style.fontSize = letra + 'px'
      }
    }
  }
  for (const area of [get('answer'), get('board')]) {
    const ajustar = () => caber(area)
    new MutationObserver(ajustar).observe(area, { childList: true, subtree: true })
    new ResizeObserver(ajustar).observe(area)
    document.fonts.ready.then(ajustar)
  }
}
