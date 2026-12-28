// As peças seguem a aula 2. Uma posição tem 98 unidades, inclusive na passagem do cavalo.
function curral(mask = 2, grande = false, teste = false) {
  const indices = [0, 1, 2, 3],
    portas = indices.filter((i) => mask & (1 << i))
  const dupla = portas.length === 2 && portas[1] === portas[0] + 1
  const passou = teste && (grande ? dupla : mask === 2)
  const label =
    'Curral com quatro espaços. ' +
    (portas.length
      ? 'Porteira em ' + portas.map((i) => i + 1).join(' e ') + '. '
      : 'Sem porteira. ') +
    'O cavalo ocupa ' +
    (grande ? 'dois espaços.' : 'um espaço.') +
    (passou
      ? ' O cavalo entrou e a porteira fechou.'
      : teste
        ? ' O cavalo ficou do lado de fora.'
        : '')
  const r = (x, y, w, h, c, rad = 5) =>
    '<rect x="' +
    x +
    '" y="' +
    y +
    '" width="' +
    w +
    '" height="' +
    h +
    '" rx="' +
    rad +
    '" fill="' +
    c +
    '"/>'
  const text = (x, y, t, col = '#162f56', z = 21) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    col +
    '" font-family="Nunito,sans-serif" font-size="' +
    z +
    '" font-weight="900" text-anchor="middle">' +
    t +
    '</text>'
  let s =
    r(0, 0, 448, 256, '#bfedba', 15) +
    r(16, 14, 416, 94, '#86d29b', 11) +
    '<path d="M20 137V13H428V137" fill="none" stroke="#974f2f" stroke-linejoin="round" stroke-width="14"/>' +
    '<path d="M19 133V11H427V133" fill="none" stroke="#f7b46e" stroke-linejoin="round" stroke-width="9"/>' +
    '<path d="M47 45l5 7 5-11M389 73l5 7 5-11M58 211l6 8 6-12M375 218l6 8 6-12" fill="none" stroke="#48a778" stroke-width="3" stroke-linecap="round"/>'
  for (let i = 0; i < 9; i++)
    s += '<circle cx="' + (20 + 51 * i) + '" cy="11" r="4.5" fill="#ffe7b5"/>'
  if (!passou) s += text(224, 63, 'Curral', '#154d42', 23)
  s += r(27, 106, 394, 60, '#68b389', 7)
  for (const i of indices) {
    const x = 28 + i * 98,
      ativa = !!(mask & (1 << i)),
      edge = ativa ? '#123c82' : '#874521',
      fill = ativa ? '#326ace' : '#ffc382'
    s +=
      '<g transform="translate(' + x + ' 106)"><g class="' + (passou && ativa ? 'abre' : '') + '">'
    s +=
      r(1, 0, 96, 60, edge) +
      r(5, 4, 88, 49, fill) +
      '<path d="M11 10L87 49M11 48L87 10M12 7H86M12 51H86" stroke="' +
      (ativa ? '#a9ddff' : '#b26935') +
      '" stroke-width="5" fill="none" stroke-linecap="round"/>'
    if (ativa)
      s +=
        '<path d="M7 9H20M7 44H20" stroke="#14325c" stroke-width="7" stroke-linecap="round"/><path d="M70 26l6 6 11-13" fill="none" stroke="#fff" stroke-width="4"/>'
    s +=
      '<circle cx="49" cy="28" r="19" fill="white" stroke="' +
      edge +
      '" stroke-width="2.5"/>' +
      text(49, 37, i + 1, edge, 26) +
      '</g></g>'
  }
  const center = passou ? 28 + 98 * (portas[0] + (grande ? 1 : 0.5)) : 224,
    width = grande ? 187 : 86
  const horse =
    '<path d="M-64-38Q-108-154-36-89L-10-68M64-38Q108-154 36-89L10-68" fill="#b6633b" stroke="#663739" stroke-width="6"/>' +
    '<path d="M-67 48Q-63 19-66-14Q-81-95 1-83Q85-95 68-12L65 52Z" fill="#b6633b" stroke="#663739" stroke-width="7"/>' +
    '<path d="M-37-49Q0-68 38-49L17-23L13 35H-11L-13-17Z" fill="#fff2c9"/><path d="M-67-56Q-43-114 24-87Q54-81 65-50Q21-63 10-35L4-56Q-33-33-67-56Z" fill="#663739"/>' +
    '<ellipse cx="-38" cy="-3" rx="9" ry="13" fill="#162f56"/><ellipse cx="38" cy="-3" rx="9" ry="13" fill="#162f56"/>' +
    '<ellipse cy="59" rx="81" ry="42" fill="#f6b086" stroke="#663739" stroke-width="6"/><circle cx="-43" cy="53" r="7" fill="#663739"/><circle cx="43" cy="53" r="7" fill="#663739"/><path d="M-15 70Q0 87 15 70" stroke="#663739" stroke-width="6" fill="none"/>'
  s +=
    '<g transform="translate(' +
    center +
    ' ' +
    (passou ? 59 : 206) +
    ')"><g class="' +
    (passou ? 'passou' : teste ? 'tentativa' : '') +
    '">' +
    r(-width / 2, -30, width, 66, '#b86c34', 12) +
    r(-width / 2, -32, width, 61, '#ffedb6', 12)
  for (const x of [-1, 1])
    s += '<ellipse cx="' + x * width * 0.4 + '" rx="4" ry="6" fill="#ecaf58"/>'
  s += '<g transform="scale(' + (grande ? 0.274 : 0.225) + ')">' + horse + '</g></g></g>'
  if (passou) s += text(224, 218, 'Porteira fechada', '#154d42', 22)
  return (
    '<svg class="tab curral" role="img" aria-label="' +
    label +
    '" viewBox="0 0 448 256" xmlns="http://www.w3.org/2000/svg">' +
    s +
    '</svg>'
  )
}
