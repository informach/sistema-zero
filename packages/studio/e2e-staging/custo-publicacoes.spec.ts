import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { type BrowserContext, expect, type Page, type Request, test } from '@playwright/test'
import { createProProject } from '../src/components/code/pro-templates'
import { lerContas, RAIZ, registrar } from './staging'

/**
 * O custo do autorizador das publicações no Worker de STAGING (recibo
 * `docs/qa/multiplayer/PONTE-CI-E-CUSTO-20261231.md`). Desde `aa72fc4914` cada arquivo de um jogo
 * publicado pergunta ao host sozinho (`createPublicationAuthorizer`); antes, os pedidos simultâneos
 * da mesma revisão no mesmo isolado esperavam uma pergunta só.
 *
 * A conta da equipe (adulta, papel privilegiado) publica no Família um jogo Pro de modelo, abre o
 * `/jogar/<id>` várias vezes (cache frio: contexto novo; cache morno: recarregar) e mede os arquivos
 * do Worker, o tempo até o quadro do jogo carregar e o tempo do último arquivo. Do runner, a mesma
 * rota com a revisão errada (lê o estado no R2 e recusa sem perguntar ao host) é a base do tempo
 * sem a consulta. No fim a publicação é desativada. As consultas que o host recebeu são contadas
 * depois, nos registros HTTP do Railway, nas janelas que este teste registra.
 */

const WORKER = 'https://sistemazero-studio-runtime-staging.helena-bcc.workers.dev'
const FAMILIA = process.env.MEDIDA_FAMILIA ?? 'https://community-staging-66f2.up.railway.app'
const MODELO = process.env.MEDIDA_MODELO ?? 'canvas-survival'
const ABERTURAS = Number(process.env.MEDIDA_ABERTURAS ?? '10')
const PUBLICADO = '/v1/published/'

const quantil = (valores: number[], q: number) => {
  if (valores.length === 0) return null
  const ordem = [...valores].sort((a, b) => a - b)
  return Math.round(ordem[Math.min(ordem.length - 1, Math.ceil(q * ordem.length) - 1)]!)
}
const resumo = (valores: number[]) => ({
  n: valores.length,
  p50: quantil(valores, 0.5),
  p95: quantil(valores, 0.95),
  min: valores.length ? Math.round(Math.min(...valores)) : null,
  max: valores.length ? Math.round(Math.max(...valores)) : null,
})

async function postar(page: Page, caminho: string, corpo: unknown) {
  return page.evaluate(
    async ({ caminho, corpo }) => {
      const r = await fetch(caminho, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(corpo),
        cache: 'no-store',
      })
      const texto = await r.text()
      let dados: unknown = null
      try {
        dados = JSON.parse(texto)
      } catch {}
      return { status: r.status, dados: dados as Record<string, any> | null }
    },
    { caminho, corpo },
  )
}

interface Abertura {
  inicio: string
  arquivos: number
  status: Record<string, number>
  quadroMs: number
  ultimoArquivoMs: number
  ttfbMs: number[]
}

/** Abre o jogo e espera a rede assentar; o tempo vale do pedido da página até o quadro e o último arquivo. */
async function abrir(page: Page, url: string, recarregar: boolean): Promise<Abertura> {
  const pedidos: Request[] = []
  const ouvir = (pedido: Request) => {
    if (pedido.url().includes(PUBLICADO)) pedidos.push(pedido)
  }
  page.on('request', ouvir)
  const inicio = new Date()
  const t0 = Date.now()
  try {
    const indice = page.waitForResponse(
      (r) => r.url().includes(PUBLICADO) && new URL(r.url()).pathname.endsWith('/index.html'),
      { timeout: 90_000 },
    )
    if (recarregar) await page.reload({ waitUntil: 'commit' })
    else await page.goto(url, { waitUntil: 'commit' })
    const resposta = await indice
    expect(resposta.status(), 'index.html do jogo publicado').toBeLessThan(400)
    const quadro = resposta.frame()
    await quadro.waitForLoadState('load', { timeout: 90_000 })
    const quadroMs = Date.now() - t0
    await page.waitForLoadState('networkidle', { timeout: 90_000 })
    const status: Record<string, number> = {}
    const ttfbMs: number[] = []
    let ultimo = 0
    for (const pedido of pedidos) {
      const r = await pedido.response()
      const chave = String(r?.status() ?? 'sem resposta')
      status[chave] = (status[chave] ?? 0) + 1
      const tempo = pedido.timing()
      if (tempo.responseStart >= 0 && tempo.requestStart >= 0)
        ttfbMs.push(tempo.responseStart - tempo.requestStart)
      if (tempo.responseEnd >= 0) ultimo = Math.max(ultimo, tempo.startTime + tempo.responseEnd)
    }
    return {
      inicio: inicio.toISOString(),
      arquivos: pedidos.length,
      status,
      quadroMs,
      ultimoArquivoMs: Math.round(ultimo - t0),
      ttfbMs,
    }
  } finally {
    page.off('request', ouvir)
  }
}

