from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[4]
here=root/'tmp/vilao-qa/ensaio'
here.mkdir(parents=True,exist_ok=True)
url=(root/'docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/producao-flat2d/ensaio.html').as_uri()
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
  for numero in range(1,9):
   tab.goto(url+'#'+str(numero))
   tab.wait_for_function("num=>n===num-1",arg=numero)
   for k in range(3):tab.locator('#go').click()
   assert tab.evaluate('at')==3
   guardado=tab.url
   frase=tab.locator('#words').inner_text()
   tab.reload()
   assert tab.locator('#words').inner_text()==frase and tab.evaluate('at')==3,(guardado,frase)
  print(engine,'retomada da fala nas oito aulas OK')
  for width in (320,390,768,1280):
   tab.set_viewport_size(dict(width=width,height=840))
   total=0
   for number in range(1,9):
    tab.evaluate('v=>location.hash=v',number)
    tab.wait_for_function("num=>n===num-1",arg=number)
    bad,paginas,count=tab.evaluate("""()=>{
     let wrong=[],ps=[]
     for(at=0;at<steps.length;at++){
       draw()
       const f=steps[at].f, stage=document.getElementById('stage'),tag=document.querySelector('.badge')
       if(document.body.scrollWidth>innerWidth+1||stage.scrollHeight>stage.clientHeight+2||stage.scrollWidth>stage.clientWidth+2||(tag&&tag.scrollWidth>stage.clientWidth))wrong.push([at,stage.scrollWidth,stage.scrollHeight,stage.clientHeight])
       if(stage.innerHTML.includes('undefined')||!stage.querySelector('img'))throw Error('Arte ausente '+at)
       if(f?.ficha||f?.texto.includes('guia de bolso')){
         if(!document.querySelector('#abrir').href.endsWith(f.ficha?'#'+f.ficha.id:'guia.html')||document.querySelector('#ficha').hidden)throw Error('Ficha ausente')
         ps.push(f.ficha?.pagina||0)
       }
     }
     at=0;draw();return [wrong,ps,steps.length]
    }""")
    assert not bad,(engine,width,number,bad[:6])
    assert paginas==[[2,3],[4],[5],[6,0,7],[8,9],[10,12,11],[13],[14,15,16]][number-1],paginas
    assert not errors,errors
    total+=count
    if engine=='chrome' and width==390 and number in (1,4,7):
     if number!=1:tab.evaluate('()=>{at=steps.findIndex(s=>s.f?.pausa);draw()}')
     tab.screenshot(path=here/f'a{number}.jpg',full_page=True)
   print(engine,width,total,'quadros e 16 chamadas')
  b.close()
