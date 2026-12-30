import * as T from 'three'
import { montarPracas } from './cenariosMapa'
import {
  alvo,
  estrear,
  gravarPagina,
  indicePista,
  inicio,
  locais,
  niveis,
  orientacao,
  valido,
} from './expedicoes'
import { ponteAberta } from './jornada'

const bichos = ['Pato', 'Esquilo', 'Coelho', 'Cervo', 'Panda', 'Ovelha']
const ordem = [4, 1, 2, 0, 3, 5]
const temporadas = ['Luz', 'Vento', 'Jardim', 'Cena']
const titulo = (id, j, n) => locais[id].grupos[j].split('|')[n + 1]
const nome = (id, j) => locais[id].grupos[j].split('|')[0]
const assinatura = (id, v) => v.map((n, j) => titulo(id, j, n)).join(' · ')
const animal = (id) => id >= 12 && id < 18
const circuito = (id) => id === 4 || id === 21

export function abrirSegundoMapa({
  scene,
  land,
  shape,
  cube,
  solid,
  world,
  g,
  livro,
  sinais,
  faixa,
  b,
  go,
  $,
  container,
  modal,
  save,
  toast,
  place,
  safeLanding,
  parar,
  retomar,
  atualizarHorta,
  foto,
  guiar,
  opts,
  leitura,
}) {
  const pracas = montarPracas({ scene, land, shape, cube, solid, world, g })
  let travessia = null
  function alturaDaPonte() {
    return 1.3 + ativo.pecas[0] * 1.82
  }
  function passageiro(avatar) {
    if (ativo?.id !== 5 || travessia === null) return
    const l = locais[5],
      a = Math.min(1, (tempo - travessia) / 7)
    const f = opts.reduce ? 1 : a
    const h = alturaDaPonte()
    avatar.visible = true
    avatar.position.set(
      l.x - 4 + 8 * Math.max(0, Math.min(1, (f - 0.28) / 0.48)),
      land(l.x, l.z) + Math.min(h, 0.4 + (h * f) / 0.28, 0.4 + (h * (1 - f)) / 0.24),
      l.z + 0.7,
    )
    avatar.rotation.y = 1.57
  }
  const trilhas = document.createElement('aside')
  trilhas.id = 'projetoIris'
  trilhas.hidden = true
  trilhas.setAttribute('aria-label', 'O segundo mapa da Íris')
  $('#view').parentElement.appendChild(trilhas)
  const dica = document.createElement('div')
  dica.id = 'pistaIris'
  $('#view').parentElement.appendChild(dica)
  const cam = new T.PerspectiveCamera(50, 1, 0.12, 1200)
  const aerea = new T.OrthographicCamera(-320, 320, 320, -320, 0.1, 1400)
  let ativo = null,
    perto = -1,
    indice = -1,
    livre = false,
    segundo = false,
    rodando = false,
    verDica = false,
    recado = '',
    area = -1,
    visao = 0,
    mono = false,
    tempo = 0,
    passoInicio = 0,
    contar = false
  const mapa = () => g.mapa ?? { paginas: [] }
  const pagina = (id) => mapa().paginas.find((s) => s.id === id) ?? { id }
  const liberado = (id) => locais[id] && (!locais[id].ilha || ponteAberta(g))
  const concluidas = () => mapa().paginas.filter((p) => p.atual)
  function guardar(p) {
    const antes = g.mapa
    g.mapa = gravarPagina(mapa(), p)
    if (save()) return true
    g.mapa = antes
    return false
  }
  function menu(id, row) {
    const final = sinais.lembrancas.length === 4 && livro.paginas.length === 6 && sinais.bandeira
    const ultima = mapa().ultima
    const lista = (ids) =>
      ids
        .map((j) => {
          const l = locais[j],
            a = pagina(j)
          return liberado(j)
            ? row(
                'abrirProjeto:' + j,
                l.nome,
                (a.rascunho ? 'Continuar · ' : a.atual ? 'Rever · ' : '') +
                  (l.ilha ? 'Bosque' : 'Faísca'),
                l.icone,
                !!a.atual,
              )
            : b('bloqueio', l.nome + ' · Acenda o Farol', 'lock-keyhole')
        })
        .join('')
    if (id === 'segundoMapa') {
      let html = '<p>Íris deixou dois desenhos do mesmo caminho. Descubra por quê.</p>'
      const recomendados = locais.map((l, i) => i).filter(liberado)
      const escolha = recomendados[Math.floor(Date.now() / 86400000) % recomendados.length]
      html += row(
        'abrirProjeto:' + escolha,
        'Ideia de hoje',
        locais[escolha].nome,
        locais[escolha].icone,
      )
      if (ultima !== undefined && liberado(ultima)) {
        const p = pagina(ultima)
        html += row(
          'abrirProjeto:' + ultima,
          'Continuar · ' + locais[ultima].nome,
          assinatura(ultima, p.rascunho?.pecas ?? p.atual ?? locais[ultima].desejo),
          'play',
        )
      }
      html +=
        row('ano', 'As doze aventuras', 'Luz, vento, jardim e cena', 'sun') +
        row(
          'bestiario',
          'Álbum de campo',
          bichos.filter((_, j) => pagina(j + 12).atual).length + ' de 6 comportamentos',
          'paw-print',
        ) +
        row('segredos', 'Caminhos secretos', 'Pegadas, ruínas e o palco do Sol', 'footprints') +
        row('museu', 'Meu acervo', concluidas().length + ' criações · Rever e refazer', 'house') +
        row(
          'cartasIris',
          'O segundo mapa',
          final ? 'Ler a continuação' : 'Depois da carta inteira da Íris',
          'notebook-pen',
        ) +
        row('book', 'Diário de aventuras', '', 'book-open')
      return ['O segundo mapa da Íris', html]
    }
    if (id === 'ano')
      return [
        'As doze aventuras',
        '<p>Comece por onde quiser. Todas as edições ficam aqui.</p>' +
          temporadas
            .map((n, k) => '<h3>' + n + '</h3>' + lista([k * 3, k * 3 + 1, k * 3 + 2]))
            .join('') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'bestiario')
      return [
        'Álbum de campo',
        bichos
          .map((n, j) =>
            row(
              'abrirProjeto:' + (12 + j),
              n,
              pagina(12 + j).atual ? locais[12 + j].resultado : locais[12 + j].convite,
              locais[12 + j].icone,
              !!pagina(12 + j).atual,
            ),
          )
          .join('') + row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'segredos')
      return [
        'Caminhos secretos',
        '<p>Procure os sinais nos caminhos mais longos. Use as pistas ou visite os lugares diretamente.</p>' +
          lista([18, 19, 20, 21, 22]) +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'museu') {
      const ids = concluidas().map((s) => s.id)
      return [
        'Meu acervo',
        (ids.length
          ? '<p>Escolha uma criação para rever a estreia ou criar outra versão.</p>' + lista(ids)
          : '<p>Suas estreias ficarão aqui. A primeira versão de cada projeto é preservada.</p>') +
          row('ano', 'Brincar nas ilhas', '', 'sparkles') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    }
    if (id === 'cartasIris') {
      if (!final)
        return [
          'O primeiro mapa',
          '<p>Reúna as seis páginas, as quatro lembranças e a bandeira para ler a história desde o início. Você já pode brincar nas duas margens assim que abrir a ponte.</p>' +
            row('sinais', 'Os sinais da Íris', '', 'book-open') +
            row('segundoMapa', 'Voltar', '', 'arrow-left'),
        ]
      const capitulos = [
        [
          0,
          'A carta molhada',
          'Búzio trouxe um papel que parecia em branco. Quando o barco entrou na sombra, vi a minha estrela torta. Eu tinha desenhado uma seta embaixo dela. Para onde será que apontava?',
        ],
        [
          1,
          'Onde a luz não chega',
          'Pitanga iluminou o caminho inteiro. Nada de sapo. Ipê cobriu uma lanterna com a folha e uma pegada apareceu. O sapo precisava da sombra para chegar ao lago.',
        ],
        [
          2,
          'Duas respostas',
          'Estrelinha queria uma festa. Búzio queria sossego. Sobrepus os papéis. Por cima, as luzes. Por baixo, um abrigo. O Cinza diminuiu quando deixei as duas respostas na mesma página.',
        ],
        [
          11,
          'A próxima página',
          'Vi seu símbolo no Farol e deixei meu lápis aqui. Este segundo mapa é seu. Quando voltar, desenhe outra vez por cima de uma cópia. Eu quero lembrar como começou. — Íris',
        ],
      ]
      let html = ''
      for (const [j, h, texto] of capitulos) {
        if (!pagina(j).atual) {
          html += row('abrirProjeto:' + j, h, locais[j].convite, locais[j].icone)
          break
        }
        html += '<h3>' + h + '</h3><p>' + texto + '</p>'
      }
      return ['Uma carta da Íris', html + row('segundoMapa', 'Voltar', '', 'arrow-left')]
    }
    if (id === 'bloqueio')
      return [
        'O Bosque dos Bichos',
        '<p>Leve o filhote ao abrigo e acenda o Farol para abrir a ponte.</p>' +
          row('mission', 'Ajudar a Capi', '', 'paw-print') +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
  }
  function abrir(id) {
    if (!liberado(id)) {
      modal('bloqueio')
      return
    }
    if (leitura) {
      toast('Este perfil está em modo de leitura.')
      return
    }
    travessia = null
    $('#view').classList.remove('grayscale')
    const a = pagina(id),
      l = locais[id]
    const f = a.rascunho?.faixa ?? faixa
    segundo = a.rascunho?.desvio ?? false
    livre = !!a.atual && !a.rascunho
    ativo = { id, faixa: f, pecas: [...(a.rascunho?.pecas ?? a.atual ?? inicio(id, f))], passo: -1 }
    tempo = 0
    visao = 0
    indice = -1
    verDica = rodando = mono = false
    recado = livre ? l.resultado : ''
    parar()
    if (id === 0) place(-34, 177)
    else if (id === 2) place(24, 218)
    else place(l.x, l.z + (circuito(id) ? 15 : 5))
    safeLanding()
    container.classList.add('emProjeto')
    dica.hidden = true
    trilhas.hidden = false
    desenhar()
  }
  function sair(voltar = false) {
    area = -1
    rodando = false
    travessia = null
    ativo = null
    mono = false
    $('#view').classList.remove('grayscale')
    container.classList.remove('emProjeto', 'emCircuito', 'emVoo')
    trilhas.hidden = true
    trilhas.innerHTML = ''
    perto = -1
    dica.innerHTML = ''
    parar()
    retomar()
    if (voltar) modal('segundoMapa')
  }
  function botoesCorrida() {
    const j = ativo.passo
    return (
      '<div class="linhaProjeto"><b>' +
      (ativo.chao ? 'Trilha' : 'Saltos') +
      ' · ' +
      j +
      '/6</b>' +
      go('passoMapa', ativo.chao ? 'Seguir' : 'Saltar', ativo.chao ? 'footprints' : 'arrow-up') +
      b('reiniciarMapa', 'Retomar', 'rotate-ccw') +
      b('fimPista', 'Voltar', 'arrow-left') +
      '</div>'
    )
  }
  function versao(id, l, v, ic) {
    return b('versaoMapa:' + id, l, ic, '', 'title="' + v + '"')
  }
  function desenhar() {
    if (area >= 0) {
      trilhas.innerHTML =
        '<div class="linhaProjeto">' +
        b('vooGiro', 'Girar', 'rotate-cw') +
        b('vooTopo', visao === 4 ? 'Perspectiva' : 'De cima', 'map') +
        go('sairProjeto', 'Voltar', 'arrow-left') +
        '</div>'
      return
    }
    if (!ativo) return
    const { id, pecas: p, faixa: f, passo } = ativo,
      l = locais[id],
      pg = pagina(id)
    if (passo >= 0) {
      trilhas.innerHTML = botoesCorrida()
      return
    }
    const objetivo = alvo(id, f, segundo),
      proximo = indicePista(p, objetivo)
    const n = niveis[f]
    const principal = livre
      ? animal(id)
        ? 'Registrar'
        : 'Estrear'
      : animal(id)
        ? 'Observar'
        : id === 0
          ? 'Soltar'
          : ({
              1: 'Acender',
              3: 'Soltar',
              4: 'Montar',
              5: 'Encaixar',
              6: 'Regar',
              7: 'Servir',
              8: 'Expor',
              9: 'Projetar',
              10: 'Ensaiar',
              11: 'Acender',
              18: 'Revelar',
              19: 'Observar',
              20: 'Abrigar',
              21: 'Montar',
              22: 'Projetar',
            }[id] ?? 'Testar')
    const opcoes = p
      .map((v, k) => {
        const destacar = !livre && proximo === k && (verDica || n < 2)
        const icone = destacar
          ? 'hand'
          : k === 0
            ? 'map-pin'
            : k === 1
              ? 'signpost-big'
              : 'sparkles'
        return b(
          'pecaMapa:' + k,
          '<span><small>' + nome(id, k) + '</small>' + titulo(id, k, v) + '</span>',
          icone,
          destacar ? 'primary' : indice === k ? 'selected' : '',
        )
      })
      .join('')
    const pista = livre
      ? 'Escolha sua combinação. Toque em cada peça para mudar.'
      : proximo === -1
        ? 'Tudo encaixado. Faça o teste.'
        : n < 2 || verDica
          ? 'Procure ' + titulo(id, proximo, objetivo[proximo]) + ' em ' + nome(id, proximo) + '.'
          : (segundo ? 'Desvio • ' : 'Modelo • ') + assinatura(id, objetivo)
    const icones =
      livre && pg.atual
        ? (pg.primeira ? versao('primeira', 'Estreia', assinatura(id, pg.primeira), 'star') : '') +
          (pg.anterior
            ? versao('anterior', 'Anterior', assinatura(id, pg.anterior), 'undo-2')
            : '') +
          b('refazerMapa', 'Refazer missão', 'route')
        : ''
    const teste =
      circuito(id) && livre && pg.atual
        ? b('pistaMapa:andar', 'A pé', 'footprints') +
          b('pistaMapa:pular', 'Saltos', 'arrow-up') +
          b('pistaMapa:tempo', 'Contra o relógio', 'wind')
        : ''
    const avancar =
      id === 0
        ? 1
        : id === 1
          ? 2
          : id === 2
            ? 11
            : id === 3
              ? 4
              : id === 4
                ? 5
                : id === 5
                  ? 21
                  : id === 6
                    ? 7
                    : id === 7
                      ? 8
                      : id === 9
                        ? 22
                        : id === 22
                          ? 10
                          : id === 11
                            ? 0
                            : (id + 1) % locais.length
    const contexto = livre
      ? teste +
        (id === 5 ? b('subirMapa', 'Usar elevador', 'move-up') : '') +
        (animal(id) ? b('fotoMapa', 'Fotografar', 'camera') : '') +
        (id === 7 || id === 8 ? b('servirMapa', 'Usar minha colheita', 'apple') : '') +
        (id === 0 ? b('rioModo', p[2] === 0 ? 'Desfile' : 'Refúgio', 'moon') : '') +
        icones +
        (id === 6 ? b('cultivoMapa', 'Irrigar', 'sprout') : '') +
        b('abrirProjeto:' + avancar, 'Próxima aventura', 'chevron-right')
      : ''
    trilhas.innerHTML =
      '<div class="topProjeto">' +
      b('voltarMapa', '', 'book-open', '', 'aria-label="Voltar ao segundo mapa"') +
      '<h2>' +
      l.nome +
      '</h2>' +
      b('sairProjeto', '', 'x', '', 'aria-label="Voltar à ilha"') +
      '</div>' +
      '<p aria-live="polite">' +
      (recado || l.convite) +
      '</p><p class="pistaProjeto">' +
      (verDica && !livre ? orientacao(f) + ' ' : '') +
      pista +
      '</p>' +
      '<div class="linhaProjeto escolhas">' +
      opcoes +
      go('testarMapa', principal, 'play') +
      '</div>' +
      '<div class="linhaProjeto rolar">' +
      contexto +
      (!livre ? b('dicaMapa', verDica ? 'Ocultar dica' : 'Dica', 'lightbulb') : '') +
      b('vistaMapa', 'Outra vista', 'camera') +
      (n >= 5 ? b('monoMapa', mono ? 'Com cores' : 'Sem cores', 'eye') : '') +
      (!livre ? b('rascunhoMapa', 'Guardar e sair', 'notebook-pen') : '') +
      b('criarMapa', livre ? 'Rever' : 'Criar livremente', 'palette') +
      '</div>'
    if (indice >= 0)
      trilhas.querySelector('[data-id="pecaMapa:' + indice + '"]')?.focus({ preventScroll: true })
  }
  function corrida(tipo) {
    const v = ativo
    v.passo = 0
    v.chao = tipo === 'andar'
    contar = tipo === 'tempo'
    passoInicio = tempo
    v.trajeto = pracas.pista(v.id, v.pecas)
    container.classList.add('emCircuito')
    reposicionar()
    desenhar()
  }
  function ponto(j) {
    const p = ativo.trajeto[j]
    const c = locais[ativo.id].x
    const x = ativo.chao ? c + 7 + (p.x - c) * 0.45 : p.x
    return { x, z: p.z, y: land(x, p.z) + (ativo.chao ? 0 : p.h) }
  }
  function reposicionar() {
    const p = ponto(ativo.passo)
    place(p.x, p.z)
    guiar(p, 'inicio')
  }
  function voltarPista() {
    container.classList.remove('emCircuito')
    parar()
    ativo.passo = -1
    desenhar()
  }
  function acao(id, v) {
    if (
      ['segundoMapa', 'ano', 'segredos', 'bestiario', 'museu', 'cartasIris', 'bloqueio'].includes(
        id,
      )
    ) {
      modal(id)
      return true
    }
    if (id === 'abrirProjeto') {
      if (!liberado(+v) && ativo) sair()
      abrir(+v)
      return true
    }
    if (id === 'vooMapa') {
      if (+v && !ponteAberta(g)) {
        modal('bloqueio')
        return true
      }
      parar()
      area = +v
      visao = 0
      container.classList.add('emProjeto', 'emVoo')
      dica.hidden = true
      trilhas.hidden = false
      desenhar()
      return true
    }
    if (!ativo && area < 0) return false
    if (['sairProjeto', 'voltarMapa', 'pause'].includes(id)) {
      sair(id === 'voltarMapa')
      return true
    }
    if (area >= 0) {
      if (id === 'vooTopo') visao = visao === 4 ? 0 : 4
      if (id === 'vooGiro') visao = (visao + 1) % 4
      desenhar()
      return true
    }
    const a = ativo,
      k = a.id,
      p = a.pecas,
      pg = pagina(k),
      f = a.faixa
    if (id === 'subirMapa' && k === 5) {
      if (!valido(k, p)) recado = 'Alinhe a plataforma e a ponte antes de subir.'
      else {
        travessia = tempo
        recado = opts.reduce
          ? 'Você chegou pelo elevador.'
          : 'O elevador leva você até a passarela.'
      }
    }
    if (id === 'fotoMapa' && animal(k)) foto(ordem[k - 12])
    if (id === 'servirMapa' && (k === 7 || k === 8)) {
      const indice = k === 7 ? 1 : 0
      const colher = livro.colheitas.map((n, i) => (n ? i : -1)).filter((i) => i >= 0)
      if (!colher.length)
        recado = 'Plante na Estufa e colha na Horta da Íris para trazer a sua cesta.'
      else {
        p[indice] = colher[(colher.indexOf(p[indice]) + 1) % colher.length]
        recado =
          'Cesta da horta · ' +
          titulo(k, indice, p[indice]) +
          '. A colheita continua disponível para o piquenique.'
      }
    }
    if (id === 'rioModo' && k === 0) {
      p[2] = p[2] === 0 ? 1 : 0
      recado = 'Use Estrear para guardar sua escolha.'
    }
    if (id === 'pistaMapa') {
      corrida(v)
      return true
    }
    if (id === 'fimPista') {
      voltarPista()
      return true
    }
    if (id === 'reiniciarMapa') {
      reposicionar()
      return true
    }
    if (id === 'passoMapa') {
      guiar(ponto(a.passo + 1), a.chao ? 'andar' : 'saltar')
      return true
    }
    if (a.passo >= 0) return true
    if (id === 'monoMapa') {
      mono = !mono
      $('#view').classList.toggle('grayscale', mono)
    }
    if (id === 'vistaMapa') visao = (visao + 1) % 3
    if (id === 'dicaMapa') {
      verDica = !verDica
      recado = ''
    }
    if (id === 'criarMapa') {
      if (livre && pg.atual) a.pecas = [...pg.atual]
      else livre = !livre
      recado = ''
      indice = -1
    }
    if (id === 'versaoMapa' && pg[v]) {
      a.pecas = [...pg[v]]
      recado = 'Prévia da versão. Use Estrear para tornar esta a versão atual.'
    }
    if (id === 'refazerMapa') {
      travessia = null
      mono = false
      $('#view').classList.remove('grayscale')
      livre = segundo = false
      indice = -1
      recado = ''
      a.faixa = faixa
      a.pecas = inicio(k, faixa)
    }
    if (id === 'pecaMapa') {
      const j = +v
      travessia = null
      indice = j
      p[j] = (p[j] + 1) % 3
      recado = ''
      rodando = false
    }
    if (id === 'rascunhoMapa') {
      if (guardar({ ...pg, rascunho: { pecas: p, faixa: f, desvio: segundo } })) {
        sair()
        toast('Rascunho guardado no Diário.')
      }
      return true
    }
    if (id === 'cultivoMapa') {
      const canteiros = livro.canteiros
      const antes = canteiros[p[0]]
      if (!valido(k, p)) recado = 'Alinhe a comporta ao cultivo.'
      else if (antes && antes.planta !== ['cenoura', 'tomate', 'couve'][p[0]])
        recado = 'Já existe outra planta nesse canteiro. Colha na horta primeiro.'
      else {
        canteiros[p[0]] = { planta: ['cenoura', 'tomate', 'couve'][p[0]], etapa: 2 }
        if (save()) {
          atualizarHorta()
          recado = 'Água na horta! Já dá para colher na Horta da Íris.'
        } else canteiros[p[0]] = antes
      }
    }
    if (id === 'testarMapa') {
      tempo = 0
      rodando = true
      const j = indicePista(p, alvo(k, f, segundo))
      if (!livre && j >= 0) {
        indice = j
        verDica = true
        recado = 'Confira ' + nome(k, j) + '. As outras peças ficaram no lugar.'
      } else if (!valido(k, p)) {
        recado =
          k === 6
            ? 'A água não chegou à planta. Combine o canteiro e a comporta.'
            : 'A ponte não alcança a outra ponta. Iguale as alturas.'
      } else if (!livre && !segundo && niveis[f] >= 4) {
        segundo = true
        indice = -1
        verDica = false
        if (niveis[f] >= 5) {
          mono = true
          $('#view').classList.add('grayscale')
        }
        recado =
          niveis[f] === 6
            ? 'Primeiro visitante passou. Teste a outra solução com o segundo visitante.'
            : 'Primeiro teste passou. Agora faça o desvio.'
      } else {
        const vistos = [...g.pets]
        if (animal(k) && !g.pets.includes(ordem[k - 12])) g.pets.push(ordem[k - 12])
        if (guardar(estrear(pg, [...p]))) {
          livre = true
          verDica = false
          indice = -1
          mono = false
          $('#view').classList.remove('grayscale')
          recado = locais[k].resultado
          if (k === 0)
            recado += p[2] === 0 ? ' Búzio descansa no refúgio.' : ' Estrelinha abriu o desfile!'
          if (animal(k)) recado += ' Registrado no álbum.'
        } else g.pets = vistos
      }
    }
    desenhar()
    return true
  }
  function proximidade(u, livreParaJogar) {
    if (!livreParaJogar || ativo || area >= 0 || leitura) {
      dica.hidden = true
      return
    }
    let r = Infinity,
      j = -1
    for (const [i, l] of locais.entries()) {
      const d = Math.hypot(u.x - l.x, u.z - l.z)
      if (d < r && d < (i === 0 ? 25 : 14) && liberado(i)) {
        j = i
        r = d
      }
    }
    dica.hidden = j < 0
    if (j !== perto) {
      perto = j
      dica.innerHTML = j < 0 ? '' : b('abrirProjeto:' + j, locais[j].nome, locais[j].icone)
    }
  }
  function atualizar(u, dt, t, piso) {
    tempo += dt
    if (ativo?.passo >= 0) {
      const a = ativo,
        alvo = ponto(a.passo + 1)
      if (piso && Math.hypot(u.x - alvo.x, u.z - alvo.z) < 1.68 && Math.abs(u.y - alvo.y) < 0.43) {
        a.passo++
        if (a.passo === 6) {
          const ms = Math.max(1, Math.min(3600000, Math.round((tempo - passoInicio) * 1000)))
          const p = pagina(a.id)
          const visitas = (p.visitas ?? 0) | (a.chao ? 1 : 2)
          const recorde = contar ? Math.min(ms, p.recorde ?? ms) : p.recorde
          if (guardar({ ...p, visitas, recorde }))
            recado =
              (visitas === 3
                ? 'Você testou os dois caminhos!'
                : 'Chegou! Experimente a outra rota.') +
              (contar ? ' Melhor marca pessoal ' + (recorde / 1000).toFixed(1) + ' s.' : '')
          voltarPista()
        } else desenhar()
      } else if (Math.hypot(u.x - locais[a.id].x, u.z - locais[a.id].z) > 20) reposicionar()
    }
    if (ativo)
      ativo.elevador =
        travessia === null ? null : opts.reduce ? 1 : Math.min(1, (tempo - travessia) / 7)
    pracas.atualizar(u, opts.reduce ? 0.4 : ativo ? tempo : t, ativo, area >= 0)
  }
  function camera(w, h) {
    if (area >= 0) {
      const dist = area ? 305 : 262,
        r = Math.max(dist, (dist * h) / w),
        a = visao * 1.57,
        alt = visao === 4 ? 1.5706 : 0.94
      Object.assign(aerea, { left: (-r * w) / h, right: (r * w) / h, top: r, bottom: -r })
      aerea.position.set(
        sin(a) * 640 * cos(alt),
        640 * sin(alt),
        -area * 700 + 640 * cos(a) * cos(alt),
      )
      aerea.lookAt(0, 0, -area * 700)
      aerea.updateProjectionMatrix()
      aerea.updateMatrixWorld()
      return aerea
    }
    if (!ativo || ativo.passo >= 0) return
    const { id } = ativo,
      l = locais[id]
    const lateral = matchMedia('(max-height:520px) and (min-width:560px)').matches
    const util = lateral ? h : Math.max(95, h - trilhas.offsetHeight - 25)
    const ang = [0, 0.79, -0.89][visao],
      elev = id === 10 ? 0.82 : visao === 1 ? 1.12 : circuito(id) ? 0.98 : 0.58
    const raio = circuito(id)
      ? 18
      : id === 10
        ? 34
        : id === 0
          ? 12
          : [3, 5, 9, 18, 19].includes(id)
            ? 9
            : 6.6
    const d = raio * 2.22 * Math.max(h / util, h / (lateral ? w * 0.55 : w))
    cam.aspect = w / h
    const y = (id === 0 || id === 2 ? 0 : land(l.x, l.z)) + raio * 0.28
    cam.position.set(
      l.x + sin(ang) * d * cos(elev),
      y + d * sin(elev),
      l.z + cos(ang) * d * cos(elev),
    )
    cam.lookAt(l.x, y, l.z)
    cam.setViewOffset(w, h, lateral ? w * 0.21 : 0, (h - util) / 2, w, h)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return cam
  }
  return {
    menu,
    passageiro,
    acao,
    atualizar,
    proximidade,
    camera,
    get ocupado() {
      return !!ativo || area >= 0
    },
    get correndo() {
      return ativo?.passo >= 0
    },
    get aerea() {
      return area
    },
    get animar() {
      return rodando || !!ativo
    },
    get atual() {
      return ativo?.id
    },
  }
}
const { sin, cos } = Math
