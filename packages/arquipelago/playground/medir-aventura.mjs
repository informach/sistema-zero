import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function percentis(valores) {
  const ordenados = valores.filter(Number.isFinite).sort((x, y) => x - y)
  const p = (q) => ordenados[Math.ceil(ordenados.length * q) - 1] ?? null
  return { n: ordenados.length, p50: p(0.5), p95: p(0.95), p99: p(0.99) }
}

export async function medir({ p, c, seq, coletar, faixa, versao, fria, quente }) {
  const destino = process.env.EVIDENCIAS
  const ilha = Number(process.env.ILHA ?? 0)
  const distrito = Number(process.env.DISTRITO ?? 0)
  const aquecimento = Number(process.env.AQUECER ?? 15)
  const segundos = Number(process.env.MEDIR ?? 90)
  assert.ok(
    destino &&
      [0, 1].includes(ilha) &&
      Number.isInteger(distrito) &&
      distrito >= 0 &&
      distrito <= 16 &&
      Number.isFinite(aquecimento) &&
      aquecimento >= 0 &&
      Number.isFinite(segundos) &&
      segundos > 0,
  )
  await seq(process.env.MEDIR_PATIO ? 'book patio-voltar' : `map mapTab:${ilha} place:${distrito}`)
  await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
  await p.keyboard.down('a')
  await p.waitForTimeout(aquecimento * 1000)
  await p.keyboard.up('a')
  await seq(process.env.MEDIR_PATIO ? 'book patio-voltar' : `map mapTab:${ilha} place:${distrito}`)
  const antes = await coletar()
  const escala = await p.evaluate(() => devicePixelRatio)
  assert.ok(antes.registros.length)
  const primeiro = antes.registros.at(-1).tick
  assert.equal(!!antes.qualidadeFixa, !!process.env.FIXA, 'O cliente não oferece o perfil pedido')
  await c.send('Performance.enable')
  const ler = async () =>
    Object.fromEntries(
      (await c.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    )
  // O perfil de alocação é opcional e fica em uma execução separada.
  if (process.env.ALOCACOES)
    await c.send('HeapProfiler.startSampling', {
      samplingInterval: 32768,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    })
  const inicio = await ler()
  const dados = await p.evaluate(async (ms) => {
    let mutacoes = 0
    const interfaceDoJogo = [...document.querySelectorAll('#game *')].find((el) =>
      el.shadowRoot?.querySelector('#view'),
    )?.shadowRoot
    const observador = new MutationObserver((lista) => {
      mutacoes += lista.length
    })
    if (interfaceDoJogo)
      observador.observe(interfaceDoJogo, {
        subtree: true,
        attributes: true,
        childList: true,
        characterData: true,
      })
    const duracoes = [],
      longas = []
    const suporta = PerformanceObserver.supportedEntryTypes.includes('longtask')
    const monitor = suporta
      ? new PerformanceObserver((l) => {
          for (const e of l.getEntries()) longas.push(e.duration)
        })
      : null
    monitor?.observe({ type: 'longtask' })
    const enviar = (type, key) =>
      window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }))
    const inicio = performance.now()
    let anterior, tecla
    try {
      for (;;) {
        const t = await new Promise((resolve) => requestAnimationFrame(resolve))
        if (document.hidden) throw new Error('Medição interrompida em aba oculta')
        if (anterior !== undefined) duracoes.push(t - anterior)
        anterior = t
        if (t - inicio >= ms) break
        const atual = Math.floor((t - inicio) / 1000) % 2 ? 'd' : 'a'
        if (tecla !== atual) {
          if (tecla) enviar('keyup', tecla)
          tecla = atual
          enviar('keydown', tecla)
        }
      }
    } finally {
      if (tecla) enviar('keyup', tecla)
      for (const e of monitor?.takeRecords() ?? []) longas.push(e.duration)
      monitor?.disconnect()
      observador.disconnect()
    }
    return { duracoes, mutacoes, longas: suporta ? longas : null }
  }, segundos * 1000)
  const fim = await ler()
  let alocacoes
  if (process.env.ALOCACOES) {
    const { profile } = await c.send('HeapProfiler.stopSampling')
    const porFuncao = new Map()
    function visitar(no) {
      const { functionName, url, lineNumber, columnNumber } = no.callFrame
      const local = [url.split('/').pop(), functionName, lineNumber, columnNumber].join(':')
      if (no.selfSize) porFuncao.set(local, (porFuncao.get(local) ?? 0) + no.selfSize)
      for (const filho of no.children) visitar(filho)
    }
    visitar(profile.head)
    alocacoes = {
      bytesAmostrados: [...porFuncao.values()].reduce((a, b) => a + b, 0),
      maiores: [...porFuncao].sort((a, b) => b[1] - a[1]).slice(0, 25),
    }
  }
  const depois = await coletar()
  const custos = depois.custos.filter((x) => x.passo > primeiro)
  assert.ok(custos.length > 0 && dados.duracoes.length > 0, 'Sem quadros ativos')
  assert.ok(
    depois.registros.some(
      (r) =>
        r.tick > primeiro &&
        Math.hypot(r.v[0], r.v[2]) > 0.05 &&
        (r.teclas.includes('a') || r.teclas.includes('d')),
    ),
    'Sem movimento',
  )
  const metricas = Object.fromEntries(
    [
      'logica',
      'fisica',
      'pisos',
      'consultas',
      'projetos',
      'culling',
      'examinados',
      'visiveis',
      'matrizes',
      'desenho',
      'gpu',
      'triangulos',
      'chamadas',
      'dpr',
    ].map((k) => [k, percentis(custos.map((c) => c[k]))]),
  )
  const intervalo = percentis(dados.duracoes)
  const dom = Object.fromEntries(
    ['LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration'].map((k) => [
      k,
      Number.isFinite(fim[k] - inicio[k]) ? (fim[k] - inicio[k]) * 1000 : null,
    ]),
  )
  const dispositivo = await p.locator('#view').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2')
    return gl.getParameter(
      gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER,
    )
  })
  const relatorio = {
    dispositivo,
    patio: !!process.env.MEDIR_PATIO,
    alocacoes,
    mutacoes: dados.mutacoes,
    variacaoHeap: fim.JSHeapUsedSize - inicio.JSHeapUsedSize,
    cena: depois.cena,
    sombrasNaJanela: custos.filter((x) => x.atualizada).length,
    matrizesNaJanela: custos.reduce((n, x) => n + (x.matrizes ?? 0), 0),
    escala,
    movimentoReduzido: !!process.env.REDUZIR,
    worker: !process.env.SEM_WORKER,
    avatar: process.env.AVATAR_QA_DIR ? 'personalizado' : 'substituto',
    sementes: depois.sementes,
    motor: depois.motor,
    parametros: depois.parametros,
    acima50: dados.duracoes.filter((t) => t > 50).length,
    acima100: dados.duracoes.filter((t) => t > 100).length,
    shaders: depois.shaders,
    primeiraEntrada: depois.primeiraEntrada,
    versao,
    faixa,
    ilha,
    distrito,
    segundos,
    aquecimento,
    navegador: p.context().browser().version(),
    tela: depois.tela,
    meta: depois.meta,
    qualidade: depois.qualidadeFixa ? 'fixa' : 'automatica',
    fria,
    quente,
    intervalo,
    dom,
    metricas,
    custosLimitados: custos.length === 1800,
    quadrosMedidos: custos.length,
    tarefasLongas: dados.longas ? percentis(dados.longas) : null,
    descartados: depois.descartados - antes.descartados,
    corteMs: depois.corteMs - antes.corteMs,
    carga: depois.carga,
    recursos: depois.recursos,
    primeiraImagem: depois.primeiraImagem,
  }
  mkdirSync(destino, { recursive: true })
  writeFileSync(join(destino, 'medida.json'), JSON.stringify(relatorio, null, 2))
  console.log('OK janela ativa', versao, intervalo)
}
