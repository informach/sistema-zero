"""Exercita o curso local sem substituir o estado por um perfil de demonstração."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

root = Path(__file__).resolve().parents[4]
out = root / 'tmp/vilao-familias'
out.mkdir(parents=True,exist_ok=True)
url = (root / 'docs/aulas-interativas/pais/transformando-o-vilao-em-aliado/index.html').as_uri()
with sync_playwright() as pw:
 for engine in sys.argv[1:] or ['chrome','firefox','webkit']:
    b=pw.chromium.launch(channel='chrome') if engine=='chrome' else getattr(pw,engine).launch()
    page=b.new_page(viewport=dict(width=390,height=844),accept_downloads=True)
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url+'#1')
    mapa=page.frame_locator('#a1')
    mapa.locator('body').evaluate('el=>el.ownerDocument.fonts.ready')
    page.wait_for_timeout(350)
    for k,i in [('tema',6),('tema',1),('passo',1),('uso',0),('uso',1),('ver',0)]:
        item=mapa.locator(f'[data-k="{k}"][data-i="{i}"]')
        item.scroll_into_view_if_needed()
        page.wait_for_timeout(120)
        item.click()
        if k=='tema': mapa.locator(f'[data-k="tirar"][data-i="{i}"]').wait_for()
    page.wait_for_function('mapaConfirmado?.uses===3')
    f=page.frame_locator('#plano')
    def ir(n):
        page.goto(url+('#plano-'+str(n) if n<10 else '#plano'))
        f.locator(f'main[data-etapa="{n}"] h2').wait_for()
        f.locator('footer').get_by_text('As escolhas ficam neste navegador.',exact=False).wait_for()
    def clicar(k):
        f.locator(f'[data-acao="{k}"]').click()
    def responder(*indices):
        for j in indices:clicar('opcao-'+str(j))
        clicar('avancar')
    def largura():
        assert f.locator('body').evaluate('b=>b.scrollWidth<=b.ownerDocument.documentElement.clientWidth+1')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    ir(1)
    assert 'Aviões' in f.locator('main').inner_text(),(page.evaluate('[mapaConfirmado,planoSalvo]'),f.locator('main').inner_text()[:400],errors)
    assert f.locator('header').inner_text().find('Estrela')==-1
    assert f.locator('[data-acao^="simbolo-"]').count()==8
    for width in (320,390,768,1280):
        page.set_viewport_size(dict(width=width,height=860))
        largura()
        if engine=='chrome' and width in (320,1280):
            page.locator('#plano').screenshot(path=out/f'simbolos-{width}.png')
    clicar('simbolo-3')
    clicar('trocar')
    clicar('simbolo-0')
    assert page.evaluate('!planoSalvo')
    responder(2)
    clicar('revisar')
    assert f.locator('.lista button').count()==1
    clicar('cancelar')
    for n,respostas in [(2,[(1,4)]),(3,[(1,),(0,)]),(4,[(2,)]),(5,[(6,)]),(6,[(2,)]),(7,[(7,)]),(8,[(6,)]),(9,[(3,)]),(10,[(1,),(1,),(0,)])]:
        ir(n)
        assert 'Símbolo Estrela' in f.locator('header').inner_text()
        if n==3: assert 'Planejamento' in f.locator('.contexto').inner_text()
        for j in respostas: responder(*j)
        largura()
        assert not errors,errors
    f.locator('.estrategia').wait_for()
    assert '1 min' in f.locator('.estrategia').inner_text().lower(), f.locator('.estrategia').inner_text()
    assert 'Jogar' not in f.locator('.abas').inner_text()
    assert len(set(f.locator('.aba').all_inner_texts()))==3
    for forma,nome in [('0','Fazer junto'),('2','Escolher uma atividade que orienta'),('','Dar uma pista e voltar')]:
        f.locator('#participacao').select_option(forma)
        assert nome in f.locator('.estrategia').inner_text()
        assert page.evaluate('planoSalvo.f0.apoio===1')
    for width in [320,390,768,1280]:
        page.set_viewport_size(dict(width=width,height=860))
        page.wait_for_timeout(150)
        largura()
        if engine=='chrome' and width in (320,1280):
            page.locator('#plano').screenshot(path=out/f'plano-{width}.png')
    clicar('tentei')
    clicar('log-1')
    page.reload()
    f.get_by_text('Você marcou',exact=False).wait_for()
    assert 'duas possibilidades' in f.locator('main').inner_text().lower()
    assert page.evaluate('planoSalvo.h0.length')==1
    with page.expect_download() as down:
        clicar('baixar')
    path=out/f'plano-{engine}.html'
    down.value.save_as(path)
    assert '<script' not in path.read_text('utf8').lower()
    if engine=='chrome':
        tab=b.new_page()
        tab.goto(path.as_uri())
        assert tab.locator('article').count()==3
        tab.pdf(path=out/'exemplo.pdf',prefer_css_page_size=True,print_background=True)
        import pymupdf as fitz
        with fitz.open(out/'exemplo.pdf') as doc:
            assert len(doc)==3,len(doc)
            assert all('Como foi?' in p.get_text() for p in doc)
        tab.close()
    clicar('perfis')
    clicar('novo')
    assert 'Aviões' not in f.locator('main').inner_text()
    clicar('simbolo-1')
    responder(0)
    f.locator('#filtro').fill('dinos')
    clicar('tema-1')
    clicar('avancar')
    responder(8)
    responder(0)
    responder(0)
    responder(1)
    responder(3)
    responder(3)
    responder(5)
    assert f.locator('#participacao').count()==0
    assert 'brinquem juntos' in f.locator('main').inner_text()
    clicar('perfis')
    clicar('perfil-0')
    f.get_by_text('Você marcou',exact=False).wait_for()
    assert page.evaluate('planoSalvo.f0.a===6&&planoSalvo.f1.a===1&&planoSalvo.f0.jogar===6')
    clicar('perfis')
    clicar('perfil-1')
    clicar('perfis')
    clicar('excluir')
    clicar('limpar')
    page.wait_for_function('Object.keys(planoSalvo.f1).length===0 && planoSalvo.f0.a===6')
    # Um mapa revisto só substitui as escolhas do filho confirmado pelo adulto.
    ir(1)
    page.locator('#plano').evaluate("""frame=>frame.contentWindow.postMessage({
      type:'repor-mapa', state: planoSalvo, familyInterests:{topics:[14],uses:2}
    },'*')""")
    clicar('simbolo-0')
    assert page.evaluate('planoSalvo.f0.a===6')
    clicar('trocar')
    clicar('simbolo-5')
    responder(3)
    page.wait_for_function('planoSalvo.f5?.a===14 && planoSalvo.ativo===5')
    assert page.evaluate('planoSalvo.f0.a===6 && planoSalvo.f5.foco===undefined')
    ir(3)
    assert 'Símbolo Robô' in f.locator('header').inner_text()
    clicar('perfis')
    clicar('perfil-0')
    assert 'Símbolo Estrela' in f.locator('header').inner_text()
    assert not errors,errors
    print(engine,'OK: dez aulas, 4 larguras, registro, retomada, download, dois filhos e limpeza.')
    b.close()
