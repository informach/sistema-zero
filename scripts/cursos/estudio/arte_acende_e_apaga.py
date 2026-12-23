"""Luz e sombra no quarto da Debinha. Os atores e a mesa são os do Estúdio."""
from arte_barra_estudio import caixa
from arte_cena_viva import grava, PALCO
from arte_oi_gato import dentro


def quarto():
    s = caixa(0,0,1920,1080,0,'#ffeed6')
    s += caixa(0,732,1920,348,0,'#ebaf83')+caixa(0,704,1920,36,0,'#fffaf0')
    s += '<path d="M0 813H1920M0 922H1920M0 1044H1920M1150 740l92 340M580 740l-180 340M1800 740l250 250" stroke="#ce8c68" stroke-width="5" opacity=".52"/>'
    s += '<ellipse cx="853" cy="913" rx="703" ry="137" fill="#e67e64"/><ellipse cx="853" cy="897" rx="703" ry="131" fill="#ffac86"/><ellipse cx="853" cy="893" rx="649" ry="108" fill="none" stroke="#ffdfb3" stroke-width="11"/>'
    s += caixa(84,83,433,439,28,'#566bb0','#fffdf6',26)
    s += '<path d="M340 127a75 75 0 1 0 89 96a67 67 0 0 1-89-96" fill="#ffec90"/>'
    for x,y in [(215,161),(423,336),(256,256),(174,397),(361,426)]:
        s += f'<path d="M{x} {y}l6 15 15 6-15 6-6 15-6-15-15-6 15-6Z" fill="#fff5c2"/>'
    s += '<path d="M295 94V515M97 301H504" stroke="#fffdf6" stroke-width="15"/>'
    for x,k in [(53,1),(548,-1)]:
        s += f'<g transform="translate({x} 48) scale({k} 1)"><path d="M0 0H166Q139 195 69 271L123 493Q73 521-3 491Z" fill="#39babc"/><path d="M99 0Q85 176 50 270L78 497L37 503V0" fill="#75d8ce"/><rect x="-9" y="255" width="96" height="36" rx="18" fill="#ffc755"/></g>'
    s += caixa(15,31,571,23,11,'#ad6151')
    s += '<path d="M1090 0V89" stroke="#864962" stroke-width="12"/><circle cx="1090" cy="191" r="48" fill="#fff9bb"/><path d="M949 187Q982 74 1090 74T1231 187Z" fill="#f87767"/>'
    s += caixa(940,177,300,25,12,'#cc4b59')+caixa(1424,88,241,200,15,'#fffdf6','#b4745c',13)
    s += '<path d="M1450 247a95 95 0 0 1 190 0" stroke="#fc8462" stroke-width="23" fill="none"/><path d="M1474 247a71 71 0 0 1 142 0" stroke="#ffcc54" stroke-width="23" fill="none"/><path d="M1497 247a48 48 0 0 1 96 0" stroke="#49c9bd" stroke-width="23" fill="none"/>'
    s += '<ellipse cx="1656" cy="839" rx="410" ry="44" fill="#b47360" opacity=".45"/>'
    s += caixa(1770,324,237,521,76,'#884c7c')+caixa(1317,710,60,125,14,'#854469')+caixa(1281,649,732,122,28,'#a85a88')
    s += caixa(1280,554,740,145,57,'#fffef8','#edbcaf',7)
    s += '<path d="M1599 522Q1649 406 1796 441Q1883 470 1855 566H1582Z" fill="#ffe3a7" stroke="#ffbf72" stroke-width="10"/>'
    s += manta()
    return s


def manta():
    s = caixa(1244,520,431,218,33,'#42bfbe')
    s += caixa(1585,519,95,219,26,'#9de4d7')
    for x,y in [(1324,588),(1433,676),(1523,588)]:
        s += f'<path d="M{x} {y}m0-38 12 24 28 4-20 18 4 28-24-12-24 12 4-28-20-18 28-4Z" fill="#ffec9c"/>'
    return s


