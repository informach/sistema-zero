import { PASSO_SEGUNDOS } from '../engine/tempo'
import type { Faixa, Jogador, Objeto, Ponto, Posicao, Volume } from './contratos'
import type { MundoDasIlhas } from './fisica/mundo'
import { parametrosDasIlhas } from './parametros'

type XYZ = [number, number, number]
type Contato = [...XYZ, ...XYZ]
interface Registro {
  tick: number
  p: XYZ
  v: XYZ
  teclas: string[]
  joy: number[]
  salto: boolean
  yaw: number
  apoio: boolean
  contatos: Contato[]
  formas: (number | null)[]
  modo: string
}
type Dependencias = ReturnType<MundoDasIlhas['criarAvatar']> & {
  origemCarga: number
  meta: number
  batch: ReturnType<typeof import('./apresentacao/instancias').lotesDeInstancias>
  files: Parameters<typeof dependenciasDaCena>[1]
  solids: Volume[]
  visibilidade: ReturnType<typeof import('./apresentacao/instancias').instancias>
  scene: T.Scene
  world: MundoDasIlhas
  terreno: import('./contratos').Terreno
  renderer: T.WebGLRenderer
  container: HTMLElement
  signal: AbortSignal
  sim: ReturnType<typeof import('./simulacao').relogio>
  faixa: Faixa
  carga: Awaited<ReturnType<typeof import('./recursos/acervo').carregarAcervo>> & {
    fatias: import('./recursos/etapas').PerfilDaMontagem
    etapasMs: Partial<Record<import('./recursos/etapas').Etapa, number>>
    montagem: number
  }
}

import * as T from 'three'
import { amostras, distribuicao } from '../engine/medidas'
import { acompanhar, referencia } from './diagnostico/cenario'
import { custosDaCena } from './diagnostico/custos'
import { dependenciasDaCena } from './diagnostico/dependencias'
import { desenharMedidas, ehSensor, marcarSensor } from './diagnostico/formas'
import { registrarPose } from './diagnostico/poses'
import { sementes } from './ilhas/sementes'

