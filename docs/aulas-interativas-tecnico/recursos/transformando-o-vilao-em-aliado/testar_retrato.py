"""Testes locais do mapa da aula 1, incluindo estados recuperados do player."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from mapa_artes import recursos

pasta = Path(__file__).resolve().parent
curso = pasta.parents[3] / 'docs/aulas-interativas/pais' / pasta.name
manifesto = json.loads((curso / f'{pasta.name}-aula-1.manifesto.json').read_text(encoding='utf8'))
html = next(b['content']['activity']['html'] for b in manifesto['blocks'] if b['key']=='pratica-a1')
_, temas, _ = recursos()
pistas=dict((l.split('|')[0],l.split('|')[1:]) for l in (pasta/'pistas-familia.txt').read_text(encoding='utf8').splitlines())
interesses = [(i,t[0],pistas[t[1]]) for i,t in enumerate(temas) if t[2]>=0]
assert len(interesses)==84

def conferir(pw, motor):
    navegador=pw.chromium.launch(channel='chrome') if motor=='chrome' else getattr(pw,motor).launch()
    erros=[]
    t=navegador.new_page(offline=True, viewport={'width':320,'height':720})
    t.on('pageerror',lambda e:erros.append(str(e)))
    t.set_default_timeout(12000)
    t.set_content("""<!DOCTYPE html><meta charset="utf-8"><script>
        window.learning={save(s){window.ultimo=s},participated(){},resize(){}}
        </script>""" + html)
    t.evaluate('document.fonts.ready')
    t.evaluate("""() => {
        window.repor = (v) => dispatchEvent(new CustomEvent('learning:restore',{detail:v}))
    }""")
    def mostrar(**opcoes):
        t.evaluate("v=>repor(v)",dict(dict(ed=7,passo=2,tema=1,usos=1),**opcoes))
    def clicar(k,i):
        t.locator(f'[data-k="{k}"][data-i="{i}"]').press('Enter')
    for ed in (4,5,6):
        mostrar(ed=ed,ultima=0,anterior=0,voltou=1)
        assert not t.locator('#resultado').count() and t.locator('[data-k=tirar]').count()==1
    for k,v in [('usos',0),('usos',257),('usos',-1),('tema','avião'),('passo',3)]:
        mostrar(**{k:v})
        assert not t.locator('#resultado').count()
    mostrar(passo=0,tema=8,usos=0)
    for busca,nome in [('avião','Aviões'),('carro','Carros'),('música','Música'),('instrumento','Instrumentos musicais'),('histórias','Histórias'),('desenho','Desenho')]:
        t.fill('#filtroBusca',busca)
        assert nome in t.locator('.catalogo').inner_text()
    t.fill('#filtroBusca','')
    clicar('passo',1)
    assert '2 de 2' in t.inner_text('#area') and t.locator('[data-k=ver]').is_disabled()
    clicar('uso',0)
    clicar('uso',4)
    clicar('uso',8)
    assert t.evaluate('ultimo.usos')==256
    clicar('uso',1)
    clicar('uso',3)
    clicar('ver',0)
    assert 'Ainda dá pra descobrir' in t.inner_text('#resultado')
    assert t.evaluate('ultimo.usos')==10
    clicar('voltar',0)
    assert t.evaluate('ultimo.mapa')==dict(tema=8,usos=10,passo=2)
    clicar('tema',7)
    t.evaluate('repor(ultimo)')
    assert t.evaluate('ultimo.mapa.tema')==8
    livre='X<b>privado</b>&'+'a'*27
    t.fill('#assunto',livre)
    clicar('passo',1)
    clicar('ver',0)
    assert t.evaluate('ultimo.mapa')==dict(tema=7,usos=10,passo=2)
    assert livre in t.inner_text('#resultado')
    assert 'privado' not in json.dumps(t.evaluate('ultimo'))
    assert t.evaluate('document.body.scrollWidth<=innerWidth+1')
    t.evaluate("""itens=>{
        for(const [i,nome,pistas] of itens){
          repor({ed:7,passo:2,tema:i,usos:1})
          const texto=document.querySelector('#resultado').innerText
          if(![nome,...pistas].every(x=>texto.includes(x)) || texto.includes('undefined') || document.body.scrollWidth>innerWidth+1) throw Error(nome)
        }
        const rotina=['assistir a vídeos','jogar','criar ou editar','conversar por mensagem','pesquisar','ver vídeos curtos','ouvir músicas','ler, estudar']
        for(let m=1;m<=256;m++){
          repor({ed:7,passo:2,tema:6,segundo:3,terceiro:5,usos:m})
          const resumo=document.querySelector('.resumo').innerText
          if(document.querySelectorAll('[role=tab]').length!==3 || document.querySelectorAll('.conversa-tema:not([hidden])').length!==1)throw Error('contagem '+m)
          rotina.forEach((item,i)=>{
            if(resumo.includes(item)!==Boolean(m&(1<<i)))throw Error(item+' '+m)
          })
          if(resumo.includes('em aberto')!==(m===256))throw Error('hábitos '+m)
        }
    }""",interesses)
    for w in (320,390,768,1280):
        t.set_viewport_size(dict(width=w,height=860))
        mostrar(tema=6,segundo=3,terceiro=5,usos=255)
        assert t.evaluate('document.body.scrollWidth<=innerWidth+1')
        mostrar(tema=39,segundo=3,terceiro=0,usos=65)
        abas=t.get_by_role('tab')
        assert abas.count()==3
        anterior=t.evaluate('ultimo')
        abas.nth(2).click()
        assert 'Animais' in t.get_by_role('tabpanel').inner_text()
        for tecla,nome in [('Home','Carros'),('ArrowRight','Música'),('End','Animais'),('ArrowRight','Carros')]:
            t.keyboard.press(tecla)
            assert nome in t.get_by_role('tabpanel').inner_text()
            assert nome in t.locator('[role=tab][aria-selected=true]:focus').inner_text()
            assert t.locator('.voz:visible').count()==4
            assert t.evaluate('document.body.scrollWidth<=innerWidth+1')
        assert t.evaluate('ultimo')==anterior
    assert not erros,erros
    navegador.close()
    print(motor,'OK. 84 temas, 256 combinações de usos, busca, migração, privacidade e exemplos por teclado.')

with sync_playwright() as pw:
    for motor in ('chrome','webkit','firefox'):
        conferir(pw,motor)
