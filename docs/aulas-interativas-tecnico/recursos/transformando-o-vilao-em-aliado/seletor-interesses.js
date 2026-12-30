// A primeira coluna de cada tema é o nome. Os índices dos temas, usos e respostas já salvos permanecem estáveis.
const [grupos, temas] = __CATALOGO__
const ordemUsos = [0, 1, 3, 4, 2]
const usos = ['Assistir', 'Jogar', 'Criar', 'Comunicar', 'Pesquisar']
const figuras = ['filme', 'jogar', 'desenho', 'fala', 'busca']
// A ordem da vitrine é independente dos índices guardados pelo player.
const destaque = ['gato', 'dino', 'bola', 'musica', 'jogar', 'quadrinhos', 'janelas', 'carro']
const posicao = (i) => {
  const n = destaque.indexOf(temas[i][1])
  return n < 0 ? destaque.length + temas[i][2] : n
}
const todos = temas
  .map((_, i) => i)
  .filter((i) => i !== 7 && i !== 8)
  .sort((a, b) => posicao(a) - posicao(b))
const semAcentos = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
const termos = temas.map(([nome, , , chaves]) => semAcentos([nome, chaves].join(' ')))

let assuntoLivre = ''
let filtro = -1,
  busca = '',
  pagina = 0
const limite = 8
const selecionados = () => [s.tema, s.segundo, s.terceiro].filter(Number.isInteger)
const selo = (k) => '<span aria-hidden="true" class="selo">' + desenhos[k] + '</span>'
const textoSeguro = (t) =>
  t
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const nomeDoTema = (i) =>
  i === 7 && assuntoLivre.trim() ? textoSeguro(assuntoLivre.trim()) : temas[i][0]
const status = (t) => {
  document.getElementById('atualizacao').textContent = t
}
const cartao = (k, i, nome, ico, ativo) =>
  btn(
    k,
    i,
    selo(ico) +
      '<span>' +
      nome +
      '</span>' +
      (ativo ? '<b aria-hidden="true" class="certo">✓</b>' : ''),
    ativo,
  )

function catalogo() {
  const palavras = semAcentos(busca).split(' ').filter(Boolean)
  const ids = todos.filter(
    (i) =>
      (filtro < 0 || temas[i][2] === filtro) &&
      palavras.every((p) => termos[i].includes(p) || termos[i].replaceAll(' ', '').includes(p)),
  )
  if (palavras.length) {
    const rank = (i) => {
      const termo = palavras.join(' '),
        nome = semAcentos(temas[i][0])
      return nome === termo ? 0 : nome.startsWith(termo) ? 1 : nome.includes(termo) ? 2 : 3
    }
    ids.sort((a, b) => rank(a) - rank(b))
  }
  const marcados = selecionados()
  const tamanho = ids.length
  const paginas = Math.ceil(tamanho / limite)
  pagina = Math.max(0, Math.min(paginas - 1, pagina))
  const visiveis = ids.slice(pagina * limite, (pagina + 1) * limite)
  const selecao =
    marcados.length && !marcados.includes(8)
      ? '<div class="escolhidos"><b>' +
        marcados.length +
        ' de 3</b>' +
        marcados
          .map(
            (i) =>
              '<button type="button" data-k="tirar" data-i="' +
              i +
              '" aria-label="Remover ' +
              nomeDoTema(i) +
              '">' +
              selo(temas[i][1]) +
              '<span>' +
              nomeDoTema(i) +
              '</span><b aria-hidden="true">×</b></button>',
          )
          .join('') +
        (resumoInicial ? '' : abrirMapa('seguir')) +
        '</div>'
      : ''
  return (
    selecao +
    '<div class="contador"><span id="contagem" tabindex="-1" role="status">' +
    (tamanho
      ? tamanho +
        (tamanho === 1 ? ' assunto' : ' assuntos') +
        (paginas > 1 ? ' · Página ' + (pagina + 1) + ' de ' + paginas : '')
      : 'Nenhuma correspondência') +
    '</span>' +
    (busca || filtro >= 0 ? btn('limpar', 0, 'Ver todos') : '') +
    '</div>' +
    (tamanho
      ? '<div class="temas catalogo" role="group" aria-label="Interesses">' +
        visiveis
          .map((i) => cartao('tema', i, temas[i][0], temas[i][1], marcados.includes(i)))
          .join('') +
        '</div>'
      : quadro('mapa', 'Não achou?', 'Tente uma palavra mais curta ou escolha “Outro assunto”.')) +
    (paginas > 1
      ? '<div class="paginacao">' +
        (pagina ? btn('pagina', pagina - 1, 'Anteriores') : '') +
        (pagina < paginas - 1 ? btn('pagina', pagina + 1, 'Mais interesses') : '') +
        '</div>'
      : '') +
    '<div class="temas excecoes">' +
    [7, 8].map((i) => cartao('tema', i, temas[i][0], temas[i][1], marcados.includes(i))).join('') +
    '</div>' +
    (marcados.includes(7)
      ? '<label class="outro" for="assunto">Qual é o assunto? (opcional)</label><input id="assunto" maxlength="48" autocomplete="off" aria-describedby="aviso"><p class="legenda" id="aviso">Só nesta tela. Use o tema, sem nomes ou dados pessoais.</p>'
      : '') +
    '<p id="limite" role="status" tabindex="-1">' +
    (marcados.length === 3
      ? 'Você já escolheu três assuntos. Para trocar, tire um da seleção.'
      : marcados.includes(8)
        ? 'Você pode começar só observando.'
        : '') +
    '</p>' +
    (marcados.length ? '<div class="botoes nav-mapa">' + abrirMapa('passo') + '</div>' : '')
  )
}

function ligarBusca() {
  const pesquisa = area.querySelector('#filtroBusca')
  if (pesquisa) {
    pesquisa.value = busca
    const grupo = area.querySelector('#grupo')
    grupo.value = filtro
    pesquisa.oninput = () => {
      busca = pesquisa.value
      if (busca) grupo.value = filtro = -1
      pagina = 0
      area.querySelector('#catalogo').innerHTML = catalogo()
      ligarLivre()
    }
    grupo.onchange = () => {
      filtro = Number(grupo.value)
      pesquisa.value = busca = ''
      pagina = 0
      area.querySelector('#catalogo').innerHTML = catalogo()
      ligarLivre()
    }
    ligarLivre()
  }
}
function ligarLivre() {
  const campo = area.querySelector('#assunto')
  if (!campo) return
  campo.value = assuntoLivre
  campo.oninput = () => {
    assuntoLivre = campo.value
    const chip = area.querySelector(id('tirar', 7))
    chip.querySelector('span:last-of-type').textContent = assuntoLivre.trim() || 'Outro assunto'
    chip.setAttribute('aria-label', 'Remover ' + (assuntoLivre.trim() || 'Outro assunto'))
  }
}

const rotina = [
  'assistir a vídeos, desenhos ou filmes',
  'jogar',
  'criar ou editar alguma coisa',
  'conversar por mensagem ou chamada',
  'pesquisar ou procurar tutoriais',
  'ver vídeos curtos',
  'ouvir músicas, podcasts ou histórias',
  'ler, estudar ou fazer tarefas',
]
function juntar(itens) {
  return itens.length < 2 ? itens[0] : itens.slice(0, -1).join(', ') + ' e ' + itens.at(-1)
}
