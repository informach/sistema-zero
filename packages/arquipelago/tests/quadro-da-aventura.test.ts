import { expect, test } from 'bun:test'
import { LAGUINHO } from '../src/aventura/aguas'
import { teclado } from '../src/aventura/fisica/comandos'
import { criarMovimento } from '../src/aventura/fisica/locomocao'
import { abrirLivro, percurso } from '../src/aventura/jornada'
import { conexaoDaIlha } from '../src/aventura/motor'
import { avaliarEntorno, pomar, registrarPouso } from '../src/aventura/regras/entorno'
import {
  AtividadeAtual,
  ComandosDaTela,
  Descobertas,
  IndicadoresLocais,
} from '../src/aventura/sessao/estado-do-jogador'
import {
  prepararAnimacaoLocal,
  prepararApresentacao,
  prepararEfeitosDoQuadro,
  prepararExibicao,
  prepararRedesenho,
  prepararResolucaoDoQuadro,
} from '../src/aventura/sessao/exibicao'
import { restaurarProgresso } from '../src/aventura/sessao/progresso'
import { prepararProximidade } from '../src/aventura/sessao/proximidade'
import { criarQuadro, prepararLeitura, prepararPassoDoQuadro } from '../src/aventura/sessao/quadro'
import { prepararRetomada } from '../src/aventura/sessao/retomada'
import { controleAnalogico, relogio } from '../src/aventura/simulacao'
import { abrirSinais } from '../src/aventura/sinais'
import { LOTE_DA_CASA_GRANDE } from '../src/sistemas/construcao/lote'

