import type { Consulta, Objeto, Ponto, Posicao } from './contratos'
import type { Diario, Modal } from './interface/tipos'
import { cameraDasOficinas } from './oficinas/camera'
import type { Contexto } from './oficinas/painel'
import { criarPainelProjeto } from './oficinas/painelProjeto'
import { finalizarPista, ponto } from './oficinas/pista'
import { publicacao } from './oficinas/publicacao'
import { type Ativo, animal, type Edicao, emPista, ordem } from './oficinas/sessao'
import { tocarNoProjeto } from './oficinas/toque'
import type { PerfilAventura } from './sessao'

type Dependencias = Parameters<typeof montarPracas>[0] &
  Diario & {
    perfil: PerfilAventura
    $: Consulta
    container: HTMLElement
    modal: Modal
    save(): boolean
    toast(t: string): void
    place(x: number, z: number): void
    safeLanding(): void
    parar(): void
    retomar(): void
    atualizarHorta(): void
    foto(i: number): void
    guiar(p: Posicao, modo: string, vento?: number): void
    opts: { reduce: boolean }
    leitura: boolean
    invalidar(): void
    chegarNaSala(sala: string): void
  }

import { pista as circuito, emblemas, falhaPista, novaOficina, percurso, resumo } from './autoria'
import { marcas } from './bilhetes'
import { passoSolar, salasDoSol } from './caminhoDoSol'
import { bilhetes, vinculos } from './caminhosIris'
import { montarPracas } from './cenariosMapa'
import { producao, trocarAto } from './estreia'
import { locais } from './expedicoes'
import { expositor } from './expositor'
import { atualizarTrecho } from './interface/conteudo'
import { diario } from './interface/diario'
import { cultivar, ponteAberta } from './jornada'
import { paginasDoDiario } from './oficinas/paginas'
import { pousou } from './regras/atividades'

