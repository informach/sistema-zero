"""Avaliação da atividade, jogo montado pelo adulto e disponibilidade. Abrir a prévia sem rede."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
raiz=Path(__file__).resolve().parents[4]
pag=(raiz/'docs/aulas-interativas/pais'/Path(__file__).parent.name/'index.html').as_uri()
dest=raiz/'tmp/vilao-qa/participacao'
dest.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 for motor in sys.argv[1:] or ['chrome','firefox','webkit']:
    b=p.chromium.launch(channel='chrome') if motor=='chrome' else getattr(p,motor).launch()
    t=b.new_page(offline=True,has_touch=True)
    erros=[]
    t.on('pageerror',lambda e:erros.append(str(e)))
    t.set_default_timeout(7000)
    t.goto(pag+'#3-perguntas')
    t.frame_locator('#a3').locator('[data-k=olhar0]').first.wait_for()
    t.goto(pag+'#5-jogo')
    t.frame_locator('#a5').locator('[data-k=figuraCasa]').first.wait_for()
    t.reload()
    t.frame_locator('#a5').locator('[data-k=figuraCasa]').first.wait_for()
    for w in [320,390,768,1280]:
        t.set_viewport_size({'width':w,'height':1000})
        def abrir(n):
            t.goto(pag+'#'+str(n))
            f=t.frame_locator('#a'+str(n))
            f.locator('#reset').press('Enter')
            return f
        def tocar(k,i=0):
            f.locator(f'[data-k="{k}"][data-i="{i}"]').press('Enter')
        def conferir(nome):
            assert not erros,erros
            assert f.locator('main').evaluate("""m=>m.scrollWidth<=m.clientWidth+1 && !/undefined|NaN/.test(m.innerHTML)
                && [...m.querySelectorAll('#area button')].every(a=>a.offsetHeight>=43)"""),(motor,w,nome)
            assert t.evaluate('document.body.scrollWidth<=innerWidth+1')
            if motor=='chrome' and w in (390,768):
                f.locator('#area').screenshot(path=dest/f'{nome}-{w}.png')
        def restaurar(estado):
            f.locator('#area').evaluate("(el,s)=>window.dispatchEvent(new CustomEvent('learning:restore',{detail:s}))",estado)
        f=abrir(2)
        conferir('pedido')
        tocar('pedido',1)
        tocar('troca',0)
        conferir('lembrar')
        tocar('resposta',1)
        conferir('memoria')
        restaurar(dict(ed=5,pedido=1,troca=0,resposta=1))
        assert 'Você lembrou' in f.locator('#area').inner_text()
        restaurar(dict(ed=2,aba=1,resposta=1))
        assert f.locator('[data-k=pedido]').count()==1
        f=abrir(3)
        conferir('juntos')
        tocar('resposta',1)
        tocar('irCena',1)
        tocar('resposta',1)
        conferir('pista-estrada')
        tocar('emCasa',1)
        tocar('pistaCasa',1)
        tocar('outraPista',1)
        conferir('mochila')
        restaurar(dict(ed=5,aba=1,resposta=1,emCasa=1,pistaCasa=1,outraPista=1))
        assert 'pista diferente' in f.locator('#area').inner_text()
        tocar('irCena',2)
        conferir('orientada')
        tocar('especial',1)
        conferir('perguntas')
        for i,x in enumerate([0,1,2,0,1]):
            tocar('olhar'+str(i),x)
            tocar('pergunta',i+1)
        assert 'Ofereça duas' in f.locator('#ideia').inner_text()
        tocar('foco',2)
        assert 'Ainda falta' in f.locator('#ideia').inner_text()
        conferir('resultado')
        tocar('especial')
        tocar('montar',1)
        tocar('pecaA')
        tocar('rodada',1)
        tocar('pecaB',2)
        tocar('especial',1)
        assert 'Ainda falta' in f.locator('#ideia').inner_text()
        f=abrir(5)
        tocar('especial',1)
        conferir('montagem')
        tocar('jogando',1)
        assert f.locator('.pronta').count()==7
        f.get_by_role('button',name='4',exact=True).press('Enter')
        assert f.locator('.sobra svg').count()==1
        conferir('pista')
        f.get_by_role('button',name='3',exact=True).press('Enter')
        assert '7 + 3 = 10' in f.locator('#devolutiva').inner_text()
        for i,total in enumerate([5,10,20]):
            tocar('jogando')
            tocar('figuraCasa',i)
            tocar('metaCasa',i)
            tocar('jogando',1)
            vistos=set()
            for j in range(3):
                tem=f.locator('.pronta').count()
                assert tem not in vistos and 0<tem<total
                vistos.add(tem)
                f.get_by_role('button',name=str(total-tem),exact=True).press('Enter')
                assert f.locator('.nova').count()==total-tem
                if j<2:tocar('vezCasa',j+1)
            conferir('jogo'+str(total))
            tocar('novaCasa')
        tocar('jogando')
        tocar('apoioCasa',1)
        tocar('jogando',1)
        assert f.locator('.conta-casa').count()==1
        conferir('mental')
        tocar('verQuadro',1)
        assert f.locator('.vaga').count()>0
        tocar('tenteCasa',0)
        assert f.locator('#devolutiva').count()==1
        restaurar(dict(ed=2,especial=1,jogando=1,figuraCasa=2,metaCasa=1,inicioCasa=6,vezCasa=0))
        assert f.locator('.pronta').count()==7 and 'maçãs' in f.locator('.oficina').inner_text()
        tocar('especial')
        assert f.locator('[data-k=frear]').count()==3
        f=abrir(10)
        restaurar(dict(ed=3,passo=4,s0=2,s1=1,s2=1,s3=1))
        assert 'Rever escolhas' in f.locator('#bilhete').inner_text()
        tocar('passo')
        for i in range(1,5):tocar('passo',i)
        conferir('tempo')
        dicas=set()
        for i in range(5):
            tocar('s4',i)
            tocar('passo',5)
            dicas.add(f.locator('.tempo-familia p').first.inner_text())
            if i==4:conferir('plano')
            tocar('passo')
            for j in range(1,5):tocar('passo',j)
        assert len(dicas)==5
        print(motor,w,'cinco perguntas, jogo, cartão anterior e cinco rotinas OK',flush=True)
    b.close()