// Exercita o agendador de produção sem instalar globais ou iniciar WebGL.
function bancada(desenho: 'nenhum' | 'normal' | 'intercalado' | 'semCena' = 'nenhum') {
  let quadro = 0
  const sim = relogio()
  const atividade = new AtividadeAtual()
  const estado = {
    acao: false,
    pulo: false,
    oculto: false,
    pausa: false,
    modal: false,
    acoes: [] as string[],
    passos: 0,
    desenhos: 0,
    eixo: 0,
    proximidades: 0,
    posicoes: 0,
    aoAgir: () => {},
    aoAvancar: () => {},
    aoChegar: () => {},
    aoGuardar: () => {},
  }
  const ciclo = {
    time: 0,
    ultimaPosicao: 0,
    painel: {
      semCena: desenho === 'semCena',
      qualidadeFixa: true,
      iniciar() {},
      tempo: (dt: number) => dt,
      redesenhar: () => false,
      repouso() {},
    },
  }
  const ac = new AbortController()
  const controle = controleAnalogico()
  const mov = criarMovimento()
  const entradas = teclado()
  const comandos = new ComandosDaTela()
  const janela = {
    agendar: () => 1,
    oculto: () => estado.oculto,
    lerControle: () => ({
      axes: [estado.eixo, 0, 0],
      buttons: [{ pressed: estado.pulo }, { pressed: estado.acao }],
    }),
  }
  const user = { x: 0, y: 1, z: -350, angle: 0, vy: 0 }
  const editor = { editing: false, visitandoObra: false }
  // A apresentação apenas conta quadros. O relógio e os comandos são os do cliente.
  const deps = {
    ciclo,
    atividade,
    comandos,
    controle,
    mov,
    entradas,
    sim,
    visao: { personalizado: {} },
    g: { phase: 0 },
    indicadores: {},
    editor,
    lugaresDaIlha: {},
    rotina: {},
    opts: { reduce: true },
    destinos: [],
    perfil: { pausa: () => estado.pausa, signal: ac.signal },
    dlg: {
      get open() {
        return estado.modal
      },
      close() {
        estado.modal = false
      },
    },
    modoAtual: () => (atividade.ride ? 'passeio' : editor.editing ? 'construir' : 'livre'),
    executarEntrada(e: { tipo: string; id?: string }) {
      estado.acoes.push(e.id ?? e.tipo)
      if (e.tipo !== 'pular') estado.aoAgir()
      return true
    },
    passoDaAventura(dt: number) {
      estado.passos++
      ciclo.time += dt
      estado.aoAvancar()
    },
    user,
    island: () => 0,
    lotX: 0,
    lotZ: () => 0,
    buildings: [{ plan: { dentro: new Set() } }],
    desenhar: () => desenho === 'normal' || (desenho === 'intercalado' && ++quadro % 3 === 0),
    apresentarCorpo: () => user,
    animarIlhas() {},
    orientarBusca() {},
    posicionarCamera() {},
    iluminarVale() {},
    ajustarVista() {},
    renderizar() {
      estado.desenhos++
    },
    pose: { reset() {} },
    apoio: { reset() {} },

    sincronizar: () => sim.pausar(),
    proximity() {
      estado.proximidades++
      estado.aoChegar()
    },
    remember() {
      estado.posicoes++
      estado.aoGuardar()
    },
  }
  const { lerControle, interromper, consumirBotoes } = prepararLeitura(
    deps as unknown as Parameters<typeof prepararLeitura>[0],
    janela,
  )
  const passo = prepararPassoDoQuadro({ ...deps, interromper } as unknown as Parameters<
    typeof prepararPassoDoQuadro
  >[0])
  const precisaRedesenhar = prepararRedesenho(
    deps as unknown as Parameters<typeof prepararRedesenho>[0],
  )
  const entregarEfeitos = prepararEfeitosDoQuadro(
    deps as unknown as Parameters<typeof prepararEfeitosDoQuadro>[0],
  )
  const ambienteAnimado = prepararAnimacaoLocal(
    deps as unknown as Parameters<typeof prepararAnimacaoLocal>[0],
  )
  const ajustarResolucao = prepararResolucaoDoQuadro(
    deps as unknown as Parameters<typeof prepararResolucaoDoQuadro>[0],
  )
  const exibir = prepararExibicao(deps as unknown as Parameters<typeof prepararExibicao>[0])
  const apresentar = prepararApresentacao({
    ...deps,
    ambienteAnimado,
    ajustarResolucao,
    exibir,
  } as unknown as Parameters<typeof prepararApresentacao>[0])
  const { tick } = criarQuadro(
    {
      ...deps,
      lerControle,
      interromper,
      consumirBotoes,
      passo,
      precisaRedesenhar,
      entregarEfeitos,
      apresentar,
    } as unknown as Parameters<typeof criarQuadro>[0],
    janela,
  )
  tick(0)
  return { estado, sim, tick, atividade, ac, mov, entradas, comandos, user, controle, editor }
}
for (const hz of [30, 60, 120, 144]) {
  test(`ação mantida e sem alvo a ${hz} Hz preserva os 600 passos e o checkpoint em repouso`, () => {
    const { tick, estado, sim } = bancada()
    for (let i = 1; i <= 10 * hz; i++) {
      estado.acao = i >= hz / 2 && i <= hz
      tick((i * 1000) / hz)
    }
    expect(estado.acoes).toEqual(['interagir'])
    expect(estado.passos).toBe(600)
    expect(sim.tick).toBe(600)
    expect(sim.perdidos).toBe(0)
    expect(sim.segundosCortados).toBe(0)
    expect(estado.proximidades).toBe(600)
    expect(estado.posicoes).toBe(1)
  })
}
test('toque curto entre passos aguarda o passo, ação precede o pulo, eixos não repetem botões', () => {
  const { tick, estado } = bancada()
  estado.acao = estado.pulo = true
  tick(7)
  expect(estado.acoes).toEqual([])
  estado.acao = estado.pulo = false
  tick(54)
  expect(estado.acoes).toEqual(['interagir', 'pular'])
  expect(estado.passos).toBe(3)
})
test('abrir diálogo cancela pulo simultâneo, saldo e comandos antigos, sem salto na volta', () => {
  const { tick, estado, sim, entradas, comandos, mov } = bancada()
  estado.aoAgir = () => {
    estado.modal = true
  }
  estado.acao = estado.pulo = true
  entradas.receber('w', true)
  mov.tapJump = true
  comandos.joy = [1, 1]
  tick(70)
  expect(sim.tick).toBe(0)
  expect(entradas.pendente).toBeFalse()
  expect(comandos.joy).toEqual([0, 0])
  expect(mov.tapJump).toBeFalse()
  estado.modal = false
  tick(30000)
  tick(30017)
  expect(estado.passos).toBe(1)
  expect(estado.acoes).toEqual(['interagir'])
  expect(sim.perdidos).toBe(0)
  expect(sim.segundosCortados).toBe(0)
})
test('sair do passeio não usa o saldo nem pula na chegada', () => {
  const { tick, estado, atividade, sim } = bancada()
  atividade.ride = { type: 'cross', t: 0 }
  estado.aoAgir = () => {
    atividade.ride = null
    sim.pausar()
  }
  estado.acao = estado.pulo = true
  tick(51)
  tick(68)
  tick(85)
  expect(estado.acoes).toEqual(['exitride'])
  expect(estado.passos).toBe(1)
})
test('pausa do perfil e suspensão invalidam a intenção de um quadro sem passo', () => {
  for (const motivo of ['pausa', 'oculto'] as const) {
    const { tick, estado, sim } = bancada()
    estado.acao = true
    tick(6)
    estado.acao = false
    estado[motivo] = true
    tick(12)
    estado[motivo] = false
    tick(30000)
    tick(30017)
    expect(estado.acoes).toEqual([])
    expect(sim.tick).toBe(1)
    expect(sim.segundosCortados).toBe(0)
  }
})
test('encerrar sessão dentro da ação impede passos e efeitos tardios', () => {
  const { tick, estado, ac } = bancada()
  estado.acao = true
  estado.aoAgir = () => ac.abort()
  tick(55)
  tick(90)
  expect(estado.passos).toBe(0)
  expect(estado.proximidades).toBe(0)
})
test('a abertura de página no primeiro pouso interrompe os passos restantes', () => {
  const { tick, estado } = bancada()
  estado.aoChegar = () => {
    estado.modal = true
  }
  tick(70)
  expect([estado.passos, estado.proximidades]).toEqual([1, 1])
})

