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
    await page.emulateMedia({ reducedMotion:'reduce' })
    let etapa = 'login'
    await page.addInitScript(()=>{
      const medidas=(window as any).enviosR10=[]
      const prot=WebGL2RenderingContext.prototype as any
      const enviar=prot.texSubImage2D
      prot.texSubImage2D=function(...args:any[]){
        const fonte=args.at(-1)
        if(this.canvas.id!=='view'||!(fonte instanceof HTMLCanvasElement)||fonte.width!==3072||fonte.height!==3072)return enviar.apply(this,args)
        const carga=Boolean(this.canvas.getRootNode().querySelector('#load'))
        const ini=performance.now()
        const r=enviar.apply(this,args)
        medidas.push({carga,tempo:Math.round(performance.now()-ini)})
        return r
      }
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
        if(!/^[0-9]{14}$/.test(versao)||versao<='20261231192618')throw Error('cliente antigo')
        const antes=await page.evaluate(()=>(window as any).enviosR10 as {tempo:number,carga:boolean}[])
        registrar('preparo',{fase,versao,envios:antes,tardios:antes.filter(v=>!v.carga).length})
        if(antes.length!==2||antes.some(v=>!v.carga))throw Error('envio')
        if(await page.locator('.mundo.solving').count()){
          etapa='retomar'
          const usar=async(id:string)=>{
            registrar('retomada',{id})
            await page.locator('#dial [data-id="'+id+'"]:visible').first().click({timeout:30000})
            await page.waitForTimeout(850)
          }
          if(await page.locator('#dial [data-id="symbol:0"]:visible').count())await usar('symbol:0')
          await usar('turn:0l')
          await usar('turn:1r')
          await usar('test')
          await page.locator('#dial [data-id=quest]').waitFor({state:'visible',timeout:65000})
          await usar('quest')
          await usar('quest')
          for(let i=0;i<2;i++){
            if(await page.locator('#dial [data-id=exitride]:visible').count())await usar('exitride')
          }
          await page.waitForTimeout(2500)
        }
        etapa='mapa'
        const mapa = page.locator('#left [data-id=map]')
        if(await page.locator('dialog[open]').count())await page.keyboard.press('Escape')
        await page.waitForTimeout(1500)
        const atlas=page.locator('dialog[open] #atlas canvas')
        for(const cmd of ['botao','teclado','direto']){
          if(await atlas.count())break
          if(cmd==='botao'){
            await mapa.evaluate(el=>{
              const w=window as any
              w.contagem=[]
              for(const ev of ['pointerdown','pointerup','click'])el.addEventListener(ev,()=>w.contagem.push(ev),{once:true})
            })
            await mapa.click({timeout:7000}).catch(()=>{})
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
        const primeiro=page.locator('#atlas [data-id="place:0"]').first()
        for (const tab of [1,0]) {
          etapa='aba'+tab
          const botao = page.locator('[data-id="mapTab:'+tab+'"]').first()
          await botao.click({timeout:25000})
          await page.locator('#atlas canvas').waitFor({state:'attached',timeout:15000})
          if(tab===1){
            if(!(await primeiro.isEnabled())&&fase==='fria'){
              etapa='missao'
              await page.keyboard.press('Escape')
              await atlas.waitFor({state:'detached',timeout:10000})
              const op=(id:string)=>page.locator('#dial [data-id="'+id+'"]:visible').first()
              const usar=async(id:string)=>{
                registrar('acao',{id})
                await op(id).click({timeout:20000})
                await page.waitForTimeout(600)
              }
              let farol=false
              for(let i=0;i<14;i++){
                if(await op('exitride').count()){
                  await usar('exitride')
                  farol=true
                }else if(farol)break
                else if(await op('symbol:0').count())await usar('symbol:0')
                else if(await op('turn:0l').count()){
                  await usar('turn:0l')
                  await usar('turn:1r')
                  await usar('test')
                  await op('quest').waitFor({state:'visible',timeout:60000})
                }else if(await op('quest').count()){
                  const txt=await op('quest').innerText()
                  if(/Atravessar/i.test(txt))break
                  await usar('quest')
                  if(/Acender/i.test(txt))farol=true
                }else if(await page.locator('[data-id=mission]:visible').count())
                  await page.locator('[data-id=mission]:visible').first().click({timeout:15000})
                else await page.waitForTimeout(850)
              }
              await page.waitForTimeout(1500)
              await mapa.evaluate((b:HTMLButtonElement)=>b.click())
              await atlas.waitFor({state:'attached',timeout:15000})
              await page.locator('[data-id="mapTab:0"]').first().click({timeout:20000})
              await primeiro.click({timeout:20000})
              await atlas.waitFor({state:'detached',timeout:12000})
              await page.waitForTimeout(2500)
              await mapa.evaluate((b:HTMLButtonElement)=>b.click())
              await atlas.waitFor({state:'attached',timeout:15000})
              await botao.click({timeout:15000})
            }
            const liberado=await primeiro.isEnabled()
            registrar('bosque',{fase,liberado})
            if(!liberado)throw Error('ponte')
            if(liberado){
              await primeiro.evaluate(el=>el.addEventListener('click',()=>{
                const w=window as any
                const ini=performance.now()
                w.intervaloR10=new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(Math.round(performance.now()-ini)))))
              },{capture:true,once:true}))
              await primeiro.click({timeout:30000})
              await page.waitForFunction(()=> (window as any).cameraQA?.matrixWorld?.elements[14] < -323,null,{timeout:25000})
              registrar('viagem',{fase,ms:await page.evaluate(()=>(window as any).intervaloR10)})
              await mapa.evaluate((b:HTMLButtonElement)=>b.click())
              await atlas.waitFor({state:'attached',timeout:20000})
            }
          }
        }
        {
          etapa='castelo'
          const opcao=page.locator('#atlas [data-id="place:9"]')
          await opcao.click({timeout:30000})
          await atlas.waitFor({state:'detached',timeout:12000})
          await page.waitForTimeout(2000)
          registrar('pronto',{fase,paineis:await page.locator('dialog[open]').count()})
          await page.locator('#view').evaluate((el:HTMLCanvasElement)=>el.focus())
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
        const envios=await page.evaluate(()=>(window as any).enviosR10 as {tempo:number,carga:boolean}[])
        const tardios=envios.filter(v=>!v.carga).length
        registrar('R10',{fase,versao,envios,tardios})
        if (envios.length!==2||tardios)throw Error('R10')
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
