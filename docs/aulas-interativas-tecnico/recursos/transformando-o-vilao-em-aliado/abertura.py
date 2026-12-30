"""Artes originais para a abertura, a comparação do fogo e o mapa de interesses."""
from base64 import b64encode

def aviao_lateral(quantidade):
    # O que varia é a fileira lateral. Manter cabine, asa e pintura nas duas imagens.
    return (
        '<path d="M13 40L5 14H17L37 36H80Q92 36 102 50Q105 58 86 58H22Q13 58 9 49L5 40Z" fill="#f8fcff"/>'
        '<path d="M13 40L5 14H17L37 36Z" fill="#559cff"/><path d="M16 53H100" stroke="#4880cb"/>'
        '<path d="M46 52H68L38 77H25Z" fill="#ffce59"/><path d="M85 41H93L98 47H85Z" fill="#78e1ea"/>'
        + ''.join(f'<circle cx="{23+i*8}" cy="45" r="2.2" stroke="none" fill="#112c53"/>' for i in range(quantidade))
    )

ICONES = {
    'poucas':aviao_lateral(2),
    'casainteira': '<path fill="#ffefbc" d="M18 34L54 10L90 34V78H18Z"/><path fill="#ff8f75" d="M6 35L54 4L102 35L95 45L54 18L13 45Z"/><path fill="#91d7ff" d="M28 43H46V60H28Z"/><path d="M37 43V60M28 51H46"/><path fill="#6b9df7" d="M58 78V42H79V78"/><circle cx="64" cy="61" r="2" fill="#ffce59" stroke="none"/><path d="M9 78H99"/>',
    'janelas':aviao_lateral(8),
    'tenis': '<path fill="#ffb358" d="M17 55L12 9L29 21Q43 17 49 21L66 10L62 45Q55 58 17 55Z"/><path d="M23 32L30 34M49 34L55 32M34 40H43L39 44Z"/><path fill="#659bf3" d="M6 45Q24 52 40 45L60 34L76 54Q99 54 103 67V78H6Z"/><path fill="#fff" d="M6 68H103V79H6Z"/><path d="M48 53L60 44M57 59L68 51" stroke="#fff"/><path d="M17 43Q23 37 30 44V50H17ZM38 44Q44 36 51 41V48H38Z" fill="#ffb358"/>',
    'aulas': '<rect x="6" y="6" width="96" height="55" rx="7" fill="#91d7ff"/><path fill="#fff1bd" d="M7 51L32 29L48 42L62 23L101 51V55Q101 61 96 61H11Q7 61 7 55Z"/><path d="M54 62V82M31 83H77"/><circle cx="54" cy="33" r="18" fill="white"/><path fill="#ffc150" d="M50 24L63 33L50 42Z"/>',
    'tablet': '<rect x="5" y="9" width="98" height="70" rx="9" fill="#476cca"/><rect x="13" y="17" width="82" height="54" rx="5" fill="white"/><circle fill="#ffd253" cx="37" cy="44" r="16"/><path d="M37 28V60M21 44H53M64 39H82M64 48H82"/><path d="M37 28A16 16 0 0 1 53 44H37Z" fill="#4ccdb2"/>',
    'totem': '<rect x="25" y="3" width="58" height="66" rx="8" fill="#628de6"/><rect x="31" y="9" width="46" height="44" rx="4" fill="white"/><path fill="#ffbd59" d="M37 28Q39 13 54 13Q69 13 71 28ZM37 37H71Q69 47 63 47H45Q39 47 37 37Z"/><path d="M36 33L45 31L54 35L63 31L72 33" stroke="#2b8e72"/><path d="M44 61H64M48 69V81H60V69M35 82H73"/>',
    'chamada': '<rect x="6" y="9" width="96" height="66" rx="10" fill="#bfeaea"/><rect x="28" y="39" width="52" height="25" rx="4" fill="#ffc44b"/><path fill="#fff" d="M28 43Q28 36 35 36H73Q80 36 80 43V50Q73 58 66 50Q60 58 53 50Q47 58 40 50Q34 58 28 50Z"/><path d="M54 35V26M22 19L16 25M86 21L90 27"/><path fill="#ff8977" d="M54 26Q43 22 54 12Q65 22 54 26Z"/>',
    'quadrinhos': '<rect x="10" y="5" width="88" height="78" rx="7" fill="#fff"/><path fill="#a7e2ef" d="M19 13H89V39H19Z"/><path fill="#ffe4a7" d="M19 48H48V75H19ZM57 48H89V75H57Z"/><circle cx="36" cy="26" r="8" fill="#ffe188"/><path d="M51 30L62 20L72 30L78 25L87 33M28 57L37 66L43 60M66 63H78"/>',
    'panela': '<path d="M15 36H5V44H17M91 36H103V44H91" fill="#fcb754"/><path d="M17 30H91V63Q91 73 81 73H27Q17 73 17 63Z" fill="#509bff"/><path d="M11 30Q15 17 54 17Q94 17 97 30Z" fill="#b8ecff"/><rect x="45" y="10" width="19" height="8" rx="3" fill="#294a75"/><path d="M26 40V55" stroke="white"/><path d="M8 81H100"/>',
    'chama': '<path fill="#ff8651" d="M22 59Q20 45 34 29Q33 41 43 42Q57 27 49 5Q76 19 71 45L82 33Q100 69 68 81Q33 92 22 59Z"/><path fill="#ffe06c" d="M43 74Q32 61 54 43Q54 55 63 59L69 53Q77 78 56 81Q48 81 43 74Z"/>',
    'bola': '<circle cx="54" cy="44" r="39" fill="white"/><path fill="#446ade" d="M54 27L71 39L64 58H44L37 39ZM42 8Q54 3 66 8L54 15ZM15 42L23 30L18 23M93 42L85 30L90 23M27 72L41 69L44 82ZM81 72L67 69L64 82Z"/><path d="M54 15V27M23 30L37 39M71 39L85 30M44 58L41 69M64 58L67 69"/>',
    'musica': '<path fill="#ffd15e" d="M35 22L85 8V24L35 38Z"/><path d="M35 33V67M85 20V54"/><ellipse fill="#67cfbb" cx="23" cy="68" rx="13" ry="11"/><ellipse fill="#748efa" cx="73" cy="55" rx="13" ry="11"/>',
    'estrela': '<path fill="#ffcb47" d="M54 5L68 30L96 35L76 56L80 82L54 70L28 82L32 56L12 35L40 30Z"/><path d="M46 46V50M62 46V50M48 57Q54 63 60 57"/>',
    'risco': '<path d="M10 75H98M24 75V49L12 54L50 20L72 39" fill="#ffe8c9"/><path d="M2 54L50 12L72 32" stroke-width="7"/><path fill="#ff8663" d="M60 53Q72 49 67 23Q88 38 86 47L94 38Q108 71 82 77Q49 78 48 43Z"/><path d="M72 72Q61 61 78 51Q87 61 82 70Z" fill="#ffcf55"/>',
}

