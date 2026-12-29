"""Identificação visual da primeira aula. Execute este arquivo para atualizar a arte."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ART = ROOT / 'art/aulas/estudio'

PESSOAS = {
    'helena': ('Helena Oliveira', 'Educadora e engenheira de software'),
    'julio': ('Júlio Felipe', 'Pedagogo'),
    'vivianne': ('Vivianne Lima', 'Psicóloga da Laopa'),
}

def identificacao(pessoa):
    nome, formacao = PESSOAS[pessoa]
    return dict(nome=nome, formacao=formacao, arte=f'identificacao-pais-{pessoa}.svg',
                duracaoS=5, x=616, y=640, largura=1220, altura=230)

def aplicar(clipes):
    # Somente o primeiro clipe próprio. A numeração das aulas de Finanças recomeça.
    primeiro = clipes[0]
    assert primeiro['aula'] == 1
    # A cena pode abrir com a família. A identificação acompanha a primeira
    # fala de quem apresenta, sem cobrir o diálogo de outros personagens.
    inicio = primeiro['eventos'][0]
    if inicio.get('pose') == 'falando' and inicio.get('alvo') != primeiro['locutor']:
        inicio = next(e for e in primeiro['eventos'] if e.get('alvo') == primeiro['locutor'])
    primeiro['identificacaoVisual'] = {
        **identificacao(primeiro['locutor']),
        'ancora': inicio['ancora'],
    }

def gerar_arte():
    from fontTools.ttLib import TTFont
    from fontTools.pens.svgPathPen import SVGPathPen
    from fontTools.pens.transformPen import TransformPen
    from fontTools.pens.roundingPen import RoundingPen

    fontes = ROOT / 'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes'
    titulo = TTFont(fontes / 'Baloo2-Bold.ttf')
    texto = TTFont(fontes / 'Nunito-Bold.ttf')

    def linha(fonte, frase, tamanho, base, cor):
        glifos = fonte.getGlyphSet()
        mapa = fonte.getBestCmap()
        letras = [glifos[mapa[ord(c)]] for c in frase]
        escala = min(tamanho / fonte['head'].unitsPerEm, 1108 / sum(g.width for g in letras))
        assert escala * fonte['head'].unitsPerEm >= 56
        x = 66
        pen = SVGPathPen(glifos)
        for glifo in letras:
            glifo.draw(TransformPen(RoundingPen(pen), (escala, 0, 0, -escala, x, base)))
            x += glifo.width * escala
        return f'<path fill="{cor}" d="{pen.getCommands()}"/>'

    for pessoa, (nome, formacao) in PESSOAS.items():
        info = identificacao(pessoa)
        svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1220 230" role="img" aria-labelledby="nome formacao">
<title id="nome">{nome}</title><desc id="formacao">{formacao}</desc>
<rect x="3" y="3" width="1214" height="224" rx="38" fill="#142e56" stroke="#fffef8" stroke-width="6"/>
<rect x="27" y="37" width="12" height="156" rx="6" fill="#ffbf42"/>
{linha(titulo, nome, 88, 99, '#fffef8')}
{linha(texto, formacao, 65, 178, '#baf5e8')}
</svg>
"""
        (ART / info['arte']).write_text(svg, encoding='utf8', newline='\n')

if __name__ == '__main__':
    gerar_arte()