test('dois toques antes da integração são consumidos em passos distintos, com eixos mantidos', () => {
  const { tick, estado, controle } = bancada()
  const comandos: number[] = [],
    eixos: number[] = []
  estado.aoAgir = () => comandos.push(estado.passos)
  estado.aoAvancar = () => eixos.push(controle.x)
  estado.eixo = 1
  estado.acao = true
  tick(4)
  estado.acao = false
  tick(8)
  estado.acao = true
  tick(12)
  tick(51)
  expect(comandos).toEqual([0, 1])
  expect(eixos).toEqual([1, 1, 1])
})

test('editor e teleporte não entregam comandos antigos ao modo livre', () => {
  const { tick, estado, editor, sim } = bancada()
  estado.acao = true
  tick(6)
  editor.editing = true
  tick(18)
  editor.editing = false
  tick(35)
  estado.acao = false
  tick(37)
  estado.acao = true
  tick(41)
  sim.pausar()
  tick(48)
  tick(69)
  expect(estado.acoes).toEqual([])
  expect(sim.pausas).toBe(1)
  expect(sim.perdidos).toBe(0)
})

test('travessia a pé em intervalos irregulares preserva a fase, as dicas e a posição sem depender da cena', () => {
  const amostras = []
  const { origem, destino } = conexaoDaIlha('bosque')
  for (const desenho of ['normal', 'intercalado', 'nenhum', 'semCena'] as const) {
    const { estado, tick, atividade, mov, user, sim } = bancada(desenho)
    const g = restaurarProgresso({ faixa: 'faisca' }, { ...LOTE_DA_CASA_GRANDE, ocupadas: [] })
    g.phase = 5
    const livro = abrirLivro(g)
    const indicadores = new IndicadoresLocais()
    const gravacoes: number[] = [],
      rotulos: string[] = []
    const { proximity } = prepararProximidade({
      atividade,
      mov,
      user,
      indicadores,
      g,
      livro,
      sinais: abrirSinais(livro),
      descobertas: new Descobertas(),
      rotina: { cuidados: { energia: 100, fome: 100, diversao: 100 } },
      roteiro: { limparDica() {} },
      regiao: {
        tokens: [],
        moradores: [],
        inicio: origem.z,
        fim: destino.z,
        offset: (i) => -700 * i,
      },
      island: () => 1,
      toast() {},
      atualizarPomar() {},
      detectarSalto: () => false,
      save() {
        gravacoes.push(estado.passos)
        return true
      },
      renderHUD() {
        rotulos.push(indicadores.nearLabel)
      },
    })
    estado.aoAvancar = () => {
      user.z = destino.z + Math.max(0, 200 - estado.passos) / 10
    }
    estado.aoChegar = () => proximity()
    for (let t = 0; t < 10000; t += 100) for (const delta of [4, 12, 50, 59, 100]) tick(t + delta)
    expect(gravacoes).toEqual([200])
    expect(rotulos).toEqual(['Ponte do Bosque', 'Ponte'])
    expect(estado.desenhos).toBe(desenho === 'normal' ? 501 : desenho === 'intercalado' ? 167 : 0)
    amostras.push([sim.tick, sim.perdidos, g.phase, estado.posicoes, user.z])
  }
  expect(amostras).toEqual(Array(4).fill([600, 0, 6, 1, destino.z]))
})

