import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { bff, codigoDeAcesso, entrarNaBorda, entrarNoKids, lerContas, novaPessoa, registrar } from './staging'

const contas = lerContas()
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
let aprovado = false
try {
  for (const [conta,perfil,quem] of [
    [contas.admin,contas.adminPerfil,'teste-2'],
  ] as const) {
    if (!conta.email.endsWith('@teste.invalid') || !contas.kids.includes('staging')) throw Error('ambiente incorreto')
    const pessoa = await novaPessoa(browser,quem)
    const {page} = pessoa
    let etapa = 'login'
    let excecoes = 0
    page.on('pageerror',()=>excecoes++)
    try {
      const token = await entrarNaBorda(contas,conta,quem)
      etapa = 'codigo'
      const codigo = await codigoDeAcesso(contas, token, perfil, quem)
      etapa = 'kids'
      await entrarNoKids(contas,pessoa,codigo,'/arquipelago')
      etapa = 'acesso'
      const resposta = await bff(page,'/api/arquipelago/acesso')
      const autorizado = resposta.status===200 && resposta.dados?.liberado===true
      registrar('porta',{quem,status:resposta.status,autorizado})
      if (!autorizado) continue
      for (const fase of ['fria','quente','pacote-do-commit']) {
        if(fase==='pacote-do-commit'){
          await page.route('**/api/arquipelago/cliente/*',async r=>{
            const u=new URL(r.request().url())
            const nome=u.pathname.split('/').pop()!
            const path=resolve('../arquipelago/dist/cliente',nome)
            if(u.origin!==contas.kids||!/^[a-z0-9-]+\.(json|js|wasm|bin)$/.test(nome)||!existsSync(path))return r.continue()
            await r.fulfill({path})
          })
        }
        etapa=fase
        if (fase!=='fria') await page.reload({waitUntil:'domcontentloaded'})
        await page.locator('#dial button').first().waitFor({timeout:100000})
        await page.locator('.mundo #load').waitFor({state:'detached',timeout:90000})
        const ms = await page.evaluate(()=>Math.round(performance.now()))
        const versao = (await bff(page,'/api/arquipelago/cliente/manifesto.json')).dados?.versao
        const gl = await page.locator('#view').evaluate((t: HTMLCanvasElement)=>!t.getContext('webgl2')?.isContextLost() && t.width>0)
        registrar('abertura',{fase,ms,gl,versao:/^[0-9]{14}$/.test(versao)?versao:'outra',excecoes})
        etapa='mapa'
        const mapa = page.locator('#left [data-id=map]')
        if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
        await page.waitForTimeout(1500)
        const atlas=page.locator('#atlas canvas')
        for(const cmd of ['botao','teclado','direto']){
          if(await atlas.count())break
          if(cmd==='botao')await mapa.click({timeout:20000})
          if(cmd==='teclado')await page.keyboard.press('m')
          if(cmd==='direto')await mapa.evaluate((b:HTMLButtonElement)=>b.click())
          await page.waitForTimeout(1800)
          registrar('mapa',{cmd,atlas:await atlas.count(),paineis:await page.locator('dialog[open]').count(),abas:await page.locator('[data-id^="mapTab:"]').count()})
        }
        etapa='atlas'
        await atlas.waitFor({state:'attached',timeout:15000})
        for (const tab of [1,0]) {
          etapa='aba'+tab
          const botao = page.locator('[data-id="mapTab:'+tab+'"]').first()
          await botao.click({timeout:25000})
          await page.locator('#atlas canvas').waitFor({state:'attached',timeout:15000})
        }
        await page.keyboard.press('Escape')
        registrar('controle',{fase,ms,gl,versao:/^[0-9]{14}$/.test(versao)?versao:'outra',excecoes})
        if (!gl || excecoes) throw Error('falha do cliente')
      }
      aprovado=true
      break
    } catch {
      registrar('falha',{quem,etapa,excecoes})
    } finally {
      await pessoa.contexto.close()
    }
  }
} finally {
  await browser.close()
}
if (!aprovado) throw Error('Nenhuma sessão de aventura completou o roteiro')
