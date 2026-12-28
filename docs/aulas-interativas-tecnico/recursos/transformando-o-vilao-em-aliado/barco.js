function boat() {
  const wind = state.wind === undefined ? 2 : state.wind,
    path = state.path ?? ''
  let pos = 0,
    seq = [0],
    blown = false,
    conta = ''
  for (const d of path) {
    const inicio = pos
    pos += Number(d)
    blown = pos === wind
    seq.push(pos)
    const passou = wind > inicio && wind < pos
    conta =
      '<p class="calculo"><b>' +
      inicio +
      ' + ' +
      d +
      ' = ' +
      pos +
      '.</b> ' +
      (blown
        ? 'O barco parou no vento. Por isso volta ao zero.'
        : passou
          ? 'Passou pelo vento sem parar. Fica no ' + pos + '.'
          : pos === 4
            ? 'Chegou exatamente ao farol.'
            : 'O barco ficou no ' + pos + '.') +
      '</p>'
    if (blown) {
      pos = 0
      seq.push(0)
    }
  }
  const at = (i) => 36 + 72 * i
  let board =
    '<svg class="tab" viewBox="0 0 360 145" role="img" aria-label="Barco em ' +
    pos +
    '. ' +
    (wind ? 'Vento em ' + wind : 'Sem vento') +
    '. Farol em 4."><rect width="360" height="145" fill="#cdeaea"/><path d="M0 84Q18 76 36 84T72 84T108 84T144 84T180 84T216 84T252 84T288 84T324 84T360 84V145H0Z" fill="#207d84"/>'
  for (let i = 0; i < 5; i++)
    board +=
      '<g transform="translate(' +
      at(i) +
      ' 0)"><circle cy="110" r="18" fill="' +
      (pos === i ? '#ffd76a' : 'white') +
      '"/><text y="117" text-anchor="middle" font-size="21" font-weight="bold" fill="#143b51">' +
      i +
      '</text></g>'
  board +=
    '<path d="M8 75H54M15 75V90M47 75V90" stroke="#824324" stroke-width="6"/><path d="M311 70L317 26H334L342 70" stroke="#ad432b" stroke-width="5" fill="white"/><path d="M308 26L325 10L342 26Z" fill="#173c4c"/><path d="M319 30h13v16h-13Z" fill="' +
    (pos === 4 ? '#ffbf21' : '#273b64') +
    '"/>' +
    (pos === 4 ? '<path d="M312 30L265 14V58L312 43Z" fill="#ffe779" opacity=".9"/>' : '') +
    '<g class="vento" display="' +
    (wind ? 'inline' : 'none') +
    '" transform="translate(' +
    at(wind) +
    ' 25)" fill="none" stroke="#924220" stroke-width="4" stroke-linecap="round"><path d="M-20 0H10a7 7 0 1 0 -7 -7M-13 9H16a6 6 0 1 1 -6 6"/></g><g transform="translate(' +
    at(pos) +
    ' 77)"><path d="M-23 -12H23L13 6H-12Z" fill="#173c4c"/><path d="M-2 -48V-15H-20Z" fill="#fffaf1" stroke="#173c4c" stroke-width="2"/><path d="M2 -47V-15H21Z" fill="#ed683f"/></g></svg>'
  const old = state.old,
    other = state.other
  const first = (steps, rule) => (Number(steps[0]) === rule ? 0 : Number(steps[0]))
  const location = (i) => (i ? 'casa ' + i : 'cais')
  const weather = (rule) => (rule ? 'Vento no ' + rule : 'Sem vento')
  let compare = ''
  if (old) {
    const expected = first(old, wind)
    const tag = (title, sequence, rule) =>
      '<div><small>' +
      title +
      '</small><b>' +
      weather(rule) +
      '</b><br>Andar ' +
      sequence[0] +
      ' → ' +
      location(first(sequence, rule)) +
      '</div>'
    if (path) {
      const different = old[0] !== path[0]
      const reason = different
        ? wind === other
          ? 'Você mudou o passo e manteve o vento.'
          : 'O vento e o passo mudaram. Para descobrir o efeito do vento, repita o primeiro passo da outra travessia.'
        : wind === other
          ? 'O passo e o vento são os mesmos. Para comparar, escolha outra posição para o vento.'
          : expected === first(old, other)
            ? 'A mesma jogada deu o mesmo resultado nas duas pistas. Em qual casa o barco precisaria parar para sentir a mudança?'
            : 'O mesmo passo deu outro resultado. Só o vento mudou. Mostre em qual das duas pistas o barco terminou a jogada no vento.'
      compare =
        '<h3>Compare a primeira jogada</h3><div class="dupla">' +
        tag('ANTES', old, other) +
        tag('AGORA', path, wind) +
        '</div>' +
        note(
          'O que mudou?',
          (state.guess !== undefined && !different
            ? state.guess === Number(expected > 0)
              ? 'Sua previsão se confirmou. '
              : 'Você previu outro final. Confira onde o vento estava. '
            : '') + reason,
          'fala',
        ) +
        (different
          ? '<div class="missao"><strong>Vamos conferir?</strong>Volte ao cais e repita o passo de antes com o vento de agora. A primeira tentativa fica guardada.<br>' +
            b('repeat', 0, 'Repetir “Andar ' + old[0] + '”') +
            '</div>'
          : '')
    } else {
      compare =
        '<fieldset><legend>Se repetir “Andar ' +
        old[0] +
        '”, onde vai ficar?</legend>' +
        options('guess', ['No cais', 'Na casa ' + old[0]]) +
        '</fieldset><p>Antes, ' +
        weather(other).toLowerCase() +
        '. O barco ficou ' +
        (first(old, other) ? 'na casa ' + first(old, other) : 'no cais') +
        '. ' +
        (state.guess === undefined
          ? 'Faça uma previsão se quiser.'
          : 'Agora repita “Andar ' + old[0] + '” para conferir.') +
        '</p>'
    }
  }
  return (
    '<p>Chegue do cais (0) ao farol (4) sem ultrapassar. Se <b>parar</b> no vento, volte ao cais. Pode passar por cima dele. Em dupla, um escolhe o vento e o outro tenta chegar. Depois troquem.</p><fieldset><legend>Onde sopra o vento?</legend>' +
    options('wind', ['Sem vento', '1', '2', '3']) +
    '</fieldset>' +
    board +
    '<div class="op">' +
    b('sail', 1, 'Andar 1', undefined, pos === 4 || path.length >= 12, 'acao') +
    b('sail', 2, 'Andar 2', undefined, pos >= 3 || path.length >= 12, 'acao') +
    '</div>' +
    note(
      pos === 4
        ? 'Chegou ao farol em ' +
            path.length +
            (path.length === 1 ? ' jogada!' : ' jogadas!') +
            ' A luz acendeu.'
        : blown
          ? 'Pousou no vento e voltou ao cais.'
          : pos === 3
            ? 'Casa 3. Só cabe um passo.'
            : path.length === 12
              ? 'Vamos testar outro caminho?'
              : 'Barco em ' + pos + ' · ' + (wind ? 'vento em ' + wind : 'sem vento'),
      conta +
        '<b>Percurso</b> ' +
        seq.join(' → ') +
        (path.length >= 12 && pos !== 4
          ? '<p>Limite de 12 jogadas. Tente outra travessia.</p>'
          : ''),
    ) +
    '<div class="op">' +
    b('again', 0, 'Outra travessia', undefined, !path) +
    '</div>' +
    (!old && path
      ? '<div class="missao"><strong>O que o vento muda?</strong>Escolha outra posição para o vento. O barco volta ao cais e você pode comparar a primeira jogada das duas travessias.</div>'
      : '') +
    compare +
    '<details><summary>Como explicar a regra?</summary><p>Peça a alguém que jogue usando só a sua explicação. Se o barco sair do 1 e andar 2, ele vai parar no 3. Com vento no 2, ele volta?</p><p>“Passar” e “parar” mudam a resposta. Aqui só volta quem <b>para</b> no vento. Para ganhar, o barco precisa parar no 4 sem passar dele. Do 3, só cabe um passo. Convide a criança a escrever do jeito dela e teste outra vez.</p></details>'
  )
}
