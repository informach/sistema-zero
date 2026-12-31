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
    await page.addInitScript(()=>{
      const dev=(window as any).__THREE_DEVTOOLS__=new EventTarget()
      dev.addEventListener('observe', ((e:CustomEvent)=>{
        const r=e.detail
        if(!r.isWebGLRenderer)return
        const render=r.render
        r.render=function(scene,cam){
          if (r.domElement.id==='view') (window as any).cameraQA=cam
          return render.call(this,scene,cam)
        }
      }) as EventListener)
    })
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
        if (fase!=='fria') await page.reload({waitUntil:'domcontentloaded'})
        await page.locator('#dial button').first().waitFor({timeout:100000})
        await page.locator('.mundo #load').waitFor({state:'detached',timeout:90000})
        const ms = await page.evaluate(()=>Math.round(performance.now()))
        const versao = (await bff(page,'/api/arquipelago/cliente/manifesto.json')).dados?.versao
        const gl = await page.locator('#view').evaluate((t: HTMLCanvasElement)=>!t.getContext('webgl2')?.isContextLost() && t.width>0)
        registrar('abertura',{fase,ms,gl,versao:/^[0-9]{14}$/.test(versao)?versao:'outra',excecoes})
        if(!/^[0-9]{14}$/.test(versao)||versao<'20261231192618')throw Error('cliente antigo')
        etapa='mapa'
        const mapa = page.locator('#left [data-id=map]')
        if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
        await page.waitForTimeout(1500)
        const atlas=page.locator('#atlas canvas')
        for(const cmd of ['botao','teclado','direto']){
          if(await atlas.count())break
          if(cmd==='botao'){
            await mapa.evaluate(el=>{
              const w=window as any
              w.contagem=[]
              for(const ev of ['pointerdown','pointerup','click'])el.addEventListener(ev,()=>w.contagem.push(ev),{once:true})
            })
            await mapa.click({timeout:20000})
            await atlas.waitFor({state:'attached',timeout:5000}).catch(()=>{})
            registrar('mouse',{fase,eventos:await page.evaluate(()=>(window as any).contagem)})
          }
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
        {
          etapa='castelo'
          const opcao=page.locator('#atlas [data-id="place:9"]')
          await opcao.click({timeout:30000})
          await page.waitForTimeout(2000)
          const ler=()=>page.evaluate(()=>{
            const c=(window as any).cameraQA
            if(!c)throw Error('camera')
            return Math.atan2(c.matrixWorld.elements[8],c.matrixWorld.elements[10])
          })
          const antes=await ler()
          await page.waitForTimeout(2200)
          const parado=await ler()
          etapa='soltura'
          await page.keyboard.down('q')
          await page.waitForTimeout(560)
          await page.locator('#view').evaluate(el=>{
            el.addEventListener('keyup',e=>e.stopPropagation(),{once:true})
            el.dispatchEvent(new KeyboardEvent('keyup',{key:'q',code:'KeyQ',bubbles:true,composed:true}))
          })
          await page.waitForTimeout(800)
          const depois=await ler()
          await page.waitForTimeout(2600)
          const fim=await ler()
          await page.keyboard.up('q')
          const repouso=Math.abs(antes-parado),giro=Math.abs(depois-parado),residuo=Math.abs(fim-depois)
          registrar('castelo',{fase,versao,repouso,giro,residuo,excecoes})
          if(!(repouso<.001 && giro>.015 && residuo<.001))throw Error('rotação')
          etapa='volta'
          await mapa.click({timeout:30000})
          await page.locator('#atlas [data-id="place:0"]').click({timeout:30000})
          await page.waitForTimeout(1700)
        }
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
