// O palco comum dos 15 mapas de Matemática: `gameDocument` (`tela.ts`) junta este arquivo no fim. A
// tela em volta (barra, fala, pé e janelas) mora no `tela.js`.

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

// Quando o jogo é mais alto que a caixa dele (tablet deitado, notebook com a barra do navegador), quem
// cede primeiro é o espaço vazio, depois o desenho, e só então a caixa rola. Se ainda sobrar alguma
// coisa embaixo, uma sombra com a seta avisa, e o toque nela desce. Cada conta parte do tamanho
// inteiro, então o resultado é sempre o mesmo e a tela não fica mudando de tamanho.
{
  // No celular quem rola é a tela inteira; no resto, só o palco.
  const larga = matchMedia('(min-width: 40rem)')
  const caixa = () => (larga.matches ? palco : jogo)
  const jogo = get('play')
  const quadro = get('board')
  const menorDesenho = 0.72
  const aviso = document.createElement('div')
  aviso.id = 'maisEmbaixo'
  aviso.hidden = true
  aviso.innerHTML = '<button type="button">Mais embaixo <span aria-hidden="true">↓</span></button>'
  aviso.firstElementChild.onclick = () =>
    caixa().scrollBy({
      top: caixa().clientHeight * 0.7,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  jogo.append(aviso)

  const passa = () => caixa().scrollHeight - caixa().clientHeight
  const avisar = () => {
    // No celular a rolagem é da tela toda. O atalho flutuante, que taparia
    // as próprias casas da resposta, só é necessário no palco com rolagem interna.
    const desceu = caixa().scrollTop
    const tem =
      !jogo.hidden && !palco.closest('.kz-telinha') && larga.matches && passa() - desceu > 12
    aviso.hidden = !tem
    if (!tem) return
    const { left, bottom, width } = caixa().getBoundingClientRect()
    aviso.style.left = `${left}px`
    aviso.style.width = `${width}px`
    // Em telas baixas o aviso não pode atravessar a barra de ações.
    const pe = jogo.querySelector('.kz-pe-do-jogo')
    const limite = pe ? Math.min(bottom, pe.getBoundingClientRect().top) : bottom
    aviso.style.top = `${limite}px`
  }
  const assentar = () => {
    moldura.caber(palco)
    const desenhos = [...quadro.querySelectorAll('svg')].filter((el) => !el.closest('button'))
    jogo.classList.remove('apertado')
    for (const el of desenhos) el.style.removeProperty('max-height')
    if (!jogo.hidden && larga.matches && passa() > 4) {
      jogo.classList.add('apertado')
      for (const el of desenhos) {
        const falta = passa()
        const alto = el.getBoundingClientRect().height
        if (falta <= 0 || alto < 120) continue
        const novo = Math.floor(Math.max(alto * menorDesenho, alto - falta))
        el.style.maxHeight = `${novo}px`
      }
    }
    avisar()
  }
  new MutationObserver(assentar).observe(quadro, { childList: true, subtree: true })
  new MutationObserver(assentar).observe(jogo, { attributes: true, attributeFilter: ['hidden'] })
  const medidas = new ResizeObserver(assentar)
  for (const el of [palco, jogo, get('inside')]) medidas.observe(el)
  larga.addEventListener('change', assentar)
  for (const el of [palco, jogo]) el.addEventListener('scroll', avisar, { passive: true })
  document.fonts.ready.then(assentar)
}

// O Desfazer mora no pé, igual em todos os jogos: o que só repete a palavra dentro do palco sai.
{
  const quadro = get('board')
  const tirarRepetido = () => {
    for (const botao of quadro.querySelectorAll('button'))
      if (botao.textContent.trim() === 'Desfazer') botao.hidden = true
  }
  new MutationObserver(tirarRepetido).observe(quadro, { childList: true, subtree: true })
}