test('cada pista reconhece seis pousos em ordem e uma página, inclusive com contato de um só passo', () => {
  const livro = abrirLivro({ farm: 0 })
  const pista = new Descobertas()
  for (const i of [0, 1]) {
    const plataformas = percurso(i).map(({ x, z, h, largura }) => ({ x, z, y: h, largura }))
    const pousar = (j: number, chao = true) =>
      registrarPouso(plataformas[j]!, i, chao, plataformas, pista, livro)
    expect(pousar(2)).toBe('mudou')
    expect(livro.saltos[i]).toBe(0)
    for (let j = 1; j <= 6; j++) {
      pousar(j, false)
      expect(livro.saltos[i]).toBe(j - 1)
      const resultado = pousar(j)
      expect(resultado).toBe(j === 6 ? 'pagina' : 'avancou')
      if (resultado === 'pagina') livro.paginas.push(i * 3)
      expect(pousar(j)).toBe('igual')
      expect(livro.saltos[i]).toBe(j)
    }
    pousar(6, false)
    expect(pousar(6)).toBe('mudou')
    livro.saltos[i] = 5
    pousar(6, false)
    expect(pousar(6)).toBe('repetiu')
  }
  expect(livro.paginas).toEqual([0, 3])
})

test('sem cena, guarda o solo seco arredondado uma vez e ignora água, obra e torre', () => {
  const { tick, estado, user, atividade, mov, editor } = bancada('semCena')
  const g = restaurarProgresso({ faixa: 'faisca' }, { ...LOTE_DA_CASA_GRANDE, ocupadas: [] })
  const gravacoes: (typeof g.pos)[] = []
  const deps = {
    g,
    user,
    mov,
    editor,
    atividade,
    ciclo: { loaded: true },
    lugaresDaIlha: {},
    dry: () => true,
    land: () => 1,
    save() {
      gravacoes.push(g.pos)
      return true
    },
  }
  const { remember } = prepararRetomada(deps as unknown as Parameters<typeof prepararRetomada>[0])
  estado.aoGuardar = remember
  user.x = -4.814
  user.z = 46.409
  mov.yaw = -0.62
  for (let i = 1; i <= 900; i++) tick((i * 1000) / 60)
  expect(estado.posicoes).toBe(2)
  const esperada: [number, number, number] = [-4.81, 46.41, -0.62]
  expect(gravacoes).toEqual([esperada])
  user.x = -6
  mov.molhado = true
  remember()
  mov.molhado = false
  editor.visitandoObra = true
  remember()
  editor.visitandoObra = false
  atividade.naTorre = true
  remember()
  expect(gravacoes).toHaveLength(1)
  expect(
    restaurarProgresso({ faixa: 'faisca', estado: g }, { ...LOTE_DA_CASA_GRANDE, ocupadas: [] })
      .pos,
  ).toEqual(esperada)
})

test('alvos usam as âncoras do pomar, o inventário e a altura de embarque, sem malhas', () => {
  const posicao = { ...pomar[0], y: 1 }
  const regiao = {
    tokens: [posicao, posicao],
    moradores: [posicao],
    inicio: -200,
    fim: -440,
    offset: () => 0,
  }
  const estado = {
    encontrados: [1],
    acesos: [],
    paginas: [],
    fruta: 0,
    diversao: 50,
    naTorre: false,
    molhado: false,
    castelo: false,
  }
  const perto = avaliarEntorno(regiao, posicao, 0, estado)
  expect([perto.site, perto.frutaPerto, perto.tok, perto.pet]).toEqual(['0:7', true, 0, 0])
  expect(
    avaliarEntorno(regiao, { ...posicao, x: posicao.x + 3 }, 0, { ...estado, diversao: 10 })
      .frutaPerto,
  ).toBeFalse()
  const roda = { x: 57, z: 6.42, y: LAGUINHO.piso + 1.5 }
  expect(avaliarEntorno(regiao, roda, 0, estado).acao).toBe('Girar a roda')
  expect(avaliarEntorno(regiao, { ...roda, y: roda.y + 5 }, 0, estado).acao).toBe('')
})

test('troca de modo sem teleporte também descarta o saldo e o pulo', () => {
  const { tick, estado, atividade, sim } = bancada()
  estado.acao = estado.pulo = true
  estado.aoAgir = () => {
    atividade.ride = { type: 'cross', t: 0 }
  }
  tick(68)
  expect(estado.acoes).toEqual(['interagir'])
  expect(sim.tick).toBe(0)
  expect(sim.pausas).toBe(1)
  expect(sim.perdidos).toBe(0)
})