def panela():
    return """    <path fill="#294776" d="M260 305H541V345H260Z"/>
    <path fill="#ff8249" d="M292 314Q274 284 313 239Q307 268 331 275L355 237L371 279L407 223L431 277L455 234L482 279L499 242Q530 286 510 314Z"/>
    <path fill="#ffde63" stroke="none" d="M318 303L330 288L350 302L373 287L397 303L419 283L437 301L466 284L485 303Z"/>
    <path d="M206 243V344M594 243V344M169 243H629" stroke-width="13"/>
    <rect x="121" y="123" width="559" height="43" rx="19" fill="#203c64"/>
    <path fill="#528ff2" d="M186 107H615V200Q615 242 571 242H232Q186 242 186 200Z"/>
    <path stroke="#c3e8ff" fill="none" stroke-width="16" d="M220 137V190Q220 209 244 209"/>
    <rect x="350" y="31" width="100" height="47" rx="21" fill="#274377"/>
    <path fill="#95d8fd" d="M173 107Q206 56 401 56Q596 56 628 107Z"/>
    <path d="M171 107H630" stroke-width="13"/>
    <path stroke="#fdfaf0" stroke-width="12" fill="none" d="M158 87Q128 63 151 44M115 103Q91 83 102 68M650 84Q679 66 655 41"/>
"""

