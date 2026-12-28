// Os índices são os mesmos usados no progresso. A primeira cena é a que Helena cita.
function talk() {
  const caso = state.case ?? data.inicial,
    cena = data.cases[caso],
    inicial = caso === data.inicial
  const tema = [
    'A casa de ponta-cabeça',
    'Antes da reunião',
    'Na chamada com os amigos',
    'O vídeo da escola',
    'Na hora do lanche',
  ][caso]
  const figuras = ['casa', 'relogio', 'fala', 'filme', 'jogar']
  const ordem = [data.inicial, ...data.cases.map((_, i) => i).filter((i) => i !== data.inicial)]
  const falas = (key, opcoes) =>
    '<div class="falas">' +
    opcoes
      .map(([txt], i) =>
        b(
          key,
          i,
          '<span aria-hidden="true">' +
            (state[key] === i ? '✓' : String.fromCharCode(65 + i)) +
            '</span>' +
            txt,
          state[key] === i,
        ),
      )
      .join('') +
    '</div>'
  const opcoes = ordem
    .map((i) =>
      b('case', i, desenhos[figuras[i]] + '<span>' + data.cases[i][0] + '</span>', caso === i),
    )
    .join('')
  const cenario = inicial ? mini('jogar', 'coracao', 'jogar') : mini(figuras[caso])
  let h =
    '<fieldset><legend>' +
    data.label +
    '</legend><div class="situacoes">' +
    opcoes +
    '</div></fieldset>'
  h +=
    '<section class="encontro">' +
    cenario +
    '<div><h3>' +
    tema +
    '</h3>' +
    cena[1] +
    '</div></section>'
  h +=
    '<fieldset><legend><span>1</span>O que você diria?</legend>' +
    falas('pick', cena[2]) +
    '</fieldset>'
  const escolha = cena[2][state.pick]
  if (!escolha) return h
  const desfecho = escolha[3][state.next]
  h +=
    '<div class="fala retorno">' +
    desenhos.fala +
    '<div><strong>Uma resposta possível</strong>' +
    escolha[1] +
    '</div></div>'
  h +=
    '<fieldset><legend><span>2</span>' +
    escolha[2] +
    '</legend>' +
    falas('next', escolha[3]) +
    '</fieldset>'
  if (desfecho) {
    h +=
      '<div class="nota cena-casa desfecho"><strong>E depois?</strong>' +
      desfecho[1] +
      '<p class="pagina">Pra sua casa</p>'
    h +=
      '<p>Que detalhe do que seu filho contou vale lembrar? Anote na página 5 da apostila.</p></div>'
  }
  return h
}

// O quadro cresce após o toque. Trazer só a resposta nova à vista, mantendo o foco no botão.
area.addEventListener('click', (event) => {
  const k = event.target.closest('button')?.dataset.k
  if (!event.detail || !['pick', 'next'].includes(k)) return
  let frames = 0
  function mostrar() {
    const nova = area.querySelector(k === 'pick' ? '.retorno' : '.desfecho')
    if (!nova) return
    // A ponte de altura avisa o player no próximo quadro e ele redimensiona o iframe.
    if (innerHeight + 2 < main.offsetHeight && frames++ < 10) return requestAnimationFrame(mostrar)
    nova.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  requestAnimationFrame(mostrar)
})
