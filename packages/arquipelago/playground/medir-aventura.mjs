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
  const aquecimento = Number(process.env.AQUECER ?? 15)
  const segundos = Number(process.env.MEDIR ?? 90)
  assert.ok(
    destino &&
      [0, 1].includes(ilha) &&
      Number.isFinite(aquecimento) &&
      aquecimento >= 0 &&
      Number.isFinite(segundos) &&
      segundos > 0,
  )
  await seq(`map mapTab:${ilha} place:0`)
  await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
  await p.keyboard.down('a')
  await p.waitForTimeout(aquecimento * 1000)
  await p.keyboard.up('a')
  await seq(`map mapTab:${ilha} place:0`)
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
  const inicio = await ler()
  const dados = await p.evaluate(async (ms) => {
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
    }
    return { duracoes, longas: suporta ? longas : null }
  }, segundos * 1000)
  const fim = await ler()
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
    ['logica', 'fisica', 'desenho', 'gpu', 'triangulos', 'chamadas', 'dpr'].map((k) => [
      k,
      percentis(custos.map((c) => c[k])),
    ]),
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
