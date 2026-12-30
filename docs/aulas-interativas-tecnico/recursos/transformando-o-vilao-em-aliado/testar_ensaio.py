from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import sys
root=Path(__file__).resolve().parents[4]
here=root/'tmp/vilao-qa/ensaio'
here.mkdir(parents=True,exist_ok=True)
url=(root/'docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/producao-flat2d/ensaio.html').as_uri()
# As páginas da apostila que cada aula abre, na ordem da fala. `guia` é o guia de bolso.
numero_da_pagina={x['id']:i for i,x in enumerate(json.loads(Path(__file__).with_name('caderno-conteudo.json').read_text('utf8')),2)}
chamadas=[[],[],['c3-junto-casa','c3-pista-casa','c3-escolher','a3'],['a4','guia','propaganda'],['a5','seguranca'],['a6'],['a7'],['a8','escola','truque'],['a9'],['conversa','plano','revisao']]
with sync_playwright() as p:
 for engine in sys.argv[1:] or ['chrome','firefox','webkit']:
  b=p.chromium.launch(channel="chrome") if engine=="chrome" else getattr(p,engine).launch()
  tab=b.new_page()
  tab.set_default_timeout(6500)
  errors=[]
  tab.on("pageerror",lambda error:errors.append(str(error)))
  tab.goto(url+'#1')
  tab.evaluate('document.fonts.ready')
  tab.evaluate('''async ()=>{for(const [k,v] of Object.entries(art)){const a=new Image();a.src=v;await a.decode()}}''')
  for numero in range(1,11):
   tab.goto(url+'#'+str(numero))
   tab.wait_for_function("num=>n===num-1",arg=numero)
   for k in range(3):tab.locator('#go').click()
   assert tab.evaluate('at')==3
   guardado=tab.url
   frase=tab.locator('#words').inner_text()
   tab.reload()
   assert tab.locator('#words').inner_text()==frase and tab.evaluate('at')==3,(guardado,frase)
  print(engine,'retomada da fala nas dez aulas OK')
  for width in (320,390,768,1280):
   tab.set_viewport_size(dict(width=width,height=840))
   total=0
   for number in range(1,11):
    tab.evaluate('v=>location.hash=v',number)
    tab.wait_for_function("num=>n===num-1",arg=number)
    bad,paginas,count=tab.evaluate("""()=>{
     let wrong=[],ps=[]
     for(at=0;at<steps.length;at++){
       draw()
       const f=steps[at].f, stage=document.getElementById('stage'),tag=document.querySelector('.badge')
       if(!f||tag||!document.getElementById('words').innerText.trim())throw Error('Quadro sem fala ou com faixa '+at)
       if(document.body.scrollWidth>innerWidth+1||stage.scrollHeight>stage.clientHeight+2||stage.scrollWidth>stage.clientWidth+2||(tag&&tag.scrollWidth>stage.clientWidth))wrong.push([at,stage.scrollWidth,stage.scrollHeight,stage.clientHeight])
       if(Array.isArray(f.painel)&&f.painel.length===1&&stage.querySelector('img')?.clientHeight<stage.clientHeight*.88)throw Error('Detalhe pequeno '+at)
       if(stage.innerHTML.includes('undefined')||!stage.querySelector('img'))throw Error('Arte ausente '+at)
       if(f?.ficha||f?.texto.includes('guia de bolso')){
         if(!document.querySelector('#abrir').href.endsWith(f.ficha?'#'+f.ficha.id:'guia.html')||document.querySelector('#ficha').hidden)throw Error('Ficha ausente')
         ps.push(f.ficha?.pagina||0)
       }
     }
     at=0;draw();return [wrong,ps,steps.length]
    }""")
    assert not bad,(engine,width,number,bad[:6])
    assert paginas==[numero_da_pagina.get(x,0) for x in chamadas[number-1]],paginas
    assert not errors,errors
    total+=count
    if engine=='chrome' and width==390 and number in (1,4,7):
     if number!=1:tab.evaluate('()=>{at=steps.findIndex(s=>s.f?.pausa);draw()}')
     tab.screenshot(path=here/f'a{number}.jpg',full_page=True)
   print(engine,width,total,'quadros e',sum(map(len,chamadas)),'chamadas')
  # A primeira prática abre a aula 2. A segunda devolve a família à parte 2 da mesma aula.
  tab.goto(url+'#2-1-3')
  tab.locator('#mapa a').wait_for()
  assert 'volta à aula um' in tab.locator('#words').inner_text()
  tab.locator('#mapa a').click()
  tab.wait_for_url('**/index.html#1')
  tab.locator('#proxima').click()
  tab.wait_for_url('**/ensaio.html#2')
  for numero in (1,2):
   tab.goto(url+'#'+str(numero))
   tab.wait_for_function('num=>n===num-1',arg=numero)
   tab.evaluate('()=>{at=n===0?steps.length-1:steps.findIndex(s=>s.f.praticar);draw()}')
   assert tab.locator('#practice').is_hidden() and tab.locator('#mapa').is_hidden()
   assert tab.locator('#go').inner_text()==('Abrir o mapa' if numero==1 else 'Fazer a atividade')
   if numero==1:
    assert 'abre o mapa' in tab.locator('#words').inner_text()
   else:
    assert tab.locator('#words').inner_text().endswith('Faça a atividade “O que entrou em ação?”')
   tab.locator('#go').click()
   tab.wait_for_url('**/index.html#'+str(numero))
   tab.frame_locator('#a'+str(numero)).locator('main').wait_for()
   tab.locator('#proxima').click()
   tab.wait_for_url('**/ensaio.html#'+('2' if numero==1 else '2-8'))
   assert ('ferramenta poderosa' if numero==1 else 'Lembra da Debinha') in tab.locator('#words').inner_text()
  tab.locator('#back').click()
  assert tab.locator('#go').inner_text()=='Fazer a atividade'
  tab.evaluate('()=>{at=steps.length-1;draw()}')
  assert 'pense no seu filho e registre' in tab.locator('#words').inner_text()
  assert 'Guardar na ficha' not in tab.locator('#words').inner_text()
  assert tab.locator('#go').inner_text()=='Registrar minha resposta'
  tab.locator('#go').click()
  tab.wait_for_url('**/index.html#plano-2')
  ficha=tab.frame_locator('#plano')
  ficha.locator('[data-acao=simbolo-4]').click()
  for opcao in ['opcao-2','tema-6','opcao-1']:
   ficha.locator('[data-acao='+opcao+']').click()
   ficha.locator('[data-acao=avancar]').click()
  assert 'Símbolo Farol' in ficha.locator('header').inner_text()
  ficha.get_by_role('button',name='Se perde na ordem das coisas').click()
  ficha.get_by_role('button',name='Salvar resposta').click()
  ficha.get_by_role('heading',name='Planejamento',exact=True).wait_for()
  tab.locator('#proxima').click()
  tab.wait_for_url('**/ensaio.html#3')
  assert 'as crianças e os adolescentes' in tab.locator('#words').inner_text()
  for numero in range(3,10):
   tab.goto(url+'#'+str(numero))
   tab.wait_for_function('num=>n===num-1',arg=numero)
   tab.evaluate('()=>{at=steps.length-1;draw()}')
   assert tab.locator('#go').inner_text()=='Fazer a atividade'
   tab.locator('#go').click()
   tab.wait_for_url('**/index.html#'+str(numero))
   tab.frame_locator('#a'+str(numero)).locator('main').wait_for()
   assert tab.locator('#proxima').get_attribute('href')=='#plano-'+str(numero)
  assert not errors, errors
  print(engine,'mapa, aula 2, prática, parte 2 e aula 3 OK')
  b.close()
