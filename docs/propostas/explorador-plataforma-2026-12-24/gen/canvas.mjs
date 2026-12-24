import fs from 'node:fs'
import {P,RAIZ} from './lib.mjs'
for(const f of fs.readdirSync(new URL('.',import.meta.url)).filter(f=>/^p\d/.test(f)).sort((a,b)=>parseInt(a.slice(1))-parseInt(b.slice(1))))await import('./'+f)
const H=JSON.parse(fs.readFileSync(RAIZ+'alturas.json','utf8')),by=Object.fromEntries(P.map(p=>[p.arq,p]))
const G=t=>t.trim().split(/\s+/)
const PG=[['inicio','1. Início',[['O Início de todo dia','Main InicioPrimeira'],['Quando o dia muda','InicioPronto InicioAoVivo MenuPerfil']]],
['aprender','2. Aprender e trilha',[['Aprender e a trilha','Aprender Trilha TrilhaLista'],['Dentro da trilha','Curso Etapa Bau'],['Desafio e pedidos','Desafio ParaFazer']]],
['aula','3. Aula',[['A aula de hoje, com poucos ajustes','AulaVideo AulaFim AulaTrancada']]],
['retomar','4. Abrir a aula de onde parou',[['Esperando: as faixas com cena','RetomarFaisca RetomarExplorador RetomarConstrutor RetomarInventor'],['Esperando: as faixas mais velhas e o celular','RetomarArquiteto RetomarVisionario RetomarRealizador RetomarCel'],['Se demorar','RetomarDemora RetomarDemoraMeio RetomarDemoraAdulto'],['Se não vier','RetomarFalha RetomarFalhaMeio RetomarFalhaAdulto']]],
['esperas','5. Telas de carregamento',[['Abrindo a atividade: as faixas com cena','AbreFaisca AbreExplorador AbreConstrutor AbreInventor'],['Abrindo a atividade: as faixas mais velhas e o celular','AbreArquiteto AbreVisionario AbreRealizador EsperaCel'],['Abrindo um mapa e um jogo','AbreMapa AbreJogo AbreJogoAdulto'],['Abrindo uma ferramenta','AbreEstudio AbrePinta AbreMolda AbrePensa AbreFerAdulto'],['Dentro da aula','EsperaBloco EsperaConfere'],['Uma lista chegando','EsperaCriacoes EsperaRecados'],['Livro, personagem, quarto e oficina','EsperaLivro EsperaPersonagem EsperaQuarto EsperaOficina'],['Se demorar ou não abrir','EsperaDemora EsperaFalha']]],
['atividades','6. Bibliotecas',[['Os mapas','Expedicao Vila Comandos Estacao Parque'],['Jogar em Computação','ComandosJogada EstacaoJogada'],['Jogar em Matemática','Ficha Jogada'],['O simulado','SimuladoComp SimuladoAbre SimuladoQuestao SimuladoFim']]],['criar','7. Criar',[['Criar','Criar CriarPrimeira CriarFechada']]],
['estudio','8. Estúdio: galeria',[['Meus jogos','Estudio EstudioVazio EstudioMuitos'],['Começar um jogo','EstudioOnde EstudioModelos EstudioTipos'],['Cuidar de um jogo','EstudioOpcoes EstudioNome'],['Tirar, esperar e falhar','EstudioTirei EstudioAbrindo EstudioFalha']]],
['pinta','9. Pinta: galeria',[['Meus desenhos','Pinta PintaVazio'],['Começar um desenho','PintaJeito PintaModelos'],['Cuidar de um desenho','PintaOpcoes PintaNome'],['Tirar, esperar e falhar','PintaTirei PintaUsado PintaAbrindo PintaFalha']]],
['molda','10. Molda: galeria',[['Meus modelos','Molda MoldaVazio MoldaModelos'],['Cuidar de um modelo','MoldaOpcoes MoldaNome'],['Tirar, esperar e falhar','MoldaTirei MoldaAbrindo MoldaFalha MoldaSem3D']]],
['pensa','11. Pensa: galeria',[['Minhas ideias','Pensa PensaVazio'],['Começar e levar para o jogo','PensaProntas PensaPronta'],['Cuidar, esperar e falhar','PensaOpcoes PensaNome PensaTirei'],['Abrir e falhar','PensaAbrindo PensaFalha']]],
['mural','12. Mural',[['Jogar e ver','Mural MuralJogo MuralVazio'],['Mostrar um jogo','MostrarEscolher MostrarCombinar MostrarPedido'],['Pedidos e Clube','PedidosTodos Clube']]],
['espaco','13. Meu espaço',[['Meu espaço','Espaco Acervo Conquistas'],['Personagem e quarto','Personagem Quarto MudarNome'],['Do meu jeito','DoMeuJeito DiasSeguidos Certificados']]],
['gente','14. Liga, Recados e ajuda',[['Liga e perfil','Liga LigaDesligada PerfilPublico'],['Recados','Recados RecadoAberto RecadosVazio'],['Ajuda e oficinas','Ajuda AjudaPasso Oficinas']]],
['momentos','15. Entrar, festas e esperas',[['Entrar','Entrar Pin'],['Festas','FestaCurso FestaTrilha FestaFaixa'],['Conquista nova','Conquista'],['Tempo de uso','TempoAviso TempoAcabou'],['Esperar e falhar','Carregando Demora SemInternet'],['Avisos','Erro NaoExiste Desatualizada']]],
['telas','16. Tablet e celular',[['Tablet em pé','TabInicio TabAprender TabCriar TabEstudio TabMural'],['Celular','CelInicio CelTrilha CelCriar CelFerramenta CelEspaco']]],
['mapa','Para a equipe',[['','Mapa']]]]
const boards={},notes={},order=[],usados=new Set()
for(const [pg,,rows] of PG){let y=0;rows.forEach(([t,l],ri)=>{const as=G(l);let x=0,maxB=0;const W=as.reduce((s,a)=>s+by[a].w+80,-80)
 if(t)notes['t-'+pg+'-'+ri]={x:0,y:y-250,text:t,kind:'title1',maxW:Math.max(W,1440),page:pg}
 for(const a of as){const p=by[a];if(!p||p.pag!==pg||usados.has(a))throw Error('prancha '+a);usados.add(a);const h=H[a];boards[a+'.dc.html']={x,y,w:p.w,h,title:p.titulo,page:pg};order.push(a+'.dc.html');let b=y+h
  if(p.nota){const w=p.w<500?390:p.w<900?620:760,fs=p.w<500?20:24,cpl=(w-48)/(fs*.52);const lin=p.nota.split('\n').reduce((s,q)=>s+Math.max(1,Math.ceil(q.length/cpl)),0),nh=lin*fs*1.45+60;if(nh>w*4/3)console.log('nota alta',a,nh);notes['n-'+a]={x,y:y+h+40,w,text:p.nota,size:fs,fill:'orange',page:pg};b+=40+nh}
  maxB=Math.max(maxB,b);x+=p.w+80}
 y=Math.ceil(maxB)+120+300})}
const falta=P.filter(p=>!usados.has(p.arq)).map(p=>p.arq);if(falta.length)throw Error('fora: '+falta)
fs.writeFileSync(RAIZ+'project/canvas.json',JSON.stringify({v:3,createdOnFiles:{v:1,at:new Date().toISOString()},title:'Explorador (7–8 anos): plataforma e galerias, proposta',launch:{view:'canvas',page:'inicio'},pages:PG.map(([id,name])=>({id,name})),boards,order,notes,designSystems:[]}))
console.log(usados.size,'pranchas',Object.keys(notes).length,'notas')
