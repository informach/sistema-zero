function testeCurva() {
  // Os valores 0 e 1 mantêm o significado das escolhas gravadas na edição anterior.
  const tentativa = s.frear ?? 2
  const [x, y, angulo, ponto, titulo, comentario] = [
    [211, 111, 0, 128, 'Depois da placa', 'Dedé saiu logo no começo da curva.'],
    [286, 49, 0, 24, 'Bem antes da placa', 'Agora foi sua vez. Deu tempo de completar a curva.'],
    [221, 85, -24, 74, 'Pouco antes da placa', 'Dedé ainda saiu da pista, mas chegou mais longe.'],
  ][tentativa]
  const pista =
    '<div class="tabuleiro"><svg viewBox="0 0 360 150" role="img" aria-label="' +
    titulo +
    '. ' +
    comentario +
    '"><rect width="360" height="150" rx="12" fill="#abe5ce"/><path d="M0 107H121Q171 107 172 79Q173 49 223 49H360" fill="none" stroke="#324660" stroke-width="43"/><path d="M0 107H121Q171 107 172 79Q173 49 223 49H360" fill="none" stroke="white" stroke-width="3" stroke-dasharray="10 7"/><path stroke="#1e3553" stroke-width="5" d="M95 35V82"/><rect x="73" y="27" width="43" height="27" rx="6" fill="#2054b0"/><path d="M82 41h23m-8 -8l8 8 -8 8" stroke="white" stroke-width="3" fill="none"/><circle cx="' +
    ponto +
    '" cy="107" r="9" fill="#ffcf45" stroke="#142746" stroke-width="3"/><g transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    angulo +
    ')" stroke="#122846" stroke-width="3"><rect x="-11" y="-15" width="22" height="30" fill="#172d59" rx="4"/><rect x="-22" y="-11" width="44" height="22" fill="#ffcf45" rx="6"/><rect x="-6" y="-8" width="13" height="16" fill="white" rx="4"/></g></svg></div>'
  return (
    pista +
    ajuda('A bolinha marca onde o botão foi solto.') +
    '<fieldset><legend>Onde soltar o acelerador?</legend><div class="opcoes">' +
    [0, 2, 1]
      .map((i) =>
        btn(
          'frear',
          i,
          ['1. Depois da placa', 'Sua vez. Bem antes', '2. Pouco antes da placa'][i],
          i === tentativa,
        ),
      )
      .join('') +
    '</div></fieldset>' +
    ajuda(comentario)
  )
}
// Durante a leitura do convidado o desenho não traz o destino, a resposta nem os comandos do autor.
let recebendo = false,
  leituraPortao = null
function portoes() {
  const x = [102, 187, 270][s.seta ?? 1]
  return (
    '<div class="tabuleiro"><svg viewBox="0 0 370 193" role="img" aria-label="Portão laranja à esquerda e azul à direita junto à árvore. Seta ' +
    ['na esquerda', 'no meio', 'na direita'][s.seta ?? 1] +
    '."><rect width="370" height="193" fill="#cef0ff" rx="17"/><path d="M0 111H370V193H0Z" fill="#a0e3c8"/><g stroke="#1c335b" stroke-width="4"><rect x="48" y="78" width="273" height="95" rx="7" fill="#ffe6bf"/><rect x="64" y="90" width="77" height="82" rx="4" fill="#ff9a3d"/><rect x="230" y="90" width="78" height="82" rx="4" fill="#478afa"/><path d="M337 171V73" stroke-width="10"/><circle cx="337" cy="70" r="28" fill="#21b581"/><path transform="translate(' +
    x +
    ' 12)" d="M-9 0H9V31H23L0 57L-23 31H-9Z" fill="#ffcc3f"/></g></svg></div>'
  )
}
function testarMapa() {
  if (recebendo)
    return (
      '<section class="transferir"><h3 id="visitante" tabindex="-1">Você recebeu um mapa</h3>' +
      portoes() +
      escolha('entrar', 'Por onde você entraria?', [
        'Portão laranja',
        'Portão azul',
        'Fiquei em dúvida',
      ]) +
      ajuda('Escolha o que você entendeu e devolva a tela a quem fez o mapa.') +
      acao('cancelar', 'Devolver sem responder') +
      '</section>'
    )
  const h =
    portoes() +
    op('seta', 'Onde vai a seta?', ['À esquerda', 'No meio', 'À direita']) +
    '<div class="botoes">' +
    btn('convidar', 0, 'Passar a vez a alguém') +
    btn('ver', 0, 'Testar sem convidado', false) +
    '</div>'
  if (leituraPortao !== null) {
    const resposta = [
      '“Eu entraria pelo laranja.”',
      '“Eu entraria pelo azul.”',
      '“Fiquei em dúvida.”',
    ][leituraPortao]
    const retorno =
      leituraPortao === 2
        ? 'Pergunte o que ficou confuso. Se quiser, mude a seta e convide a pessoa a olhar de novo.'
        : leituraPortao === 0
          ? 'A entrada era a azul. Em vez de corrigir quem leu, pergunte o que no desenho levou a pessoa ao laranja.'
          : s.seta === 2
            ? 'A pessoa achou a entrada. Terá sido pela seta ou pela árvore? Vale ouvir como ela escolheu.'
            : 'A pessoa acertou o portão. Será que a seta ajudou ou foi um palpite? Pergunte o que ela viu.'
    return (
      h +
      nota('O que a pessoa entendeu', resposta) +
      nota('Agora é com quem desenhou', retorno, 'fala')
    )
  }
  if (s.ver === 1)
    return (
      h +
      ajuda(
        'Seu mapa já foi testado. O que a outra pessoa entendeu? A resposta dela ficou só naquela tela.',
      )
    )
  return (
    h +
    (s.ver === 0
      ? nota(
          'Uma leitura possível',
          [
            '“Eu entraria no laranja.” Experimente reposicionar a seta.',
            '“Fiquei na dúvida. Qual dos dois?” Tente apontar para um portão.',
            '“O azul, perto da árvore, né?” A seta está sobre a entrada. Experimente trocar.',
          ][s.seta ?? 1],
        )
      : '')
  )
}
function vezNoMapa(k, i) {
  if (n !== 8 || s.aba !== 1) return false
  if (k === 'convidar') {
    recebendo = true
    render('#visitante')
    area.querySelector('#visitante').scrollIntoView({ block: 'nearest' })
    document.getElementById('atualizacao').textContent = 'Você recebeu um mapa. Por onde entraria?'
    return true
  }
  if (k === 'cancelar' || k === 'entrar') {
    recebendo = false
    if (k === 'entrar') {
      leituraPortao = i
      s.ver = 1
      salvar(id('convidar', 0), true)
    } else render(id('convidar', 0))
    return true
  }
  if (k === 'seta' || k === 'ver' || k === 'aba') leituraPortao = null
  return false
}
