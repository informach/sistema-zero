// A família escolhe o que faz sentido observar. Não inferir uma frequência nem cruzar à força assunto e atividade.
const resumoInicial = true
// Os índices identificam as opções salvas no progresso. Acrescente novas opções ao final.
const habitos = [
  ['Assiste a vídeos, desenhos, filmes ou séries', 'filme'],
  ['Joga no celular, no computador ou no videogame', 'jogar'],
  ['Desenha, monta, edita, escreve ou programa', 'desenho'],
  ['Conversa, manda mensagens ou faz chamadas', 'fala'],
  ['Pesquisa assuntos ou procura tutoriais', 'busca'],
  ['Passa de um vídeo curto pro outro', 'edicao'],
  ['Ouve música, podcasts ou histórias', 'musica'],
  ['Lê, estuda ou faz tarefas da escola', 'livro'],
  ['Ainda não sei ou é outra coisa', 'mapa'],
]
const ordem = [0, 5, 1, 3, 4, 2, 6, 7, 8]
const marcados = () => ordem.filter((i) => s.usos & (1 << i))
const abrirMapa = (k) => btn(k, 1, 'Continuar')
const voltar = (i, label) => '<div class="voltar">' + btn('voltar', i, label) + '</div>'
function progresso(i) {
  const max = 2
  return (
    '<div class="progresso" aria-label="Pergunta ' +
    i +
    ' de ' +
    max +
    '"><b>' +
    i +
    ' de ' +
    max +
    '</b>' +
    Array.from(
      { length: max },
      (_, j) => '<span class="' + (j < i ? 'feito' : '') + '"></span>',
    ).join('') +
    '</div>'
  )
}
function pergunta(i, titulo, dica) {
  return progresso(i) + '<h3 id="pergunta" tabindex="-1">' + titulo + '</h3>' + ajuda(dica)
}

function escolherInteresses() {
  return (
    pergunta(
      1,
      'Do que seu filho gosta?',
      'Se você tem mais de um filho, pense em um deles por vez. Escolha até três assuntos que ele adora ver, fazer ou contar.',
    ) +
    '<div class="buscar"><label for="filtroBusca">Buscar nos ' +
    todos.length +
    ' interesses</label><div class="busca">' +
    selo('busca') +
    '<input id="filtroBusca" type="search" maxlength="64" autocomplete="off" placeholder="Ex. avião, carro, música"></div>' +
    '<label for="grupo">Filtrar por grupo</label><select id="grupo">' +
    ['Todos os assuntos', ...grupos]
      .map((v, i) => '<option value="' + (i - 1) + '">' + v + '</option>')
      .join('') +
    '</select></div>' +
    '<div id="catalogo">' +
    catalogo() +
    '</div>'
  )
}

function escolherUsos() {
  return (
    pergunta(
      2,
      'O que seu filho mais faz nas telas?',
      'Pense numa semana comum aí na sua casa. Pode marcar mais de uma opção.',
    ) +
    '<div class="opcoes-retrato" role="group" aria-labelledby="pergunta">' +
    ordem
      .map((i) => cartao('uso', i, habitos[i][0], habitos[i][1], marcados().includes(i)))
      .join('') +
    '</div>' +
    '<div class="botoes nav-mapa">' +
    btn('ver', 0, 'Ver meu resultado').replace(
      '<button ',
      s.usos ? '<button ' : '<button disabled ',
    ) +
    '</div>' +
    voltar(0, 'Voltar aos interesses')
  )
}
function render(foco) {
  area.innerHTML =
    s.passo === 0 ? escolherInteresses() : s.passo === 1 ? escolherUsos() : resultadoConversa()
  ligarBusca()
  if (!foco) return
  const el = area.querySelector(foco) || area.querySelector('#contagem')
  el?.focus({ preventScroll: true })
  el?.scrollIntoView({ block: foco === '#pergunta' || foco === '#resultado' ? 'start' : 'nearest' })
}
// Um rascunho novo não substitui as escolhas confirmadas usadas nas próximas aulas.
let mapa
function registrar(foco, concluiu = false) {
  render(foco)
  if (concluiu) mapa = { ...s }
  window.learning?.save({ ed: 7, ...s, ...(mapa ? { mapa } : {}) })
  if (concluiu) window.learning?.participated?.()
}
function tema(i) {
  const ids = selecionados().filter((k) => k !== i && k !== 8)
  if (!selecionados().includes(i)) {
    if (i === 8) ids.length = 0
    if (ids.length === 3) {
      area.querySelector('#limite')?.focus()
      status('Remova um interesse antes de acrescentar outro.')
      return
    }
    ids.push(i)
  }
  if (!ids.includes(7)) assuntoLivre = ''
  const novo = { passo: 0, usos: s.usos }
  ids.forEach((k, j) => {
    novo[['tema', 'segundo', 'terceiro'][j]] = k
  })
  s = novo
  registrar(i === 7 && ids.includes(7) ? '#assunto' : id('tema', i))
  status(ids.includes(8) ? 'Você pode observar primeiro.' : ids.length + ' de 3 interesses.')
}
area.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el) return
  const k = el.dataset.k,
    i = Number(el.dataset.i)
  if (k === 'tema' || k === 'tirar') return tema(i)
  if (k === 'limpar' || k === 'pagina') {
    if (k === 'limpar') {
      busca = ''
      filtro = -1
    }
    pagina = i
    render(k === 'limpar' ? '#filtroBusca' : '#contagem')
  } else if (k === 'exemplo') escolherExemplo(el)
  else if (k === 'uso') {
    const bit = 1 << i
    s.usos = i === 8 ? (s.usos === bit ? 0 : bit) : (s.usos & 255) ^ bit
    registrar(id('uso', i))
    status(
      s.usos === 256 ? 'Você pode observar primeiro.' : 'Opções marcadas. ' + marcados().length,
    )
  } else if (k === 'ver' && s.usos) {
    s.passo = 2
    registrar('#resultado', true)
  } else if (k === 'voltar' || (k === 'passo' && mostrar('tema'))) {
    s.passo = i
    registrar('#pergunta')
  }
})
function restaurar(r) {
  s = { passo: 0, usos: 0 }
  mapa = r?.ed === 7 && r.mapa?.passo === 2 ? r.mapa : undefined
  assuntoLivre = busca = ''
  filtro = -1
  pagina = 0
  if (![4, 5, 6, 7].includes(r?.ed)) return
  for (const key of ['tema', 'segundo', 'terceiro']) {
    const i = r[key]
    if (!Number.isInteger(i) || i < 0 || i >= temas.length || selecionados().includes(i)) break
    if (r.ed < 7 && i >= 58) break
    if (i === 8 && key !== 'tema') break
    s[key] = i
    if (i === 8) break
  }
  // As cenas antigas não estabelecem hábitos. Confirmar de novo os assuntos, que foram separados.
  if (!mostrar('tema') || r.ed !== 7) return
  if (Number.isInteger(r.usos) && r.usos >= 0 && r.usos <= 256) s.usos = r.usos
  if ([1, 2].includes(r.passo)) s.passo = r.passo === 2 && s.usos ? 2 : 1
  if (s.passo === 2) mapa = { ...s }
}
addEventListener('learning:restore', (e) => {
  restaurar(e.detail)
  render()
})
restaurar(null)
render()
