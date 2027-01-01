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

test("Verificar a liberação sem alterar o curso de responsáveis",async({browser})=>{
 const p=await browser.newPage()
 const home=familia+'/cursos/transformando-o-vilao-em-aliado'
 await login(p,familia,contas.familia)
 for(let step=1;step<=5;step++){
 await p.goto(home)
 await p.locator('.sz-tool-condition').first().waitFor()
 const go=p.locator('.sz-tool-condition a').first()
 console.log('Estado',step,await p.locator('.sz-tool-condition').first().innerText())
 expect(await go.getAttribute('href')).toMatch(/^\/cursos\/transformando-o-vilao-em-aliado\/aulas\//)
 await go.click()
 await p.waitForURL('**/aulas/*')
 await p.waitForTimeout(3000)
 const complete=p.getByRole('button',{name:'Concluir aula',exact:true}).first()
 if(!await complete.isEnabled({timeout:8000}).catch(()=>false)){
 console.log('Pré-requisito da aula',step,await p.locator('button').evaluateAll(ls=>ls.map(z=>z.textContent.trim()).filter(t=>t&&/^(Concluir|Começar|Finalizar|Abrir|Atividade|Responder|Ver|Continuar)/.test(t)).slice(-9)),await p.locator('iframe').count(),await complete.getAttribute('title',{timeout:1000}).catch(()=>'-'));throw Error('Conclusão depende de atividade ou acesso')}
 await complete.click()
 const modal=p.getByRole('dialog',{name:'Aula concluída'})
 await modal.waitFor()
 if(await modal.getByRole('link',{name:/Abrir agora/}).count()){
 await modal.getByRole('link',{name:/Abrir agora/}).first().click()
 await p.locator('.gj-onboard,.gj-skill').first().waitFor()
 await p.goto(home)
 await p.getByRole('link',{name:'Abrir Criar um jogo'}).waitFor()
 console.log('Presente recebido e ferramenta aberta após a aula')
 return
 }
 }
 throw Error("Sem presente")
})