# Cozinha da abertura. O balcão fica à frente de Júlio e a porta dá para a sala.
COZINHA = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
<rect width="800" height="450" fill="#ffebcd"/>
<path fill="#efbb8b" d="M0 362H800V450H0Z"/>
<path stroke="#e2a578" d="M0 410H800M0 444H800M117 362L63 450M435 362L477 450M716 362L780 450" stroke-width="4"/>
<rect x="495" y="23" width="285" height="352" rx="17" fill="#c98765"/>
<rect x="510" y="38" width="254" height="325" rx="10" fill="#f7d5b8"/>
<rect x="526" y="63" width="219" height="157" rx="9" fill="#fdfbf3"/>
<rect x="534" y="71" width="203" height="139" fill="#8caad6"/>
<circle cx="690" cy="156" r="34" fill="#ffd05f"/>
<path fill="#617daa" d="M534 210V174H566V141H597V187H622V166H686V190H737V210Z"/>
<path stroke="white" stroke-width="7" d="M636 67V211M530 131H742"/>
<path fill="#55aba8" d="M522 363V284Q522 257 546 257H731Q754 257 754 284V363Z"/>
<rect fill="#88ccc2" x="531" y="305" width="214" height="48" rx="14"/>
<rect fill="#ffcd6d" x="685" y="270" width="49" height="53" rx="13" transform="rotate(11 710 296)"/>
<ellipse cx="643" cy="403" rx="100" ry="12" fill="#c98e64" opacity=".56"/>
<path fill="#ffdfb7" d="M0 112H470V349H0Z"/>
<path d="M0 167H470M0 219H470M0 270H470M92 113V345M188 113V345M284 113V345M380 113V345" fill="none" stroke="#f0c797" stroke-width="3"/>
<path d="M0 0H462V107H0Z" fill="#77bfbd"/>
<path d="M20 0V104M153 0V104M298 0V104M442 0V104" fill="none" stroke="#4b9b9d" stroke-width="4"/>
<path d="M0 111H465" stroke="#bf8057" stroke-width="11"/>
<path d="M70 81H107M204 81H240M350 81H386" stroke="#2b6276" stroke-width="7" stroke-linecap="round"/>
<g fill="#2e9671"><ellipse transform="rotate(-40 42 207)" cx="42" cy="207" rx="15" ry="34"/><ellipse transform="rotate(31 71 199)" cx="71" cy="199" rx="13" ry="42"/></g>
<path fill="#d06b53" d="M24 225H89L78 285H37Z"/>
</svg>"""
BALCAO = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
<rect x="0" y="299" width="467" height="151" fill="#429c9f"/>
<rect x="0" y="335" width="216" height="106" rx="7" fill="#70bcba"/>
<path d="M107 335V441M0 389H216" stroke="#429c9f" stroke-width="5"/>
<path d="M37 350H70M145 350H178M37 403H70M145 403H178" stroke="#225471" stroke-width="7" stroke-linecap="round"/>
<path fill="#eeab78" d="M0 281H454L478 305V320H0Z"/>
<path d="M0 300H480" stroke="#fbd3a7" stroke-width="10"/>
<rect x="246" y="302" width="204" height="158" fill="#a3bbda" rx="8"/>
<rect x="261" y="350" width="175" height="94" fill="#2b4565" rx="10"/>
<path d="M280 366H414" stroke="#c2d5e9" stroke-width="9" stroke-linecap="round"/>
<g fill="#324f73"><circle cx="283" cy="326" r="10"/><circle cx="343" cy="326" r="10"/><circle cx="407" cy="326" r="10"/></g>
<g transform="translate(224 184) scale(.31)" stroke="#192f53" stroke-linejoin="round" stroke-linecap="round" stroke-width="9">
""" + panela() + """
</g></svg>"""

