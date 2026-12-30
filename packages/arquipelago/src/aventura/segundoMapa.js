import * as T from 'three'
import { LAGO } from './aguas'
import {
  especies as bichos,
  pista as circuito,
  concluiuPista,
  desenho,
  emblemas,
  falhaPista,
  novaOficina,
  percurso,
  resumo,
} from './autoria'
import { caderno, dupla, finais, marcas } from './bilhetes'
import { passoSolar, salasDoSol } from './caminhoDoSol'
import { bilhetes, vinculos } from './caminhosIris'
import { miniatura } from './cartoes'
import { montarPracas } from './cenariosMapa'
import { producao, trocarAto } from './estreia'
import { gravarPagina, locais } from './expedicoes'
import { expositor } from './expositor'
import { cuidadosDoBosque } from './habitats'
import { cultivar, ponteAberta } from './jornada'
import { oficina } from './oficinas'
import { rastros } from './vida'

const ordem = [4, 1, 2, 0, 3, 5]
const temporadas = ['Luz', 'Vento', 'Jardim', 'Cena']
const titulo = (id, j, n) => locais[id].grupos[j].split('|')[n + 1]
const nome = (id, j) => locais[id].grupos[j].split('|')[0]
const assinatura = (id, v) => v.map((n, j) => titulo(id, j, n)).join(' · ')
const animal = (id) => id >= 12 && id < 18