export function abrirSegundoMapa({
  navegante,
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
}: Dependencias) {
  const vitrine = expositor(scene, land, perfil, () => {
    if (ativo?.id === 10) desenhar()
  })
  const pracas = montarPracas({
    navegante,
    lumi,
    scene,
    land,
    shape,
    cube,
    solid,
    world,
    g,
    parque,
    livro,
  })
  function prepararPisos() {
    pracas.prepararPisos(ativo, opts.reduce)
  }
  function passageiro(avatar: Objeto) {
    const a = ativo
    if (a?.id !== 5 || !a.travessia) return
    const l = locais[5]!,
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
  $('#view').parentElement!.appendChild(trilhas)
  const dica = document.createElement('div')
  dica.id = 'pistaIris'
  $('#view').parentElement!.appendChild(dica)
  const { cam, enquadrar } = cameraDasOficinas(trilhas, land, parque)
  let caminhada: number | null = null,
    localSolar = ''
  let ativo: Ativo | null = null,
    perto: number | string = -1,
    area = -1,
    visao = 0,
    tempo = 0,
    passoInicio = 0,
    contar = false
  const { mapa, pagina, liberado, concluidas, guardar } = paginasDoDiario(g, save)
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
  const { previa, menu } = diario({
    praca,
    faixa,
    mapa,
    pagina,
    liberado,
    concluidas,
    g,
    livro,
    sinais,
    b,
    go,
    leitura,
  })
  function abrir(id: number, versao?: string, original?: Edicao) {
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
    if (
      versao !== undefined &&
      versao !== 'atual' &&
      versao !== 'primeira' &&
      versao !== 'anterior' &&
      versao !== 'novo' &&
      versao !== 'rascunho'
    )
      return
    const qual = versao ?? (p.rascunho ? 'rascunho' : 'atual')
    if (qual === 'rascunho' && !p.rascunho) return
    const f = qual === 'rascunho' ? (p.rascunho?.faixa ?? faixa) : faixa
    const assinatura =
      qual === 'rascunho' ? p.rascunho?.pecas : qual === 'novo' ? undefined : p[qual]
    const oficinaAtual = novaOficina(
      id,
      f,
      assinatura,
      qual === 'novo' ? undefined : p.desenhos?.[qual],
      qual === 'rascunho',
    )
    const { id: projetoId, d } = oficinaAtual
    if (!assinatura && projetoId === 4) d.vento = pagina(3).desenhos?.atual?.vento ?? 1
    if (!assinatura && (projetoId === 7 || projetoId === 8)) {
      const j = livro.colheitas.findIndex(Boolean)
      if (j >= 0) {
        d.cesta = j
        d.festa = 1
      }
    }
    if (projetoId === 22 && !assinatura && pagina(9).desenhos?.atual?.etapa === 4) d.etapa = 4
    if (qual === 'rascunho' && projetoId === 0 && d.marcas & 2) oficinaAtual.etapa = 1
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
    ativo = { ...oficinaAtual, acoes: new Map(), passo: -1, pecas: emblemas(id, d), solo: -1 }
    if (original) {
      ativo.visitante = true
      if (ativo.id === 4 || ativo.id === 21) ativo.d.ensaio = 0
      Object.assign(ativo, { original })
      ativo.recado = circuito(id)
        ? 'Passe o controle. Chegue pelo outro caminho.'
        : 'Passe o controle. Refaça a descoberta sem consultar a dica.'
    }
    if (projetoId === 10) {
      Object.assign(ativo, { arte: qual === 'novo' ? undefined : p.obras?.[qual] })
      void vitrine.mostrar(ativo)
    }
    tempo = 0
    parar()
    const l = locais[id]!
    if (!assinatura) ativo.recado = l.convite
    prepararPisos()
    if (projetoId === 0) place(-34, 177)
    else if (projetoId === 9 && d.etapa) {
      const [x, z]: [number, number] =
        d.etapa === 2 ? [102, -103] : d.etapa === 3 ? [122, -102] : [112, -84]
      place(x, z)
    } else if (projetoId === 2) place(24, 218)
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
    prepararPisos()
    $('#view').classList.remove('grayscale')
    container.classList.remove('emProjeto', 'emCircuito', 'emVoo')
    trilhas.hidden = true
    atualizarTrecho(trilhas, '')
    perto = -1
    atualizarTrecho(dica, '')
    parar()
    retomar()
    if (voltar) modal('segundoMapa')
  }
  const publicador = publicacao(g, pagina, guardar)
  function rascunho() {
    return !!ativo && !ativo.programa && publicador.rascunho(ativo)
  }
  function publicar() {
    if (ativo && !ativo.programa) publicador.publicar(ativo)
  }
  function contexto(ativo: Edicao): Contexto {
    return {
      rioGuardado: pagina(0).desenhos?.atual,
      externo: (linha, botao) => {
        if (ativo.id === 10) vitrine.botoes(ativo, linha, botao)
      },
      livro,
      paginas: concluidas(),
      correr: corrida,
      caminhar() {
        if (!rascunho()) return
        if (ativo.id !== 9 && ativo.id !== 22) return
        const d = ativo.d
        caminhada = passoSolar(d)
        sair()
        chegarNaSala(['patio', 'real', 'biblioteca', 'escada'][caminhada]!)
        toast(salasDoSol[caminhada]!.pista)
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
  const painelProjeto = criarPainelProjeto({
    $,
    b,
    go,
    faixa,
    trilhas,
    invalidar,
    praca,
    opts,
    pagina,
    contexto,
    previa,
    liberado,
  })
  function desenhar() {
    painelProjeto(ativo, area, visao)
  }
  function corrida(tipo: string) {
    const a = ativo
    if (!a || (a.id !== 4 && a.id !== 21)) return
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
      const anterior = lista[i - 1]!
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
  function reposicionar() {
    if (!emPista(ativo)) return
    prepararPisos()
    const p = ponto(land, ativo, ativo.passo)
    place(p.x, p.z)
    guiar(p, 'inicio')
  }
  function voltarPista() {
    if (!ativo || ativo.programa) return
    container.classList.remove('emCircuito')
    parar()
    ativo.passo = -1
    desenhar()
  }
  function acao(id: string, v = '') {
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
      chegarNaSala(['real', 'biblioteca', 'escada', 'saida'][caminhada]!)
      return true
    }
    if (caminhada !== null && id === 'tocarSol') {
      if (localSolar !== salasDoSol[caminhada]!.sala) return true
      const passo = caminhada
      if (passo === 0) {
        const p = pagina(9)
        const d = { ...p.desenhos?.rascunho, achados: 1 }
        if (!guardar({ ...p, desenhos: { ...p.desenhos, rascunho: d } })) return true
        caminhada = 1
        perto = -1
        toast('Uma ponta da estrela aponta para os livros.')
        return true
      }
      abrir(9, 'rascunho')
      if (ativo?.id !== 9) return true
      ativo.d.achados |= 1 << passo
      ativo.mudou = true
      if (passo === 1) ativo.d.etapa = 2
      if (passo === 3) ativo.concluido = true
      ativo.recado = [
        '',
        'Escolha o molde que faltava no trono.',
        'Enquadre a roda e gire a estrela.',
        'A sombra abriu o palco. Escolha o símbolo da festa.',
      ][passo]!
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
        ativo.recado = bilhetes[localDeEntrada] ?? locais[+v]!.convite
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
      if (emPista(a)) {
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
    if (!a) return false
    if (id === 'fimPista') {
      voltarPista()
      return true
    }
    if (id === 'reiniciarMapa') {
      reposicionar()
      return true
    }
    if (id === 'passoMapa') {
      if (emPista(a) && a.passo < 6)
        guiar(
          ponto(land, a, a.passo + 1),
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
    if (id === 'fotoMapa' && animal(a.id)) foto(ordem[a.id - 12]!)
    if (id === 'versaoMapa' || id === 'refazerMapa' || id === 'familia' || id === 'quadro') {
      if (a.mudou && !a.visitante && !rascunho()) {
        desenhar()
        return true
      }
      const alvo = id === 'quadro' ? a.exposicao : a.id
      if (alvo == null) return true
      if (a.visitante) {
        if (id !== 'familia') return true
        // A dupla usa uma cópia. Devolver o controle restaura até a seleção e o ensaio.
        if (!a.original) return true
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
  function tocar(ev: PointerEvent, view: HTMLElement) {
    tocarNoProjeto(ev, view, ativo, cam, land, acao, desenhar, invalidar)
  }
  function proximidade(
    u: Ponto,
    livreParaJogar: boolean,
    local: string,
    sala: string,
    torre: boolean,
  ) {
    localSolar = sala
    if (!livreParaJogar || ativo || area >= 0 || leitura) {
      dica.hidden = true
      return
    }
    if (caminhada !== null) {
      const passo = salasDoSol[caminhada]!
      const chegou = sala === passo.sala
      const chave = 'castelo-' + caminhada + sala
      dica.hidden = false
      if (chave !== perto) {
        perto = chave
        atualizarTrecho(
          dica,
          (chegou ? go('tocarSol', passo.acao, 'star') : b('irSol', passo.pista, 'compass')) +
            b('pausarSol', 'Pausar', 'pause'),
        )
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
        atualizarTrecho(
          dica,
          b(
            'lerEco:' + eco,
            ((mapa().bilhetes ?? 0) & (1 << eco) ? 'Reler · ' : 'Investigar · ') + marcas[eco]![2],
            'star',
          ),
        )
      }
      return
    }
    if (Math.hypot(u.x - 13, u.z - 32.8) < 8.8) {
      dica.hidden = false
      if (perto !== 'praca') {
        perto = 'praca'
        atualizarTrecho(
          dica,
          b('montarPraca', 'Estreia dos Lumis', 'sparkles') +
            b('abrirProjeto:2', 'Festa das margens', 'star'),
        )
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
    const [ilha = -1, destino = -1] = local.split(':').map(Number)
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
      const ultima = mapa().ultima
      atualizarTrecho(
        dica,
        casa
          ? b(
              'boasVindas',
              ultima === undefined
                ? 'Escolher aventura'
                : previa(pagina(ultima)) + 'Continuar aventura',
              ultima === undefined ? 'book-open' : '',
            )
          : j < 0
            ? ''
            : b(
                (porLocal ? 'pistaLocal:' : 'abrirProjeto:') + j,
                locais[j]!.nome,
                locais[j]!.icone,
              ),
      )
      if (dobra) dica.innerHTML += b('abrirProjeto:1', 'Dobra de Íris', 'star')
    }
  }
  function simular(u: Posicao, dt: number, piso: boolean) {
    tempo += dt
    if (emPista(ativo)) {
      const a = ativo,
        alvo = ponto(land, a, a.passo + 1)
      if (pousou(u, alvo, piso)) {
        a.passo++
        a.tentativa = 0
        if (a.passo === 6) {
          finalizarPista(a, pagina(a.id), tempo - passoInicio, contar)
          voltarPista()
        } else desenhar()
      } else if (
        Math.hypot(u.x - locais[a.id]!.x, u.z - locais[a.id]!.z) > 20 ||
        (!a.chao &&
          piso &&
          u.y < land(u.x, u.z) + 0.065 &&
          Math.hypot(u.x - ponto(land, a, a.passo).x, u.z - ponto(land, a, a.passo).z) > 1.65)
      )
        reposicionar()
      if (
        !a.rastro.length ||
        Math.hypot(u.x - a.rastro.at(-1)!.x, u.z - a.rastro.at(-1)!.z) > 0.45
      ) {
        a.rastro.push({ x: u.x, z: u.z, y: u.y })
        if (a.rastro.length > 90) a.rastro.shift()
      }
    }
    if (ativo) {
      const a = ativo
      if (!a.pausa) a.tempo += dt
      if (!a.programa) {
        if (a.travessia && (opts.reduce || a.tempo >= 7)) a.chegou = true
        a.elevador = a.travessia === 'copa' ? Math.min(1, opts.reduce ? 1 : a.tempo / 7) : null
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
  }
  function apresentar(u: Ponto, t: number) {
    if (ativo && !ativo.programa && ativo.fotoPendente != null) {
      const a = ativo
      if (!a.visitante) foto(ativo.fotoPendente)
      delete a.fotoPendente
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
  function camera(w: number, h: number) {
    return enquadrar(w, h, ativo, area, visao)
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
      return !!ativo && !ativo.programa && !!ativo.travessia && !ativo.chegou
    },
    get horario() {
      return ativo && !ativo.programa && 'visitasCampo' in ativo.d && ativo.d.visitasCampo
        ? ativo.d.rotina
        : -1
    },
    get entardecer() {
      return ativo?.id === 10 && ativo.d.dia === 1
    },
    passageiro,
    acao,
    simular,
    prepararPisos,
    apresentar,
    proximidade,
    camera,
    get ocupado() {
      return !!ativo || area >= 0
    },
    get correndo() {
      return emPista(ativo)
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
