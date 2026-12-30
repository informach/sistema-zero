// A mesma interface em duas situações. A direção da chegada e o tipo de ajuda mudam.
const rumos = ['Pra cima', 'Em frente', 'Pra baixo']
const vias = ['M0 44 Q44 44 44 0', 'M0 44 H88', 'M0 44 Q44 44 44 88']
const estrada = (d) =>
  '<path d="' +
  d +
  '" fill="none" stroke="#172d50" stroke-width="35"/>' +
  '<path d="' +
  d +
  '" fill="none" stroke="#425775" stroke-width="30"/>' +
  '<path d="' +
  d +
  '" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="8 6"/>'
function pedaco(i) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 88 88" width="68" height="68"><rect width="88" height="88" rx="11" fill="#c6efd9"/>' +
    estrada(vias[i]) +
    '</svg>'
  )
}
function circuito(segunda, peca, dica = false) {
  const alvo = segunda ? 2 : 0,
    ligada = peca === alvo
  const destino = segunda ? 'embaixo' : 'em cima'
  const desc =
    'Trajeto da esquerda até a bandeira ' +
    destino +
    '. ' +
    (peca === undefined
      ? 'Falta a peça do meio.'
      : 'Você escolheu ' +
        rumos[peca] +
        '. ' +
        (ligada ? 'Pista completa.' : 'A pista ficou interrompida.'))
  const trecho =
    peca === undefined
      ? '<rect width="88" height="88" rx="10" fill="#f6fffb" stroke="#153961" stroke-width="3" stroke-dasharray="7 4"/><text text-anchor="middle" x="44" y="56" font-weight="800" font-size="37" fill="#103979">?</text>'
      : '<rect width="88" height="88" rx="9" fill="#ddf7e4" stroke="' +
        (ligada ? '#147044' : '#a3541d') +
        '" stroke-width="3"/>' +
        estrada(vias[peca])
  const arvore = (x, y) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ')"><ellipse rx="15" ry="11" cx="2" cy="5" fill="#6acaa0"/><circle r="12" fill="#16a57d" stroke="#15425a" stroke-width="2"/><circle cx="-3" cy="-3" r="6" fill="#62d493"/></g>'
  const bandeira =
    '<g transform="translate(160 ' +
    (segunda ? 192 : 24) +
    ')"><rect x="-17" y="-6" width="34" height="12" fill="white"/><path fill="#101c35" d="M-17 -6h7v6h-7Zm14 0h7v6h-7Zm14 0h6v6h-6ZM-10 0h7v6h-7ZM4 0h7v6H4Z"/><path d="M19 15v-33" stroke="#0a2952" stroke-width="3"/><path d="M20 -18h25l-6 7 6 7H20Z" fill="#fdcc43" stroke="#0a2952" stroke-width="2"/></g>'
  // Centro e direção do carro, da largada até a ponta da peça ou a bandeira.
  const [x, y, angulo] =
    peca === undefined
      ? [49, 105, 0]
      : ligada
        ? segunda
          ? [160, 173, 90]
          : [160, 37, -90]
        : [
            [160, 73, -90],
            [194, 105, 0],
            [160, 137, 90],
          ][peca]
  const carro =
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    angulo +
    ')" stroke="#122846" stroke-width="2.6"><rect x="-14" y="-16" width="10" height="32" fill="#122846" rx="3"/><rect x="6" y="-16" width="10" height="32" fill="#122846" rx="3"/><rect x="-23" y="-11" width="46" height="22" rx="6" fill="#ffcd47"/><path d="M4 -8h8v16H4Z" fill="#b7ecff"/><path d="M-14 -7v14" stroke-width="4"/></g>'
  return (
    '<svg class="circuito" viewBox="0 0 320 210" role="img" aria-label="' +
    desc +
    '"><rect width="320" height="210" rx="16" fill="#afebd0"/>' +
    '<path d="M0 65Q42 21 96 62T221 50T320 47V0H0Z" fill="#c3f2d6"/>' +
    arvore(39, 33) +
    arvore(76, 48) +
    arvore(237, 45) +
    arvore(255, 158) +
    arvore(287, 179) +
    arvore(61, 175) +
    estrada('M0 105H116') +
    estrada(segunda ? 'M160 149V202' : 'M160 61V8') +
    '<g transform="translate(116 61)">' +
    trecho +
    '</g>' +
    (dica && segunda
      ? '<circle cx="160" cy="149" r="21" fill="#fff8ba" stroke="#0b3158" stroke-width="4"/><path d="M160 178V141m-11 12l11-12 11 12" stroke="#102e55" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" fill="none"/><path d="M160 178V141m-11 12l11-12 11 12" stroke="#ffce33" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" fill="none"/>'
      : '') +
    bandeira +
    carro +
    '<path d="M82 99l8 6-8 6" fill="none" stroke="#ffcf45" stroke-width="4" stroke-linecap="round"/></svg>'
  )
}
function duasPistas() {
  const segunda = s.rodada === 1,
    alvo = segunda ? 2 : 0,
    chave = segunda ? 'pecaB' : 'pecaA'
  const escolhaAtual = s[chave],
    acertou = escolhaAtual === alvo
  const legenda = segunda ? 'Qual peça liga o carro à bandeira?' : 'Encaixe a peça indicada.'
  const pecas = rumos
    .map((label, i) =>
      btn(
        chave,
        i,
        pedaco(i) +
          '<span>' +
          label +
          '</span>' +
          (!segunda && i === 0 ? '<small>Use esta</small>' : ''),
        i === escolhaAtual,
      ),
    )
    .join('')
  let h =
    '<section class="duas-pistas"><h3 id="rodada" tabindex="-1">Duas pistas · ' +
    (segunda ? '2 de 2' : '1 de 2') +
    '</h3>' +
    circuito(segunda, escolhaAtual, s.dicaJogo && !acertou) +
    '<fieldset><legend>' +
    legenda +
    '</legend><div class="pecas">' +
    pecas +
    '</div></fieldset>'
  if (segunda && !acertou)
    h += s.dicaJogo
      ? nota(
          'Volte a partir da bandeira',
          'Olhe a seta amarela. A estrada precisa se ligar à parte de baixo do espaço vazio. Qual peça faz isso?',
          'fala',
        )
      : btn('dicaJogo', 1, 'Quero uma pista', false)
  if (escolhaAtual !== undefined && !acertou) {
    h += nota(
      'Ficou uma ponta solta',
      'Essa peça leva o carro ' +
        (escolhaAtual === 1 ? 'em frente' : 'pra ' + (escolhaAtual === 2 ? 'baixo' : 'cima')) +
        '. Dá pra seguir até a bandeira por aí? Tente outra peça.',
    )
  } else if (acertou && !segunda) {
    h +=
      nota(
        'A pista encaixou',
        'A marca mostrou a peça. E se a chegada mudar de lugar e a marca sumir?',
      ) + acao('rodada', 'Experimentar sem a marca', 1)
  } else if (acertou) {
    h +=
      nota(
        'A pista encaixou de novo',
        'Antes, dava pra seguir a marca. Agora, o que ajudou você a escolher? Talvez tenha sido olhar onde estava a bandeira ou testar outra peça.',
      ) +
      escolha('apoioPista', 'Seu filho pede ajuda. O que você diria?', [
        '“É a que vira pra baixo.”',
        '“Olha de onde o carro vem. E a bandeira, tá onde?”',
      ]) +
      (mostrar('apoioPista')
        ? nota(
            'O que ficou com ele?',
            s.apoioPista
              ? 'Você mostrou o que observar. A escolha da peça ficou com ele. Se precisar, faça uma vez e deixe que tente na próxima.'
              : 'Você ajudou a terminar. Se ele ainda está aprendendo os comandos, pode ser útil. Quando quiser praticar a escolha, mostre só onde começa e onde termina.',
            'fala',
          )
        : '')
  }
  return (
    h +
    (s.pecaB === 2 ? abrirPainel() : '') +
    '<div class="botoes">' +
    (segunda ? btn('rodada', 0, 'Refazer as duas', false) : '') +
    btn('montar', 0, 'Voltar às cenas', false) +
    '</div></section>'
  )
}
function lerPista(ler) {
  ler('montar', 2)
  ler('pecaA', 3)
  if (s.pecaA === 0) ler('rodada', 2)
  if (s.rodada === 1) ler('pecaB', 3)
  if (s.pecaB === 2) ler('apoioPista', 2)
}
