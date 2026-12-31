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
      for (const fase of ['fria','quente']) {
        etapa=fase
        if (fase==='quente') await page.reload({waitUntil:'domcontentloaded'})
        await page.locator('#dial button').first().waitFor({timeout:100000})
        await page.locator('.mundo #load').waitFor({state:'detached',timeout:90000})
        const ms = await page.evaluate(()=>Math.round(performance.now()))
        const versao = (await bff(page,'/api/arquipelago/cliente/manifesto.json')).dados?.versao
        const gl = await page.locator('#view').evaluate((t: HTMLCanvasElement)=>!t.getContext('webgl2')?.isContextLost() && t.width>0)
        registrar('abertura',{fase,ms,gl,versao:/^[0-9]{14}$/.test(versao)?versao:'outra',excecoes})
        etapa='mapa'
        const mapa = page.locator('#left [data-id=map]')
        if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
        await mapa.click({timeout:30000})
        etapa='regioes'
        await page.locator('dialog[open]').first().waitFor({timeout:10000})
        for (const tab of [1,0]) {
          const botao = page.locator('dialog[open] [data-id="mapTab:'+tab+'"]')
          await botao.click({timeout:15000})
          await page.locator('#atlas canvas').waitFor({timeout:15000})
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
