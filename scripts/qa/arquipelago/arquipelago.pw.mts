import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  codigoDeAcesso,
  entrarNaBorda,
  lerContas,
  novaPessoa,
} from '../../../packages/studio/e2e-staging/staging'

// Exclusivo para a conta de testes do fluxo de aceite. Sem exportar identidade,
// resposta de API, captura, código de acesso ou conteúdo do progresso.
const { test } = createRequire(new URL('../../../packages/studio/package.json', import.meta.url))(
  '@playwright/test',
) as typeof import('../../../packages/studio/node_modules/@playwright/test')
// Verificar somente a animação comum do catálogo que o próprio cliente leu.
// A malha e os dados do perfil ficam fora dos artefatos e das saídas de log.
const arquivo = 'base/animacoes-do-jogo.59d7d6813089.glb'
function conferirPassada(clipes: Buffer) {
  if (clipes.toString('ascii', 0, 4) !== 'glTF') throw Error()
  const dir = mkdtempSync(join(tmpdir(), 'clipes-qa-'))
  try {
    mkdirSync(join(dir, 'base'))
    writeFileSync(join(dir, arquivo), clipes, { mode: 0o600 })
    const saida = spawnSync('bun', ['test', 'tests/ritmo-da-aventura.test.ts'], {
      cwd: fileURLToPath(new URL('../../../packages/arquipelago/', import.meta.url)),
      env: { PATH: process.env.PATH, HOME: process.env.HOME, AVATAR_QA_DIR: dir },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    if (saida.status !== 0 || !/\(pass\) clipes reais/.test(saida.stderr + saida.stdout))
      throw Error()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
const familia = 'https://community-staging-66f2.up.railway.app'
const jogo = '/arquipelago'
for (const perfil of ['equipe-kids', 'crianca', 'adulto', 'equipe-familia'] as const) {
  test(perfil, async ({ browser }) => {
    test.setTimeout(360_000)
    const contas = lerContas()
    if (
      !contas.familia.email.endsWith('@teste.invalid') ||
      !contas.admin.email.endsWith('@teste.invalid') ||
      contas.kids !== 'https://community-kids-staging.up.railway.app' ||
      contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
    )
      throw Error('Revisar endereços de staging')
    const pessoa = await novaPessoa(browser, perfil)
    const { page, contexto } = pessoa
    const etapa = (nome: string) => console.log(perfil, nome)
    const falhas: number[] = []
    let fase = 'login',
      entrada = false,
      salvo = false,
      canvas = false
    let erros = 0
    let workers = 0
    let avatar = 0
    let clipe: Promise<Buffer | null> | undefined
    page.on('worker', () => {
      workers++
    })
    page.on('pageerror', () => {
      erros++
    })
    page.on('response', (r) => {
      const url = new URL(r.url())
      if (perfil === 'equipe-kids' && r.ok() && url.pathname.includes('animacoes-do-jogo')) {
        let origem = r.request()
        while (origem.redirectedFrom()) origem = origem.redirectedFrom()!
        const inicial = new URL(origem.url())
        if (inicial.origin === contas.kids && inicial.pathname === '/api/avatar3d/' + arquivo) {
          clipe ??= r.body().catch(() => null)
          etapa('animações recebidas pelo portal')
        }
      }
      if (/model\/gltf-binary/.test(r.headers()['content-type'] ?? '') && r.ok()) avatar++
      if (url.pathname.startsWith('/api/avatar3d/') && r.status() >= 400)
        etapa(`avatar ${r.status()}`)
      if (url.pathname.startsWith('/api/study/')) etapa(`entrada no Kids ${r.status()}`)
      if (!url.pathname.startsWith('/api/arquipelago/')) return
      if (r.status() >= 400) falhas.push(r.status())
      if (url.pathname.endsWith('/salvamento') && r.ok()) salvo = true
      if (/\/entrada-[a-z0-9]+\.js$/.test(url.pathname) && r.ok()) {
        entrada = true
        etapa(url.pathname.split('/').pop()!)
      }
      if (url.pathname.endsWith('/acesso') || url.pathname.endsWith('/salvamento'))
        etapa(`${url.pathname} ${r.request().method()} ${r.status()}`)
    })
    try {
      const acesso = page
        .waitForResponse(
          (r) =>
            new URL(r.url()).pathname === '/api/arquipelago/acesso' &&
            r.request().method() === 'GET' &&
            r.status() === 200,
          { timeout: 150000 },
        )
        .catch(() => null)
      if (perfil === 'adulto' || perfil === 'equipe-familia') {
        const conta = perfil === 'adulto' ? contas.familia : contas.admin
        await page.goto(`${familia}/login`)
        if (new URL(page.url()).origin !== familia) throw Error()
        await page.locator('input[type=email]:visible').first().fill(conta.email)
        await page.locator('input[type=password]:visible').first().fill(conta.password)
        await page.getByRole('button', { name: 'Entrar', exact: true }).click()
        await page.waitForURL((url) => url.origin === familia && url.pathname !== '/login', {
          waitUntil: 'domcontentloaded',
        })
        fase = 'abrir-no-familia'
        await page.goto(familia + jogo, { waitUntil: 'domcontentloaded' })
      } else {
        const equipe = perfil === 'equipe-kids'
        const token = await entrarNaBorda(contas, equipe ? contas.admin : contas.familia, perfil)
        fase = 'codigo'
        const codigo = await codigoDeAcesso(
          contas,
          token,
          equipe ? contas.adminPerfil : contas.criancas[0]!,
          perfil,
        )
        fase = 'abrir-no-kids'
        await page.goto(contas.kids + jogo)
        const destino = new URL(page.url())
        if (
          destino.origin !== contas.kids ||
          destino.pathname !== '/login/aluno' ||
          destino.searchParams.get('next') !== jogo
        )
          throw Error()
        await page.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
        await page.getByRole('button', { name: 'Entrar', exact: true }).click()
        fase = 'retorno do login'
        await page.waitForURL((url) => url.origin === contas.kids && url.pathname === jogo, {
          waitUntil: 'domcontentloaded',
          timeout: 60000,
        })
        etapa('link direto preservado')
      }
      fase = 'acesso'
      const resp = await acesso
      if (!resp) throw Error()
      const { liberado, motivo } = await resp.json()
      if (!liberado) {
        if (['publico-desligado', 'fora-da-lista'].includes(motivo)) etapa(motivo)
        if (
          (perfil === 'crianca' || perfil === 'adulto') &&
          ['publico-desligado', 'fora-da-lista'].includes(motivo) &&
          !salvo
        ) {
          etapa('acesso limitado pela política do jogo, sem leitura de progresso')
          return
        }
        throw Error()
      }
      fase = 'cena'
      const inicio = Date.now()
      const vista = page.locator('#view:visible, .arq-jogo canvas:visible, canvas:visible').first()
      await vista.waitFor({ timeout: 120000 })
      canvas = true
      const ajuda = page.locator('#help:visible')
      const menu = page.getByRole('button', { name: 'Abrir o menu', exact: true })
      const pular = page.getByRole('button', { name: 'Pular a abertura (segure)' })
      await ajuda.or(menu).or(pular).first().waitFor({ timeout: 90000 })
      etapa(`cena em ms ${Date.now() - inicio}`)
      if (await ajuda.isVisible()) {
        fase = 'montagem'
        await page.locator('.mundo #load').waitFor({ state: 'detached', timeout: 120000 })
        await page.locator('#dial button').first().waitFor({ timeout: 90000 })
        etapa('montagem concluída')
        const fechar = page.locator('dialog[open] [data-id=close]').first()
        const dialogo = page.locator('.mundo dialog[open]')
        if (perfil === 'equipe-kids') {
          fase = 'catálogo de animações'
          const modelo = await clipe
          if (!modelo) throw Error()
          fase = 'passada no catálogo'
          conferirPassada(modelo)
          etapa('animação do catálogo testada')
        }
        fase = 'abrir apoios'
        await ajuda.click({ timeout: 60000 })
        fase = 'confirmar apoios'
        await page.locator('dialog[open] [data-id=qualidade]').waitFor()
        await fechar.click()
        await dialogo.waitFor({ state: 'hidden' })
        fase = 'teclado'
        await page.keyboard.down('w')
        await page.waitForTimeout(360)
        await page.keyboard.up('w')
        fase = 'abrir pausa'
        const pausa = page.getByRole('button', { name: 'Menu da aventura', exact: true })
        await pausa.evaluate((button) => {
          const root = button.getRootNode() as ShadowRoot
          const dialogo = root.querySelector('dialog')!
          const alteracoes = new MutationObserver((regs) => {
            button.dataset.trocas = String(Number(button.dataset.trocas || 0) + regs.length)
          })
          alteracoes.observe(dialogo, { attributes: true, attributeFilter: ['open'] })
          root.addEventListener(
            'click',
            (e) => {
              button.dataset.alvo = String(e.composedPath().includes(button))
              button.dataset.tag = (e.target as Element).tagName
              button.dataset.preparando = String(!!document.querySelector('.arq-dica'))
              button.dataset.pressionado = '1'
              button.dataset.abriu = String(dialogo.open)
              button.dataset.conteudo = String(!!dialogo.querySelector('[data-id=classico]'))
            },
            { once: true },
          )
        })
        await pausa.click({ timeout: 60000 })
        etapa(
          JSON.stringify(
            await pausa.evaluate((b) => ({
              alvo: b.dataset.alvo,
              tag: b.dataset.tag,
              preparando: b.dataset.preparando,
              pressionado: b.dataset.pressionado,
              abriu: b.dataset.abriu,
              conteudo: b.dataset.conteudo,
              trocas: b.dataset.trocas,
              aberto: !!(b.getRootNode() as ShadowRoot).querySelector('dialog[open]'),
            })),
          ),
        )
        fase = 'confirmar pausa'
        if (!(await dialogo.isVisible())) {
          await page.waitForTimeout(1800)
          await pausa.click()
          etapa('segundo clique ' + (await dialogo.isVisible()))
          if (!(await dialogo.isVisible())) {
            await page.keyboard.press('Escape')
            etapa('escape ' + (await dialogo.isVisible()))
          }
          if (!(await dialogo.isVisible())) {
            await ajuda.click()
            etapa('ajuda ' + (await dialogo.isVisible()))
          }
          throw Error()
        }
        await page.locator('dialog[open] [data-id=classico]').waitFor()
        await fechar.click()
        await dialogo.waitFor({ state: 'hidden' })
        etapa('aventura com apoios, teclado e pausa')
      } else {
        fase = 'menu clássico'
        if (await pular.isVisible()) {
          await pular.focus()
          await page.keyboard.press('Enter')
        }
        await menu.click({ timeout: 60000 })
        await page.getByRole('button', { name: 'Continuar jogando' }).first().click()
        etapa('clássico com pausa')
      }
      fase = 'reabrir'
      etapa(`isolado ${await page.evaluate(() => window.crossOriginIsolated)}`)
      if (!salvo || !entrada || erros > 0) throw Error()
      salvo = false
      await page.reload({ waitUntil: 'domcontentloaded' })
      await vista.waitFor({ timeout: 90000 })
      await ajuda.or(menu).or(pular).first().waitFor({ timeout: 90000 })
      if (await ajuda.isVisible())
        await page.locator('.mundo #load').waitFor({ state: 'detached', timeout: 120000 })
      if (!salvo || erros > 0 || falhas.length > 0) throw Error()
      etapa('reabertura com leitura de progresso')
    } catch {
      if (canvas)
        etapa(
          JSON.stringify({
            carregando: await page.locator('.mundo #load').count(),
            dialogos: await page.locator('dialog[open]').count(),
            acoes: await page.locator('#dial button').count(),
          }),
        )
      throw Error(`Verificar etapa ${fase}`)
    } finally {
      etapa(JSON.stringify({ entrada, canvas, salvo, erros, falhas, workers, avatar }))
      await contexto.close()
    }
  })
}
