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

// Quando o jogo é mais alto que a caixa dele (tablet deitado, notebook com a barra do navegador), quem
// cede primeiro é o espaço vazio, depois o desenho, e só então a caixa rola. Se ainda sobrar alguma
// coisa embaixo, uma sombra com a seta avisa, e o toque nela desce. Cada conta parte do tamanho
// inteiro, então o resultado é sempre o mesmo e a tela não fica mudando de tamanho.
{
  const caixa = document.querySelector('article')
  const jogo = get('play')
  const quadro = get('board')
  const menorDesenho = 0.72
  const larga = matchMedia('(min-width: 741px)')
  const aviso = document.createElement('div')
  aviso.id = 'maisEmbaixo'
  aviso.hidden = true
  aviso.innerHTML = '<button type="button">Mais embaixo <span aria-hidden="true">↓</span></button>'
  aviso.firstElementChild.onclick = () =>
    caixa.scrollBy({
      top: caixa.clientHeight * 0.7,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  jogo.append(aviso)

  const passa = () => caixa.scrollHeight - caixa.clientHeight
  const avisar = () => {
    const tem = !jogo.hidden && passa() - caixa.scrollTop > 12
    aviso.hidden = !tem
    if (!tem) return
    const { left, bottom, width } = caixa.getBoundingClientRect()
    aviso.style.left = `${left}px`
    aviso.style.width = `${width}px`
    aviso.style.top = `${bottom}px`
  }
  const assentar = () => {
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
  for (const el of [caixa, get('inside')]) medidas.observe(el)
  caixa.addEventListener('scroll', avisar, { passive: true })
  document.fonts.ready.then(assentar)
}

// “Ver exemplo”: um caso parecido, com outro número, resolvido em três passos. O desenho é o do próprio
// jogo: só enquanto desenha, ele recebe o caso do exemplo; depois volta tudo o que era da criança. Por
// isso o exemplo não muda a resposta nem a montagem dela. Cada nível guarda os seus no `exemplos.js`;
// sem o arquivo, o botão não aparece.
if (typeof exemplos !== 'undefined') {
  const botao = get('exampleButton')
  const construtor = typeof draw !== 'function'
  const falas = ['normal', 'hint', 'feedback']
  let aberto = null

  // Os botões do jogo (Dica, Recomeçar, diário, rodadas) somem enquanto o exemplo está na tela.
  const parar = (sim) => {
    for (const el of document.querySelectorAll('#progress, .top button, .bottom button')) {
      if (['back', 'audio', 'check', botao.id].includes(el.id)) continue
      el.inert = sim
      el.style.visibility = sim ? 'hidden' : ''
    }
  }

  // Do Inventor ao Realizador, o desenho é o texto que `tool` (ou `desk`) devolve.
  const doMapa = (caso, passo) => {
    const real = [D, S, win, review, ready, detail, options, ans]
    const instrumento =
      typeof desk === 'function' ? desk : typeof revisedTool === 'function' ? revisedTool : tool
    D = { ...data[caso.como], ...caso.dados, q: caso.q }
    try {
      S = structuredClone(typeof initialBoard === 'function' ? initialBoard() : D.lab || {})
      Object.assign(S, structuredClone(passo.tela ?? {}))
      win = !!passo.fim
      review = false
      ans = ''
      return passo.desenho ? passo.desenho() : instrumento()
    } finally {
      ;[D, S, win, review, ready, detail, options, ans] = real
    }
  }
  // No Construtor, `render` escreve direto no quadro: a linha do caso muda só enquanto ele desenha.
  const doConstrutor = (caso, passo) => {
    const real = [i, s, picked, choice, won, trial]
    const linha = data[caso.como]
    i = caso.como
    data[i] = [caso.q, ...linha.slice(1)]
    try {
      s = { ...structuredClone(initial()), ...structuredClone(passo.tela ?? {}) }
      picked = choice = null
      won = false
      // Fora do cartão de desafio, que esconde o brinquedo.
      trial = true
      get('board').className = 'board'
      if (passo.desenho) return passo.desenho()
      render()
      return get('board').innerHTML
    } finally {
      data[i] = linha
      ;[i, s, picked, choice, won, trial] = real
    }
  }

  function mostrar(n) {
    const caso = exemplos[game]
    const passo = caso.passos[n]
    aberto.passo = n
    get('board').innerHTML = (construtor ? doConstrutor : doMapa)(caso, passo)
    get('board').inert = true
    for (const id of falas) get(id).hidden = id !== 'normal'
    get('normal').textContent = `Exemplo: ${caso.q}`
    get('question').innerHTML =
      `<span class="roundLabel">Exemplo</span>${construtor ? ' · ' : ''}<span class="caseLabel">Passo ${n + 1} de 3</span>`
    // A conta não parte no fim da linha.
    get('instruction').textContent = passo.fala.replace(/ ([×÷+−=]) /g, '\u00a0$1\u00a0')
    get('answer').innerHTML = ''
    get('tray').innerHTML = n
      ? '<button type="button" class="purple">← Passo anterior</button>'
      : ''
    if (n)
      get('tray').firstElementChild.onclick = () => {
        mostrar(n - 1)
        get('check').focus({ preventScroll: true })
      }
    get('check').textContent = n < 2 ? 'Próximo passo →' : 'Minha vez →'
  }
  // `foco`: quem pediu a volta estava no exemplo; o foco volta ao botão que o abriu.
  function fechar(foco = true) {
    const { rolagem, conferir, revisao, ditos } = aberto
    aberto = null
    parar(false)
    get('play').style.gridTemplateColumns = ''
    get('instruction').removeAttribute('aria-live')
    get('play').classList.toggle('reviewMode', revisao)
    get('check').className = conferir
    rotulo('Ver exemplo')
    if (!construtor) draw()
    else {
      render()
      if (won) finish(book.cases[i].detail)
    }
    for (const { id, html, escondido, classe } of ditos) {
      get(id).innerHTML = html
      get(id).hidden = escondido
      get(id).className = classe
    }
    document.querySelector('article').scrollTop = rolagem
    if (narracao) send({ type: 'stopNarration' })
    if (foco) botao.focus({ preventScroll: true })
  }
  const rotulo = (texto) => {
    botao.lastElementChild.textContent = texto
    botao.title = texto
    botao.setAttribute('aria-label', texto)
  }
  function abrir() {
    if (get('play').inert) return
    const article = document.querySelector('article')
    // Ver o exemplo conta como ajuda, igual à dica.
    if (construtor) {
      if (!won) helped = true
      remember()
    } else {
      if (!win) S.helped = true
      save()
    }
    aberto = {
      rolagem: article.scrollTop,
      conferir: get('check').className,
      revisao: get('play').classList.contains('reviewMode'),
      ditos: falas.map((id) => {
        const { innerHTML: html, hidden: escondido, className: classe } = get(id)
        return { id, html, escondido, classe }
      }),
    }
    parar(true)
    // A tela tem a mesma largura nos três passos, com texto curto ou comprido.
    get('play').style.gridTemplateColumns = 'minmax(0, 1fr)'
    get('instruction').setAttribute('aria-live', 'polite')
    get('play').classList.remove('reviewMode')
    get('check').className = 'primary advancing'
    if (narracao) send({ type: 'stopNarration' })
    rotulo('Voltar ao jogo')
    mostrar(0)
    article.scrollTop = 0
    get('check').focus({ preventScroll: true })
  }
  botao.onclick = () => (aberto ? fechar() : abrir())
  botao.hidden = false

  // Enquanto o exemplo está aberto, os botões da tela falam dele.
  const doJogo = { verify, speak, repeatQ, menu, enter }
  verify = (...args) => {
    if (!aberto) return doJogo.verify(...args)
    if (aberto.passo < 2) mostrar(aberto.passo + 1)
    else fechar()
  }
  speak = (...args) => {
    if (!aberto) return doJogo.speak(...args)
    if (!narracao) return
    const texto = `Exemplo: ${exemplos[game].q} ${exemplos[game].passos[aberto.passo].fala}`
    send({ type: 'narrate', text: typeof spoken === 'function' ? spoken(texto) : texto })
  }
  repeatQ = (...args) => {
    if (!aberto) doJogo.repeatQ(...args)
  }
  menu = (...args) => {
    if (aberto) fechar(false)
    return doJogo.menu(...args)
  }
  enter = (...args) => {
    if (aberto) fechar(false)
    return doJogo.enter(...args)
  }
}