/** Do runner, um pedido por vez: TTFB e total de cada caminho. */
async function cronometrar(url: string, vezes: number) {
  const ttfb: number[] = []
  const total: number[] = []
  const status: Record<string, number> = {}
  for (let i = 0; i < vezes; i++) {
    const t0 = performance.now()
    const r = await fetch(url, { cache: 'no-store' })
    ttfb.push(performance.now() - t0)
    await r.arrayBuffer()
    total.push(performance.now() - t0)
    status[r.status] = (status[r.status] ?? 0) + 1
  }
  return { ttfb: resumo(ttfb), total: resumo(total), status }
}

/** Do runner, todos os arquivos do jogo de uma vez (como o navegador pede os do mesmo nível). */
async function rajada(urls: readonly string[], vezes: number) {
  const tempos: number[] = []
  const status: Record<string, number> = {}
  for (let i = 0; i < vezes; i++) {
    const t0 = performance.now()
    const respostas = await Promise.all(
      urls.map(async (url) => {
        const r = await fetch(url, { cache: 'no-store' })
        await r.arrayBuffer()
        return r.status
      }),
    )
    tempos.push(performance.now() - t0)
    for (const s of respostas) status[s] = (status[s] ?? 0) + 1
  }
  return { arquivos: urls.length, tempo: resumo(tempos), status }
}

