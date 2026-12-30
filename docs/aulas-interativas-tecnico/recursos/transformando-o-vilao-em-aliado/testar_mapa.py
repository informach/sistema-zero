"""Conferência local do banco de ideias no manifesto da aula 10. Não usa rede."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

from mapa_artes import recursos

pasta = Path(__file__).resolve().parent
curso = pasta.parents[3] / 'docs/aulas-interativas/pais' / pasta.name
manifesto = json.loads((curso / f'{pasta.name}-aula-10.manifesto.json').read_text(encoding='utf8'))
html = next(b['content']['activity']['html'] for b in manifesto['blocks'] if b['key']=='banco-de-ideias')
grupos, temas, desenhos = recursos()
catalogo = {i for i,t in enumerate(temas) if t[2]>=0}
assert len(catalogo)==84
assert len({temas[i][7] for i in catalogo})==84
assert len({desenhos[temas[i][1]] for i in catalogo})==84
for campo in [0,1,3]:
    assert len({ideia[campo] for i in catalogo for ideia in temas[i][6]})==420
assert len({ideia[2] for i in catalogo for ideia in temas[i][6]})>=20


def conferir(pw, motor):
    erros=[]
    b=pw.chromium.launch(channel='chrome') if motor=='chrome' else getattr(pw,motor).launch()
    t=b.new_page(offline=True, viewport={'width':320,'height':780}, has_touch=True)
    t.set_default_timeout(4000)
    t.on('pageerror',lambda e:erros.append(str(e)))
    t.set_content("""<!DOCTYPE html><meta charset="utf-8"><script>
        window.learning={save:s=>window.ultimo=s,participated(){},resize(){}}
        </script>""" + html)
    t.evaluate('document.fonts.ready')

    def clicar(k,i):
        t.locator(f'[data-k="{k}"][data-i="{i}"]').tap()

    def ids():
        return set(t.locator('.catalogo button').evaluate_all('els=>els.map(e=>+e.dataset.i)'))

    def largura():
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth+1")

    assert not t.locator('[data-k=uso], [data-k=passo]').count()
    # A retomada não muda o progresso. O primeiro gesto no banco é do adulto.
    def retomar(estado,assuntos):
        t.evaluate("""([estado,topics])=>{
          dispatchEvent(new CustomEvent('learning:restore',{detail:estado}))
          dispatchEvent(new CustomEvent('learning:family-interests',{detail:{topics,uses:65}}))
        }""",[estado,assuntos])
    retomar({},[39,3,0])
    assert t.locator('[data-k=tirar]').count()==3
    assert all(x in t.inner_text('#area') for x in ('aula 1','ouvir músicas','assistir a vídeos'))
    assert not t.evaluate('window.ultimo')
    largura()
    retomar(dict(ed=5,tema=1,passo=0),[39,3])
    assert t.locator('[data-k=tirar]').count()==1
    assert t.locator('[data-k=tirar][data-i="1"]').count()==1
    retomar(dict(ed=5,passo=0),[0])
    assert not t.locator('[data-k=tirar]').count()
    for temasDoMapa in [[7],[8],[],[999]]:
        retomar({},temasDoMapa)
        assert not t.locator('[data-k=tirar]').count()
    vistos=ids()
    for i in range(1,(len(catalogo)+7)//8):
        clicar('pagina',i)
        vistos.update(ids())
        largura()
    assert vistos==catalogo
    for i in range(len(grupos)):
        t.select_option('#grupo',str(i))
        assert ids()=={j for j in catalogo if temas[j][2]==i}
        assert t.locator('.catalogo button svg').count()==len(ids())==7
        largura()
    for termo,achado in [('AVIOES', 'Aviões'),('maquiagem','Maquiagem'),('anime','Animes'),('minecraft','Mundos'),('futebol','Futebol')]:
        t.fill('#filtroBusca',termo)
        assert achado in t.inner_text('.catalogo')
    t.fill('#filtroBusca','zyxw')
    assert not ids() and 'Não achou?' in t.inner_text('#catalogo')
    clicar('limpar',0)
    for i in (6,1,4,3):
        clicar('tema',i)
    assert t.locator('[data-k=tirar]').count()==3
    assert 'três' in t.inner_text('#limite')
    clicar('tirar',4)
    clicar('tema',7)
    literal='X"<b>particular</b>&' + 'a'*28
    t.fill('#assunto',literal)
    largura()
    clicar('seguir',1)
    assert t.inner_text('#tituloMapa')==temas[6][0]
    assert t.evaluate('ultimo.ed===5 && !("uso" in ultimo)')
    salvo=t.evaluate('ultimo')
    for seq,resultado in [('01000','Confira antes'),('01011','Confira antes'),('00110','Proteja o horário'),('00100','Dê espaço'),('00001','Escolha uma hora'),('10001','Combinem como terminar'),('00000','Fique perto')]:
        clicar('consulta',0)
        for escolha in seq:
            clicar('pensar',int(escolha))
        assert resultado in t.locator('.consulta').inner_text()
        clicar('sair',0)
    assert t.evaluate('ultimo')==salvo
    for i in (2,0,1):
        clicar('ativo',i)
        largura()
        if i==2:
            assert t.inner_text('#livre')==literal and not t.locator('#livre b').count()
        else:
            assert t.inner_text('#tituloMapa')==temas[[6,1][i]][0]
    clicar('via',4)
    for idade in range(1,4):
        t.select_option('#faixa',str(idade))
        assert t.inner_text('#tom').strip()
        largura()
    clicar('compacto',1)
    assert temas[1][6][4][1] in t.inner_text('#lembranca')
    largura()
    clicar('compacto',0)
    t.locator('.volta summary').tap()
    clicar('retorno',1)
    assert 'E agora?' in t.inner_text('.volta')
    clicar('ativo',0)
    clicar('via',3)
    clicar('ativo',1)
    assert temas[1][6][4][1] in t.inner_text('#sugestao')
    assert t.evaluate('Object.values(ultimo).every(Number.isInteger)')
    restaurar="dados=>window.dispatchEvent(new CustomEvent('learning:restore',{detail:dados}))"
    t.evaluate(restaurar,t.evaluate('ultimo'))
    assert t.inner_text('#tituloMapa')==temas[1][0]
    assert 'particular' not in t.inner_text('#area')
    assert not t.locator('.volta[open]').count()
    antigo=dict(ed=4,passo=5,uso=0,tema=6,mostra=4,papo=1,fora=1)
    t.evaluate(restaurar,antigo)
    assert t.locator('.tarde:not([open])').count()==1
    assert temas[6][6][0][0] not in t.inner_text('#resultado')
    assert t.locator('.retrato img').evaluate('e=>e.decode().then(()=>!!e.naturalWidth)')
    t.locator('.tarde > summary').tap()
    clicar('via',3)
    assert temas[6][6][3][0] in t.inner_text('#resultado')
    t.evaluate(restaurar,dict(ed=4,passo=3,tema=1,uso=0))
    assert ids() and t.locator('[data-k=tirar]').count()==1
    clicar('passo',1)
    assert temas[1][6][temas[1][5]][0] in t.inner_text('#resultado')
    for i in [1,2,3,4,5,6,7,8,9,10,11,12,0]:
        clicar('configurar',1)
        clicar('momento',i)
        assert t.locator('#tentativa').is_visible()==(i<8 and i!=2)
        largura()
        if i>=8 or i==2:
            for idade in range(1,4):
                t.select_option('#faixa',str(idade))
                assert t.locator('#pausaIdade').is_visible()
                assert t.inner_text('#pausaIdade').strip()
                assert not t.locator('#tentativa').is_visible()
        if i==10:
            clicar('compacto',1)
            assert 'respeite' in t.inner_text('#resultado')
            assert 'Se ele topar' not in t.inner_text('#resultado')
            clicar('compacto',0)
        if i==2:
            t.locator('.tarde > summary').tap()
            clicar('via',2)
            assert temas[1][6][2][0] in t.inner_text('#resultado')
            largura()
    t.locator('.volta summary').tap()
    for i in range(8):
        clicar('retorno',i)
        assert 'E agora?' in t.inner_text('#proxima')
        assert (temas[1][7] in t.inner_text('#proxima'))==(i in [0,1])
        largura()
    clicar('trocar',0)
    clicar('tema',8)
    clicar('passo',1)
    for i in range(5):
        clicar('via',i)
        assert 'Uma cena possível' in t.inner_text('#resultado')
        assert not t.locator('#faixa').count()
        largura()
    clicar('compacto',1)
    assert 'Pra observar depois' in t.inner_text('#resultado')
    clicar('compacto',0)
    # Conferir fala, convite, habilidade e indício de cada percurso na interface final.
    t.evaluate("""dados=>{
      for (const [i,nome,inicio,ideias] of dados) {
        dispatchEvent(new CustomEvent('learning:restore',{detail:{ed:5,passo:1,tema:i}}))
        if (document.querySelector('#tituloMapa').innerText!==nome ||
            !document.querySelector('.primeiro').innerText.includes(ideias[inicio][0])) throw Error(nome)
        ideias.forEach(([fala,acao,habilidade,sinal],j)=>{
            document.querySelector('[data-k=via][data-i="'+j+'"]').click()
            const el=document.querySelector('#sugestao')
            if(el.querySelector('p').textContent!==acao || el.querySelectorAll('svg').length!==2 ||
               !document.querySelector('.primeiro').innerText.includes(fala) ||
               el.querySelector('.habilidade').textContent!==habilidade ||
               !el.innerText.includes(sinal) || !el.querySelector('.cotidiano p') ||
               document.documentElement.scrollWidth>innerWidth+1) throw Error(nome+' / '+j)
        })
      }
    }""",[[i,temas[i][0],temas[i][5],temas[i][6]] for i in sorted(catalogo)])
    assert not erros,erros[:1]
    b.close()
    print(motor,'OK. 84 temas ilustrados, 420 ideias, busca, combinações, privacidade e restauração.')


if __name__=='__main__':
    with sync_playwright() as pw:
        for motor in ('chrome','webkit','firefox'):
            conferir(pw,motor)