def gerar():
    grava('luz-quarto',quarto(),1920,1080)
    grava('luz-noite', '<rect width="1920" height="1080" fill="#191c4d" opacity=".74"/>',1920,1080)
    grava('luz-clara','<path d="M950 202H1230L1740 950H450Z" fill="#fffdbc" opacity=".26"/><path d="M984 244l-29 36M1090 270v49M1196 244l29 36" stroke="#ffbc33" stroke-width="14" stroke-linecap="round"/>',1920,1080)
    for acesa in [0,1]:
        s = caixa(0,0,100,120,18,'#fff9ee','#bd988b',5)+caixa(20,16,60,88,13,'#536291')
        s += caixa(25,22+acesa*20,50,56,10,'#ffca45' if acesa else '#ccd5ec')
        grava('luz-botao'+str(acesa),s,100,120)
    chinelo = """<ellipse cx="109" cy="100" rx="98" ry="16" fill="#a84f54" opacity=".46"/>
    <path d="M9 74Q2 18 83 18L181 56Q226 86 176 107Q159 115 57 106Q11 101 9 74" fill="#6b409f"/>
    <path d="M9 64Q4 13 83 10L181 47Q226 74 176 96Q143 103 57 94Q12 87 9 64" fill="#af7eea" stroke="#7541a4" stroke-width="5"/>
    <path d="M26 34Q76 11 121 70M81 12Q126 28 121 70" fill="none" stroke="#ffeb73" stroke-width="16" stroke-linecap="round"/>
    <circle cx="97" cy="42" r="17" fill="#fff5e0"/><circle cx="97" cy="42" r="9" fill="#ff9059"/>"""
    grava('luz-chinelo',chinelo,216,120)
    jogo = dentro('faisca-cv-jogo-pronto')
    grava('luz-pronto',jogo.replace(dentro('faisca-cv-cenario-praia'),dentro('faisca-cv-cenario-noite')),960,600)
    grava('luz-escuro',f'<rect width="{PALCO[0]}" height="{PALCO[1]}" fill="#040c26" opacity=".57"/>',*PALCO)
    brilho='<circle cx="395" cy="395" r="340" fill="#ffe583" opacity=".46"/><circle cx="395" cy="395" r="290" fill="#fffac2"/>'
    for ang in range(0,360,30):
        brilho+=f'<path d="M395 10V64" transform="rotate({ang} 395 395)" stroke="#ffc537" stroke-linecap="round" stroke-width="16"/>'
    grava('luz-zappy',brilho,790,790)
    # No motor, a expressão escolhida também aparece num selo roxo acima do gato.
    selo='<circle cx="24" cy="24" r="24" fill="#7b4fd6"/><circle cx="24" cy="24" r="16" stroke="white" stroke-width="3" fill="none"/><path d="M18 20h.2M30 20h.2M17 27Q24 36 31 27" stroke="white" stroke-width="3" stroke-linecap="round" fill="none"/>'
    grava('luz-sorriso',selo,48,48)
    olhos='<circle cx="-3" cy="2" r="5" fill="#0f1a33"/><circle cx="16" cy="2" r="5" fill="#0f1a33"/>'
    cabeca=dentro('faisca-cv-ator-gato').split(olhos)[0]
    assert cabeca.endswith('/>')
    for i,boca in enumerate(['M-5 13Q6 34 19 13Z','M-5 21Q7 5 18 21','M-3 19Q7 12 17 19M-12-9L2-4M11-4L25-9','M1 17a6 8 0 1 0 12 0a6 8 0 1 0-12 0']):
        detalhe='<path d="M-11 4q7-13 14 0M10 4q7-13 14 0" fill="none" stroke="#0f1a33" stroke-width="4" stroke-linecap="round"/>' if not i else olhos
        cor='#0f1a33' if i in [0,3] else 'none'
        expressao=f'<path d="{boca}" stroke="#0f1a33" fill="{cor}" stroke-width="3" stroke-linecap="round"/></g>'
        grava('luz-gato'+str(i),cabeca+detalhe+expressao,110,114)
    grava('luz-vaga',caixa(5,5,193,65,12,'#e2d8ff','#8357dc',6),203,75)