test('custo do autorizador das publicações no Worker de staging', async ({ browser }) => {
  test.setTimeout(45 * 60_000)
  const contas = lerContas()
  const medida: Record<string, unknown> = {
    worker: WORKER,
    familia: FAMILIA,
    modelo: MODELO,
    aberturas: ABERTURAS,
    janelas: {} as Record<string, { de: string; ate: string }>,
  }
  const janelas = medida.janelas as Record<string, { de: string; ate: string }>
  const salvar = () =>
    writeFileSync(join(RAIZ, 'medida-publicacoes.json'), `${JSON.stringify(medida, null, 2)}\n`)

  const contexto = await browser.newContext()
  const page = await contexto.newPage()
  let playId: string | null = null
  try {
    // 1. A conta da equipe entra no Família (o BFF grava o cookie da sessão).
    await page.goto(`${FAMILIA}/login`, { waitUntil: 'domcontentloaded' })
    const login = await postar(page, '/api/auth/login', {
      email: contas.admin.email,
      password: contas.admin.password,
    })
    registrar('login-familia', { status: login.status, erro: login.dados?.error?.code })
    expect(login.status, 'login da equipe no Família').toBe(200)

    // 2. Publica um jogo Pro de modelo (o mesmo caminho do "Compartilhar" do Estúdio).
    const projeto = await createProProject(
      `medida_${randomUUID().replaceAll('-', '')}`,
      'Medida do autorizador',
      MODELO,
    )
    const publicacao = await page.evaluate(
      async ({ projeto, chave }) => {
        const form = new FormData()
        form.set('title', 'Medida do autorizador')
        form.set('description', 'Jogo de teste da equipe para medir a abertura. Será desativado.')
        form.set('clientIdempotencyKey', chave)
        form.set(
          'project',
          new File([JSON.stringify(projeto)], 'project.json', { type: 'application/json' }),
        )
        const r = await fetch('/api/studio/publish-standalone', { method: 'POST', body: form })
        const texto = await r.text()
        let dados: unknown = null
        try {
          dados = JSON.parse(texto)
        } catch {}
        return { status: r.status, dados: dados as Record<string, any> | null }
      },
      { projeto, chave: randomUUID() },
    )
    registrar('publicar', {
      status: publicacao.status,
      erro: publicacao.dados?.error?.code,
      mensagem: publicacao.dados?.error?.message,
      aguardando: publicacao.dados?.awaitingModeration,
    })
    expect(publicacao.status, 'publicação do jogo Pro de medida').toBe(200)
    playId = String(publicacao.dados?.publicationId ?? '')
    expect(playId).toMatch(/^[0-9a-f-]{36}$/)
    const jogar = `${FAMILIA}/jogar/${playId}`

    // 3. Cache frio: um contexto novo (sem cache HTTP) por abertura, com a mesma sessão.
    const sessao = await contexto.storageState()
    const frias: Abertura[] = []
    janelas.frio = { de: new Date().toISOString(), ate: '' }
    for (let i = 0; i < ABERTURAS; i++) {
      const outro: BrowserContext = await browser.newContext({ storageState: sessao })
      try {
        frias.push(await abrir(await outro.newPage(), jogar, false))
      } finally {
        await outro.close()
      }
    }
    janelas.frio.ate = new Date().toISOString()

    // 4. Cache morno: a mesma aba recarregada (o Worker manda `no-cache, must-revalidate`).
    const mornas: Abertura[] = []
    const aba = await contexto.newPage()
    await abrir(aba, jogar, false)
    janelas.morno = { de: new Date().toISOString(), ate: '' }
    for (let i = 0; i < ABERTURAS; i++) mornas.push(await abrir(aba, jogar, true))
    janelas.morno.ate = new Date().toISOString()

    const resumir = (lista: Abertura[]) => ({
      arquivosPorAbertura: resumo(lista.map((a) => a.arquivos)),
      status: lista.reduce<Record<string, number>>((soma, a) => {
        for (const [k, v] of Object.entries(a.status)) soma[k] = (soma[k] ?? 0) + v
        return soma
      }, {}),
      quadroMs: resumo(lista.map((a) => a.quadroMs)),
      ultimoArquivoMs: resumo(lista.map((a) => a.ultimoArquivoMs)),
      ttfbArquivoMs: resumo(lista.flatMap((a) => a.ttfbMs)),
      inicios: lista.map((a) => a.inicio),
    })
    medida.frio = resumir(frias)
    medida.morno = resumir(mornas)
    salvar()

    // 5. Do runner: a mesma rota sem a consulta (revisão errada) e com ela, um por vez e em rajada.
    const indiceUrl = (await aba.locator('iframe').first().getAttribute('src')) ?? ''
    const partes = /\/v1\/published\/([0-9a-f-]{36})\/([0-9a-f]{64})\/index\.html/.exec(indiceUrl)
    expect(partes, 'endereço do quadro do jogo').not.toBeNull()
    const revisao = partes![2]!
    const base = `${WORKER}${PUBLICADO}${playId}/${revisao}/`
    const errada = `${WORKER}${PUBLICADO}${playId}/${'0'.repeat(64)}/index.html`
    const arquivos = [
      ...new Set(
        (await aba.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name)))
          .concat(
            await aba
              .frames()
              .filter((f) => f.url().includes('/v1/published/'))
              .reduce<Promise<string[]>>(
                async (lista, f) =>
                  (await lista).concat(
                    await f.evaluate(() =>
                      performance.getEntriesByType('resource').map((e) => e.name),
                    ),
                  ),
                Promise.resolve([]),
              ),
          )
          .filter((nome) => nome.startsWith(base)),
      ),
    ]
    arquivos.unshift(`${base}index.html`)
    const unicos = [...new Set(arquivos)]
    janelas.runner = { de: new Date().toISOString(), ate: '' }
    medida.runner = {
      healthz: await cronometrar(`${WORKER}/healthz`, 20),
      revisaoErradaSemConsulta: await cronometrar(errada, 20),
      indiceComConsulta: await cronometrar(`${base}index.html`, 20),
      rajada: await rajada(unicos, 5),
    }
    janelas.runner.ate = new Date().toISOString()
    salvar()
  } finally {
    // 6. Desativa a publicação de medida (o link deixa de abrir).
    if (playId) {
      const estado = await postar(page, '/api/studio/publication', { operation: 'get', playId })
      const versao = estado.dados?.version
      const ativa = estado.dados?.activeRevision
      const desativar =
        typeof versao === 'number' && typeof ativa === 'string'
          ? await postar(page, '/api/studio/publication', {
              operation: 'activate',
              playId,
              requestId: randomUUID(),
              expectedVersion: versao,
              revision: ativa,
              disabled: true,
            })
          : null
      medida.desativada = { get: estado.status, activate: desativar?.status ?? null }
      registrar('desativar', medida.desativada as Record<string, unknown>)
      salvar()
    }
    await contexto.close()
  }
  registrar('medida', { arquivo: 'medida-publicacoes.json' })
})
