import { chromium } from '@playwright/test'
import {
  bff,
  type Conta,
  codigoDeAcesso,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  novaPessoa,
  type Perfil,
  registrar,
} from './staging'

const contas = lerContas()
if (!contas.kids.includes('staging') || !contas.gateway.includes('staging'))
  throw Error('Este ensaio exige staging')
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
let ok = 0,
  restrito = false,
  erros = 0
try {
  const perfis: [Conta, Perfil, string][] = [
    [contas.admin, contas.adminPerfil, 'qa-a'],
    [contas.familia, contas.criancas[0]!, 'qa-b'],
    [contas.familia, contas.criancas[1]!, 'qa-c'],
  ]
  if (contas.staff) perfis.push([contas.staff, contas.staff.perfil, 'qa-d'])
  for (const [conta, perfil, quem] of perfis) {
    if (!conta.email.endsWith('@teste.invalid')) throw Error('Somente QA')
    const pessoa = await novaPessoa(browser, quem)
    const { page } = pessoa
    let etapa = 'borda'
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const token = await entrarNaBorda(contas, conta, quem)
      etapa = 'codigo'
      const codigo = await codigoDeAcesso(contas, token, perfil, quem)
      etapa = 'kids'
      await entrarNoKids(contas, pessoa, codigo, '/arquipelago')
      etapa = 'autorização'
      let anterior: string | undefined
      for (const ciclo of [0, 1]) {
        if (ciclo) await page.reload({ waitUntil: 'domcontentloaded' })
        const acesso = await bff(page, '/api/arquipelago/acesso')
        const r = await bff(page, '/api/arquipelago/patio')
        const m = await bff(page, '/api/arquipelago/cliente/manifesto.json')
        const versao = m.dados?.versao
        const valido =
          r.status === 200 && r.dados?.progresso?.versao === 1 && Number.isInteger(r.dados?.revisao)
        const liberado = acesso.status === 200 && acesso.dados?.liberado === true
        const leitura = acesso.dados?.somenteLeitura === true
        registrar('acesso-patio', {
          quem,
          ciclo,
          liberado,
          leitura,
          http: r.status,
          valido,
          versao: /^[0-9]{14}$/.test(versao) ? versao : 'invalida',
        })
        if (!liberado && acesso.status === 200 && r.status === 403 && !valido) {
          restrito = true
          registrar('restricao-jogo-confirmada', { quem })
          break
        }
        if (!valido || !liberado || leitura || versao <= '20270101053228')
          throw Error('perfil ou cliente anterior')
        etapa = 'montagem'
        await page.locator('#patio').waitFor({ state: 'attached', timeout: 120000 })
        await page.locator('.mundo #load').waitFor({ state: 'detached', timeout: 90000 })
        const gl = await page
          .locator('#view')
          .evaluate(
            (el: HTMLCanvasElement) => el.width > 0 && !el.getContext('webgl2')?.isContextLost(),
          )
        etapa = 'mapa'
        const aberto = page.locator('dialog[open]')
        if (await aberto.count()) {
          const fechar = aberto.locator('[data-id="close"]')
          if (await fechar.isVisible()) await fechar.click({ timeout: 5000 })
        }
        await page.keyboard.press('m')
        await page.locator('[data-id="mapTab:0"]').click({ timeout: 15000 })
        const local = page.locator('.places [data-id="place:16"]')
        await local.waitFor({ state: 'visible', timeout: 10000 })
        const recurso = (await local.innerText()).includes('Pátio do Sol')
        const igual = !ciclo || anterior === JSON.stringify(r.dados)
        registrar('montagem', { quem, ciclo, gl, recurso, igual })
        if (!gl || !igual || !recurso) throw Error('montagem')
        anterior = JSON.stringify(r.dados)
      }
      if (anterior) ok++
    } catch {
      erros++
      registrar('pendencia', { quem, etapa })
    } finally {
      await pessoa.contexto.close()
    }
  }
} finally {
  await browser.close()
}
registrar('perfis-confirmados', { ok })
if (ok < 1 || (!restrito && ok !== perfis.length) || erros) process.exitCode = 1
