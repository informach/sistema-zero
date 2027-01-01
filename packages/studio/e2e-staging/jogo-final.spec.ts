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

test("Catálogo de responsáveis em staging",async({browser})=>{
const a=await browser.newPage()
await login(a,admin,contas.admin)
const res=await a.request.get(admin+'/api/members/courses?audience=kids&learner=parents&limit=50&offset=0')
expect(res.status()).toBe(200)
const rows=(await res.json()).items
for(const item of rows){
 const course=await (await a.request.get(admin+'/api/members/courses/'+item.id)).json()
 if(item.slug==='transformando-o-vilao-em-aliado'){const lessons=course.modules.flatMap(m=>m.lessons); console.log('Destino',course.origin,course.destination,course.learner,course.audience,lessons.filter(l=>l.isPublished).length, 'aula de liberação',lessons.findIndex(l=>l.id===course.courseTools.release.jogo)+1)}
}
for(const tipo of ['familia','admin']){
const p=await browser.newPage()
await login(p,familia,contas[tipo])
await p.goto(familia+'/cursos/transformando-o-vilao-em-aliado')
await p.waitForTimeout(4000)
console.log('Acesso ao catálogo de responsáveis',tipo,await p.locator('a[href*="/aulas/"]').count(),'liberado',await p.getByRole('link',{name:'Abrir Criar um jogo'}).count(),'fechado',await p.locator('.sz-tool-condition').count())
await p.close()
}
await a.close()
})
test('Acesso já liberado da conta de teste',async({browser})=>{
 const p=await browser.newPage()
 await login(p,familia,contas.admin)
 await p.goto(familia+'/cursos/transformando-o-vilao-em-aliado')
 await p.getByRole('link',{name:'Abrir Criar um jogo'}).first().click()
 await p.waitForTimeout(4500)
 console.log('Ferramenta',await p.locator('.gj-onboard').count(),await p.locator('.gj-skill').count(),await p.locator('.gj-saved').count(),await p.locator('.child-pill').count())
 await p.close()
})
test('Os seis projetos novos e o arquivo da versão anterior no Estúdio pela Família',async({browser})=>{
 const pessoa=await novaPessoa(browser,'familia')
 const p=pessoa.page
 await login(p,familia,contas.admin)
 try{
 await p.goto(familia+'/estudio',{waitUntil:'domcontentloaded'})
 await p.locator('input[name="project-import-file"]').waitFor({state:'attached',timeout:65000})
 console.log('Projetos antigos de treino identificáveis na primeira tela:',await p.getByText(/Grupos iguais|Dá dez|Jogo de Treino/i).count())
 const falhas=[]
 for(const nome of ['Relogio']){
 try{
 const projeto=JSON.parse(readFileSync(join(process.env.RUNNER_TEMP,nome+'.json'),'utf8'))
 console.log('Importar',nome)
 await p.goto(familia+'/estudio',{waitUntil:'domcontentloaded'})
 await p.locator('input[name="project-import-file"]').setInputFiles({name:nome+'.szproject.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(projeto))})
 let rodou=false
 const editor=p.locator('.monaco-editor:visible, .blocklySvg:visible').first()
 for(let i=0;i<35;i++){
 await p.waitForTimeout(1000)
 const open=p.getByRole('button',{name:'Abrir o jogo',exact:true}).or(p.getByRole('button',{name:'Abrir: '+projeto.name,exact:true})).first()
 if(await open.isVisible()){await open.click();continue}
 if(await editor.isVisible())break
 if(i===12)console.log('Editor',nome,await p.locator('iframe').evaluateAll(list=>list.map(x=>x.title).slice(0,6)),await p.locator('button:visible').evaluateAll(bs=>bs.map(b=>b.textContent?.trim()).filter(t=>t&&/^(Abrir|Rodar|Voltar|Entendi|Jogar|Continuar)/.test(t)).slice(0,3)))
 }
 await p.waitForTimeout(2600)
 const frame=p.frameLocator('iframe[title="Pré-visualização"]').last()
 for(let n=0;n<25;n++){
 if(await frame.locator('.szt').first().isVisible().catch(()=>false))break
 if(n===4)console.log('Palco',nome,await p.locator('iframe').evaluateAll(list=>list.map(x=>x.title).slice(0,6)),await p.locator('.monaco-editor,.blocklySvg').count())
 for(const f of [frame,p]){
 const btn=f.getByRole('button',{name:/^Rodar( de novo)?$/}).first()
 if(!rodou&&await btn.isVisible().catch(()=>false)){await btn.click({force:true});rodou=true}
 }
 await p.waitForTimeout(650)
 }
 await shot(p,'editor')
 console.log("Posições",await p.locator('iframe').evaluateAll(list=>list.map(z=>[z.title,z.clientWidth,z.clientHeight])))
 for(const ff of p.frames().slice(1)) console.log('Conteúdo',await ff.locator('body').innerText({timeout:2000}).then(t=>t.slice(0,135)).catch(()=>'-'))
 const scene=frame.locator('.szt').first()
 const button=name=>frame.getByRole('button',{name,exact:true}).first()
 if(nome==='Antigo'){
 await shot(scene,nome)
 for(let i=1;i<=10;i++){
 await frame.getByText('Rodada '+i+' de 10',{exact:true}).first().waitFor()
 const rotulo=await frame.getByRole('img',{name:/grupos com/}).first().getAttribute('aria-label')
 const partes=rotulo.match(/(\d+) grupos com (\d+) em cada/)
 await button(String(Number(partes[1])*Number(partes[2]))).click()
 }
 await frame.getByText('Você jogou as 10 rodadas',{exact:true}).waitFor()
 await shot(scene,'fim')
 }else{
 await frame.locator(nome==='Relogio'?'.jt-digitar':'.jt-practice').first().waitFor()
 await shot(scene,nome)
 if(nome==='Lista'){for(const v of ['Sol','Lua','Mar'])await button(v).click()}
 if(nome==='Busca'){for(let i=0;i<4;i++)await button('Lua').click()}
 if(nome==='Barco'){await expect(button('Agora!')).toBeEnabled();await frame.locator('.jt-practice [role=status]').filter({hasText:'Barco'}).first().waitFor();await button('Agora!').click()}
 if(nome==='Salto'){
 await button('Tentar').click()
 await expect(frame.locator('.jt-run i')).toHaveCount(1)
 for(let i=0;i<3;i++)await frame.getByRole('slider').press('ArrowRight')
 await button('Tentar').click()
 }
 if(nome==='Dupla'){
 await button('Já dei a pista').click()
 await button('Já tá comigo').click()
 await button('Bola').click()
 }
 if(nome==='Relogio'){
 await expect(frame.locator('.szp-clock .szp-hand')).toHaveCount(2)
 await button('8').click()
 await button('Conferir').click()
 }
 await frame.getByText('Você jogou 1 rodada',{exact:true}).waitFor()
 }
 console.log('Conferido no Estúdio:',nome)
 }catch(e){console.log('Falha ao jogar',nome,String(e).slice(0,350));falhas.push(nome)}
 }
 expect(falhas).toEqual([])
 }finally{await pessoa.contexto.close()}
})