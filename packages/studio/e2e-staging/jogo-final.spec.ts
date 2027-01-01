import { test,expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lerContas,RAIZ,entrarNaBorda,novaPessoa,codigoDeAcesso,entrarNoKids } from './staging'
import { trazerEAbrir,abrirEstudio } from './estudio'
const contas=lerContas()
const admin='https://admin-staging-f8fe.up.railway.app'
const familia='https://community-staging-66f2.up.railway.app'
if (!contas.kids.includes('-staging.')||!contas.gateway.includes('staging')||![contas.admin,contas.familia].every(c=>c.email.endsWith('@teste.invalid'))) throw new Error('Somente contas de teste em staging')
const click=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).first().click()
const shot=(p,name)=>p.screenshot({path:join(RAIZ,'treino-847-'+name+'.png')})
const login=async(p,root,who)=>{
 await p.goto(root+'/login',{waitUntil:'domcontentloaded'})
 const response=await p.request.post(root+(root===admin?'/api/admin/login':'/api/auth/login'),{headers:{origin:root,referer:root+'/login'},data:{email:who.email,password:who.password},maxRedirects:0})
 expect(response.status(),root===admin?'Entrada no Admin':'Entrada na Família').toBe(200)
}
async function cursos(p){
 const out=[]
 for(let n=0;n<10;n++){
 const response=await p.request.get(admin+'/api/members/courses?audience=adult&limit=50&offset='+n*50)
 expect(response.status()).toBe(200)
 const data=await response.json()
 out.push(...data.items)
 if(data.items.length<50)break
 }
 const candidatos=out.filter(x=>/(^|[- ])(teste|test|qa|testes|homologacao|smoke|aceite|ensaio)([- ]|$)/i.test(x.slug+' '+x.title))
 console.log('Cursos de adultos',out.length,'cursos de teste',candidatos.map(x=>[x.slug,x.status]))
 return candidatos
}

test("Catálogos em staging",async({browser})=>{
 test.setTimeout(270000)
 const p=await browser.newPage()
 const home=familia+'/cursos/transformando-o-vilao-em-aliado'
 await login(p,familia,contas.familia)
 const samples=[]
 for(let i=0;i<21;i++){
 const t=Date.now()
 await p.goto(home,{waitUntil:'domcontentloaded'})
 await p.locator('.sz-tool-condition').first().waitFor()
 if(i>0)samples.push(Date.now()-t)
 }
 samples.sort((a,b)=>a-b)
 console.log('Abertura de curso p50 p95',samples[9],samples[18], 'bytes', await p.evaluate(()=>performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)))
 for(const width of [320,390,768,1013,1440]){
 await p.setViewportSize({width,height:850})
 await p.evaluate(()=>document.fonts.ready)
 await shot(p,'familia-'+width)
 console.log("Largura",width,await p.evaluate(()=>document.documentElement.scrollWidth))
 }
 await p.locator('.sz-tool-condition a').first().click()
 await p.waitForURL('**/aulas/*')
 await p.waitForTimeout(5000)
 await shot(p,'aula')
 console.log('Controles da aula',await p.locator('main button,main a').evaluateAll(ls=>ls.map(z=>z.textContent.trim().slice(0,40)).filter(Boolean).slice(-15)))
 const ad=await browser.newPage()
 await login(ad,admin,contas.admin)
 await ad.goto(admin+'/admin/membros/cursos')
 await ad.locator('input[placeholder*="Buscar"]').first().fill('vilão')
 await ad.waitForTimeout(3000)
 for(const width of [320,390,768,1013,1440]){
 await ad.setViewportSize({width,height:850})
 await ad.evaluate(()=>document.fonts.ready)
 await shot(ad,'admin-'+width)
 console.log("Admin largura",width,await ad.evaluate(()=>document.documentElement.scrollWidth))
 }
})