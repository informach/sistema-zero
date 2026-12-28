// A loja fictícia do Dedé. A mesma composição serve ao roteiro e à prática.
function vitrine(preco, placa = '', linha = '') {
  const total = 4 * preco
  const saldo =
    placa || preco == null
      ? '100 moedas'
      : total === 100
        ? '100 moedas usadas'
        : total < 100
          ? 'Sobram ' + (100 - total) + ' moedas'
          : 'Faltam ' + (total - 100) + ' moedas'
  const legenda =
    placa || linha || (preco == null ? 'Quanto custa cada uma?' : '4 × ' + preco + ' = ' + total)
  const nome =
    'Loja do Dedé. ' + saldo + '. ' + (placa || 'Quatro espadas iguais. ' + legenda + '.')
  const txt = (x, y, v, tam, cor = '#102e59') =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" text-anchor="middle" font-family="Nunito,sans-serif" font-size="' +
    tam +
    '" font-weight="800" fill="' +
    cor +
    '">' +
    v +
    '</text>'
  const coin =
    '<circle r="11" fill="#ffca58" stroke="#cb7d10" stroke-width="2"/><circle r="7" stroke="#fff2a9" stroke-width="1.8" fill="none"/><path d="M0-5 3 0 0 5-3 0Z" fill="#a35f05"/>'
  let svg =
    '<rect width="456" height="238" rx="20" fill="#e8f2ff"/><rect width="456" height="53" rx="14" fill="#143967"/>' +
    txt(84, 34, 'Loja do Dedé', 21, 'white') +
    '<g transform="translate(196 26)">' +
    coin +
    '</g>' +
    txt(326, 34, saldo, 21, '#fff2bb')
  for (let i = 0; i < 4; i++) {
    svg +=
      '<g transform="translate(' +
      (63 + 110 * i) +
      ' 64)"><rect x="-48" width="96" height="108" rx="15" fill="white"/><g transform="translate(0 39) rotate(36)" stroke="#132b50" stroke-linejoin="round" stroke-width="2.8"><path d="M-8 15V-21L0-38 8-21V15Z" fill="#a2dff9"/><path d="M0-32V10H-6V-20Z" fill="#ecfaff" stroke="none"/><path d="M0 14V34" stroke-width="10"/><path d="M0 14V34" stroke="#ee8363" stroke-width="5"/><path d="M-17 10H17V18H-17Z" fill="#ffcc53"/><circle cy="35" r="5" fill="#ffcc53"/></g>'
    if (!placa)
      svg += '<g transform="translate(-19 90)">' + coin + '</g>' + txt(12, 98, preco ?? '?', 24)
    svg += '</g>'
  }
  svg +=
    '<rect x="8" y="182" width="440" height="48" rx="12" fill="' +
    (placa ? '#ffe4a2' : '#cdebe6') +
    '"/>' +
    txt(228, 214, legenda, legenda.length > 26 ? 22 : 24)
  return (
    '<svg class="tab vitrine" viewBox="0 0 456 238" role="img" aria-label="' +
    nome +
    '">' +
    svg +
    '</svg>'
  )
}
