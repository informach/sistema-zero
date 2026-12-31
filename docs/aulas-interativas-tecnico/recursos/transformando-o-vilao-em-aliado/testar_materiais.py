"""Leitura, apostila, guia e pesquisa no navegador. Aceita chrome, webkit ou firefox. Sem rede, contas ou mídia."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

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
            # Uma faixa por vídeo, a apostila só na parte 1 da aula 1 e nenhuma citação de estudo ou guia.
            assert page.locator('h3.parte').count()==29 and page.locator('a[href="apostila.pdf"]').count()==1
            texto=page.locator('main').inner_text()
            assert not page.locator('a[href*="pesquisa.html"],a[href*="guia.html"],a[href*="apostila.html"]').count()
            assert not any(x in texto for x in ['UNESCO','aluno','Seymour Papert','plataforma Kids','guia de bolso'])
        if file=='guia.html':
            assert page.locator('section:visible').count()==21
            for x in range(7):
                for y in range(3):
                    page.locator('#f0').select_option(str(x))
                    page.locator('#f1').select_option(str(y))
                    assert page.locator('section:visible').count()==1
        if file=='apostila.html':
            fields=page.locator('textarea')
            assert fields.count()==30
            # Os três jeitos aparecem na mesma estrada do vídeo, e o aplicativo de exemplo, nas telas de verdade.
            assert page.locator('#c3-junto .quadro .circuito').count()==4 and page.locator('#c3-pista .quadro .circuito').count()==4
            assert page.locator('#c3-exemplo .tela img').count()==4 and page.locator('#c3-exemplo .marca-do-app').count()==1
            for i in range(30):fields.nth(i).fill(f'Olha a curva! {i}\nAção')
            with page.expect_download() as data:page.locator('#salvar').click()
            arq=qa/'anotacoes.txt'
            data.value.save_as(arq)
            page.goto('about:blank')
            page.goto((folder/file).as_uri())
            fields.first.fill('Manter')
            page.locator('#arquivo').set_input_files(arq)
            page.locator('#aviso',has_text='29 respostas').wait_for()
            assert fields.first.input_value()=='Manter'
            assert fields.last.input_value()=='Olha a curva! 29\nAção'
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
            # O plano passou de três pra cinco perguntas: cada resposta antiga continua na pergunta dela.
            assert [page.locator(f'#plano_{k}').input_value() for k in range(5)]==['Ficha antiga 15.0','','','Ficha antiga 15.2','Ficha antiga 15.1']
        assert not errors,(file,errors)
    browser.close()
    print(engine,'Materiais, filtros e páginas de leitura OK')
