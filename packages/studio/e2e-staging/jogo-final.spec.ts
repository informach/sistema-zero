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

test('Encontrar um curso de teste sem modificar o catálogo', async({browser})=>{
 const p=await browser.newPage()
 await login(p,admin,contas.admin)
 const list=await cursos(p)
 const pub=[]
 for(let i=0;i<10;i++){
 const r=await p.request.get(admin+'/api/members/courses?audience=adult&status=published&limit=50&offset='+i*50)
 if(!r.ok())break
 const rows=(await r.json()).items
 pub.push(...rows.map(r=>r.slug))
 if(rows.length<50)break
 }
 console.log("Slugs públicos em staging",pub.length,pub.join(' '))
 for(const item of list.filter(x=>!x.status||/published|ativo|publicado/i.test(x.status)).slice(0,10)){
 const response=await p.request.get(admin+'/api/members/courses/'+item.id)
 if(response.status()!==200)continue
 const course=await response.json()
 console.log('Condições',item.slug,course.modules?.flatMap(x=>x.lessons).map(x=>[x.isPublished,!!x.videoId]),course.courseTools?.enabled?.length)
 }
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
 for(const nome of ['Lista','Busca','Barco','Salto','Dupla','Relogio','Antigo']){
 const projeto=JSON.parse(readFileSync(join(process.env.RUNNER_TEMP,nome+'.json'),'utf8'))
 console.log('Importar',nome)
 await p.goto(familia+'/estudio',{waitUntil:'domcontentloaded'})
 await p.locator('input[name="project-import-file"]').setInputFiles({name:nome+'.szproject.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(projeto))})
 let frame,rodou=false
 for(let i=0;i<60&&!frame;i++){
 if(i%10===5){
 const open=p.getByRole('button',{name:/^Abrir/}).filter({hasText:projeto.name}).or(p.getByRole('dialog').getByRole('button',{name:/^Abrir/})).first()
 if(await open.isVisible())await open.click()
 console.log('Etapa',nome,new URL(p.url()).pathname.split('/')[1],await p.locator('.monaco-editor,.blocklySvg').count(),p.frames().length,await p.getByText('Este projeto usa ferramentas',{exact:false}).count())
 }
 for(const f of p.frames()){
 if(await f.locator('.szt').first().isVisible().catch(()=>false)){frame=f;break}
 const rodar=f.getByRole('button',{name:'Rodar',exact:true}).first()
 if(!rodou&&await rodar.isVisible().catch(()=>false)){await rodar.click({force:true});rodou=true}
 }
 if(!frame)await p.waitForTimeout(750)
 }
 expect(!!frame,'Prévia de '+nome+' no Estúdio').toBe(true)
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
 }
 }finally{await pessoa.contexto.close()}
})