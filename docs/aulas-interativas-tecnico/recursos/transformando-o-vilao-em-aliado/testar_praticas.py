"""Ensaios locais. Aceita chrome, webkit ou firefox. Sem rede, contas ou mídia."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import re
from html import escape

here=Path(__file__).resolve().parent
root=here.parents[3]
folder=root/'docs/aulas-interativas/pais'/here.name
engine=sys.argv[1] if len(sys.argv)>1 else 'chrome'
assert engine in ('chrome','webkit','firefox')
qa=root/'tmp/vilao-qa'/engine
qa.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True) if engine=='chrome' else getattr(pw,engine).launch(headless=True)
    page=browser.new_page(viewport={'width':320,'height':750},has_touch=True)
    page.set_default_timeout(6000)
    page.set_default_navigation_timeout(30000)
    errors=[]
    page.on('pageerror',lambda x:errors.append(str(x)))
    page.goto((folder/'index.html').as_uri())
    assert not errors,errors
    def check():
        assert frame.locator('main').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
        assert page.evaluate('document.body.scrollWidth <= innerWidth')
        assert not errors,errors
    def estabilizar():
        # Somente toque após fontes e a ponte de altura terem concluído a montagem do quadro.
        frame.locator('main').evaluate("""async el=>{
          const w=el.ownerDocument.defaultView
          await el.ownerDocument.fonts.ready
          for(let i=0;i<90;i++){
            await new Promise(r=>w.requestAnimationFrame(r))
            if(Math.abs(w.innerHeight-Math.min(1600,el.offsetHeight+11))<8)break
          }
        }""")
    component=(root/'packages/member-shell/src/components/learning-html.tsx').read_text(encoding='utf8')
    policy=re.search(r'const POLICY\s*=\s*"([^"]+)"',component)[1]
    core=(root/'packages/core/src/learning/index.ts').read_text(encoding='utf8')
    protocol=re.search(r"const LEARNING_PROTOCOL = '([^']+)'",core)[1]
    bridge=re.search(r'const bridge = `([^`]+)`',component)[1].replace('${config}',json.dumps(dict(protocol=protocol,instance="curso")))
    wrapper=re.search(r'return `(<!doctype html>[^`]+)`',component)[1].replace('${POLICY}',policy).replace('${bridge}',bridge)
    records=[]
    actions=[[],['tema1','passo1','uso0','ver0'],['pedido1','troca0','resposta1'],['resposta1'],['resposta1','depois1'],['frear1','resposta1'],['resposta1','depois0'],['resposta1','depois1'],['tema0','fazer0','aba1','seta2','ver0'],['carta0','p10','p22','fase1','palpite0','fase2'],['s01','passo1','s11','passo2','s22','passo3','s31','passo4','s42','passo5','rever1']]
    preview=False
    def act(a):
        for part in a:
            if preview:estabilizar()
            frame.locator(f'[data-k="{part[:-1]}"][data-i="{part[-1]}"]').click()
    for n in range(1,11):
        manifest=json.loads((folder/f'{here.name}-aula-{n}.manifesto.json').read_text(encoding='utf8'))
        html=next(b['content']['activity']['html'] for b in manifest['blocks'] if b['key']==f'pratica-a{n}')
        doc=wrapper.replace('${html}',html)
        page.goto('about:blank')
        page.set_content('<script>window.rec=[];addEventListener("message",e=>rec.push(e.data))</script><iframe style="width:290px;height:710px" sandbox="allow-scripts" srcdoc="'+escape(doc)+'"></iframe>')
        page.wait_for_function("rec.some(e=>e.event==='ready')")
        frame=page.locator('iframe').content_frame
        assert not page.evaluate("rec.some(e=>e.event==='participated')")
        frame.locator('main').evaluate('''async el=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))}''')
        print('Validação do player',n,flush=True)
        for count,part in enumerate(actions[n],1):
            act([part])
            assert not errors,(n,part,errors)
            if n==1 and count<len(actions[n]):
                assert not page.evaluate("rec.some(e=>e.event==='participated')")
                assert not frame.locator('[data-k="variar"]').count()
            page.wait_for_function("count=>rec.filter(e=>e.event==='state').length===count",arg=count)
        msg=page.evaluate("rec.filter(e=>e.event==='participated').at(-1)")
        assert msg['state']==page.evaluate("rec.filter(e=>e.event==='state').at(-1).state")
        records.append(msg)
        if n==1:
            assert 'Dinossauros' in frame.locator('#resultado').inner_text()
            assert msg['state']['ed']==7
            assert not frame.locator('[data-k=via]').count()
        if n==3:
            act(['aba2','montar1','pecaA0','rodada1','pecaB2','apoioPista0'])
            page.wait_for_function("rec.filter(e=>e.event==='participated').at(-1)?.state?.apoioPista===0")
            assert 'Você ajudou a terminar' in frame.locator('#area').inner_text()
        if n==8:
            act(['convidar0'])
            assert frame.locator('#visitante').is_visible()
            assert 'A entrada é' not in frame.locator('#area').inner_text()
            assert not frame.locator('[data-k="seta"]').count()
            act(['entrar2'])
            assert 'Fiquei em dúvida' in frame.locator('#area').inner_text()
            page.wait_for_function("rec.filter(e=>e.event==='participated').at(-1)?.state?.ver===1")
            assert not page.evaluate('JSON.stringify(rec).includes("entrar")')
        if n==10:
            frame.locator('#texto').fill('Convite privado <teste>')
            act(['variar1','adaptar0','variar0','rever2'])
            assert frame.locator('#minhafala').inner_text()=='Convite privado <teste>'
            assert not page.evaluate('JSON.stringify(rec).includes("privado")')
        if n==1:
            assert frame.locator('.voz:visible').count()==4
            assert msg['state']['mapa']==dict(passo=2,tema=1,usos=1)
            act(['voltar0','passo1','ver0'])
        else:
            act(['variar1','adaptar1'])
            page.wait_for_function("rec.filter(e=>e.event==='participated').at(-1)?.state?.adaptar===1")
        msg=page.evaluate("rec.filter(e=>e.event==='participated').at(-1)")
        assert msg['state']['usos' if n==1 else 'variar']==1 and 'privado' not in json.dumps(msg)
        before=frame.locator('#area').inner_html()
        frame.locator('#area').evaluate("""e=>window.dispatchEvent(new CustomEvent('learning:restore',{detail:{ed:2,cena:7,fase:2,aba:-2,resposta:100,passo:4,s0:'<svg>',palpite:9}}))""")
        assert not errors,errors
        if n!=1: frame.locator('#reset').click()
        page.evaluate("msg=>document.querySelector('iframe').contentWindow.postMessage({...msg,event:'restore'},'*')",msg)
        frame.locator('#area').evaluate("""(el,html)=>new Promise((resolve,reject)=>{
          if(el.innerHTML===html)return resolve()
          const timer=setTimeout(()=>reject(new Error('Falha na retomada')),3000)
          const observer=new MutationObserver(()=>{if(el.innerHTML===html){observer.disconnect();clearTimeout(timer);resolve()}})
          observer.observe(el,{childList:true})
        })""",before)
        assert frame.locator('#area').inner_html()==before,n
    (qa/'participacao.json').write_text(json.dumps(records),encoding='utf8')
    # Exercitar o canal real do player. O contexto recebido não é uma resposta nem vale participação.
    banco=next(b['content']['activity']['html'] for b in manifest['blocks'] if b['key']=='banco-de-ideias')
    assert '<main data-mapa-interesses="7">' in banco
    doc=wrapper.replace('${html}',banco)
    page.goto('about:blank')
    page.set_content('<script>window.rec=[];addEventListener("message",e=>rec.push(e.data))</script><iframe style="width:290px;height:710px" sandbox="allow-scripts" srcdoc="'+escape(doc)+'"></iframe>')
    page.wait_for_function("rec.some(e=>e.event==='ready')")
    frame=page.locator('iframe').content_frame
    confirmado=records[0]['state']['mapa']
    contexto=dict(topics=[confirmado['tema']],uses=confirmado['usos'])
    def retomar_banco(state):
        page.evaluate("msg=>document.querySelector('iframe').contentWindow.postMessage(msg,'*')",
                      dict(event='restore',instance='curso',protocol=protocol,state=state,familyInterests=contexto))
    retomar_banco({})
    frame.locator('[data-k=tirar][data-i="1"]').wait_for()
    assert 'assistir a vídeos' in frame.locator('#area').inner_text()
    assert not page.evaluate("rec.some(e=>e.event==='state'||e.event==='participated')")
    retomar_banco(dict(ed=5,tema=3,passo=0))
    frame.locator('[data-k=tirar][data-i="3"]').wait_for()
    assert frame.locator('[data-k=tirar]').count()==1
    act(['passo1'])
    page.wait_for_function("rec.some(e=>e.event==='state')")
    assert not page.evaluate("rec.some(e=>e.state?.familyInterests||e.state?.mapa)")
    print('Registro e retomada dos dez blocos e banco de ideias OK')
    preview=True
    page.goto((folder/'index.html').as_uri())
    for w in (320,390,768,1280):
        page.set_viewport_size(dict(width=w,height=850))
        for n in range(1,11):
            page.evaluate('n=>location.hash=n',n)
            frame=page.locator('#a'+str(n)).content_frame
            frame.locator('main').wait_for()
            estabilizar()
            if n!=1: frame.locator('#reset').click()
            else: frame.locator('#area').evaluate("e=>window.dispatchEvent(new CustomEvent('learning:restore',{detail:{}}))")
            check()
            assert frame.locator('button:visible').evaluate_all('bs=>bs.every(b=>b.offsetHeight>=44)'),(w,n)
            if w==390 and n==1:
                frame.locator('[data-k="tema"][data-i="1"]').press('Enter')
                frame.locator('[data-k="tirar"][data-i="1"]').tap()
            if w==390 and n!=1:
                frame.locator('#area button').nth(1).focus()
                page.keyboard.press('Enter')
                assert frame.locator('main').evaluate('el=>el.contains(document.activeElement)')
                estabilizar()
                frame.locator('#reset').tap()
                frame.locator('#atualizacao',has_text='Prática reiniciada.').wait_for(state='attached')
            if w==320 and n!=1:
                if n in range(2,8):
                    for i in range(frame.locator('[data-k="aba"]').count()):
                        act([f'aba{i}'])
                        for j in range(frame.locator('[data-k="resposta"]').count()):
                            act([f'resposta{j}'])
                            for k in range(frame.locator('[data-k="depois"]').count()):
                                act([f'depois{k}'])
                            check()
                if n==8:
                    for i in range(4):
                        for j in range(4):
                            act([f'tema{i}',f'fazer{j}'])
                            check()
                estabilizar()
                frame.locator('#reset').tap()
                frame.locator('#atualizacao',has_text='Prática reiniciada.').wait_for(state='attached')
            act(actions[n])
            estabilizar()
            check()
            assert frame.locator('#area').evaluate("el=>!el.innerText.includes('undefined')")
            if n==1:
                assert 'Do que seu filho gosta' in frame.locator('#tituloMapa').inner_text()
                act(['voltar0','tema1','tema7'])
                frame.locator('#assunto').fill('Trens <b>privado</b>')
                act(['passo1','uso4','uso1','ver0'])
                assert frame.locator('.selados > span').inner_text()=='Trens <b>privado</b>'
                assert frame.locator('.selados > span b').count()==0
                assert frame.locator('.voz:visible').count()==4
                act(['voltar0','tema8','passo1','uso8','ver0'])
                assert 'Ainda dá pra descobrir' in frame.locator('#resultado').inner_text()
                assert frame.locator('.selados > span').count()==0
                check()
                if w==320:
                    frame.locator('main').evaluate("e=>e.ownerDocument.documentElement.style.fontSize='200%'")
                    estabilizar()
                    check()
                    frame.locator('main').evaluate("e=>e.ownerDocument.documentElement.style.fontSize=''")
                continue
            if n==2:
                assert 'Memória de trabalho' in frame.locator('#area').inner_text()
                for i,palavra in [(1,'Controle inibitório'),(2,'Flexibilidade cognitiva'),(3,'Planejamento')]:
                    act([f'irCena{i}','resposta1'])
                    assert palavra in frame.locator('#area').inner_text()
                act(['aba0','pedido1','troca1','resposta3'])
                assert 'Era a garrafa' in frame.locator('#area').inner_text()
                check()
            if n==3:
                assert 'Vocês dividiram' in frame.locator('#area').inner_text()
                act(['irCena1','resposta1','emCasa1','pistaCasa1'])
                assert 'Não sei, pai' in frame.locator('#area').inner_text()
                act(['outraPista1'])
                assert 'pista diferente' in frame.locator('#area').inner_text()
                check()
                act(['irCena2','montar1'])
                assert frame.locator('.pecas small').count()==1
                assert frame.locator('.pecas small').evaluate('(el)=>el.offsetHeight<30')
                for x in [1,2]:
                    act([f'pecaA{x}'])
                    assert 'ponta solta' in frame.locator('#area').inner_text()
                    assert not frame.locator('[data-k="rodada"]').count()
                    check()
                act(['pecaA0','rodada1'])
                assert not frame.locator('.pecas small').count()
                assert 'embaixo' in frame.locator('.circuito').get_attribute('aria-label')
                act(['dicaJogo1'])
                assert 'seta amarela' in frame.locator('#area').inner_text()
                for x in [0,1]:
                    act([f'pecaB{x}'])
                    assert 'ponta solta' in frame.locator('#area').inner_text()
                    check()
                act(['pecaB2','apoioPista0','apoioPista1'])
                assert 'A escolha da peça ficou com ele' in frame.locator('#area').inner_text()
                check()
                act(['variar1','variar0'])
                assert 'A escolha da peça ficou com ele' in frame.locator('#area').inner_text()
                act(['rodada0'])
                assert not frame.locator('.pecas button[aria-pressed="true"]').count()
                act(['montar0'])
                assert frame.locator('[data-k=aba][aria-pressed=true]').inner_text().strip()=='Jogo orientado'
                act(['aba0','resposta1'])
            if n==4:
                act(['aba3','resposta0','depois0'])
                assert 'O combinado' in frame.locator('#area').inner_text()
                act(['resposta1','depois0'])
                assert 'Você reconheceu' in frame.locator('#area').inner_text()
                check()
                act(['aba0','resposta1','depois1'])
            if n==5:
                for x,desc in [(0,'logo no começo'),(2,'mais longe'),(1,'completar a curva')]:
                    act([f'frear{x}'])
                    assert desc in frame.locator('.tabuleiro svg').get_attribute('aria-label')
                    check()
                act(['frear2'])
            if n==8:
                act(['convidar0','cancelar0','convidar0'])
                assert frame.locator('#visitante').is_visible()
                assert not frame.locator('[data-k="ver"]').count()
                check()
                act(['entrar1'])
                assert 'A pessoa achou a entrada' in frame.locator('#area').inner_text()
                act(['seta1','convidar0','entrar0'])
                assert 'Eu entraria pelo laranja' in frame.locator('#area').inner_text()
                act(['seta2','ver0'])
                assert 'Uma leitura possível' in frame.locator('#area').inner_text()
            if n==6:
                assert 'esperar a vez' in frame.locator('#area').inner_text().lower()
                act(['aba1','resposta0'])
                assert 'não tá vendo' in frame.locator('#area').inner_text()
            if n==7:
                assert 'mesma linha' in frame.locator('#area').inner_text()
                act(['aba1','resposta1'])
                assert 'repetir o erro' in frame.locator('#area').inner_text()
            if n==10:
                act(['rever5'])
                assert 'Um gesto já basta' in frame.locator('#area').inner_text()
                act(['rever4'])
                assert 'no lugar da tela' in frame.locator('#area').inner_text()
                act(['rever1'])
            if n==9:
                assert frame.locator('.lugar',has_text='Saiu na pista 1').count()==2
                assert frame.locator('.lugar',has_text='Saiu na pista 2').count()==1
                act(['fase0','previsao2','fase1'])
                assert not frame.locator('[data-k="previsao"]').count()
                assert 'Sua previsão' not in frame.locator('#area').inner_text()
                act(['palpite1','fase2'])
                assert 'Deu diferente' in frame.locator('#area').inner_text()
                for k,expected in [(1,'Nenhuma carta'),(4,'Duas cartas'),(2,'Uma carta')]:
                    act(['fase0',f'p2{k}','fase1','palpite0','fase2'])
                    assert expected in frame.locator('#area').inner_text()
            if engine=='chrome' and w in (320,1280):
                page.set_viewport_size(dict(width=w,height=2020))
                frame.locator('main').screenshot(path=qa/f'a{n}-{w}.jpg')
                page.set_viewport_size(dict(width=w,height=850))
            act(['variar1'])
            assert frame.locator('#novocaso').is_visible()
            for i in (0,1):
                act([f'adaptar{i}'])
                check()
                assert 'undefined' not in frame.locator('.transferir').inner_text()
                assert frame.locator('.transferir .nota').count()==1
            if engine=='chrome' and w==320:
                page.set_viewport_size(dict(width=w,height=1800))
                frame.locator('main').screenshot(path=qa/f'caso{n}.jpg')
                page.set_viewport_size(dict(width=w,height=850))
            act(['variar0'])
            check()
            if n==10 and w==390:
                for i in (0,2,3,4,5,1):
                    act(['passo0',f's0{i}','passo1','passo2','passo3','passo4','passo5','variar1'])
                    assert frame.locator('.transferir .nota').count()==0
                    assert ['O dia ficou mais curto','Ela só quer assistir','Sem plateia hoje','A ligação caiu','A resposta ficou pra depois','O projeto ficou pra amanhã'][i] in frame.locator('.transferir').inner_text()
                    act(['adaptar0','adaptar1','variar0'])
                    check()
            estabilizar()
            frame.locator('#bolso summary').click()
            frame.locator('#bolso select').last.select_option('2')
            assert frame.locator('#exemplo').inner_text().strip()
            check()
            frame.locator('#bolso summary').click()
            if w==320:
                frame.locator('main').evaluate("el=>el.ownerDocument.documentElement.style.fontSize='200%'")
                check()
                frame.locator('main').evaluate("el=>el.ownerDocument.documentElement.style.fontSize=''")
    print('Dez práticas em 320, 390, 768 e 1280 px, teclado, toque, texto ampliado e guia por idade OK')
    for file in ['leitura.html','guia.html','apostila.html','producao-flat2d/ensaio.html','producao-flat2d/percurso.html','pesquisa.html']:
        page.goto((folder/file).as_uri())
        for w in [320,390,768,1280]:
            page.set_viewport_size(dict(width=w,height=800))
            page.evaluate('document.fonts.ready')
            assert page.evaluate('document.body.scrollWidth <= innerWidth+1'),(file,w,page.evaluate('document.body.scrollWidth'))
            assert page.evaluate('Array.from(document.images).every(img=>img.naturalWidth>0)'),file
        if file=='pesquisa.html':
            assert page.locator('h3[id^="fonte"]').count()==10
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
            # Duas listas: o que testar antes de gravar e o que muda com cada resposta.
            assert page.locator('main ol').count()==2 and page.locator('main ol li').count()==12
        if file=='leitura.html':
            assert page.locator('a[href^="pesquisa.html#fonte"]').count()==9
            texto=page.locator('main').inner_text()
            assert texto.count('plataforma Kids')==1 and 'Seymour Papert' in texto and 'UNESCO' not in texto and 'aluno' not in texto
        if file=='guia.html':
            assert page.locator('section:visible').count()==21
            for x in range(7):
                for y in range(3):
                    page.locator('#f0').select_option(str(x))
                    page.locator('#f1').select_option(str(y))
                    assert page.locator('section:visible').count()==1
        if file=='apostila.html':
            fields=page.locator('textarea')
            assert fields.count()==28
            # Os três jeitos aparecem na mesma estrada do vídeo, e o aplicativo de exemplo, nas telas de verdade.
            assert page.locator('#c3-junto .quadro .circuito').count()==4 and page.locator('#c3-pista .quadro .circuito').count()==4
            assert page.locator('#c3-exemplo .tela img').count()==4 and page.locator('#c3-exemplo .marca-do-app').count()==1
            for i in range(28):fields.nth(i).fill(f'Olha a curva! {i}\nAção')
            with page.expect_download() as data:page.locator('#salvar').click()
            arq=qa/'anotacoes.txt'
            data.value.save_as(arq)
            page.goto('about:blank')
            page.goto((folder/file).as_uri())
            fields.first.fill('Manter')
            page.locator('#arquivo').set_input_files(arq)
            page.locator('#aviso',has_text='27 respostas').wait_for()
            assert fields.first.input_value()=='Manter'
            assert fields.last.input_value()=='Olha a curva! 27\nAção'
            # Os registros v2 mantêm a correspondência mesmo com duas fichas no meio do caderno.
            antigo=['Caderno Família v2']
            for i in [3,4,5,6,7,8,10,11,13,14,15,16]:
                for j in range(1 if i==13 else 3 if i==15 else 2):
                    antigo.extend([f'campo{i}_{j} Exemplo',json.dumps(f'Ficha antiga {i}.{j}')])
            # Uma nova navegação evita que o Firefox restaure campos do formulário no reload.
            page.goto('about:blank')
            page.goto((folder/file).as_uri())
            assert all(not f.input_value() for f in fields.all())
            page.locator('#arquivo').set_input_files(dict(name='anterior.txt',mimeType='text/plain',buffer='\n'.join(antigo).encode()))
            page.locator('#aviso',has_text='24 respostas').wait_for()
            assert not page.locator('#a6_0').input_value() and not page.locator('#a7_0').input_value()
            assert page.locator('#a8_0').input_value()=='Ficha antiga 10.0'
            assert page.locator('#revisao_1').input_value()=='Ficha antiga 16.1'
        assert not errors,(file,errors)
    browser.close()
    print('Materiais, filtros e páginas de leitura OK')
