import type { Consulta, Objeto, Ponto, Posicao } from './contratos'
import type { Diario, Modal } from './interface/tipos'
import { cameraDasOficinas } from './oficinas/camera'
import { corridaDaOficina } from './oficinas/corrida'
import type { Contexto } from './oficinas/painel'
import { criarPainelProjeto } from './oficinas/painelProjeto'
import { publicacao } from './oficinas/publicacao'
import { type Ativo, type Edicao, emPista } from './oficinas/sessao'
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

import { marcas } from './bilhetes'
import { passoSolar, salasDoSol } from './caminhoDoSol'
import { bilhetes } from './caminhosIris'
import { montarPracas } from './cenariosMapa'
import { producao, trocarAto } from './estreia'
import { locais } from './expedicoes'
import { expositor } from './expositor'
import { atualizarTrecho } from './interface/conteudo'
import { diario } from './interface/diario'
import { cultivar, ponteAberta } from './jornada'
import { posicionarEdicao, prepararEdicao } from './oficinas/abrir'
import { acoesDaEdicao } from './oficinas/acoes'
import { paginasDoDiario } from './oficinas/paginas'
import { pistasDoMapa } from './oficinas/proximidade'
import { pertoDaCena, posicionarPassageiro, simularOficina } from './oficinas/quadro'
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
    posicionarPassageiro(avatar, ativo, land, opts.reduce)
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
  let caminhada: number | null = null
  let ativo: Ativo | null = null,
    area = -1,
    visao = 0
  const paginas = paginasDoDiario(g, save)
  const { mapa, pagina, liberado, concluidas, guardar } = paginas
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

  const pistas = pistasDoMapa({ dica, b, go, g, previa, paginas, leitura })
  function abrir(id: number, versao?: string, original?: Edicao) {
    if (!liberado(id)) {
      modal('bloqueio')
      return
    }
    if (leitura) {
      toast('Este perfil está em modo de leitura.')
      return
    }

    const nova = prepararEdicao(id, versao, original, faixa, pagina, livro)
    if (!nova) return
    if (ativo?.id === 10) {
      parque.zerar()
      vitrine.retirar()
    }
    caminhada = null

    ativo = nova.ativo
    if (ativo.id === 10) void vitrine.mostrar(ativo)
    pista.reiniciarRelogio()
    parar()
    const l = locais[id]!
    if (!nova.assinatura) ativo.recado = l.convite
    prepararPisos()
    posicionarEdicao(ativo, place)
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
    pistas.invalidar()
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
      correr: pista.iniciar,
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
  const pista = corridaDaOficina({
    atual: () => ativo,
    land,
    pagina,
    prepararPisos,
    place,
    guiar,
    parar,
    desenhar,
    exibirCircuito: (v) => container.classList.toggle('emCircuito', v),
  })

  const editar = acoesDaEdicao({
    sair,
    abrir,
    atual: () => ativo,
    rascunho,
    publicar,
    toast,
    foto,
    trilhas,
    vitrine,
    desenhar,
    devolver(original) {
      ativo = original
      ativo.mais = false
      if (ativo.id === 10) {
        parque.zerar()
        void vitrine.mostrar(ativo)
      }
    },
  })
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
      if (pistas.perto !== 'eco' + j || !marcas[j] || leitura || ativo) return true
      const antes = g.mapa,
        mask = (mapa().bilhetes ?? 0) | (1 << j)
      g.mapa = { ...mapa(), bilhetes: mask }
      if (!save()) {
        g.mapa = antes
        return true
      }
      if (antes?.bilhetes !== mask) void perfil.confirmar()
      invalidar()
      pistas.invalidar()
      modal('bilheteIris', undefined, j)
      return true
    }
    if (caminhada !== null && id === 'pausarSol') {
      caminhada = null
      dica.hidden = true
      pistas.invalidar()
      toast('Pista guardada no Teatro de sombras.')
      return true
    }
    if (caminhada !== null && id === 'irSol') {
      chegarNaSala(['real', 'biblioteca', 'escada', 'saida'][caminhada]!)
      return true
    }
    if (caminhada !== null && id === 'tocarSol') {
      if (pistas.sala !== salasDoSol[caminhada]!.sala) return true
      const passo = caminhada
      if (passo === 0) {
        const p = pagina(9)
        const d = { ...p.desenhos?.rascunho, achados: 1 }
        if (!guardar({ ...p, desenhos: { ...p.desenhos, rascunho: d } })) return true
        caminhada = 1
        pistas.invalidar()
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
        ativo.recado = bilhetes[pistas.entrada] ?? locais[+v]!.convite
        if (pistas.entrada === '1:1') ativo.visor = 1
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
        pista.voltar()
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
    if (pista.acao(id)) return true

    return editar(a, id, v)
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
    pistas.proximidade(u, livreParaJogar && !ativo && area < 0, local, sala, torre, caminhada)
  }
  function simular(u: Posicao, dt: number, piso: boolean) {
    pista.simular(u, dt, piso)

    simularOficina(ativo, dt, opts.reduce, desenhar)
  }
  function apresentar(u: Ponto, t: number) {
    if (ativo && !ativo.programa && ativo.fotoPendente != null) {
      const a = ativo
      if (!a.visitante) foto(ativo.fotoPendente)
      delete a.fotoPendente
    }

    proximaCena = !ativo && area < 0 && pertoDaCena(u)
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
    oficinas: locais,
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
