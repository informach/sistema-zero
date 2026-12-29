// Um quadro por vez. O player recebe só escolhas enumeradas, nunca texto livre.
let s = {},
  editado = null
const id = (k, i) => '[data-k="' + k + '"][data-i="' + i + '"]'
const btn = (k, i, t, sel) =>
  '<button type="button" data-k="' +
  k +
  '" data-i="' +
  i +
  '" ' +
  (sel === undefined ? 'class="acao"' : 'aria-pressed="' + sel + '"') +
  '>' +
  t +
  '</button>'
function escolha(k, t, lista, ico = [], tipo = 'escolhas') {
  return (
    '<fieldset><legend>' +
    t +
    '</legend><div class="' +
    tipo +
    '">' +
    lista
      .map((v, i) =>
        btn(
          k,
          i,
          (ico[i] ? '<span class="cena">' + desenhos[ico[i]] + '</span>' : '') +
            '<span>' +
            v +
            '</span>',
          (s[k] ?? (k === 'aba' ? 0 : -1)) === i,
        ),
      )
      .join('') +
    '</div></fieldset>'
  )
}
const abas = (lista) => escolha('aba', 'Escolha uma cena', lista, [], 'modos')
const op = (k, t, lista) => escolha(k, t, lista, [], 'opcoes')
const nota = (t, p, cl = 'nota') =>
  '<div class="' + cl + '"><strong>' + t + '</strong>' + p + '</div>'
const quadro = (fig, t, p) =>
  '<div class="pintura"><i>' +
  desenhos[fig] +
  '</i><div><strong>' +
  t +
  '</strong><p>' +
  p +
  '</p></div></div>'
const ajuda = (t) => '<p class="legenda">' + t + '</p>'
const acao = (k, t, i = 0) => '<div class="botoes">' + btn(k, i, t) + '</div>'
const mostrar = (k) => s[k] !== undefined
const par = (a, b, t) =>
  '<div class="pintura" aria-hidden="true"><i>' +
  desenhos[a] +
  '</i><b>' +
  t +
  '</b><i>' +
  desenhos[b] +
  '</i></div>'
