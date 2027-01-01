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


const target='transformando-o-vilao-em-aliado'
async function adicionar(p,nome,idade,pronome){
 await p.getByText(/Pra quem é o jogo\?|1\. |Os jogos que vocês|Você jogou o jogo/).first().waitFor()
 const selector=p.getByRole('button',{name:/,\s*\d+ anos?$/}).first()
 if(!await p.getByRole('textbox',{name:/Primeiro nome/}).isVisible()){
 await selector.click()
 const filho=p.getByRole('dialog').getByRole('button',{name:new RegExp(nome+', '+idade+' anos')})
 if(await filho.count()){await filho.first().click();return}
 await click(p,'Acrescentar outro filho')
 }
 await p.getByRole('textbox',{name:/Primeiro nome/}).fill(nome)
 await click(p,pronome==='ele'?'Menino':'Menina')
 const idadeAtual=parseInt(await p.locator('form output').first().innerText(),10)
 for(let i=0;i<Math.abs(idadeAtual-idade);i++)await click(p,idadeAtual<idade?'Aumentar idade':'Diminuir idade')
 await click(p.locator('form').filter({hasText:'Primeiro nome'}),'Continuar')
 await p.getByRole('button',{name:new RegExp(nome+', '+idade+' anos')}).first().waitFor()
}
async function escolher(p,skill){
 await p.locator('.gj-skill').first().waitFor()
 const assunto=p.getByRole('button',{name:/^Aviões/}).first()
 if(!await assunto.isVisible()){
 await click(p,/Outro assunto/)
 await p.getByRole('searchbox',{name:'Buscar assunto'}).fill('Aviões')
 await click(p.getByRole('dialog'),/^Aviões/)
 }else await assunto.click()
 await click(p,skill)
 if(skill.source.includes('Memória')) await click(p,/^Lembra de algumas/)
 else await p.locator('.gj-answer').last().click()
 await p.locator('.gj-ready iframe').contentFrame().locator('.home').waitFor()
 await click(p.locator('.gj-ready'),/Passar pr|Jogar com/)
 const g=p.locator('dialog[open] iframe').contentFrame()
 await g.locator('.home').waitFor()
 return g
}
async function concluirLista(g){
 for(let i=0;i<12;i++){
 const concluir=g.getByText('Devolver',{exact:true})
 const timer=g.getByText(/^Some em /)
 await concluir.or(timer).first().waitFor()
 if(await concluir.isVisible()){await concluir.click();return}
 const itens=await g.locator('.bag .item-label').allTextContents()
 expect(itens.length).toBeGreaterThan(0)
 if(await g.getByText(/de trás pra frente/).isVisible())itens.reverse()
 await timer.click()
 for(const it of itens)await click(g,it)
 await click(g,'Pronto')
 await click(g,/^(Continuar|Terminar)$/)
 }
 throw Error('A lista não terminou')
}
async function historia(g){
 for(let i=0;i<12;i++){
 const devolver=g.getByText('Devolver',{exact:true})
 const contar=g.getByText('Já contei',{exact:true})
 await devolver.or(contar).first().waitFor()
 if(await devolver.isVisible()){await devolver.click();return}
 await contar.click()
 const seguir=g.getByText('Continuar',{exact:true})
 await devolver.or(seguir).first().waitFor()
 if(await seguir.isVisible())await seguir.click()
 }
 throw Error('História não terminou')
}
async function jogoDeDois(g){
 for(let i=0;i<12;i++){
 const devolver=g.getByText('Devolver',{exact:true})
 const pista=g.getByText('Dei a pista',{exact:true})
 const recebi=g.getByText('Já tá comigo',{exact:true})
 await devolver.or(pista).or(recebi).first().waitFor()
 if(await devolver.isVisible()){await devolver.click();return}
 if(await recebi.isVisible())await recebi.click()
 await pista.waitFor()
 const certo=await g.locator('.panel img.art').first().getAttribute('alt')
 await pista.click()
 await recebi.click()
 await click(g,certo)
 await expect(g.locator('button.tile').first()).toBeHidden()
 }
 throw Error('Dupla não terminou')
}
async function trajeto(p,nome,idade,pronome,width,funcao,offline){
 await p.setViewportSize({width,height:width===390?844:870})
 const url=p.url()
 const key=nome+'-'+width
 await adicionar(p,nome,idade,pronome)
 const tipo=funcao===concluirLista?/^Memória/:funcao===historia?/^Lidar com o que sente/:/^Explicar como pensou/
 const g=await escolher(p,tipo)
 await shot(p.locator('dialog[open] iframe'),key)
 if(offline)await p.context().setOffline(true)
 try{await funcao(g)}finally{if(offline)await p.context().setOffline(false)}
 await p.waitForTimeout(650)
 const retry=p.locator('.gj-alert button').first()
 if(await retry.isVisible())await retry.click()
 await p.locator('.gj-after .gj-answer').first().click()
 await p.locator('.gj-facts').waitFor()
 await click(p,/^(Jogar assim|Outra história|Outra situação)$/)
 await funcao(g)
 await p.locator('.gj-after').first().waitFor();if(await p.locator('.gj-after .gj-answer').first().isVisible())await p.locator('.gj-after .gj-answer').first().click()
 await click(p,'Passar pra '+pronome+' mudar')
 await g.locator('button.tile').first().click()
 await g.locator('button.tile').last().click()
 await click(g,'Pronto!')
 await click(g,'Já tá comigo')
 await funcao(g)
 await p.getByText(new RegExp('Você jogou o jogo que .*'+nome+' fez')).first().waitFor()
 expect(await p.locator('.gj-after .gj-answer').count()).toBe(0)
 await shot(p.locator('.gj-after'),key+'-depois')
 await p.waitForTimeout(1200)
 await p.goto(familia+'/cursos/'+target)
 await p.getByRole('link',{name:'Abrir Criar um jogo'}).first().click()
 await p.locator('.gj-saved').first().waitFor()
 expect(await p.locator('.gj-saved').count()).toBeGreaterThanOrEqual(2)
 console.log('Família - conferido',key,idade,funcao.name,offline)
}

test('Jogar apenas na conta de teste com acesso já concedido',async({browser})=>{
 const p=await browser.newPage()
 await login(p,familia,contas.admin)
 await p.goto(familia+'/cursos/'+target)
 await p.getByRole('link',{name:'Abrir Criar um jogo'}).first().click()
 await p.waitForURL('**/ferramentas/*')
 const failed=[]
 for(const [nome,idade,gen,width,func,off] of [['Theo',8,'ele',1440,concluirLista,false],['Lara',4,'ela',390,jogoDeDois,false],['Bia',15,'ela',390,historia,true]]){
 try{await trajeto(p,nome,idade,gen,width,func,off)}
 catch(e){console.log('Erro de teste',nome,String(e).slice(0,380));failed.push(nome);await p.context().setOffline(false);await p.reload()}
 }
 await p.close()
 expect(failed).toEqual([])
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
 for(const nome of ['Lista','Busca','Barco','Salto','Dupla','Relogio','Antigo']){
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
 if(n>4&&!rodou&&await btn.isVisible().catch(()=>false)){await btn.click({force:true});rodou=true}
 }
 await p.waitForTimeout(650)
 }
 if(!await frame.locator('.szt').first().isVisible()){await shot(p,'editor-'+nome);throw Error('Palco sem jogo')}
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