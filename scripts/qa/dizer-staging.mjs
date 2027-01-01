import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const origin='https://community-staging-66f2.up.railway.app'
const course='/cursos/transformando-o-vilao-em-aliado'
const tool=course+'/ferramentas/o-que-eu-digo-agora'
const safety=course+'/aconteceu-algo-estranho'
const accounts=JSON.parse(readFileSync(process.env.RUNNER_TEMP+'/contas.json'))
const browser=await chromium.launch()
const context=await browser.newContext({baseURL:origin,viewport:{width:360,height:640},isMobile:true,hasTouch:true})
const page=await context.newPage()
page.setDefaultTimeout(12000)
const cdp=await context.newCDPSession(page)
const click=name=>page.getByRole('button',{name}).first().click()
const see=selector=>page.locator(selector).first().waitFor()
const ms=async()=>Math.round(await page.evaluate(()=>performance.now()))
const nav=async path=>{
const res=await page.goto(path,{waitUntil:'commit'})
console.log('HTTP',res.status(),new URL(page.url()).pathname)
}
async function setup(){
await see('.dz-form,.dz-uses')
if(await page.locator('.dz-form').isVisible()){
await page.locator('.dz-form input').first().fill('Lara')
await click('Menina')
await click('Continuar')
}
await see('.dz-uses')
}
try{
const {email,password}=accounts.admin
const login=await context.request.post(origin+'/api/auth/login',{data:{email,password},headers:{Origin:origin},maxRedirects:0})
assert.equal(login.status(),200,'login de teste')
await cdp.send('Network.enable')
await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1500000,uploadThroughput:375000,connectionType:'cellular4g'})
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
for(let i=0;i<3;i++){
await nav(course)
await see('.sz-tool-cards article')
console.log('Curso com ferramentas em ms',await ms())
}
if(!await page.locator('a[href$="/o-que-eu-digo-agora"]').count()){
console.log('Medição anterior à ativação')
}else{
await nav(tool)
await see('.dz-form,.dz-uses')
console.log('Primeiro controle em ms',await ms())
await setup()
await click('Jogando')
await see('.dz-options')
await click('Perdeu e ficou brava')
await see('blockquote')
await page.goBack()
await see('.dz-options')
await page.goBack()
await see('.dz-uses')
await page.goBack()
await see('.sz-tool-cards')
console.log('Voltou da frase até o curso')
await nav(tool)
await setup()
await click('Conversando')
await click('Quer mandar uma foto')
await see('blockquote')
const quote=await page.locator('blockquote').innerText()
assert.equal(page.url(),origin+tool)
for(const byDevice of [true,false]){
await click(/Abrir “Aconteceu/)
await see('.dz-shield')
assert.equal(page.url(),origin+safety)
if(byDevice)await page.goBack()
else await click('Voltar')
await see('blockquote')
assert.equal(await page.locator('blockquote').innerText(),quote)
}
console.log('Segurança voltou à mesma frase')
await click(/Abrir “Aconteceu/)
await see('.dz-shield')
await page.reload()
await see('.dz-shield')
console.log('Segurança também abre diretamente')
for(const step of [0,1,2]){
await nav(tool)
await setup()
if(step>0)await click('Conversando')
if(step>1)await click('Quer mandar uma foto')
await see(['.dz-uses','.dz-options','blockquote'][step])
await page.reload()
await setup()
assert.equal(await page.locator('blockquote').count(),0)
console.log('Recarregou sem escolha',step)
}
}
}finally{
await context.request.post(origin+'/api/auth/logout',{headers:{Origin:origin}}).catch(()=>{})
await browser.close()
}
