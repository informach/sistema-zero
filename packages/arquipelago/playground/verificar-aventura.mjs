import { verificarCorrespondencia } from './verificar-correspondencia.mjs'
import { verificarMissoes } from './verificar-missoes.mjs'
// Ensaios no cliente compilado. Conta, acesso e progresso sintéticos, sem chamadas para a plataforma.
// VIS=1 preserva WebGL. O modo funcional sem desenho não serve para medir FPS ou aprovar imagens.

import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { basename, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { cameraNoCastelo } from './camera-castelo.mjs'
import { poses } from './fotos-aventura.mjs'
import { medir } from './medir-aventura.mjs'
import { servidorPatio, verificarPatio } from './patio/ilha.mjs'
import { observarTerrenos } from './texturas-terreno.mjs'
import { cenasHud, verificarHud } from './verificar-hud.mjs'
import { verificarPorto } from './verificar-porto.mjs'

const dist = `${resolve(process.env.DIST || 'dist/cliente')}/`
const modo = process.env.ROTA ?? 'parque'
const anterior = process.env.DIST_ANTERIOR && resolve(process.env.DIST_ANTERIOR) + '/'
if (modo === 'reversao') assert.ok(anterior, 'Informe o pacote anterior em DIST_ANTERIOR')
assert.ok(
  [
    'composicao',
    'hud',
    'hud-cenas',
    'missoes',
    'correspondencia',
    'porto',
    'recanto',
    'parque',
    'projetos',
    'controles',
    'viagens',
    'canoa',
    'nado',
    'livre',
    'patio',
    'patio-mirante',
    'patio-mapa',
    'repetir',
    'medir',
    'travessia',
    'progresso',
    'recuperar',
    'contexto',
    'reversao',
    'destinos',
    'poses',
  ].includes(modo),
)
const { entrada, versao } = JSON.parse(fs.readFileSync(`${dist}manifesto.json`))
const bandas = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: process.env.GPU_NATIVA ? [] : ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({
      isMobile: !!process.env.MOBILE,
      hasTouch: true,
      userAgent: process.env.MOBILE
        ? 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/132.0.0.0 Mobile Safari/537.36'
        : undefined,
      viewport: { width: +(process.env.W || 1120), height: +(process.env.H || 790) },
      reducedMotion: process.env.ANIMAR && !process.env.REDUZIR ? 'no-preference' : 'reduce',
    })
    const medirPatio = modo === 'medir' && !!process.env.MEDIR_PATIO
    const registros =
      modo.startsWith('patio') || modo === 'hud-cenas' || modo === 'missoes' || medirPatio
        ? await servidorPatio(p)
        : null
    const vis = !!process.env.VIS
    p.on('pageerror', (e) => {
      console.log('ERROR', e.stack?.slice(0, 450))
      process.exitCode = 1
    })
    p.on('console', (m) => {
      if (/WebGL: INVALID_|WebGLProgram: Shader Error/.test(m.text())) process.exitCode = 1
      if (!m.text().includes('GPU stall')) console.log(m.text().slice(0, 450))
    })
    const scripts = new Set()
    let falhar = false
    await p.route('http://localhost/**', (r) => {
      const f = new URL(r.request().url()).pathname.slice(1)
      if (!f)
        return r.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><div style="position:fixed;inset:0" id="game"></div></body>',
        })

      if (f.startsWith('api/avatar3d/')) {
        const pasta = process.env.AVATAR_QA_DIR
        if (!pasta) return r.fulfill({ status: 404 })
        const nome = basename(f).split('.')[0]
        if (!/^[a-zA-Z0-9_-]+$/.test(nome)) return r.abort()
        const path = resolve(pasta, nome + (nome === 'textura' ? '.webp' : '.glb'))
        return fs.existsSync(path) ? r.fulfill({ path }) : r.fulfill({ status: 404 })
      }
      if (basename(f) !== f || f === '..') return r.abort()
      if (falhar && /^arquivo-[a-z0-9]+\.json$/.test(f)) {
        falhar = false
        return r.fulfill({ status: 404 })
      }
      if (
        (modo === 'reversao' || modo === 'correspondencia') &&
        anterior &&
        !fs.existsSync(dist + f) &&
        fs.existsSync(anterior + f)
      )
        return r.fulfill({ path: anterior + f })
      if (modo === 'livre' && f.endsWith('.js')) scripts.add(f)
      if (!fs.existsSync(dist + f)) {
        console.log('missing', f)
        return r.abort()
      }
      return r.fulfill({ path: dist + f })
    })
    const diagnostico = [
      'controles',
      ...(process.env.PERCURSO ? ['recanto'] : []),
      'canoa',
      'travessia',
      'progresso',
      'nado',
      'livre',
      'viagens',
      'patio',
      'patio-mirante',
      'patio-mapa',
      'repetir',
      'medir',
      'destinos',
      'poses',
    ].includes(modo)
    await p.goto(
      'http://localhost/' +
        (diagnostico
          ? '?depurarIlhas=1' +
            (modo === 'medir' && process.env.FIXA ? '&qualidadeFixa' : '') +
            (modo === 'travessia' || (modo === 'progresso' && process.env.SEM_CENA)
              ? '&semCena'
              : modo === 'repetir' || modo.startsWith('patio')
                ? '&registrarCena&seguirModelo=tree:0'
                : modo === 'poses'
                  ? '&poses'
                  : '')
          : ''),
    )
    await p.evaluate(
      async ({ entrada, vis, semWorker, publico }) => {
        if (semWorker) window.Worker = undefined
        if (!vis)
          for (const k of [
            'drawElements',
            'drawElementsInstanced',
            'drawArrays',
            'drawArraysInstanced',
            'clear',
            'blitFramebuffer',
          ])
            WebGL2RenderingContext.prototype[k] = () => {}
        await import(`/${entrada}`)
        const saves = {}
        window.saves = saves
        window.start = async (faixa, arquivo = entrada, id = `qa-${faixa}`) => {
          const modulo = await import('/' + arquivo)
          window.running?.desmontar()
          const empty = { revisao: 0, salvamento: null, atualizadoEm: null }
          const servico = {
            buscar: async (path, init = {}) => {
              if (path === '/patio' && window.servicoPatio)
                return window.servicoPatio(faixa, init.corpo)
              let corpo = {
                '/acesso': {
                  liberado: true,
                  motivo: null,
                  limiteDiarioMinutos: 60,
                  usadoHojeSegundos: 0,
                  contabilizaTempo: false,
                },
                '/insumos/pendente': { versao: 1, pedido: null },
                '/pedidos/pendentes': { versao: 1, pedidos: [] },
                '/feira/vendas/pendentes': { versao: 1, vendas: [] },
              }[path]
              if (path === '/salvamento') {
                if (init.metodo === 'PUT')
                  saves[faixa] = {
                    revisao: init.corpo.revisaoBase + 1,
                    salvamento: structuredClone(init.corpo.salvamento),
                    atualizadoEm: new Date().toISOString(),
                  }
                corpo = saves[faixa] ?? empty
              }
              return { status: corpo ? 200 : 404, corpo: structuredClone(corpo) }
            },
          }
          window.dados = () => saves[faixa]?.salvamento?.aventura
          window.running = modulo.montarArquipelago(document.querySelector('#game'), {
            versaoContrato: modulo.versaoContrato,
            publico,
            perfil: {
              id,
              faixa: publico === 'adulto' ? undefined : faixa,
              primeiroNome: 'Sol',
            },
            lerJornada: async () => ({ posicao: 1 }),
            lerQuarto: async () => ({}),
            lerAvatar: async () => ({
              slots: {
                cabelo: 'cabelo_cacheado_curto_pacote',
                calca: 'calca_azul_clara_pacote',
                calcado: 'calcado_tenis_vermelho_pacote',
                costas: 'costas_mochila_bolso',
                roupa_cima: 'roupa_cima_camiseta_amarela_gola_v_pacote',
              },
            }),
            relatarErro: (e, s) => console.error(s, e?.message, e?.stack),
            voltarParaPlataforma: () => {},
            servico,
            cenarios: window.composicao
              ? {
                  aventura: async () => ({
                    status: 200,
                    corpo: structuredClone(window.composicao),
                  }),
                }
              : undefined,
          })
        }
      },
      { entrada, vis, semWorker: !!process.env.SEM_WORKER, publico: process.env.PUBLICO || 'kids' },
    )
    const click = async (k) =>
      p.evaluate((keys) => {
        for (const k of keys.split(' ')) {
          const mundo = document.querySelector('#game').querySelectorAll('*')
          const root =
            Array.from(mundo).find((a) => a.shadowRoot?.querySelector('#dial'))?.shadowRoot ??
            document
          if (
            !root.querySelector('dialog[open]') &&
            ['help', 'build', 'cuidados', 'pause', 'full', 'missoes'].includes(k)
          ) {
            root.querySelector('[data-id="perfil"]')?.click()
          }
          const el = (root.querySelector('dialog[open]') || root).querySelector(`[data-id="${k}"]`)
          if (!el) throw Error(`sem botão ${k}`)
          el.click()
        }
      }, k)
    const seq = click
    for (const f of process.env.LIST?.split(',') ?? (modo === 'travessia' ? ['faisca'] : bandas)) {
      assert.ok(bandas.includes(f))
      if (process.env.MOBILE && !process.env.LAND)
        await p.setViewportSize(
          bandas.indexOf(f) % 2 ? { width: 844, height: 390 } : { width: 390, height: 844 },
        )
      if (modo === 'composicao') {
        const { digest: base } = JSON.parse(
          fs.readFileSync('../molda-cenarios-core/src/base-aventura.generated.json'),
        )
        const publicar = async (revisao, pecas) => {
          const conteudo = { versao: 1, base, pecas }
          const digest = createHash('sha256').update(JSON.stringify(conteudo)).digest('hex')
          await p.evaluate(
            (v) => {
              window.composicao = v
            },
            { revisao, conteudo, digest },
          )
        }
        const abrir = async (revisao) => {
          await p.evaluate((f) => start(f), f)
          await p.locator('#dial button').first().waitFor({ timeout: 120000 })
          assert.equal(
            await p.locator('[data-composicao]').getAttribute('data-composicao'),
            String(revisao),
          )
          assert.equal(await p.locator('#view').count(), 1)
        }
        await publicar(0, [])
        await abrir(0)
        await publicar(1, [{ id: 'f03/1', x: 0.25, z: 0 }])
        assert.equal(await p.locator('[data-composicao]').getAttribute('data-composicao'), '0')
        await abrir(1)
        await seq('map place:2 parque estacao:roda embarcar exitride')
        await p.waitForFunction(() => dados()?.brinquedos?.length === 1, null, { timeout: 50000 })
        await publicar(2, [])
        assert.equal(await p.locator('[data-composicao]').getAttribute('data-composicao'), '1')
        await abrir(2)
        assert.equal(await p.evaluate(() => dados().brinquedos.length), 1)
        console.log('OK composição, reversão e progresso', f)
        continue
      }
      if (modo === 'reversao') {
        const antiga = JSON.parse(fs.readFileSync(anterior + 'manifesto.json')).entrada
        async function iniciar(arquivo) {
          await p.evaluate(([faixa, arquivo]) => start(faixa, arquivo), [f, arquivo])
          await p.locator('#dial button').first().waitFor({ timeout: 180000 })
          assert.equal(await p.locator('#view').count(), 1)
        }
        await iniciar(antiga)
        await seq('map place:2 parque estacao:roda embarcar exitride')
        await p.waitForFunction(() => dados()?.brinquedos?.length === 1, null, { timeout: 50000 })
        const casas = await p.evaluate(() => dados().houses)
        const anteriorSave = await p.evaluate(() => dados().brinquedos)
        await iniciar(entrada)
        await seq('map place:2 parque estacao:trem embarcar exitride')
        await p.waitForFunction(() => dados()?.brinquedos?.length === 2, null, { timeout: 50000 })
        const novo = await p.evaluate(() => dados().brinquedos)
        assert.ok(novo.includes(anteriorSave[0]))
        await iniciar(antiga)
        await seq('map place:2 parque estacao:roda embarcar exitride')
        await p.waitForFunction(() => dados()?.rides >= 3, null, { timeout: 50000 })
        assert.deepEqual(await p.evaluate(() => dados().brinquedos), novo)
        assert.deepEqual(await p.evaluate(() => dados().houses), casas)
        console.log('OK reversão', f)
        continue
      }
      if (modo === 'recuperar') {
        // Interrompa a sessão com as duas transferências bloqueadas. Nenhuma
        // delas pode chegar à montagem, mesmo que uma nova sessão já exista.
        await p.evaluate(() => {
          const buscar = window.fetch
          window.pendentes = []
          window.fetch = (url, init) => {
            if (!/arquivo-[a-z0-9]+\.json$/.test(String(url))) return buscar(url, init)
            window.pendentes.push(init.signal)
            if (window.pendentes.length === 2) window.fetch = buscar
            return new Promise((_, reject) => {
              init.signal.addEventListener('abort', () => reject(init.signal.reason), {
                once: true,
              })
            })
          }
        })
        await p.evaluate((f) => start(f), f)
        await p.waitForFunction(() => pendentes.length === 2, null, { timeout: 90000 })
        assert.equal(await p.locator('#dial button').count(), 0)
        await p.evaluate(() => running.desmontar())
        await p.waitForFunction(() => pendentes.every((s) => s.aborted), null, { timeout: 5000 })
        console.log('OK cancelamento', f)
        falhar = true
      }
      if (modo === 'contexto') {
        // Perder o dispositivo na primeira cessão da montagem. O jogo pode
        // retomar o JS, mas não pode abrir os controles antes da restauração.
        await p.evaluate(() => {
          const ceder = scheduler.yield.bind(scheduler)
          scheduler.yield = async () => {
            const host = [...document.querySelectorAll('#game *')].find((a) =>
              a.shadowRoot?.querySelector('#view'),
            )
            const canvas = host?.shadowRoot.querySelector('#view')
            if (!canvas) return ceder()
            scheduler.yield = ceder
            const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
            await new Promise((resolve) => {
              canvas.addEventListener(
                'webglcontextlost',
                () => {
                  window.restaurarMontagem = () => ext.restoreContext()
                  resolve()
                },
                { once: true },
              )
              ext.loseContext()
            })
          }
        })
        await p.evaluate((f) => start(f), f)
        await p.waitForFunction(() => !!window.restaurarMontagem)
        assert.equal(await p.locator('#dial button').count(), 0)
        await p.evaluate(() => window.restaurarMontagem())
      }
      const inicioFrio = performance.now()
      if (modo !== 'contexto') await p.evaluate((f) => start(f), f)
      if (modo === 'recuperar') {
        const tentar = p.getByRole('button', { name: 'Tentar de novo', exact: true })
        await tentar.waitFor({ timeout: 120000 })
        assert.equal(await p.locator('#view').count(), 0)
        await tentar.click()
        assert.equal(falhar, false)
      }
      await p.locator('#dial button').first().waitFor({ timeout: 180000 })
      if (modo === 'recuperar' || modo === 'contexto') {
        assert.equal(await p.locator('#view').count(), 1)
        await seq('map place:2 parque estacao:roda embarcar exitride')
        await p.waitForFunction(() => dados()?.brinquedos?.length === 1, null, { timeout: 50000 })
        console.log('OK recuperação', modo, f)
        continue
      }
      if (modo === 'medir') await p.locator('.mundo #load').waitFor({ state: 'detached' })
      const fria = performance.now() - inicioFrio
      console.log('open', f, await p.locator('.mundo').getAttribute('data-faixa'))

      const shot = async (nome, delay = 330) => {
        if (!vis) return
        await p.evaluate(
          () =>
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        await p.waitForTimeout(delay)
        console.log('foto', nome)
        await p.screenshot({
          path: `${(process.env.PICS || `.cache/fotos/${f}/`) + nome}.jpg`,
          quality: 95,
        })
      }

      if (modo === 'recanto') {
        const { verificarRecanto } = await import('./verificar-recanto.mjs')
        await verificarRecanto(p, seq, shot, f)
        continue
      }
      if (modo === 'porto') {
        await verificarPorto(p, seq, shot, f)
        continue
      }
      if (modo === 'correspondencia') {
        await verificarCorrespondencia(
          p,
          seq,
          shot,
          f,
          anterior ? JSON.parse(fs.readFileSync(anterior + 'manifesto.json')).entrada : undefined,
        )
        continue
      }
      if (modo === 'missoes') {
        await verificarMissoes(p, seq, shot, f)
        continue
      }
      if (modo === 'hud-cenas') {
        await cenasHud(p, seq, shot, f)
        continue
      }
      if (modo === 'hud') {
        await verificarHud(p, seq, shot, f, vis)
        continue
      }
      if (modo.startsWith('patio')) {
        await verificarPatio(p, seq, f, registros, shot)
        continue
      }
      if (modo === 'travessia') {
        assert.equal(f, 'faisca')
        await seq('quest quest quest go:l')
        await p.waitForFunction(() => dados()?.phase === 4, null, { timeout: 30000 })
        await seq('quest quest exitride')
        await p.waitForFunction(() => dados()?.phase === 6, null, { timeout: 30000 })
        const chegada = await p.evaluate(() => dados())
        assert.ok(chegada.pos[1] < -323)
        assert.deepEqual(chegada.livro.rotaFinal, [-1, 1])
        await p.evaluate((faixa) => start(faixa), f)
        await p.locator('#dial button').first().waitFor({ timeout: 90000 })
        assert.deepEqual(await p.evaluate(() => dados().pos), chegada.pos)
        console.log('OK Capi, Farol e travessia sem apresentação', f)
        continue
      }
      if (modo === 'poses') {
        assert.ok(vis && process.env.ANIMAR && process.env.PICS, 'Use VIS=1 ANIMAR=1 PICS=<pasta>')
        await poses(
          p,
          seq,
          f,
          process.env.PICS,
          process.env.AVATAR_QA_DIR ? 'personalizado' : 'substituto',
        )
      } else if (modo === 'parque') {
        const brinquedos = 'roda carrossel montanha trem balanco toboga pulo barco baloes'.split(
          ' ',
        )
        await seq('map place:2')
        await shot('centro', 2600)
        for (const id of brinquedos) {
          console.log(id)
          await seq(`parque estacao:${id}`)
          if (id === 'roda') await shot('estacao')
          await click('embarcar')
          if (id === 'carrossel') await click('cavalo:0')
          await p.waitForTimeout(vis ? 1800 : 175)
          await shot(id, 580)
          await seq('ritmo exitride')
        }
        await seq('map place:9')
        await seq('map place:9 sala:patio')
        await shot('sala')
        await seq('castelo sala:real sentar exitride castelo sala:escada')
        await shot('escada')
        await click('subir')
        await p.locator('[data-id=descer]').first().waitFor({ timeout: 51000 })
        await shot('patamar')
        await p.keyboard.down('a')
        try {
          await p.locator('#dial [data-id=olhar]').waitFor({ timeout: 150000 })
        } finally {
          await p.keyboard.up('a')
        }
        await click('olhar')
        await shot('luneta')
        await seq('exitride descer castelo sala:biblioteca castelo sala:saida')
        await p.waitForFunction(() => dados()?.brinquedos?.length === 9, null, { timeout: 50000 })
        console.log('OK', f)
      } else if (modo === 'projetos') {
        const o = async (codes) =>
          click(`oficina:${codes.split(' ').filter(Boolean).join(' oficina:')}`)
        const abrir = async (i) =>
          seq(
            `book segundoMapa ${i < 12 ? 'ano' : i <= 17 ? 'bestiario' : 'segredos'} abrirProjeto:${i}`,
          )
        await seq('cuidados usarMovel:0')
        assert.match(await p.locator('#dial').innerText(), /Dormindo/)
        await seq('levantar cuidados usarMovel:2')
        assert.match(await p.locator('#dial').innerText(), /Sentado/)
        await seq('levantar cuidados usarMovel:3 levantar cuidados usarMovel:1 levantar')
        await abrir(0)
        await shot(`${f}rio`)
        if (f !== 'inventor') await o('reflexo0')
        await click('rascunhoMapa')
        await p.waitForFunction(() => dados()?.mapa?.paginas[0]?.rascunho, null, { timeout: 61000 })
        await p.evaluate(() => {
          const a = dados()
          a.phase = 6
          a.livro.ponte = true
          Object.assign(saves[Object.keys(saves).at(-1)].salvamento.necessidades, {
            fome: 3,
            energia: 3,
            diversao: 3,
          })
        })
        await p.evaluate((f) => start(f), f)
        await p.locator('#dial button').first().waitFor({ timeout: 180000 })
        assert.equal(await p.locator('[data-id="speed"]').textContent(), 'Comer')
        await seq('cuidados lanche cuidados descansoLivre levantar cuidados dancaLivre levantar')
        await seq(
          'map mapTab:1 place:0 cuidados usarMovel:0 levantar cuidados usarMovel:2 levantar',
        )
        console.log('cuidados ok nas duas casas', f)
        const n = bandas.indexOf(f)
        const apertar = async (actions) =>
          p.evaluate(async (s) => {
            const mundo = document.querySelector('#game').querySelectorAll('*')
            const root =
              Array.from(mundo).find((a) => a.shadowRoot?.querySelector('#dial'))?.shadowRoot ??
              document
            for (const k of s.split(' ')) {
              if (!k) continue
              if (k === 'esperarQuadro') {
                await new Promise((resolve) =>
                  requestAnimationFrame(() => requestAnimationFrame(resolve)),
                )
                continue
              }
              const key = k.startsWith('@') ? k.slice(1) : `oficina:${k}`
              const el = root.querySelector(`[data-id="${key}"]`)
              if (k === 'ninho') {
                const limite = performance.now() + 45000
                do {
                  root.querySelector('[data-id="oficina:ninho"]').click()
                  if (
                    !root
                      .querySelector('#projetoIris')
                      .innerText.includes('Acompanhe a travessia primeiro.')
                  )
                    break
                  await new Promise((r) => setTimeout(r, 400))
                } while (performance.now() < limite)
                continue
              }
              if (!el)
                throw Error(
                  `sem ${key} ${root.querySelector('#projetoIris').innerText.slice(0, 240)}`,
                )
              el.click()
            }
          }, actions)
        const acoes = [
          n === 3
            ? 'testar placas testar'
            : `${(n === 0 ? '' : 'margem1 margem0 ') + (n >= 5 ? 'contraste ' : '')}testar${n >= 4 ? ' margem2 luz1 testar' : ''}`,
          `folhas1 ${n >= 1 ? 'folhas0 folhas2 pegadas pegadas luar ' : ''}${n >= 2 ? 'ordem0 ' : ''}testar ${n >= 4 ? 'folhas0 testar' : ''}`,
          'altura alto0 alto2 testar testar',
          `cauda2 testar ${n >= 4 ? 'soltar testar' : ''}`,
          '',
          'cipo tabuas0 tabuas1 tabuas2 testar esperarQuadro ninho',
          'plantar1 calha fluxo0 solo1 plantar0 calha fluxo1 testar colher',
          `cesta0 placaA placaA placaB testar ${n >= 4 ? 'placaA placaA placaB testar' : ''}`,
          `cesta0 bancaA bancaA bancaB testar ${n >= 4 ? 'turno bancaA bancaB bancaC testar' : ''}`,
          'angulo1 testar fixo livro molde0 testar alinhar girar testar',
          'plateia1 intervalo2 finale2 ordem ato0 ceu1 ato1 ritmo2 ato2 fim1 luz testar ver1 testar ver2 testar',
          'pendurar0 pendurar1 pendurar2 testar',
          'pena visor2 testar',
          'cipo tabuas0 tabuas1 tabuas2 testar esperarQuadro ninho',
          'telhado0 telhado1 chuva testar',
          'posto2 esperar esperar esperar testar',
          'petala petala petala testar',
          'entrada1 saida2 testar',
          'molhado0 molhado1 sapo testar',
          'banco girar testar',
          'telhado0 telhado2 chuva testar',
          '',
          'palco',
        ]
        for (let i = 0; i < 23; i++) {
          try {
            await abrir(i)
            if (!acoes[i]) {
              await apertar('pad2 dir nivel passo @rascunhoMapa')
              continue
            }
            if (i === 0 && n === 3) acoes[i] = 'testar placas testar'
            if (i === 1) acoes[1] += ' dobra0 dobra1 dobra2'
            await apertar(
              `${acoes[i] + (i >= 12 && i <= 17 ? ` rotina0 rotina1 rotina2 abrigo2 ambiente manejo${[2, 0, 1, 1, 2, 0][i - 12]} experimentar observar` : '')} esperarQuadro @estrearMapa @sairProjeto`,
            )
          } catch (err) {
            console.log('falha em', f, i)
            throw err
          }
        }
        await p.waitForFunction(
          () => dados()?.mapa?.paginas.filter((p) => p.atual).length === 21,
          null,
          { timeout: 50000 },
        )
        const final = await p.evaluate(() => dados())
        assert.equal(final.pets.length, 6)
        assert.equal(
          final.mapa.paginas.find((p) => p.id === 1).desenhos.atual.tracoIris,
          final.mapa.paginas.find((p) => p.id === 0).desenhos.atual.curva + 1,
        )
        for (const pg of final.mapa.paginas.filter((v) => v.id >= 12 && v.id <= 17))
          assert.deepEqual([pg.desenhos.atual.visitasCampo, pg.desenhos.atual.protecao], [7, 1])
        assert.equal(final.mapa.paginas.find((v) => v.id === 10).desenhos.atual.finale, 2)
        assert.equal(final.mapa.paginas.length, 23)
        assert.equal(final.livro.colheitas[0], 1)
        assert.equal(final.mapa.paginas.find((p) => p.id === 4).desenhos.rascunho.p2, 4)
        await abrir(0)
        await apertar('@maisMapa @versaoMapa:primeira @sairProjeto')
        for (const i of [4, 21]) {
          await abrir(i)
          await apertar('@maisMapa @refazerMapa')
          await o('pad2 nivel passo')
          for (const maneira of ['tempo', 'andar']) {
            await o(maneira)
            const resposta = await p.evaluate(async () => {
              const root =
                [...document.querySelectorAll('#game *')].find((v) =>
                  v.shadowRoot?.querySelector('#dial'),
                )?.shadowRoot ?? document
              const painel = root.querySelector('#projetoIris')
              let anterior = '',
                ultimo = 0,
                passos = [],
                t = performance.now()
              for (;;) {
                const txt = painel.querySelector('b')?.innerText || '',
                  b = painel.querySelector('[data-id="passoMapa"]')
                if (!b || performance.now() - t > 79000)
                  return [passos, painel.innerText.slice(0, 150)]
                if (txt !== anterior || performance.now() > ultimo + 1700) {
                  if (txt !== anterior) passos.push(txt)
                  anterior = txt
                  ultimo = performance.now()
                  b.click()
                }
                await new Promise((r) => requestAnimationFrame(r))
              }
            })
            console.log(f, i, maneira, ...resposta[0])
            assert.equal(resposta[0].length, 6, resposta[1])
          }
          await apertar('@estrearMapa @sairProjeto')
        }
        await p.waitForFunction(
          () => dados().mapa.paginas.filter((v) => v.atual).length === 23,
          null,
          { timeout: 65000 },
        )
        for (const p1 of (await p.evaluate(() => dados().mapa.paginas)).filter((v) =>
          [4, 21].includes(v.id),
        )) {
          assert.equal(p1.visitas, 3)
          assert(p1.recorde > 0)
        }
        await seq('book segundoMapa museu')
        assert.ok((await p.locator('dialog[open] .postal').count()) >= 23)
        await seq('close')
        await abrir(11)
        await o('quadro0 comparar')
        assert.equal(await p.locator('#projetoIris .comparacao .postal').count(), 2)
        await click('sairProjeto')
        await seq('book segundoMapa bestiario')
        assert.ok((await p.locator('dialog[open]').innerText()).includes('Noite'))
        await click('close')
        for (const j of [0, 1]) {
          await seq(`map mapTab:${j} place:0`)
          await seq(
            'build tab:0 pick:oficinaLote anexo:esq pick:estufaLote anexo:dir undo redo cameraLote visitarObra voltarObra save',
          )
          await p.waitForFunction((j) => dados()?.houses[j].decor.length === 13, j, {
            timeout: 58000,
          })
          const idx = await p.evaluate(
            (j) => dados().houses[j].decor.findIndex((v) => v[0] === 'pot'),
            j,
          )
          await seq(
            `cuidados usarMovel:${idx} vaso-semear:${j} vaso-calha vaso-porta vaso-proximo vaso-semear:2 vaso-agua vaso-regar vaso-anterior vaso-colher vaso-sair`,
          )
          await p.waitForFunction((j) => dados()?.mapa?.vasos?.[j]?.[1] === 6, j, {
            timeout: 68000,
          })
          assert.deepEqual(await p.evaluate((j) => dados().mapa.vasos[j], j), [24, 6, 0])
          assert.ok(await p.evaluate((j) => dados().livro.colheitas[j] > 0, j))
        }
        await seq('map mapTab:0 vooMapa:0')
        await p.waitForTimeout(340)
        await click('sairProjeto')
        await seq(
          'book segundoMapa montarPraca escolherAto inserirAto:0 escolherAto inserirAto:9 escolherAto inserirAto:42 subirAto:2 fixarLumis assistirLumis',
        )
        await p.waitForFunction(() => dados()?.mapa?.praca?.length === 3, null, { timeout: 65000 })
        assert.deepEqual(await p.evaluate(() => dados().mapa.praca.map((a) => a.id)), [0, 14, 3])
        if (!process.env.ANIMAR) await seq('avancarLumis')
        await seq('outraCena:1 vistaLumis sairProjeto')
        console.log(
          'PASSOU',
          f,
          final.mapa.paginas.length,
          'museu, álbum, dois anexos, irrigação, colheita, vista aérea',
        )
      } else {
        await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
        const abrir = async (i) =>
          seq(
            `book segundoMapa ${i < 12 ? 'ano' : i <= 17 ? 'bestiario' : 'segredos'} abrirProjeto:${i}`,
          )

        await abrir(0)
        await click('rascunhoMapa')
        await p.waitForFunction(() => dados()?.mapa?.paginas[0]?.rascunho, null, { timeout: 61000 })
        await p.evaluate(() => {
          const a = dados()
          a.phase = 6
          a.livro.ponte = true
        })
        const verificarTerrenos = modo === 'controles' ? await observarTerrenos(p) : undefined
        if (medirPatio) registros.get(f).progresso.descoberto = true
        const inicioQuente = performance.now()
        await p.evaluate((f) => start(f), f)
        await p.locator('#dial button').first().waitFor({ timeout: 225000 })
        if (modo === 'medir') await p.locator('.mundo #load').waitFor({ state: 'detached' })
        const quente = performance.now() - inicioQuente

        await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
        await p.waitForTimeout(300)
        const c = await p.context().newCDPSession(p)
        const toque = async (type, points) =>
          c.send('Input.dispatchTouchEvent', { type, touchPoints: points })
        const quadros = async () =>
          p.evaluate(
            () =>
              new Promise((ok) =>
                requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(ok))),
              ),
          )
        const coletar = async () => {
          const baixar = p.waitForEvent('download')
          await p.getByText('Exportar', { exact: true }).evaluate((b) => b.click())
          const d = await baixar,
            replay = JSON.parse(fs.readFileSync(await d.path()))
          return replay
        }
        if (modo === 'progresso') {
          // Cada pouso deve chegar ao serviço, mesmo se nenhum quadro for submetido.
          for (const ilha of [0, 1]) {
            await seq(`map mapTab:${ilha} place:12 retomarPista`)
            for (let j = 1; j <= 6; j++) {
              await p.locator('#dial [data-id="saltar"]:enabled').waitFor()
              await click('saltar')
              await p.waitForFunction(
                ([i, passo]) => dados().livro.saltos[i] === passo,
                [ilha, j],
                { timeout: 15000 },
              )
            }
            await p.locator('dialog[open]').waitFor()
            await click('close')
            assert.deepEqual(await p.evaluate(() => dados().livro.paginas), ilha ? [0, 3] : [0])
          }
          await p.evaluate((faixa) => start(faixa), f)
          await p.locator('#dial button').first().waitFor({ timeout: 90000 })
          for (const ilha of [0, 1]) {
            await seq(`map mapTab:${ilha} place:12`)
            await p.locator(`#dial [data-id="ler:${3 * ilha}"]`).waitFor()
          }
          console.log(
            'OK dois percursos e reabertura',
            f,
            process.env.SEM_CENA ? 'sem cena' : 'com cena',
          )
        } else if (modo === 'medir') {
          assert.ok(vis && process.env.ANIMAR)
          await medir({ p, c, seq, coletar, faixa: f, versao, fria, quente })
        } else if (modo === 'livre') {
          // Conferir as requisições reais, independentemente da divisão dos módulos pelo Bun.
          for (const arquivo of scripts) {
            const mapa = dist + arquivo + '.map'
            if (!fs.existsSync(mapa)) continue
            const { sources } = JSON.parse(fs.readFileSync(mapa, 'utf8'))
            assert.ok(
              !sources.some((s) => s.endsWith('/morada/catalog.generated.ts')),
              'A aventura abriu com o catálogo do mundo clássico',
            )
          }
          scripts.clear()
          const dial = p.locator('#dial')
          const margem = dial.locator('[data-id="margem"]')
          async function ate(tecla, condicao) {
            await p.keyboard.down(tecla)
            try {
              await condicao()
            } finally {
              await p.keyboard.up(tecla)
            }
          }
          try {
            await seq('map place:2 parque estacao:barco')
            // O avatar atravessa o raso e pode chegar à profundidade de nado
            // antes de soltar a tecla. Observe a passagem, não apenas o último quadro.
            const raso = await dial.evaluateHandle((el) => {
              const estado = {
                passou: false,
                observer: new MutationObserver(() => {
                  if (el.textContent.includes('Água rasa')) estado.passou = true
                }),
              }
              estado.observer.observe(el, { childList: true, subtree: true, characterData: true })
              return estado
            })
            try {
              await ate('w', () => dial.getByText('Entrar no barco').waitFor({ timeout: 30000 }))
              assert.ok(await raso.evaluate((e) => e.passou), 'O painel não registrou a água rasa')
            } finally {
              await raso.evaluate((e) => e.observer.disconnect())
              await raso.dispose()
            }
            await click('embarcar')
            await quadros()
            await click('exitride')
            for (const salto of [false, true]) {
              // A seta do escorregador fica a um metro da borda norte,
              // com o casco do lado oposto. Entrar pelo chão, sem usar Nadar.
              await seq('parque estacao:toboga')
              if (salto) await click('jump')
              await ate('s', () => dial.getByText('Nadando').waitFor({ timeout: 45000 }))
              await quadros()
              const dados = await coletar()
              const ponto = dados.trilha.at(-1)
              assert.equal(ponto[6], 'nadar')
              assert.ok(Math.hypot(ponto[0] - 94, ponto[2] - 43) < 6)
              assert.ok(dados.registros.at(-1).p[1] < 5.9)
              const caminho = dados.registros.filter(
                ({ p: [x, , z] }) => Math.abs(x - 93) < 0.3 && z >= 34.95 && z < 39,
              )
              if (salto)
                assert.ok(
                  caminho.some(({ p }) => p[1] > 6.58),
                  'O salto não saiu do chão',
                )
              else
                assert.ok(
                  caminho.some(({ p }) => p[1] > 5.88 && p[1] < 6.2),
                  'Não pisou no raso',
                )
              await shot(salto ? 'mergulho' : 'laguinho')
              if (salto) await click('margem')
              else {
                await ate('w', () => margem.waitFor({ state: 'detached', timeout: 45000 }))
                await seq('parque estacao:barco')
              }
              await quadros()
              assert.equal((await coletar()).trilha.at(-1)[6], 'livre')
            }
            await seq('parque estacao:carrossel')
            await ate('w', () => dial.getByText('Montar no cavalo').waitFor({ timeout: 45000 }))
            await click('embarcar')
            await quadros()
            await click('exitride')
            await seq('parque estacao:roda')
            await ate('w', () => dial.getByText('Girar a roda').waitFor({ timeout: 45000 }))
            await seq('embarcar exitride')
            console.log('OK livre', f)
          } catch (e) {
            console.log('Interação', await dial.innerText(), (await coletar()).trilha.at(-1))
            throw e
          }
        } else if (modo === 'nado') {
          const conferir = async (estado) => {
            await quadros()
            const { trilha } = await coletar()
            const ponto = trilha.at(-1)
            assert.ok(ponto.slice(0, 6).every(Number.isFinite))
            assert.equal(ponto[6], estado)
            return ponto
          }
          for (const alternar of [false, true]) {
            if (alternar) await seq('help reduce close')
            for (const local of ['0:5', '1:2', '0:15']) {
              const [ilha, lugar] = local.split(':')
              await seq(`map mapTab:${ilha} place:${lugar} nadar`)
              await p.locator('#dial').getByText('Nadando').waitFor({ timeout: 60000 })
              const agua = await conferir('nadar')
              await click('margem')
              await p.locator('[data-id="margem"]').waitFor({ state: 'detached' })
              const terra = await conferir('livre')
              assert.ok(Math.hypot(agua[0] - terra[0], agua[2] - terra[2]) > 0.1)
              assert.equal(terra[2] < -300, ilha === '1')
              console.log('OK nado', f, local, alternar ? 'alternado' : 'inicial')
            }
          }
        } else if (modo === 'canoa') {
          for (const local of ['0:5', '1:2', '0:15']) {
            const [ilha, lugar] = local.split(':')
            await seq(`map mapTab:${ilha} place:${lugar} activity`)
            if (await p.locator('[data-id="remar"]').count()) await click('remar')
            // A canoa independe do controlador da cápsula. Medir a trajetória
            // exibida durante a remada e a volta ao roteiro automático.
            const posicao = async () => {
              await quadros()
              const { trilha } = await coletar()
              const ponto = trilha.at(-1)
              assert.equal(ponto[6], 'sail')
              assert.ok(ponto.slice(0, 6).every(Number.isFinite))
              return ponto
            }
            const distancia = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2])
            const inicio = await posicao()
            await p.keyboard.down('d')
            await quadros()
            await p.waitForTimeout(420)
            await p.keyboard.up('d')
            const remada = await posicao()
            assert.ok(distancia(inicio, remada) > 0.05, local + ' • remada')
            await click('guiar')
            await p.waitForTimeout(380)
            const guia = await posicao()
            assert.ok(distancia(remada, guia) > 0.05, local + ' • guia')
            await click('exitride')
            await quadros()
            assert.equal(await p.locator('[data-id="remar"],[data-id="guiar"]').count(), 0)
            console.log('OK canoa', f, local)
          }
        } else if (modo === 'destinos') {
          await seq('map mapTab:0')
          assert.equal(await p.locator('.places button').count(), 17)
          await p
            .locator('.places [data-id="place:17"]')
            .getByText(/Recanto do Mirante/)
            .waitFor()
          await seq('place:0')
          const tamanho = p.viewportSize()
          const alvos = async (seletor) => {
            const pequenos = await p.locator(seletor).evaluateAll((els) =>
              els.flatMap((el) => {
                const { width, height } = el.getBoundingClientRect()
                if (
                  (!width && !height) ||
                  el.disabled ||
                  getComputedStyle(el).visibility === 'hidden'
                )
                  return []
                return width < 43.99 || height < 43.99
                  ? [[el.dataset.id ?? el.id, width, height]]
                  : []
              }),
            )
            assert.deepEqual(pequenos, [], seletor + ' • ' + f + ' • ' + JSON.stringify(pequenos))
          }
          for (const [width, height] of [
            [390, 844],
            [844, 390],
          ]) {
            await p.setViewportSize({ width, height })
            await p.emulateMedia({ forcedColors: width === 390 ? 'active' : 'none' })
            await quadros()
            await alvos('#hud button')
            await click('help')
            await alvos('dialog[open] button')
            for (const id of [
              'qualidade',
              'efeitos',
              'reduce',
              'reduce',
              'efeitos',
              'qualidade',
              'qualidade',
            ]) {
              const botao = p.locator('dialog[open] [data-id="' + id + '"]')
              await botao.press('Enter', { timeout: 5000 })
              assert.ok(
                await botao.evaluate((el) => el.getRootNode().activeElement === el),
                'Foco perdido • ' + id,
              )
            }
            await click('close')
            await click('map')
            await alvos('dialog[open] button')
            await seq('mapTab:' + (width === 390 ? 0 : 1) + ' place:0 build')
            await alvos('#edit button')
            await click('cameraLote')
            await alvos('#edit button')
            await click('cancel')
          }
          await p.emulateMedia({ forcedColors: 'none' })
          await p.setViewportSize(tamanho)
          await quadros()

          await p.getByText('Pausar', { exact: true }).evaluate((el) => el.click())
          const destinos = JSON.parse(
            fs.readFileSync(new URL('./destinos-aventura.json', import.meta.url)),
          )
          let conta = 0
          for (const [i, lista] of destinos.entries()) {
            for (const [j, ponto] of lista.entries()) {
              await seq('map mapTab:' + i + ' place:' + j)
              await p.getByText('+1 passo', { exact: true }).evaluate((el) => el.click())
              await quadros()
              conta++
            }
          }
          const dados = await coletar()
          const tr = dados.registros.slice(-conta)
          assert.equal(tr.length, conta)
          destinos.flat().forEach((ponto, n) => {
            const [x, y, z] = tr[n].p
            const delta = Math.hypot(x - ponto.x, z - ponto.z)
            console.log(f, ponto.id, x, z, delta.toFixed(2))
            assert.ok(delta <= 0.5, 'Desvio do desembarque ' + ponto.id + ' • ' + f + ' • ' + delta)
          })
          // A câmera segue a entrada do controle, mesmo sem um controle físico conectado.
          // A aceitação da oclusão em cada ângulo exige também a leitura das imagens.
          const locais = [
            [0, 0],
            [0, 9],
            [0, 10],
            [1, 0],
            [1, 1],
            [1, 4],
            [1, 6],
          ]
          for (const [i, indice] of [0, 1].entries()) {
            const [ilha, local] = locais[(bandas.indexOf(f) + indice * 3) % locais.length]
            const [width, height] = i ? [844, 390] : [390, 844]
            await p.setViewportSize({ width, height })
            await seq('map mapTab:' + ilha + ' place:' + local)
            await p.evaluate(async () => {
              const raiz = [...document.querySelectorAll('#game *')].find((el) =>
                el.shadowRoot?.querySelector('#dial'),
              ).shadowRoot
              const passo = [...raiz.querySelectorAll('button')].find(
                (b) => b.textContent === '+1 passo',
              )
              const pad = { axes: [0, 0, 0, 0], buttons: [] }
              Object.defineProperty(navigator, 'getGamepads', {
                configurable: true,
                value: () => [pad],
              })
              try {
                passo.click()
                await new Promise((ok) => requestAnimationFrame(ok))
                pad.axes[2] = -1
                for (let k = 0; k < 192; k++) {
                  if (k === 191) delete navigator.getGamepads
                  passo.click()
                  await new Promise((ok) => requestAnimationFrame(ok))
                }
              } finally {
                delete navigator.getGamepads
              }
            })
            const giro = await coletar()
            const passos = giro.registros.slice(-192),
              imagens = giro.trilha.slice(-192)
            assert.equal(imagens.length, 192)
            assert.equal(passos.length, 192)
            const arco = passos.at(-1).yaw - passos[0].yaw
            assert.ok(Math.abs(arco - 190 / 30) < 1e-5, 'Giro incompleto ' + arco)
            assert.equal(passos.at(-1).yaw, passos.at(-2).yaw)
            assert.ok(imagens.every((a) => a.slice(0, 6).every(Number.isFinite)))
            const raios = imagens.map(([x, y, z, cx, cy, cz]) => Math.hypot(x - cx, y - cy, z - cz))
            assert.ok(Math.min(...raios) > 0.1)
            assert.ok(
              Math.max(...imagens.map((a) => a[3])) - Math.min(...imagens.map((a) => a[3])) > 1,
            )
            console.log('OK giro', f, ilha, local, width, arco, Math.min(...raios).toFixed(2))
          }
          console.log('OK destinos', f, conta)
        } else if (modo === 'repetir') {
          await p.getByText('Pausar', { exact: true }).evaluate((el) => el.click())
          for (const ilha of [0, 1]) {
            let referencia
            for (let repeticao = 0; repeticao < 2; repeticao++) {
              await seq(`map mapTab:${ilha} place:0`)
              await p.evaluate(async () => {
                const raiz = [...document.querySelectorAll('#game *')].find((el) =>
                  el.shadowRoot?.querySelector('#dial'),
                ).shadowRoot
                const passo = [...raiz.querySelectorAll('button')].find(
                  (b) => b.textContent === '+1 passo',
                )
                if (!passo) throw Error('Controle de passo ausente')
                const bordas = new Map([
                  [0, ['keydown', 'w']],
                  [12, ['keydown', 'd']],
                  [24, ['keyup', 'w']],
                  [32, ['keyup', 'd']],
                ])
                for (let i = 0; i < 44; i++) {
                  const acao = bordas.get(i)
                  if (acao)
                    window.dispatchEvent(
                      new KeyboardEvent(acao[0], { key: acao[1], bubbles: true }),
                    )
                  passo.click()
                  await new Promise((ok) => requestAnimationFrame(ok))
                }
              })
              const dados = await coletar()
              const trilha = dados.registros.slice(-44)
              assert.equal(trilha.length, 44)
              assert.ok(trilha.every((r) => r.p[2] < -323 === Boolean(ilha)))
              assert.ok(
                trilha.some((r) => r.teclas.includes('d') && Math.hypot(r.v[0], r.v[2]) > 0.1),
              )
              assert.ok(dados.objeto.amostras.length >= 44)
              assert.ok(dados.referencia.formas.length > 0)
              // Posições em mm e ordem de montagem do parque aberto e bacia escavada, ponte aberta.
              // A troca deliberada de cenário exige revisar as diferenças antes de mudar o hash.
              assert.equal(
                createHash('sha256').update(JSON.stringify(dados.referencia)).digest('hex'),
                '7dadcf43c32af6fda96da7542bdf107bb13f55228396891a9d858df4476a71ce',
                'Montagem alterada. Conferir o manifesto por modelo e forma.',
              )
              const nomes = dados.referencia.itens.map((i) => i[0])
              assert.equal(nomes.length, new Set(nomes).size)
              const estado = await p.evaluate(() => ({
                selos: dados().brinquedos,
                diario: dados().mapa.paginas.map((p) => p.id),
                fotos: dados().pets,
              }))
              if (!referencia) referencia = { trilha, estado }
              else {
                for (let j = 0; j < trilha.length; j++) {
                  const a = trilha[j],
                    b = referencia.trilha[j]
                  const erro = Math.max(
                    ...[...a.p, ...a.v, a.yaw].map((v, k) =>
                      Math.abs(v - [...b.p, ...b.v, b.yaw][k]),
                    ),
                  )
                  assert.ok(erro < 0.0001, `${f} ilha ${ilha} passo ${j + 1} • diferença ${erro}`)
                  assert.deepEqual(a.teclas, b.teclas)
                }
                assert.deepEqual(estado, referencia.estado)
              }
              if (process.env.EVIDENCIAS) {
                fs.mkdirSync(process.env.EVIDENCIAS, { recursive: true })
                fs.writeFileSync(
                  resolve(process.env.EVIDENCIAS, `${f}-${ilha}-${repeticao}.json`),
                  JSON.stringify({ ...dados, progresso: estado }),
                )
              }
              console.log(
                'trajetória',
                f,
                ilha,
                repeticao,
                dados.referencia.itens.length,
                dados.referencia.formas.length,
              )
            }
          }
          console.log('OK', f)
        } else if (modo === 'viagens') {
          const pontos = []
          const duracao = Number(process.env.MINUTOS ?? 0) * 60000
          assert.ok(Number.isFinite(duracao) && duracao >= 0)
          const inicio = performance.now()
          await c.send('Performance.enable')
          if (process.env.MEMORIA)
            await p.getByText('Formas', { exact: true }).evaluate((b) => b.click())
          for (let i = 0; i < 30; i++) {
            await seq(`map mapTab:${i % 2} place:0`)
            await quadros()
            if (duracao > 0) {
              await p.keyboard.down(i % 2 ? 'd' : 'a')
              await p.waitForTimeout(700)
              await p.keyboard.up(i % 2 ? 'd' : 'a')
              await quadros()
              await p.waitForTimeout(
                Math.max(0, inicio + (duracao * (i + 1)) / 30 - performance.now()),
              )
              const { metrics } = await c.send('Performance.getMetrics')
              const medidas = Object.fromEntries(
                metrics
                  .filter((v) =>
                    ['JSHeapUsedSize', 'Nodes', 'Documents', 'JSEventListeners'].includes(v.name),
                  )
                  .map((v) => [v.name, v.value]),
              )
              console.log(
                'amostra',
                i + 1,
                Math.round((performance.now() - inicio) / 1000),
                JSON.stringify(medidas),
              )
            }
            if (i % 5 === 4) {
              const dados = await coletar()
              pontos.push(dados.recursos)
              if (process.env.MEMORIA) {
                // A coleta forçada altera o tempo do quadro. Separar do ensaio de fluidez.
                await c.send('HeapProfiler.collectGarbage')
                const info = await c.send('Runtime.getHeapUsage')
                const dom = await c.send('Memory.getDOMCounters')
                console.log(
                  'retido',
                  i + 1,
                  JSON.stringify({
                    js: info.usedSize,
                    buffers: info.backingStorageSize,
                    ...dom,
                  }),
                )
              }
              console.log('viagem', f, i + 1, JSON.stringify(dados.recursos))
            }
          }
          // Cada margem usa um conjunto próprio de texturas e programas.
          for (const ilha of [0, 1]) {
            const estavel = pontos.filter((_, i) => i % 2 === ilha)
            for (const campo of ['geometries', 'textures', 'programas', 'formas']) {
              const serie = estavel.map((p) => p[campo])
              assert.ok(
                Math.max(...serie) <= Math.min(...serie) * 1.03 + 2,
                campo + ' cresceu ' + serie.join(','),
              )
            }
          }
          await p.evaluate(async () => {
            const host = Array.from(document.querySelectorAll('#game *')).find((a) =>
              a.shadowRoot?.querySelector('#dial'),
            )
            const canvas = [...host.shadowRoot.querySelectorAll('canvas')].find((el) =>
              el.getContext('webgl2'),
            )
            const ext = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
            if (!ext) throw Error('WEBGL_lose_context indisponível')
            await new Promise((resolve, reject) => {
              const limite = setTimeout(() => reject(Error('Não restaurou WebGL')), 30000)
              canvas.addEventListener(
                'webglcontextrestored',
                () => {
                  clearTimeout(limite)
                  resolve()
                },
                { once: true },
              )
              canvas.addEventListener(
                'webglcontextlost',
                () => setTimeout(() => ext.restoreContext(), 350),
                { once: true },
              )
              ext.loseContext()
            })
          })
          await quadros()
          await seq('map mapTab:0 place:0')
          await p.keyboard.down('w')
          await quadros()
          await p.waitForTimeout(400)
          await p.keyboard.up('w')
          const rec = await coletar()
          assert.ok(
            rec.registros
              .slice(-80)
              .some(
                (r) => r.teclas.includes('w') && r.p[2] > -323 && Math.hypot(r.v[0], r.v[2]) > 0.1,
              ),
          )
          console.log('recuperou', f, JSON.stringify(rec.recursos))
          // A saída após a restauração também deve passar sem chamadas
          // WebGL inválidas, mesmo no último perfil da bateria.
          await p.evaluate(() => {
            window.running.desmontar()
            window.running = null
          })
          await p.locator('#view').waitFor({ state: 'detached' })
          await quadros()
        } else {
          let ultimoPasso = 0
          for (let nivel = 0; nivel < 3; nivel++) {
            await click('help')
            const botao = p.locator('dialog[open] [data-id=qualidade]')
            const anterior = await botao.textContent()
            await botao.focus()
            const referencia = await botao.elementHandle()
            try {
              await p.keyboard.press('Enter')
              const alterado = await referencia.evaluate((el) => ({
                conectado: el.isConnected,
                foco: el.getRootNode().activeElement === el,
                altura: el.getBoundingClientRect().height,
                texto: el.textContent,
              }))
              assert.ok(alterado.conectado && alterado.foco, 'Troca de qualidade perdeu o foco')
              assert.ok(alterado.altura >= 44, 'Alvo de toque pequeno')
              assert.notEqual(alterado.texto, anterior)
            } finally {
              await referencia.dispose()
            }
            const qualidade = await botao.textContent()
            await click('close')
            for (const reduce of [true, false]) {
              if (!reduce) await click('help reduce close')
              for (const ilha of [0, 1]) {
                for (const touch of [false, true]) {
                  await p.setViewportSize(
                    touch ? { width: 412, height: 824 } : { width: 1060, height: 694 },
                  )
                  await seq(
                    `help controles:${touch ? 'toque' : 'pc'} close map mapTab:${ilha} place:0`,
                  )
                  await quadros()
                  if (touch) {
                    const area = await p.locator('#joystick').boundingBox()
                    const x = area.x + area.width / 2,
                      y = area.y + area.height / 2
                    await toque('touchStart', [{ x, y }])
                    await toque('touchMove', [{ x: x + 32, y: y - 15 }])
                  } else {
                    await p.mouse.move(720, 260)
                    await p.mouse.down()
                    await p.mouse.move(670, 260, { steps: 3 })
                    await p.mouse.up()
                    await p.keyboard.down('w')
                  }
                  await quadros()
                  await p.waitForTimeout(450)
                  const diag = await p.locator('pre').first().innerText()
                  if (touch) await toque('touchEnd', [])
                  else await p.keyboard.up('w')
                  await quadros()
                  assert.ok(diag.includes('livre'))
                  const { registros } = await coletar()
                  assert.ok(
                    registros.some(
                      (a) =>
                        a.tick > ultimoPasso &&
                        a.p[2] < -323 === Boolean(ilha) &&
                        Math.hypot(a.v[0], a.v[2]) > 0.01 &&
                        (touch ? a.joy[0] > 0.05 : a.teclas.includes('w')),
                    ),
                    'Sem deslocamento • ' + [f, reduce, ilha, touch, qualidade].join('/'),
                  )
                  ultimoPasso = registros.at(-1).tick
                  console.log('controle', f, reduce, ilha, touch, qualidade, diag.split('\n')[6])
                }
              }
            }
            await click('help reduce close')
            const replay = await coletar()
            console.log('OK', f, qualidade, replay.registros.length, JSON.stringify(replay.carga))
          }
          await verificarTerrenos()
          await cameraNoCastelo(p, seq, coletar)
        }
        await c.detach()
      }
    }
  } finally {
    await browser.close()
  }
})()
