function iconeSeta(i) {
  return (
    '<svg viewBox="0 0 36 36" aria-hidden="true"><path transform="rotate(' +
    [0, 180, -90, 90][i] +
    ' 18 18)" d="M6 18H30M20 8L30 18L20 28" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  )
}

function iconeRota(i) {
  const formas = [
    '<path d="M4 39Q17 39 21 25C26 4 53 4 58 25Q62 39 75 39" stroke="#2954ab" stroke-width="11" fill="none"/><path d="M4 39Q17 39 21 25C26 4 53 4 58 25Q62 39 75 39" stroke="white" stroke-width="2" stroke-dasharray="6 5" fill="none"/>',
    '<path d="M10 14H71" stroke="#183258" stroke-width="16"/><path d="M10 14H71" stroke="#fff" stroke-width="11"/><path d="M10 14H71" stroke="#d74436" stroke-width="11" stroke-dasharray="8 6"/><rect x="8" y="8" width="12" height="37" rx="4" fill="#ffca44" stroke="#183258" stroke-width="3"/>',
    '<path d="M36 19H72V34H64V29H56V36H46V29H36A16 16 0 1 1 36 19Z" stroke="#162f56" stroke-width="3" fill="#ffca44"/><circle cx="21" cy="24" r="5" fill="#162f56"/>',
  ]
  return (
    '<span class="cena"><svg viewBox="0 0 80 50" aria-hidden="true">' + formas[i] + '</svg></span>'
  )
}

// Anima só o teste recém-pedido. Reabrir a atividade mostra o resultado salvo.
function animarPercurso(k) {
  if (
    !['correr', 'step', 'go'].includes(k) ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    return
  const pista = k === 'correr'
  const via = area.querySelector(pista ? '.caminho' : '.passos')
  const alvo = area.querySelector(pista ? '.carro' : '.robo')
  if (!via || !alvo || (area.querySelector('.reparo') && k === 'step')) return
  const comprimento = via.getTotalLength()
  if (!comprimento) return
  const original = alvo.getAttribute('transform')
  const de = pista ? 29 : k === 'step' ? Math.max(0, comprimento - 95) : 0
  const ate = pista && state.chegada !== 1 ? comprimento - 27 : comprimento
  const duracao = pista ? (state.chegada === 1 ? 800 : 1500) : (ate - de) * 3.3
  const chave = area.querySelector('.chave'),
    haste = area.querySelector('.haste')
  const inicio = performance.now()
  function quadro(agora) {
    if (!alvo.isConnected) return
    const t = Math.min(1, Math.max(0, (agora - inicio) / duracao))
    const passo = de + (ate - de) * t,
      ponto = via.getPointAtLength(passo)
    const proximo = via.getPointAtLength(passo + 1)
    const angulo = pista
      ? (Math.atan2(proximo.y - ponto.y, proximo.x - ponto.x) * 180) / Math.PI
      : 0
    if (pista && state.chegada === 2) {
      chave.style.opacity = ponto.x > 121 ? '0' : '1'
      haste.setAttribute(
        'transform',
        'rotate(' + Math.max(0, Math.min(90, (227 - ponto.x) * 1.8)) + ')',
      )
    }
    if (t === 1) {
      alvo.setAttribute('transform', original)
      return
    }
    const perto = !pista && ponto.x > 220 && ponto.y > 90
    alvo.setAttribute(
      'transform',
      'translate(' +
        (perto ? 219 : ponto.x) +
        ' ' +
        ponto.y +
        ') rotate(' +
        angulo +
        ') scale(' +
        (perto ? 0.69 : 1) +
        ')',
    )
    requestAnimationFrame(quadro)
  }
  quadro(inicio)
}

function oficina4() {
  const pista = state.painel4 === 1
  return (
    '<div class="modos" role="group" aria-label="Escolha o que experimentar">' +
    b('painel4', 0, 'Robô da cozinha', !pista) +
    b('painel4', 1, 'Pista do Dedé', pista) +
    '</div>' +
    (pista ? corrida() : robot())
  )
}

function corrida() {
  const distancia = state.distancia ?? 0,
    feitos = state.voltas ?? 0,
    rota = state.rota
  const { curva, tunel } = tempoDaVolta(distancia)
  const fase = state.chegada === undefined ? 10 : [11, 13, 12][state.chegada]
  const mediuCurva = !!(feitos & 1),
    mediuTunel = !!(feitos & 4)
  const tempos =
    '<span>Curva<b>' +
    (mediuCurva ? curva + ' s' : 'a testar') +
    '</b></span><span>Túnel com chave<b>' +
    (mediuTunel ? tunel + ' s' : 'a testar') +
    '</b></span>'
  let resultado = ''
  if (fase === 13)
    resultado = note(
      'A cancela ficou fechada.',
      'Sem a chave, o carro não completa o caminho pelo túnel. Como dá pra passar?',
    )
  else if (mediuCurva && mediuTunel) {
    const venceu =
      curva === tunel
        ? 'Empate em oito segundos!'
        : curva < tunel
          ? 'A curva ganhou por um segundo.'
          : 'O túnel ganhou por um segundo.'
    resultado = note(
      venceu,
      distancia === 1
        ? 'O tempo que você ganhou cortando a curva foi o mesmo que gastou pra buscar a chave. Se a chave ficar mais longe, qual caminho você escolheria?'
        : 'A curva leva sempre oito segundos. O que muda é o tempo pra buscar a chave. Experimente pôr a chave no meio. Qual é o seu palpite?',
    )
  } else if (fase !== 10)
    resultado = note(
      mediuCurva ? 'Oito segundos pela curva.' : 'Pelo túnel, ' + tunel + ' segundos.',
      mediuCurva ? 'Agora busque a chave e compare.' : 'Agora faça a curva pra comparar.',
    )
  return (
    '<p class="abertura">Vale a pena buscar a chave? O carro e a velocidade são os mesmos. Escolha um caminho e compare com o outro.</p><div class="bancada4 corrida"><div>' +
    '<fieldset><legend>Onde fica a chave?</legend><div class="op distancia">' +
    ['Perto', 'No meio', 'Longe'].map((s, i) => b('distancia', i, s, distancia === i)).join('') +
    '</div></fieldset>' +
    '<div class="circuito4">' +
    circuito(fase, distancia) +
    '</div>' +
    '<p class="fita tempos" aria-live="polite">' +
    tempos +
    '</p></div><div>' +
    '<fieldset><legend>Por onde você vai?</legend><div class="escolhas">' +
    ['Pela curva', 'Túnel sem chave', 'Buscar a chave e ir pelo túnel']
      .map((s, i) => b('rota', i, iconeRota(i) + s, rota === i))
      .join('') +
    '</div></fieldset>' +
    '<div class="op">' +
    b('correr', 0, 'Testar caminho', undefined, rota === undefined, 'acao') +
    '</div>' +
    resultado +
    '</div></div>' +
    '<details><summary>Como participar em casa?</summary><p>Deixe seu filho decidir onde pôr a chave. Conte por onde você iria e escute o palpite dele. Testem os dois caminhos. Se quiserem outra rodada, mudem só a chave.</p></details>'
  )
}

function atualizarCorrida(k, i) {
  if (k === 'correr') {
    state.voltas = (state.voltas ?? 0) | (1 << state.rota)
    state.chegada = state.rota
  } else {
    if (k === 'distancia' && i !== (state.distancia ?? 0)) {
      // A referência da curva continua válida. Só o percurso da chave mudou.
      state.voltas = (state.voltas ?? 0) & 1
      delete state.rota
      delete state.chegada
    }
    if (k === 'rota') delete state.chegada
    state[k] = i
  }
}