export function abrirSegundoMapa({
  perfil,
  lumi,
  scene,
  parque,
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
  invalidar,
  chegarNaSala,
}) {
  const vitrine = expositor(scene, land, perfil, () => {
    if (ativo?.id === 10) desenhar()
  })
  const pracas = montarPracas({ lumi, scene, land, shape, cube, solid, world, g, parque, livro })
  function passageiro(avatar) {
    const a = ativo
    if (a?.id !== 5 || !a.travessia) return
    const l = locais[5],
      f = opts.reduce ? 1 : Math.min(1, a.tempo / 7)
    const h = 1.3 + a.d.altura * 1.82
    avatar.visible = true
    if (a.travessia === 'trilha') {
      const x = l.x - 5 + 10 * f,
        z = l.z + 3 + 1.6 * Math.sin(f * Math.PI)
      avatar.position.set(x, land(x, z), z)
    } else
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
  let caminhada = null,
    localSolar = ''
  let ativo = null,
    perto = -1,
    area = -1,
    visao = 0,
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
  let proximaCena = false
  const praca = producao({
    faixa,
    mapa,
    pagina,
    liberado,
    concluidas,
    b,
    go,
    modal,
    guardar(praca) {
      if (leitura) return false
      const antes = g.mapa
      g.mapa = { ...mapa(), praca }
      if (!save()) {
        g.mapa = antes
        return false
      }
      void perfil.confirmar()
      return true
    },
  })
  let localDeEntrada = ''
  function previa(p, versao = p.rascunho ? 'rascunho' : 'atual') {
    if (!p[versao]) return ''
    const r = versao === 'rascunho'
    return miniatura(
      p.id,
      desenho(
        p.id,
        r ? p.rascunho.faixa : faixa,
        r ? p.rascunho.pecas : p[versao],
        p.desenhos?.[versao],
      ),
    )
  }
  function registro(j) {
    const p = pagina(j + 12),
      d = p.desenhos?.atual
    const lugar = ['Lago', 'Casa na árvore', 'Vila', 'Clareira', 'Bosque Rosa', 'Piquenique'][j]
    const notas = rastros[j]
      .map((texto, i) =>
        d?.visitasCampo & (1 << i) ? ['Manhã', 'Tarde', 'Noite'][i] + ' · ' + texto : '',
      )
      .filter(Boolean)
    return [
      lugar,
      ...(d?.protecao ? [cuidadosDoBosque[j][4]] : []),
      ...(notas.length ? notas : [p.atual ? locais[p.id].resultado : locais[p.id].convite]),
    ].join('<br>')
  }
  function menu(id, row, indice) {
    if (['montarPraca', 'escolherAto'].includes(id)) return praca.menu(id, row, previa)
    if (id === 'bilheteIris' && marcas[indice]) {
      const mask = mapa().bilhetes,
        par = dupla(mask, indice)
      return [
        marcas[indice][2],
        '<p>' +
          marcas[indice][6] +
          '</p><p>' +
          (par ? finais[indice % 3] : 'Procure a marca irmã na outra ilha.') +
          '</p>' +
          (mask === 63
            ? '<p>Íris desembrulhou a receita. Bento assinou a carta de Vila Doce!</p>'
            : '') +
          row('segredos', 'Ler os bilhetes', 'Diário de Íris', 'book-open'),
      ]
    }
    if (id === 'boasVindas') {
      const ultima = mapa().ultima,
        p = ultima === undefined ? null : pagina(ultima)
      return [
        'Minha próxima aventura',
        (p && liberado(ultima)
          ? '<div class="ultimaObra">' +
            previa(p) +
            '<p>Da última vez · ' +
            locais[ultima].nome +
            (p.rascunho ? ' · Rascunho' : ' · Estreia guardada') +
            '</p></div>'
          : '') +
          row('abrirProjeto:10', 'Quero brincar', 'Dirigir a festa no parque', 'ferris-wheel') +
          row('abrirProjeto:0', 'Quero descobrir', 'Seguir o reflexo sob a passarela', 'star') +
          (p && liberado(ultima)
            ? row(
                'abrirProjeto:' + ultima,
                'Quero terminar o meu',
                resumo(
                  ultima,
                  desenho(
                    ultima,
                    p.rascunho?.faixa ?? faixa,
                    p.rascunho?.pecas ?? p.atual,
                    p.desenhos?.rascunho ?? p.desenhos?.atual,
                  ),
                ),
                'play',
              )
            : row('build', 'Quero construir', 'Abrir minha casa', 'house')) +
          row('close', 'Explorar livremente', 'Voltar à ilha', 'compass'),
      ]
    }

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
                previa(a, id === 'museu' ? 'atual' : undefined) + l.nome,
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
          previa(p) + 'Continuar · ' + locais[ultima].nome,
          p.desenhos?.rascunho || p.desenhos?.atual
            ? resumo(ultima, desenho(ultima, faixa, null, p.desenhos.rascunho ?? p.desenhos.atual))
            : assinatura(ultima, p.rascunho?.pecas ?? p.atual ?? locais[ultima].desejo),
          'play',
        )
      }
      html +=
        row('boasVindas', 'Escolher meu passeio', 'Brincar, descobrir ou continuar', 'compass') +
        row('montarPraca', 'Estreia dos Lumis', 'Apresentar minhas criações na praça', 'sparkles') +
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
              previa(pagina(j + 12)) + n,
              registro(j),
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
          caderno(mapa().bilhetes ?? 0, faixa) +
          row('segundoMapa', 'Voltar', '', 'arrow-left'),
      ]
    if (id === 'museu') {
      const ids = concluidas().map((s) => s.id)
      return [
        'Meu acervo',
        (ids.length
          ? '<p>Escolha uma criação para rever a estreia ou criar outra versão.</p>' + lista(ids)
          : '<p>Suas estreias ficarão aqui. A primeira versão de cada projeto é preservada.</p>') +
          row('montarPraca', 'Estreia dos Lumis', 'Montar o espetáculo na praça', 'sparkles') +
          row('abrirProjeto:11', 'Montar minha exposição', 'Escolher obras e versões', 'palette') +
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
        html += '<h3>' + h + '</h3>' + previa(pagina(j), 'atual') + '<p>' + texto + '</p>'
        html += row(
          'abrirProjeto:' + j,
          'Revisitar · ' + locais[j].nome,
          [
            'Seu percurso está no cais e chegou à festa das margens.',
            'As folhas que você escolheu dão sombra ao caminho do sapo.',
            'As lanternas da praça repetem a sua escolha.',
            'Sua exposição também aparece nas duas casas.',
          ][[0, 1, 2, 11].indexOf(j)],
          locais[j].icone,
        )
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
  function abrir(id, versao, original) {
    if (!liberado(id)) {
      modal('bloqueio')
      return
    }
    if (leitura) {
      toast('Este perfil está em modo de leitura.')
      return
    }
    if (ativo?.id === 10) {
      parque.zerar()
      vitrine.retirar()
    }
    caminhada = null
    const p = pagina(id)
    const qual = versao ?? (p.rascunho ? 'rascunho' : 'atual')
    const f = qual === 'rascunho' ? p.rascunho.faixa : faixa
    const assinatura = qual === 'rascunho' ? p.rascunho.pecas : p[qual]
    const oficinaAtual = novaOficina(id, f, assinatura, p.desenhos?.[qual], qual === 'rascunho')
    const d = oficinaAtual.d
    if (!assinatura && id === 4) d.vento = pagina(3).desenhos?.atual?.vento ?? 1
    if (!assinatura && (id === 7 || id === 8)) {
      const j = livro.colheitas.findIndex(Boolean)
      if (j >= 0) {
        d.cesta = j
        d.festa = 1
      }
    }
    if (id === 22 && !assinatura && pagina(9).desenhos?.atual?.etapa === 4) d.etapa = 4
    if (qual === 'rascunho' && id === 0 && d.marcas & 2) oficinaAtual.etapa = 1
    if (assinatura && qual !== 'rascunho') {
      oficinaAtual.recado =
        (qual === 'primeira'
          ? 'Estreia'
          : qual === 'anterior'
            ? 'Versão anterior'
            : 'Minha criação') +
        ' · ' +
        resumo(id, d)
      oficinaAtual.rodar = true
      oficinaAtual.revendo = true
    }
    ativo = { ...oficinaAtual, passo: -1, pecas: emblemas(id, d), solo: -1 }
    if (original) {
      ativo.visitante = true
      if (circuito(id)) ativo.d.ensaio = 0
      ativo.original = original
      ativo.recado = circuito(id)
        ? 'Passe o controle. Chegue pelo outro caminho.'
        : 'Passe o controle. Refaça a descoberta sem consultar a dica.'
    }
    if (id === 10) {
      ativo.arte = p.obras?.[qual]
      void vitrine.mostrar(ativo)
    }
    tempo = 0
    parar()
    const l = locais[id]
    if (!assinatura) ativo.recado = l.convite
    if (id === 0) place(-34, 177)
    else if (id === 9 && d.etapa)
      place(...(d.etapa === 2 ? [102, -103] : d.etapa === 3 ? [122, -102] : [112, -84]))
    else if (id === 2) place(24, 218)
    else place(l.x, l.z + (circuito(id) ? 15 : 5))
    safeLanding()
    container.classList.add('emProjeto')
    dica.hidden = true
    trilhas.hidden = false
    trilhas.scrollTop = 0
    desenhar()
  }
  function sair(voltar = false) {
    area = -1
    if (ativo?.id === 10) {
      parque.zerar()
      vitrine.retirar()
    }
    ativo = null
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
  function rascunho() {
    const a = ativo,
      p = pagina(a.id)
    if (a.visitante) return false
    const novo = {
      ...p,
      recorde: a.recorde ?? p.recorde,
      visitas: a.visitas ?? p.visitas,
      rascunho: { faixa: a.faixa, pecas: emblemas(a.id, a.d), desvio: !!a.d.ensaio },
      obras: a.id === 10 ? { ...p.obras, rascunho: a.arte ?? undefined } : undefined,
      desenhos: { ...p.desenhos, rascunho: { ...a.d } },
    }
    if (!guardar(novo)) {
      a.recado = 'Não foi possível guardar. Seu desenho continua aberto.'
      return false
    }
    return true
  }
  function publicar() {
    const a = ativo
    if (!a.concluido || a.visitante) return
    const p = pagina(a.id),
      d = { ...a.d },
      antes = [...g.pets]
    if (animal(a.id) && d.protecao) d.manejo = cuidadosDoBosque[a.id - 12][3]
    if (animal(a.id) && !g.pets.includes(ordem[a.id - 12])) g.pets.push(ordem[a.id - 12])
    const assinatura = emblemas(a.id, d)
    const igual =
      p.obras?.atual === (a.arte ?? undefined) &&
      JSON.stringify(p.desenhos?.atual) === JSON.stringify(d)
    const novo = {
      ...p,
      recorde: a.recorde ?? p.recorde,
      visitas: a.visitas ?? p.visitas,
      atual: assinatura,
      primeira: p.primeira ?? assinatura,
      anterior: igual ? p.anterior : p.atual,
      rascunho: undefined,
      obras:
        a.id === 10
          ? {
              atual: a.arte ?? undefined,
              primeira: p.primeira ? p.obras?.primeira : (a.arte ?? undefined),
              anterior: igual ? p.obras?.anterior : p.obras?.atual,
            }
          : undefined,
      desenhos: {
        primeira: p.primeira ? p.desenhos?.primeira : d,
        anterior: igual ? p.desenhos?.anterior : p.desenhos?.atual,
        atual: d,
      },
    }
    if (guardar(novo)) {
      a.concluido = false
      a.revendo = true
      a.campo = false
      a.ensaioCampo = false
      a.recado =
        (animal(a.id) ? 'Descoberta no álbum. ' : 'Criação guardada. ') +
        (animal(a.id) && d.protecao
          ? cuidadosDoBosque[a.id - 12][4] + '. Procure seu visitante na praça da Faísca.'
          : a.id === 1 && d.tracoIris
            ? 'As pegadas levam ao lago e à Festa das margens.'
            : ({
                0: 'Procure a curva do barquinho no Lago da Lua e no Vale.',
                3: 'Sua fita mostra o vento do Mirante até o primeiro salto.',
                9: 'As pedras mostram o caminho do parque até a torre.',
                20: 'Veja a cobertura que cresceu na Vila Cogumelo.',
              }[a.id] ?? locais[a.id].resultado))
      a.mudou = false
    } else {
      g.pets = antes
      a.recado = 'Seu desenho continua aberto. Confira o espaço no perfil.'
    }
  }
  function contexto() {
    return {
      rioGuardado: pagina(0).desenhos?.atual,
      externo: (linha, botao) => vitrine.botoes(ativo, linha, botao),
      livro,
      paginas: concluidas(),
      correr: corrida,
      caminhar() {
        if (!rascunho()) return
        const d = ativo.d
        caminhada = passoSolar(d)
        sair()
        chegarNaSala(['patio', 'real', 'biblioteca', 'escada'][caminhada])
        toast(salasDoSol[caminhada].pista)
      },
      projeto(id) {
        if (!ativo.visitante && (!ativo.mudou || rascunho())) abrir(id)
      },
      expor(id) {
        ativo.exposicao = ativo.exposicao === id ? null : id
      },
      cultivar(operacoes) {
        if (ativo.visitante) return ''
        const antes = structuredClone(livro)
        const textos = operacoes.map(([j, acao]) => cultivar(livro, j, acao))
        if (!save()) {
          Object.assign(livro, antes)
          ativo.recado = 'O canteiro ficou como estava. Tente de novo.'
          return ''
        }
        atualizarHorta()
        return textos.filter(Boolean).join(' ')
      },
    }
  }
  function botoesCorrida() {
    const a = ativo
    return (
      '<div class="linhaProjeto"><b>' +
      (a.chao ? 'Trilha' : 'Saltos') +
      ' · ' +
      a.passo +
      '/6</b>' +
      go(
        'passoMapa',
        a.chao ? 'Seguir' : a.id === 21 && a.passo === 2 ? 'Subir no cipó' : 'Saltar',
        a.chao ? 'footprints' : 'arrow-up',
      ) +
      b('reiniciarMapa', 'Retomar', 'rotate-ccw') +
      b('fimPista', 'Voltar', 'arrow-left') +
      '</div>'
    )
  }
  function desenhar() {
    invalidar()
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
    if (ativo.programa) return praca.painel(ativo, trilhas, opts.reduce)
    const a = ativo,
      id = a.id,
      p = pagina(id)
    if (a.passo >= 0) {
      trilhas.innerHTML = botoesCorrida()
      return
    }
    a.pecas = emblemas(id, a.d)
    const plano = oficina(a, contexto())
    a.acoes = plano.acoes
    $('#view').classList.toggle('grayscale', !!a.mono)
    const html = (
      a.mais
        ? plano.linhas.filter((itens) =>
            itens.some(
              (item) =>
                ['galeria', 'bolha', 'limparArte'].includes(item.chave) ||
                item.chave.startsWith('obra'),
            ),
          )
        : plano.linhas
    )
      .map(
        (itens) =>
          '<div class="linhaProjeto atelier">' +
          itens
            .map(({ chave, nome, selecionado, icone, principal }) =>
              b(
                'oficina:' + chave,
                nome,
                icone,
                principal ? 'primary' : selecionado ? 'escolhida' : '',
                selecionado ? 'aria-pressed="true"' : '',
              ),
            )
            .join('') +
          '</div>',
      )
      .join('')
    let extra = ''
    if (a.exposicao != null) {
      const pg = pagina(a.exposicao)
      extra =
        '<div class="comparacao">' +
        ['primeira', 'atual']
          .map((k) =>
            b(
              'quadro:' + k,
              previa(pg, k) +
                (k === 'primeira' ? 'Estreia' : 'Hoje') +
                '<small>' +
                resumo(pg.id, desenho(pg.id, faixa, pg[k], pg.desenhos?.[k])) +
                '</small>',
            ),
          )
          .join('') +
        '</div>'
    }
    if (a.sair) {
      trilhas.innerHTML =
        '<h2>Guardar o que mudou?</h2><div class="linhaProjeto atelier">' +
        go('rascunhoMapa', 'Guardar e sair', 'notebook-pen') +
        b('descartar', 'Sair sem guardar') +
        b('continuar', 'Continuar') +
        '</div>'
      return
    }
    const avancar = id < 11 ? id + 1 : id === 11 ? 0 : id === 17 ? 18 : id === 22 ? 10 : id + 1
    const extras = a.visitante
      ? ''
      : (animal(id) ? b('fotoMapa', 'Fotografar', 'camera') : '') +
        (p.primeira ? b('versaoMapa:primeira', 'Estreia', 'star') : '') +
        (p.anterior ? b('versaoMapa:anterior', 'Anterior', 'undo-2') : '') +
        (p.atual ? b('versaoMapa:atual', 'Atual', 'play') : '') +
        (p.atual && id !== 6 ? b('familia', 'Jogar em dupla', 'users') : '') +
        b('refazerMapa', 'Recomeçar', 'rotate-ccw') +
        (liberado(avancar) ? b('abrirProjeto:' + avancar, 'Próxima aventura', 'chevron-right') : '')
    const antes = trilhas.getRootNode().activeElement?.dataset?.id
    trilhas.innerHTML =
      '<div class="topProjeto">' +
      b('voltarMapa', '', 'book-open', '', 'aria-label="Voltar ao diário"') +
      '<h2>' +
      locais[id].nome +
      '</h2>' +
      b('sairProjeto', '', 'x', '', 'aria-label="Sair da atividade"') +
      '</div>' +
      '<p role="status">' +
      (a.recado || plano.convite) +
      (id === 8 ? ' · ' + plano.ajuda : '') +
      (circuito(id) && !a.visitante && (a.recorde ?? p.recorde)
        ? ' Melhor tempo pessoal ' +
          ((a.recorde ?? p.recorde) / 1000).toFixed(1).replace('.', ',') +
          ' s.'
        : '') +
      '</p>' +
      (a.dica && !a.visitante && id !== 8
        ? '<p class="pistaProjeto">' + plano.ajuda + '</p>'
        : '') +
      extra +
      html +
      '<div class="linhaProjeto atelier util">' +
      (a.concluido && !a.visitante
        ? go('estrearMapa', animal(id) ? 'Registrar' : 'Estrear', 'check')
        : '') +
      (a.visitante
        ? b('familia', 'Meu desenho', 'users')
        : b('dicaMapa', a.dica ? 'Ocultar dica' : 'Dica', 'lightbulb')) +
      b('vistaMapa', 'Outra vista', 'eye') +
      (!a.visitante ? b('rascunhoMapa', 'Guardar e sair', 'notebook-pen') : '') +
      b('maisMapa', a.mais ? 'Menos' : 'Mais', 'more-horizontal') +
      '</div>' +
      (a.mais
        ? '<div class="linhaProjeto atelier">' +
          b('monoMapa', a.mono ? 'Com cores' : 'Sem cores', 'eye') +
          extras +
          '</div>'
        : '')
    if (antes) trilhas.querySelector('[data-id="' + antes + '"]')?.focus({ preventScroll: true })
  }
  function corrida(tipo) {
    const a = ativo
    a.passo = 0
    a.chao = tipo === 'andar'
    contar = tipo === 'tempo'
    passoInicio = tempo
    if (a.id === 4 && a.inverterVento) {
      const novoVento = a.d.vento === 2 ? 0 : 2
      if (falhaPista(a.id, a.d, novoVento) < 0) a.d.vento = novoVento
      a.inverterVento = false
    }
    a.trajeto = percurso(a.id, a.d)
    const alto = a.trajeto.findIndex((p, i, lista) => {
      if (!i) return false
      const anterior = lista[i - 1]
      return land(p.x, p.z) + p.h - land(anterior.x, anterior.z) - anterior.h > 1.22
    })
    if (alto > 0 && !a.chao) {
      a.passo = -1
      a.selecionado = alto
      a.recado = 'A peça ' + alto + ' ficou alta no terreno. Abaixe ou eleve a anterior.'
      desenhar()
      return
    }
    a.rastro = []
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
    if (ativo?.programa) {
      if (['sairProjeto', 'pause', 'montarPraca', 'voltarMapa'].includes(id)) {
        sair()
        if (id === 'montarPraca') modal(id)
      } else {
        if (id === 'outraCena') trocarAto(ativo.programa, +v)
        if (id === 'vistaLumis') ativo.visor = (ativo.visor + 1) % 3
        if (id === 'pausarLumis') ativo.pausa = !ativo.pausa
        if (id === 'avancarLumis' && ++ativo.programa.passo === 4) trocarAto(ativo.programa, 1)
        desenhar()
      }
      return true
    }
    if (
      !ativo &&
      praca.acao(id, v, (programa) => {
        parar()
        ativo = { programa, passo: -1, id: -1, tempo: 0, visor: 0 }
        container.classList.add('emProjeto')
        dica.hidden = true
        trilhas.hidden = false
        trilhas.scrollTop = 0
        desenhar()
      })
    )
      return true
    if (id === 'lerEco') {
      const j = Number(v)
      if (perto !== 'eco' + j || !marcas[j] || leitura || ativo) return true
      const antes = g.mapa,
        mask = (mapa().bilhetes ?? 0) | (1 << j)
      g.mapa = { ...mapa(), bilhetes: mask }
      if (!save()) {
        g.mapa = antes
        return true
      }
      if (antes?.bilhetes !== mask) void perfil.confirmar()
      invalidar()
      perto = -1
      modal('bilheteIris', undefined, j)
      return true
    }
    if (caminhada !== null && id === 'pausarSol') {
      caminhada = null
      dica.hidden = true
      perto = -1
      toast('Pista guardada no Teatro de sombras.')
      return true
    }
    if (caminhada !== null && id === 'irSol') {
      chegarNaSala(['real', 'biblioteca', 'escada', 'saida'][caminhada])
      return true
    }
    if (caminhada !== null && id === 'tocarSol') {
      if (localSolar !== salasDoSol[caminhada].sala) return true
      const passo = caminhada
      if (passo === 0) {
        const p = pagina(9)
        const d = { ...p.desenhos.rascunho, achados: 1 }
        if (!guardar({ ...p, desenhos: { ...p.desenhos, rascunho: d } })) return true
        caminhada = 1
        perto = -1
        toast('Uma ponta da estrela aponta para os livros.')
        return true
      }
      abrir(9, 'rascunho')
      ativo.d.achados |= 1 << passo
      ativo.mudou = true
      if (passo === 1) ativo.d.etapa = 2
      if (passo === 3) ativo.concluido = true
      ativo.recado = [
        '',
        'Escolha o molde que faltava no trono.',
        'Enquadre a roda e gire a estrela.',
        'A sombra abriu o palco. Escolha o símbolo da festa.',
      ][passo]
      desenhar()
      return true
    }
    if (
      ['segundoMapa', 'ano', 'segredos', 'bestiario', 'museu', 'cartasIris', 'bloqueio'].includes(
        id,
      )
    ) {
      modal(id)
      return true
    }
    if (id === 'boasVindas') {
      modal('boasVindas')
      return true
    }
    if (id === 'pistaLocal') {
      abrir(+v)
      if (ativo) {
        ativo.recado = bilhetes[localDeEntrada] ?? locais[+v].convite
        if (localDeEntrada === '1:1') ativo.visor = 1
      }
      desenhar()
      return true
    }
    if (id === 'abrirProjeto') {
      if (ativo?.mudou && !ativo.visitante && !rascunho()) {
        desenhar()
        return true
      }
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
    const a = ativo
    if (['sairProjeto', 'voltarMapa', 'pause'].includes(id)) {
      if (a?.passo >= 0) {
        voltarPista()
        return true
      }
      if (a?.mudou && !a.visitante && !a.sair) {
        a.sair = id
        desenhar()
        return true
      }
      if (a?.sair) {
        a.sair = null
        desenhar()
        return true
      }
      sair(id === 'voltarMapa')
      return true
    }
    if (area >= 0) {
      if (id === 'vooTopo') visao = visao === 4 ? 0 : 4
      if (id === 'vooGiro') visao = (visao + 1) % 4
      desenhar()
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
      if (a.passo >= 0 && a.passo < 6)
        guiar(
          ponto(a.passo + 1),
          a.chao
            ? 'andar'
            : a.id === 21 && a.passo === 2
              ? 'cipo'
              : a.id === 4
                ? 'impulso'
                : 'saltar',
          a.d.vento - 1,
        )
      return true
    }
    if (a.passo >= 0) return true
    if (id === 'descartar') {
      sair(a.sair === 'voltarMapa')
      return true
    }
    if (id === 'continuar') a.sair = null
    if (id === 'rascunhoMapa') {
      if (rascunho()) {
        sair(a.sair === 'voltarMapa')
        toast('Rascunho guardado no Diário.')
        return true
      }
      a.sair = null
    }
    if (id === 'estrearMapa') publicar()
    if (id === 'maisMapa') {
      a.mais = !a.mais
      trilhas.scrollTop = 0
    }
    if (id === 'monoMapa') a.mono = !a.mono
    if (id === 'vistaMapa') a.visor = (a.visor + 1) % 3
    if (id === 'dicaMapa') a.dica = !a.dica
    if (id === 'fotoMapa' && animal(a.id)) foto(ordem[a.id - 12])
    if (id === 'versaoMapa' || id === 'refazerMapa' || id === 'familia' || id === 'quadro') {
      if (a.mudou && !a.visitante && !rascunho()) {
        desenhar()
        return true
      }
      const alvo = id === 'quadro' ? a.exposicao : a.id
      if (a.visitante) {
        if (id !== 'familia') return true
        // A dupla usa uma cópia. Devolver o controle restaura até a seleção e o ensaio.
        ativo = a.original
        ativo.mais = false
        if (ativo.id === 10) {
          parque.zerar()
          void vitrine.mostrar(ativo)
        }
        trilhas.scrollTop = 0
      } else if (id === 'familia') abrir(alvo, 'atual', a)
      else abrir(alvo, id === 'refazerMapa' ? 'novo' : v)
    }
    if (id === 'oficina') {
      if (v.startsWith('pad')) a.rastro = []
      const antes = JSON.stringify(a.d)
      if (!a.mudou) a.recado = ''
      a.acoes.get(v)?.()
      if (v === 'testar' && a === ativo && a.concluido) trilhas.scrollTop = 0
      if (a.id === 10 && v === 'testar') vitrine.tocar(a)
      if (ativo !== a) return true
      if (antes !== JSON.stringify(a.d) || a.concluido) a.mudou = true
      if (!a.rodar) {
        a.travessia = null
        a.chegou = false
        a.revendo = false
      }
      if (a.visitante && a.concluido)
        a.recado = 'Você conseguiu! Devolva o controle. A criação original continua guardada.'
    }
    desenhar()
    return true
  }
  function tocar(ev, view) {
    const a = ativo
    if (!a || a.programa || a.sair || a.passo >= 0 || ev.button !== 0) return
    const r = view.getBoundingClientRect()
    const p = new T.Vector2(
      ((ev.clientX - r.left) / r.width) * 2 - 1,
      1 - ((ev.clientY - r.top) / r.height) * 2,
    )
    const raio = new T.Raycaster()
    raio.setFromCamera(p, cam)
    const l = locais[a.id]
    if (a.id === 11 && !a.bandeira) {
      const ponto = raio.ray.intersectPlane(
        new T.Plane(new T.Vector3(0, 0, 1), -l.z - 0.31),
        new T.Vector3(),
      )
      if (!ponto) return
      const dx = ponto.x - l.x,
        i = Math.round(dx / 4) + 1
      if (
        i < 0 ||
        i > 2 ||
        Math.abs(dx - (i - 1) * 4) > 1.85 ||
        Math.abs(ponto.y - land(l.x, l.z) - 2) > 1.8
      )
        return
      acao('oficina', 'quadro' + i)
      if (!a.visitante && a.acoes.has('comparar')) acao('oficina', 'comparar')
      return
    }
    const q = raio.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), a.id === 0 || a.id === 2 ? 0 : -land(l.x, l.z)),
      new T.Vector3(),
    )
    if (!q) return
    const dx = q.x - l.x,
      dz = q.z - l.z,
      j = Math.max(0, Math.min(2, Math.round(dx / 3) + 1))
    if (circuito(a.id) && Math.abs(dz) < 19 && Math.abs(dx) < 6) {
      const pontos = percurso(a.id, a.d)
      const k = pontos.reduce(
        (melhor, p, j) => (Math.abs(q.z - p.z) < Math.abs(q.z - pontos[melhor].z) ? j : melhor),
        0,
      )
      a.selecionado = k
      a.d['p' + k] = Math.max(0, Math.min(4, Math.round(dx / 1.7) + 2))
      a.concluido = false
      a.d.ensaio = 0
      a.mudou = true
      a.recado = 'Peça reposicionada. Teste a distância.'
      desenhar()
    } else {
      const chave = {
        0: 'margem',
        1: 'folhas',
        2: a.d.ambiente ? 'alto' : 'baixo',
        5: 'tabuas',
        6: 'solo',
        13: 'tabuas',
        14: 'telhado',
        20: 'telhado',
      }[a.id]
      if (chave && a.acoes.has(chave + j)) acao('oficina', chave + j)
    }
    invalidar()
  }
  function proximidade(u, livreParaJogar, local, sala, torre) {
    localSolar = sala
    if (!livreParaJogar || ativo || area >= 0 || leitura) {
      dica.hidden = true
      return
    }
    if (caminhada !== null) {
      const passo = salasDoSol[caminhada]
      const chegou = sala === passo.sala
      const chave = 'castelo-' + caminhada + sala
      dica.hidden = false
      if (chave !== perto) {
        perto = chave
        dica.innerHTML =
          (chegou ? go('tocarSol', passo.acao, 'star') : b('irSol', passo.pista, 'compass')) +
          b('pausarSol', 'Pausar', 'pause')
      }
      return
    }
    if (torre) {
      dica.hidden = true
      return
    }
    const eco = marcas.findIndex(
      ([x, z], j) => (j < 3 || ponteAberta(g)) && Math.hypot(u.x - x, u.z - z) < 6.4,
    )
    if (eco !== -1) {
      const chave = 'eco' + eco
      dica.hidden = false
      if (chave !== perto) {
        perto = chave
        dica.innerHTML = b(
          'lerEco:' + eco,
          (mapa().bilhetes & (1 << eco) ? 'Reler · ' : 'Investigar · ') + marcas[eco][2],
          'star',
        )
      }
      return
    }
    if (Math.hypot(u.x - 13, u.z - 32.8) < 8.8) {
      dica.hidden = false
      if (perto !== 'praca') {
        perto = 'praca'
        dica.innerHTML =
          b('montarPraca', 'Estreia dos Lumis', 'sparkles') +
          b('abrirProjeto:2', 'Festa das margens', 'star')
      }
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
    const [ilha, destino] = local.split(':').map(Number)
    const vinculo = vinculos[ilha]?.[destino]
    const casa = local === '0:0' || local === '1:0'
    const porLocal = j < 0 && vinculo !== undefined && liberado(vinculo)
    if (porLocal) j = vinculo
    const dobra = (local === '1:2' || local === '1:9') && !!pagina(0).atual && liberado(1)
    const chave = local + '/' + j + '/' + porLocal + dobra
    dica.hidden = j < 0 && !casa && !dobra
    if (chave !== perto) {
      perto = chave
      localDeEntrada = local
      dica.innerHTML = casa
        ? b(
            'boasVindas',
            mapa().ultima === undefined
              ? 'Escolher aventura'
              : previa(pagina(mapa().ultima)) + 'Continuar aventura',
            mapa().ultima === undefined ? 'book-open' : '',
          )
        : j < 0
          ? ''
          : b((porLocal ? 'pistaLocal:' : 'abrirProjeto:') + j, locais[j].nome, locais[j].icone)
      if (dobra) dica.innerHTML += b('abrirProjeto:1', 'Dobra de Íris', 'star')
    }
  }
  function atualizar(u, dt, t, piso) {
    tempo += dt
    if (ativo?.passo >= 0) {
      const a = ativo,
        alvo = ponto(a.passo + 1)
      if (piso && Math.hypot(u.x - alvo.x, u.z - alvo.z) < 1.68 && Math.abs(u.y - alvo.y) < 0.43) {
        a.passo++
        a.tentativa = 0
        if (a.passo === 6) {
          const ms = Math.max(1, Math.min(3600000, Math.round((tempo - passoInicio) * 1000)))
          const p = pagina(a.id)
          const visitas = (a.visitas ?? p.visitas ?? 0) | (a.chao ? 1 : 2)
          const recorde = contar
            ? Math.min(ms, a.recorde ?? p.recorde ?? ms)
            : (a.recorde ?? p.recorde)
          a.inverterVento = a.id === 4
          const passadas = (a.d.ensaio ?? 0) | (a.chao ? 1 : 2)
          a.d.ensaio = passadas
          a.concluido = concluiuPista(a.n, passadas)
          if (!a.visitante) {
            a.mudou = true
            a.recorde = recorde
            a.visitas = visitas
          }
          a.recado =
            (a.concluido
              ? a.visitante
                ? 'Chegou! Devolva o controle.'
                : 'Chegou! Passe o controle ou estreie.'
              : 'Agora teste a outra rota.') +
            (contar ? ' Tempo ' + (ms / 1000).toFixed(1) + ' s.' : '')
          voltarPista()
        } else desenhar()
      } else if (
        Math.hypot(u.x - locais[a.id].x, u.z - locais[a.id].z) > 20 ||
        (!a.chao &&
          piso &&
          u.y < land(u.x, u.z) + 0.065 &&
          Math.hypot(u.x - ponto(a.passo).x, u.z - ponto(a.passo).z) > 1.65)
      )
        reposicionar()
      if (!a.rastro.length || Math.hypot(u.x - a.rastro.at(-1).x, u.z - a.rastro.at(-1).z) > 0.45) {
        a.rastro.push({ x: u.x, z: u.z, y: u.y })
        if (a.rastro.length > 90) a.rastro.shift()
      }
    }
    if (ativo) {
      const a = ativo
      if (!a.pausa) a.tempo += dt
      if (a.travessia && (opts.reduce || a.tempo >= 7)) a.chegou = true
      a.elevador = a.travessia === 'copa' ? Math.min(1, opts.reduce ? 1 : a.tempo / 7) : null
      if (a.fotoPendente != null) {
        if (!a.visitante) foto(a.fotoPendente)
        a.fotoPendente = null
      }
    }
    if (ativo?.programa && !opts.reduce && !ativo.pausa) {
      const p = ativo.programa
      p.tempo += dt
      if (p.tempo >= 12) {
        trocarAto(p, 1)
        desenhar()
      } else if (Math.floor(p.tempo / 3) !== p.fala) desenhar()
    }
    proximaCena =
      !ativo &&
      area < 0 &&
      (Math.hypot(u.x - 13, u.z - 32.8) < 28 ||
        locais.some((l, i) => i >= 12 && i <= 17 && Math.hypot(u.x - l.x, u.z - l.z) < 21))
    pracas.atualizar(
      u,
      opts.reduce ? 0.4 : ativo ? ativo.tempo : t,
      ativo,
      area >= 0,
      opts.reduce,
      praca.cartaz,
    )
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
    const { id, visor } = ativo,
      l = locais[id]
    const lateral = matchMedia('(max-height:520px) and (min-width:560px)').matches
    const util = lateral ? h : Math.max(95, h - trilhas.offsetHeight - 25)
    if (ativo.programa) {
      const a = [0, 0.48, 0][visor],
        e = [0.2, 0.49, 1.17][visor],
        r = Math.max((10 * h) / util, (13 * h) / (lateral ? w * 0.55 : w))
      cam.aspect = w / h
      const y = land(13, 32.8) + 1.91
      cam.position.set(13 + sin(a) * r * cos(e), y + r * sin(e), 32.8 + cos(a) * r * cos(e))
      cam.lookAt(13, y, 32.8)
      cam.setViewOffset(w, h, lateral ? w * 0.21 : 0, (h - util) / 2, w, h)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      return cam
    }
    const ang = [0, 0.79, -0.89][visor],
      elev = id === 10 ? 0.82 : visor === 1 ? 1.12 : circuito(id) ? 0.98 : 0.58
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
    const etapa = ativo.d.etapa,
      piso = parque.piso
    const olhar = (a, b, c, x, y, z) => {
      cam.position.set(a, b, c)
      cam.lookAt(x, y, z)
    }
    if (animal(id)) {
      const az = [0, 0.2, -0.43][visor],
        el = [0.34, 1.11, 0.19][visor]
      const r = Math.max(
        ((id === 13 ? 9.3 : 7.8) * h) / util,
        (12.55 * h) / (lateral ? w * 0.55 : w),
      )
      const foco =
        id === 12 ? LAGO + 0.67 : land(l.x, l.z) + (id === 13 ? 1.37 + ativo.d.altura * 1.46 : 1.05)
      const centro = id === 12 ? l.z - 6.36 : l.z
      olhar(
        l.x + sin(az) * r * cos(el),
        foco + r * sin(el),
        centro + cos(az) * r * cos(el),
        l.x,
        foco,
        centro,
      )
    }
    if (id === 0 && visor === 2) olhar(-41, 2.36, 190, -52, 1, 186)
    if (id === 5 && ativo.chegou && visor === 2)
      olhar(
        l.x + 5,
        land(l.x, l.z) + ativo.d.altura * 1.82 + 5.7,
        l.z + 5,
        l.x + 4,
        land(l.x, l.z) + ativo.d.altura * 1.82 + 2,
        l.z - 1,
      )
    if (id === 9 || id === 22) {
      if (etapa === 1) olhar(112, piso + 10, -85, 112, piso + 5, -96)
      if (etapa === 2) olhar(104, piso + 6.5, -96, 102, piso + 2, -102)
      if (etapa === 3) olhar(102.46, piso + 11, -106, 57, land(57, 9) + 12, 6)
      if (etapa === 4) olhar(112, piso + 8, -68, 112, piso + 1, -80)
    }
    if (id === 10) {
      if (visor === 1) olhar(58, land(57, 9) + 26, 11, 82, land(76, 25) + 5, 31)
      if (visor === 2) olhar(101, piso + 16, -88, 70, land(70, 25) + 7, 20)
    }
    if (id === 11 && !ativo.bandeira && visor === 0)
      olhar(l.x, y + 1.5, l.z + d * 0.77, l.x, y, l.z)
    if (id === 11 && ativo.bandeira) {
      const p = [
        [-13, 60],
        [10, -17],
        [13, 26],
      ][ativo.bandeira - 1]
      if (ativo.bandeira === 1) olhar(p[0], land(...p) + 5, p[1] + 16, p[0], land(...p) + 3, p[1])
      else olhar(p[0] + 20, land(...p) + 19, p[1] + 26, p[0], land(...p) + 7, p[1])
    }
    if (id === 19 && ativo.d.banco) olhar(l.x, y + 1, l.z + 9, l.x, y, l.z - 3)
    cam.setViewOffset(w, h, lateral ? w * 0.21 : 0, (h - util) / 2, w, h)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return cam
  }
  return {
    menu,
    tocar,
    get visitanteCastelo() {
      if ((ativo?.id === 9 || ativo?.id === 22) && [1, 2, 3].includes(ativo.d.etapa))
        return { x: 112, z: -99 }
      return null
    },
    get transicao() {
      return !!ativo?.travessia && !ativo.chegou
    },
    get horario() {
      return ativo && animal(ativo.id) && ativo.d.visitasCampo ? ativo.d.rotina : -1
    },
    get entardecer() {
      return ativo?.id === 10 && ativo.d.dia === 1
    },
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
    get pertoDeCena() {
      return proximaCena
    },
    get animar() {
      return !!ativo && !ativo.pausa
    },
    get atual() {
      return ativo?.id
    },
  }
}
const { sin, cos } = Math