// Coleta por adesão. O arquivo fica no aparelho e contém só comandos e coordenadas.
export function inspecao({
  origemCarga,
  meta,
  batch,
  files,
  solids,
  visibilidade,
  scene,
  world,
  terreno,
  renderer,
  container,
  signal,
  controller,
  body,
  sim,
  faixa,
  carga,
}: Dependencias) {
  const parametros = new URLSearchParams(location.search)
  const qualidadeFixa = location.hostname === 'localhost' && parametros.has('qualidadeFixa')
  const item = acompanhar(batch, parametros.get('seguirModelo'))
  visibilidade.observar(item)
  const referenciaInicial = parametros.has('registrarCena') ? referencia(batch, solids) : undefined
  const custosCena = custosDaCena()
  world.medirConsulta = (ms) => {
    custosCena.quadro.consultas += ms
  }
  const dependencias = referenciaInicial ? dependenciasDaCena(scene, files, batch) : undefined
  const painel = document.createElement('div')
  painel.style.cssText =
    'position:absolute;left:8px;top:62px;z-index:90;padding:8px;border-radius:12px;background:#082254ed;color:white;font:12px monospace;pointer-events:auto'
  const dados = document.createElement('pre')
  painel.append(dados)
  container.append(painel)
  const botao = (nome: string, acao: () => void) => {
    const b = document.createElement('button')
    b.textContent = nome
    b.onclick = acao
    painel.append(b)
    return b
  }
  const origem = origemCarga
  let atualizar = true,
    pausado = false,
    um = false,
    ultimo = 0,
    base = 0,
    fisica = 0,
    desenho = 0,
    logica = 0,
    gpu = 0,
    consulta: WebGLQuery | null = null,
    entrada = 0
  const gl = renderer.getContext()
  if (!('createQuery' in gl)) throw Error('A inspeção precisa de WebGL 2')
  // Cronometrar apenas a parte síncrona da submissão de shaders na CPU.
  // O tempo de execução da GPU vem de uma consulta distinta, se suportada.
  const shaders = { compilar: 0, vincular: 0, programas: 0 }
  for (const [nome, campo] of [
    ['compileShader', 'compilar'],
    ['linkProgram', 'vincular'],
  ] as const) {
    const original = gl[nome]
    const medir = (alvo: WebGLShader | WebGLProgram) => {
      const inicio = performance.now()
      try {
        return original.call(gl, alvo)
      } finally {
        shaders[campo] += performance.now() - inicio
        if (campo === 'vincular') shaders.programas++
      }
    }
    try {
      gl[nome] = medir
    } catch {
      continue
    }
    signal.addEventListener(
      'abort',
      () => {
        if (gl[nome] === medir) gl[nome] = original
      },
      { once: true },
    )
  }
  let timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const trilha: [...XYZ, ...XYZ, string][] = [],
    tempos: number[] = [],
    correcoes = amostras<{ tick: number; posicao: number[]; piso: number; modo: string }>(64),
    registros = amostras<Registro>(3600),
    custos = amostras(1800)
  const quadros = distribuicao(),
    custosFisica = distribuicao(),
    apresentados = distribuicao()
  let anterior: number | undefined,
    esperas = 0,
    primeiraImagem: number | undefined,
    primeiraEntrada: number | undefined
  const medirEntrada = () => {
    primeiraEntrada ??= performance.now() - origem
  }
  for (const evento of ['keydown', 'pointerdown'])
    window.addEventListener(evento, medirEntrada, { signal, once: true })
  const pausa = botao('Pausar', () => {
    pausado = !pausado
    pausa.textContent = pausado ? 'Retomar' : 'Pausar'
    sim.pausar()
  })
  botao('+1 passo', () => {
    pausado = um = true
    pausa.textContent = 'Retomar'
  })
  const linhas = new T.LineSegments(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthTest: false,
    }),
  )
  linhas.frustumCulled = false
  linhas.renderOrder = 999
  const eixo = new T.AxesHelper(1.6)
  scene.add(linhas, eixo)
  const legenda = document.createElement('small')
  legenda.textContent =
    'Sonda laranja · normal vermelha · apoio verde · velocidade em ¼ s branca · água azul · sensor rosa'
  painel.append(legenda)
  botao('Formas', () => {
    atualizar = true
    eixo.visible = linhas.visible = !linhas.visible
    legenda.hidden = !linhas.visible
  })
  let modelo: Objeto | undefined, enquadramento: T.Camera | undefined
  if (parametros.has('poses')) {
    legenda.hidden = true
    linhas.visible = eixo.visible = false
    botao('Fotos da pose', () => {
      if (modelo && enquadramento && !renderer.getContext().isContextLost())
        registrarPose(renderer, scene, enquadramento, modelo, sim.tick, modo)
    })
  }
  botao('Exportar', () => {
    const link = document.createElement('a')
    link.download = 'arquipelago-ensaio.json'
    link.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            versao: 3,
            referencia: referenciaInicial,
            dependencias,
            objeto: item?.exportar(),
            cliente: import.meta.url.split('/').pop()?.split('?')[0],
            carga,
            shaders,
            primeiraImagem,
            primeiraEntrada,
            esperas,
            motor: { three: T.REVISION, rapier: '0.19.2' },
            meta,
            quadros: quadros.resumo(),
            fisicaMs: custosFisica.resumo(),
            corteMs: sim.segundosCortados * 1000,
            apresentados: apresentados.resumo(),
            descartados: sim.perdidos,
            pausas: sim.pausas,
            correcoes: correcoes.valores(),
            cena: custosCena.resumo(),
            recursos: {
              ...renderer.info.memory,
              programas: renderer.info.programs?.length,
              formas: world.colliders.len(),
            },
            custos: custos.valores(),
            faixa,
            passo: PASSO_SEGUNDOS,
            parametros: parametrosDasIlhas.revisao,
            qualidadeFixa,
            semente: sementes.ceu,
            sementes,
            piores: tempos
              .slice()
              .sort((a, b) => b - a)
              .slice(0, 5),
            tela: [innerWidth, innerHeight, renderer.getPixelRatio()],
            registros: registros.valores(),
            trilha,
            tempos,
          }),
        ],
        { type: 'application/json' },
      ),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })
  signal.addEventListener(
    'abort',
    () => {
      world.medirConsulta = undefined
      painel.remove()
      if (consulta) gl.deleteQuery(consulta)
    },
    { once: true },
  )
  const xyz = (p: Posicao): XYZ => [p.x, p.y, p.z]
  const pos = new T.Vector3()
  // A ordem das formas faz parte da referência da cena. Handles do Rapier
  // podem mudar ao remontar uma região e não identificam o mesmo obstáculo.
  const ids = new WeakMap(solids.map(({ hit }, i) => [hit, i]))
  const contatos: Contato[] = []
  let modo = 'livre'
  return {
    custosCena,
    // Prova local de que a progressão não depende da apresentação da cena.
    qualidadeFixa,
    semCena: location.hostname === 'localhost' && parametros.has('semCena'),
    get parado() {
      return pausado && !um
    },
    redesenhar() {
      const pediu = atualizar
      atualizar = false
      return pediu
    },
    tempo(dt: number) {
      if (!um) return dt
      atualizar = true
      um = false
      sim.pausar()
      return PASSO_SEGUNDOS
    },
    restaurar(novoRenderizador: T.WebGLRenderer) {
      renderer = novoRenderizador
      consulta = null
      entrada = 0
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    },
    repouso() {
      esperas++
      anterior = undefined
    },
    iniciar(dt: number) {
      if (dt) quadros.adicionar(dt * 1000)
      base = performance.now()
      custosCena.iniciar()
      fisica = 0
    },
    medirFisica(inicio: number) {
      const ms = performance.now() - inicio
      fisica += ms
      custosFisica.adicionar(ms)
    },
    corrigirQueda(u: Ponto & { y: number }, piso: number, modo: string) {
      correcoes.adicionar({ tick: sim.tick, posicao: [u.x, u.y, u.z], piso, modo })
    },
    passo(
      u: Jogador,
      v: Ponto,
      io: object,
      joy: number[],
      salto: boolean,
      yaw: number,
      apoio: boolean,
      modoAtual: string,
    ) {
      if (pausado) dados.dataset.pose = JSON.stringify([u.x, u.y, u.z, yaw, sim.tick])
      contatos.length = 0
      const formas: (number | null)[] = []
      for (let i = 0; i < controller.numComputedCollisions(); i++) {
        const c = controller.computedCollision(i)
        if (!c) continue
        formas.push(c.collider ? (ids.get(c.collider) ?? null) : null)
        contatos.push([...xyz(c.witness1), ...xyz(c.normal1)])
      }
      registros.adicionar({
        tick: sim.tick,
        p: xyz(u),
        v: [v.x, u.vy, v.z],
        teclas: Object.keys(io).filter((k) => /^(?:[wasdqr]|arrow(?:up|down|right|left))$/.test(k)),
        joy,
        salto,
        yaw,
        apoio,
        contatos: contatos.slice(),
        formas,
        modo: modoAtual,
      })
    },
    antes(hero: Objeto, camera: T.Camera, estado: string) {
      modelo = hero
      enquadramento = camera
      modo = estado
      item?.registrar(sim.tick, camera)
      hero.getWorldPosition(pos)
      eixo.position.copy(pos)
      hero.getWorldQuaternion(eixo.quaternion)
      trilha.push([...xyz(pos), ...xyz(camera.position), modo])
      if (trilha.length > 300) trilha.shift()
      if (linhas.visible) {
        const sensores: import('@dimforge/rapier3d-compat').Collider[] = []
        const buffers = world.debugRender(undefined, (c) => {
          const p = c.translation()
          if (c === body) return true
          if (Math.hypot(p.x - pos.x, p.z - pos.z) >= 27 || c.shapeType() === 6) return false
          if (ehSensor(c)) sensores.push(c)
          return true
        })
        const vertices = Array.from(buffers.vertices),
          cores = Array.from(buffers.colors)
        const segmento = (a: number[], b: number[], r: number, g: number, az: number) => {
          vertices.push(...a, ...b)
          cores.push(r, g, az, 1, r, g, az, 1)
        }
        const ultimoPasso = registros.ultimo()
        if (ultimoPasso) desenharMedidas(world, body, terreno, ultimoPasso, segmento)
        for (const sensor of sensores) marcarSensor(sensor, segmento)
        for (const [x, y, z, n, m, l] of contatos)
          segmento([x, y, z], [x + n, y + m, z + l], 1, 0, 0.2)
        segmento(xyz(pos), xyz(camera.position), 1, 1, 0)
        for (let i = 1; i < trilha.length; i++) {
          const a = trilha[i - 1]!,
            b = trilha[i]!
          if (Math.hypot(a[0] - b[0], a[2] - b[2]) < 2)
            segmento([a[0], a[1], a[2]], [b[0], b[1], b[2]], 0, 1, 1)
        }
        linhas.geometry.dispose()
        linhas.geometry = new T.BufferGeometry()
        linhas.geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
        linhas.geometry.setAttribute('color', new T.Float32BufferAttribute(cores, 4))
      }
      logica = performance.now() - base - fisica
      gpu = 0
      if (timer) {
        if (consulta && gl.getQueryParameter(consulta, gl.QUERY_RESULT_AVAILABLE)) {
          if (!gl.getParameter(timer.GPU_DISJOINT_EXT))
            gpu = gl.getQueryParameter(consulta, gl.QUERY_RESULT) / 1e6
          gl.deleteQuery(consulta)
          consulta = null
        }
        if (!consulta) {
          consulta = gl.createQuery()
          if (consulta) {
            gl.beginQuery(timer.TIME_ELAPSED_EXT, consulta)
            entrada = 1
          }
        }
      }
      base = performance.now()
    },
    fim(dt: number, sombra: string) {
      if (entrada) {
        gl.endQuery(timer.TIME_ELAPSED_EXT)
        entrada = 0
      }
      desenho = performance.now() - base
      const atualizada = !!sombra && !renderer.shadowMap.needsUpdate
      custosCena.sombra(sombra, atualizada)
      const agora = performance.now()
      primeiraImagem ??= agora - origem
      if (anterior !== undefined && dt) apresentados.adicionar(agora - anterior)
      anterior = agora
      custos.adicionar({
        ...custosCena.quadro,
        sombra,
        atualizada,
        passo: sim.tick,
        modo,
        fisica,
        logica,
        desenho,
        gpu: gpu || null,
        chamadas: renderer.info.render.calls,
        triangulos: renderer.info.render.triangles,
        dpr: renderer.getPixelRatio(),
        desdeInicioMs: agora - origem,
      })
      if (dt) tempos.push(dt * 1000)
      if (tempos.length > 600) tempos.shift()
      if (agora - ultimo < 300 && !pausado) return
      ultimo = agora
      const t = tempos.slice().sort((a, b) => a - b)
      const p = (q: number) => (t[Math.floor(t.length * q)] || 0).toFixed(1)
      const { render, memory } = renderer.info
      const r = registros.ultimo()
      dados.textContent = [
        modo + ' · ' + sim.tick + ' · descartados ' + sim.perdidos,
        'FPS ' +
          Math.round((1000 * t.length) / (t.reduce((a, b) => a + b, 0) || 1)) +
          ' · p95 ' +
          p(0.95) +
          ' · p99 ' +
          p(0.99) +
          ' ms',
        'Lógica / física / desenho / GPU (ms)',
        [logica, fisica, desenho, gpu].map((n) => (n ? n.toFixed(2) : '–')).join(' / '),
        render.calls + ' chamadas · ' + render.triangles + ' triângulos',
        memory.geometries + ' geometrias · ' + memory.textures + ' texturas',
        'v ' +
          (r?.v.map((n) => n.toFixed(2)).join(' ') ?? '–') +
          ' · ' +
          (r?.apoio ? 'apoio' : 'ar'),
        contatos.length + ' contatos · ' + Math.round((agora - origem) / 1000) + ' s',
      ].join('\n')
    },
  }
}