def cozinha():
    # Panela e chama são desenhadas no mesmo plano para indicar onde o fogo está.
    return """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
    <rect width="800" height="450" fill="#ffe8c7"/>
    <path stroke="#eac79f" d="M0 96H800M0 216H800M0 336H800M91 0V336M215 0V336M339 0V336M463 0V336M587 0V336M711 0V336" stroke-width="4"/>
    <path fill="#e9ac75" d="M0 336H800V450H0Z"/>
    <g stroke="#192f53" stroke-linejoin="round" stroke-linecap="round" stroke-width="7">
    <path fill="#d5e4f9" d="M125 316H674L748 389V460H53V389Z"/>
    <path d="M53 389H748M220 349H580" stroke-width="12"/>
    <g fill="#5184c1"><circle cx="285" cy="423" r="20"/><circle cx="513" cy="423" r="20"/></g>
""" + panela() + """
    </g></svg>"""

def celular(modo,icone):
    """O mesmo aparelho. As ações mudam sem cartelas de texto."""
    def figura(nome,x,y,w):
        return f'<g transform="translate({x} {y}) scale({w/108})">'+icone(nome).split('>',1)[1].rsplit('</svg>',1)[0]+'</g>'
    base = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">'
      '<rect width="800" height="450" fill="#deefff"/>'
      '<rect x="46" y="25" width="708" height="400" rx="52" fill="#03295f"/>'
      '<rect x="64" y="43" width="672" height="364" rx="36" fill="#f6fbff"/>'
      '<circle cx="82" cy="225" r="8" fill="#365688"/>')
    if modo=='album':
        conteudo=figura('janelas',192,52,407)
    elif modo=='comparar':
        conteudo=figura('poucas',96,95,295)+figura('janelas',414,95,295)+'<path stroke="#9db6d9" stroke-width="4" d="M400 90V360"/>'
    else:
        raise ValueError(modo)
    return base+conteudo+'</svg>'

def paineis(artes,cenas,icone):
    def uri(svg):
        return 'data:image/svg+xml;base64,'+b64encode(svg.encode()).decode()
    artes['fogao']=uri(cozinha())
    artes['cozinha']=uri(COZINHA)
    artes['balcao']=uri(BALCAO)
    artes['tenis']=uri(icone('tenis').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
    for modo in ('album','comparar'):
        artes['app-'+modo]=uri(celular(modo,icone))
    grupos=[
      [
        "cozinha",
        "cozinha"
      ],
      [
        None,
        None
      ],
      [
        None,
        None,
        [
          "aulas",
          "tablet",
          "totem"
        ],
        [
          "folha",
          "chamada"
        ],
        [
          "chamada"
        ],
        None,
        None
      ],
      [
        None,
        None,
        None,
        "cozinha"
      ],
      [
        "fogao",
        [
          "risco",
          "panela"
        ],
        None
      ],
      [
        [
          "filme",
          "chamada"
        ],
        [
          "chamada"
        ],
        None,
        None,
        [
          "filme",
          "jogar",
          "fala",
          "busca",
          "desenho"
        ],
        None
      ],
      [
        None,
        "cozinha",
        [
          "filme",
          "desenho"
        ],
        [
          "coracao",
          "tablet"
        ],
        None
      ],
      [None,None,['jogar','gato','aviao'],None],
      ['app-album',None,'app-comparar',None],
      ['app-album','app-comparar',None],
      [None,None,None],
      [['janelas','coracao'],None,'app-comparar'],
      [None,None,['mapa'],None],
    ]
    for cena,grupo in zip(cenas,grupos,strict=True):
        for fala,painel in zip(cena['falas'],grupo,strict=True):
            if painel:
                fala['painel']=painel
                if isinstance(painel,list):
                    for key in painel:
                        artes[key]=uri(icone(key).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))
