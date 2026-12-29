"""O Caderno de desafios e as Resoluções em Word, para quem quer editar.

Rode depois de gerar.ts e imprimir.py: `python word.py construtor ...`. A capa vem do PDF, e o resto é
texto e tabela de verdade. Cada jogo cabe em uma página: o Word mede, e a página cheia é refeita mais justa.
"""
import json
import subprocess
import sys
from io import BytesIO
from pathlib import Path

import pymupdf
from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from PIL import Image

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[4]
CACHE = RAIZ / '.cache/caderno-de-desafios'
FONTES = AQUI.parents[1] / 'assets/fontes'
sys.path.insert(0, str(AQUI.parent))
NOMES = {
    'construtor': 'Construtor',
    'inventor': 'Inventor',
    'arquiteto': 'Arquiteto',
    'visionario': 'Visionário',
    'realizador': 'Realizador',
}
NIVEIS = {
    'basico': ('Básico', '1D5BD8', 'A ideia principal de cada assunto, com números menores.'),
    'intermediario': ('Intermediário', '0B7A4B', 'Problemas com mais de um passo.'),
    'avancado': ('Avançado', '6C35C9', 'Desafios no estilo das olimpíadas, para testar, justificar e generalizar.'),
}
LETRAS = 'ABCDEFGH'
TINTA = RGBColor.from_string('14213D')
LARGURA = 17.8


def cor(nivel):
    return RGBColor.from_string(NIVEIS[nivel][1])


def bordas(tabela, tom='D5DDEE'):
    pr = tabela._tbl.tblPr
    caixa = OxmlElement('w:tblBorders')
    for lado in ('top', 'left', 'bottom', 'right'):
        e = OxmlElement(f'w:{lado}')
        for k, v in {'val': 'single', 'sz': '6', 'space': '0', 'color': tom}.items():
            e.set(qn(f'w:{k}'), v)
        caixa.append(e)
    pr.append(caixa)
    margem = OxmlElement('w:tblCellMar')
    for lado, tam in {'top': 60, 'left': 120, 'bottom': 60, 'right': 120}.items():
        e = OxmlElement(f'w:{lado}')
        e.set(qn('w:w'), str(tam))
        e.set(qn('w:type'), 'dxa')
        margem.append(e)
    pr.append(margem)


def inteira(linha):
    linha._tr.get_or_add_trPr().append(OxmlElement('w:cantSplit'))


def escreve(p, texto, tam, negrito=False, tinta=TINTA, antes=0, depois=2):
    p.paragraph_format.space_before = Pt(antes)
    p.paragraph_format.space_after = Pt(depois)
    p.paragraph_format.line_spacing = 1.08
    r = p.add_run(texto.replace('R$ ', 'R$\u00a0'))
    r.font.size = Pt(tam)
    r.font.bold = negrito
    r.font.color.rgb = tinta
    return p


def opcoes(celula, q, tam, tinta):
    """Opção curta vai lado a lado, como no PDF; a comprida ocupa a linha."""
    itens = [(LETRAS[i], o) for i, o in enumerate(q['opcoes'])]
    juntas = 2 if q['tipo'] == 'escolha' and all(len(o) <= 24 for _, o in itens) else 1
    for i in range(0, len(itens), juntas):
        p = escreve(celula.add_paragraph(), '', tam, depois=1)
        p.paragraph_format.tab_stops.add_tab_stop(Cm(4.4))
        for n, (letra, texto) in enumerate(itens[i : i + juntas]):
            r = p.add_run(('\t' if n else '') + f'{letra}) ')
            r.font.size, r.font.bold, r.font.color.rgb = Pt(tam), True, tinta
            r = p.add_run(texto.replace('R$ ', 'R$\u00a0'))
            r.font.size, r.font.color.rgb = Pt(tam), TINTA


def onde(q):
    return {'escolha': 'Letra: ______', 'ordem': 'Ordem: ' + ' , '.join(['____'] * len(q['opcoes'])), 'aberta': ''}.get(
        q['tipo'], 'Resposta: ______________'
    )


def rodada(doc, n, r, nivel, aperto, folga):
    tam, menor, tinta = 11 - aperto * 0.7, 9.8 - aperto * 0.6, cor(nivel)
    q, outra = r['principal'], r['outra']
    t = doc.add_table(rows=1, cols=2)
    t.alignment, t.autofit = WD_TABLE_ALIGNMENT.CENTER, False
    bordas(t)
    a, b = t.rows[0].cells
    if r['foto']:
        a.width, b.width = Cm(7), Cm(LARGURA - 7)
        with Image.open(r['foto']) as im:
            altura = min(3.3 - aperto * 0.5, 6.4 * im.height / im.width)
        p = a.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(r['foto'], height=Cm(altura))
        p.paragraph_format.space_after = Pt(0)
    else:
        b = a.merge(b)
    escreve(b.paragraphs[0], f'{n}ª rodada', 9, True, tinta)
    for linha in q['pergunta'].split('\n'):
        if linha.strip():
            escreve(b.add_paragraph(), linha, tam, True)
    opcoes(b, q, menor, tinta)
    vazia = t.add_row()
    c = vazia.cells[0].merge(vazia.cells[1])
    vazia.height, vazia.height_rule = Cm(max(0.8, 1.9 - aperto * 0.55) + folga), WD_ROW_HEIGHT_RULE.AT_LEAST
    c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.BOTTOM
    escreve(c.paragraphs[0], onde(q), 9.5, True).alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if outra:
        linha = t.add_row()
        c = linha.cells[0].merge(linha.cells[1])
        p = escreve(c.paragraphs[0], 'Outro caso. ', menor, True, tinta)
        x = p.add_run(' '.join(outra['pergunta'].split()).replace('R$ ', 'R$\u00a0'))
        x.font.size, x.font.color.rgb = Pt(menor), TINTA
        opcoes(c, outra, menor - 0.3, tinta)
        if onde(outra):
            escreve(c.add_paragraph(), onde(outra), 9, True).alignment = WD_ALIGN_PARAGRAPH.RIGHT
    for linha in t.rows:
        inteira(linha)
        # As linhas da rodada ficam juntas: ela não se parte entre duas páginas.
        for celula in linha.cells:
            for p in celula.paragraphs:
                p.paragraph_format.keep_with_next = linha is not t.rows[-1]
    vao = doc.add_paragraph()
    vao.paragraph_format.space_after = Pt(0)
    vao.paragraph_format.line_spacing = Pt(5)


def comeca(faixa, livro, titulo):
    """Documento com a capa do PDF na primeira página e o rodapé nas outras."""
    from importlib import import_module

    doc = Document()
    s = doc.sections[0]
    s.page_width, s.page_height = Cm(21), Cm(29.7)
    s.left_margin = s.right_margin = Cm(1.6)
    s.top_margin, s.bottom_margin, s.footer_distance = Cm(1.3), Cm(1.4), Cm(0.6)
    s.different_first_page_header_footer = True
    doc.core_properties.title = f'{titulo} de Matemática: {NOMES[faixa]}'
    doc.core_properties.author = 'Sistema Zero'
    doc.core_properties.language = 'pt-BR'
    normal = doc.styles['Normal']
    normal.font.name = 'Nunito'
    lingua = OxmlElement('w:lang')
    lingua.set(qn('w:val'), 'pt-BR')
    normal.element.get_or_add_rPr().append(lingua)
    for nome, tam in (('Heading 1', 22), ('Heading 2', 17)):
        e = doc.styles[nome]
        e.font.name, e.font.size, e.font.color.rgb = 'Baloo 2', Pt(tam), TINTA
        e.element.rPr.rFonts.set(qn('w:asciiTheme'), 'Baloo 2')
        for tema in ('asciiTheme', 'hAnsiTheme', 'eastAsiaTheme', 'cstheme'):
            e.element.rPr.rFonts.attrib.pop(qn(f'w:{tema}'), None)
        e.paragraph_format.space_before, e.paragraph_format.space_after = Pt(0), Pt(4)
    pdf = RAIZ / f'docs/aulas-interativas/{faixa}/matematica-olimpica/materiais/{livro}.pdf'
    pagina = pymupdf.open(pdf)[0].get_pixmap(dpi=150)
    im = Image.frombytes('RGB', (pagina.width, pagina.height), pagina.samples)
    capa = CACHE / f'{faixa}-{livro}-capa.jpg'
    im.save(capa, quality=85)
    import_module('word-canonico').background_image(doc, capa)
    rodape = s.footer.paragraphs[0]
    escreve(rodape, f'{titulo} · Matemática · {NOMES[faixa]}    ', 8.5, tinta=RGBColor.from_string('5B6784'))
    r = rodape.add_run()
    r.font.size = Pt(8.5)
    for tipo, texto in (('begin', None), (None, 'PAGE'), ('end', None)):
        e = OxmlElement('w:fldChar' if tipo else 'w:instrText')
        if tipo:
            e.set(qn('w:fldCharType'), tipo)
        else:
            e.text = texto
        r._r.append(e)
    return doc


def titulo(doc, texto, nivel, estilo, pagina_nova=True):
    p = doc.add_paragraph(style=estilo)
    p.paragraph_format.page_break_before = pagina_nova
    p.paragraph_format.keep_with_next = True
    p.add_run(texto).font.color.rgb = cor(nivel) if nivel else TINTA
    return p


def atividades(faixa, jogos, apertos, folgas):
    doc = comeca(faixa, 'atividades', 'Caderno de desafios')
    titulo(doc, 'Como usar este caderno', None, 'Heading 1')
    for forte, texto in (
        ('', f'Este caderno acompanha os jogos de Matemática do {NOMES[faixa]}. A prática principal é na tela, onde você testa a ideia e vê o que acontece. Use o caderno para rever um jogo ou praticar mais.'),
        ('Escolha o jogo. ', 'O número e o nome são os mesmos da biblioteca. Vá do Básico ao Avançado.'),
        ('Faça as três rodadas. ', 'Elas sobem um degrau de cada vez. Use o espaço para desenhar, montar a conta ou explicar.'),
        ('Tente outro caso. ', 'Depois da rodada, faça o outro caso sem olhar o que você já escreveu. A ideia é a mesma.'),
        ('Confira depois. ', 'As respostas ficam no caderno de Resoluções. Errou? Leia a explicação e refaça com os números da rodada.'),
    ):
        p = escreve(doc.add_paragraph(), forte, 12, True, cor('basico'), depois=8)
        r = p.add_run(texto)
        r.font.size, r.font.color.rgb = Pt(12), TINTA
    for nivel, (nome, _, resumo) in NIVEIS.items():
        lista = [j for j in jogos if j['nivel'] == nivel]
        titulo(doc, nome, nivel, 'Heading 1')
        escreve(doc.add_paragraph(), f'{resumo} São {len(lista)} jogos, com três rodadas cada um.', 12, depois=8)
        for j in lista:
            escreve(doc.add_paragraph(), f'{j["numero"]}. {j["titulo"]}', 11, depois=1 if len(lista) > 36 else 3)
        for j in lista:
            titulo(doc, f'{j["numero"]}. {j["titulo"]}', nivel, 'Heading 2')
            for n, r in enumerate(j['rodadas'], 1):
                rodada(doc, n, r, nivel, apertos.get((nivel, j['numero']), 0), folgas.get((nivel, j['numero']), 0))
    return doc


def resolucoes(faixa, jogos):
    doc = comeca(faixa, 'resolucoes', 'Resoluções')
    for nivel, (nome, _, _) in NIVEIS.items():
        titulo(doc, nome, nivel, 'Heading 1')
        for j in (j for j in jogos if j['nivel'] == nivel):
            titulo(doc, f'{j["numero"]}. {j["titulo"]}', nivel, 'Heading 2', False).runs[0].font.size = Pt(13)
            linhas = [
                (rotulo, q)
                for n, r in enumerate(j['rodadas'], 1)
                for rotulo, q in ((f'{n}ª rodada. ', r['principal']), ('Outro caso. ', r['outra']))
                if q
            ]
            for i, (rotulo, q) in enumerate(linhas):
                p = escreve(doc.add_paragraph(), rotulo, 10, True, cor(nivel), depois=6 if i == len(linhas) - 1 else 2)
                p.paragraph_format.keep_together = True
                p.paragraph_format.keep_with_next = i < len(linhas) - 1
                r = p.add_run((q['resposta'] or 'Só na tela').replace('R$ ', 'R$\u00a0') + ('' if q['resposta'].endswith('.') else '.') + ' ')
                r.font.size, r.font.bold, r.font.color.rgb = Pt(10), q['tipo'] != 'aberta', TINTA
                if q['explicacao']:
                    r = p.add_run(' '.join(q['explicacao'].split()).replace('R$ ', 'R$\u00a0'))
                    r.font.size, r.font.color.rgb = Pt(10), TINTA
    return doc


def no_word(arquivos):
    """Abre cada .docx no Word, só para medir, e devolve o PDF que ele faz."""
    pedido = CACHE / f'{arquivos[0].parents[2].name}-word.json'
    pedido.write_text(json.dumps([[str(a), str(CACHE / (a.parents[2].name + '-' + a.stem + '-word.pdf'))] for a in arquivos]), 'utf8')
    subprocess.run(
        ['powershell', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', str(AQUI / 'medir-no-word.ps1'), str(pedido), str(FONTES)],
        check=True,
        capture_output=True,
        timeout=280,
    )
    return [Path(b) for _, b in json.loads(pedido.read_text('utf8'))]


def medidas(pdf, jogos):
    """Quantas páginas cada jogo ocupa, e quantos centímetros sobram embaixo na última."""
    ordem = [(j['nivel'], j['numero']) for j in jogos]
    inicios = [f'{j["numero"]}. {j["titulo"]}' for j in jogos]
    achados, atual = {}, None
    for pagina in pymupdf.open(pdf):
        linhas = [
            (linha['bbox'][3], ''.join(t['text'] for t in linha['spans']).strip())
            for bloco in pagina.get_text('dict')['blocks']
            for linha in bloco.get('lines', [])
        ]
        # O rodapé fica nos últimos 1,6 cm.
        linhas = sorted(x for x in linhas if x[1] and x[0] < pagina.rect.height - 45)
        if not linhas:
            continue
        if linhas[0][1] in ('Básico', 'Intermediário', 'Avançado', 'Como usar este caderno'):
            atual = None
        elif len(achados) < len(ordem) and linhas[0][1] == inicios[len(achados)]:
            atual = ordem[len(achados)]
            achados[atual] = [0, 0]
        if atual:
            achados[atual][0] += 1
            achados[atual][1] = (pagina.rect.height - 40 - linhas[-1][0]) / 72 * 2.54
    assert len(achados) == len(ordem), f'{pdf.name}: {len(achados)} de {len(ordem)} jogos achados'
    return achados


def grava(doc, caminho):
    memoria = BytesIO()
    doc.save(memoria)
    caminho.write_bytes(memoria.getvalue())


def main():
    for faixa in sys.argv[1:]:
        jogos = json.loads((CACHE / f'{faixa}.json').read_text('utf8'))
        pasta = RAIZ / f'docs/aulas-interativas/{faixa}/matematica-olimpica/materiais'
        guia, resp = pasta / 'atividades.docx', pasta / 'resolucoes.docx'
        grava(resolucoes(faixa, jogos), resp)
        apertos, folgas = {}, {}
        for volta in range(4):
            grava(atividades(faixa, jogos, apertos, folgas), guia)
            feito = no_word([guia] if volta else [guia, resp])
            achados = medidas(feito[0], jogos)
            demais = [k for k, (n, _) in achados.items() if n > 1]
            if volta and not demais:
                break
            for k in demais:
                # Jogo com muito texto: primeiro perde a folga, depois diminui um pouco.
                if folgas.pop(k, 0) <= 0:
                    apertos[k] = apertos.get(k, 0) + 1
            if not volta:
                # A sobra vira espaço de resolução, com reserva para quem abrir com outra letra.
                folgas = {k: max(0, (sobra - 1.4) / 3) for k, (n, sobra) in achados.items() if n == 1}
        print(
            faixa,
            f'atividades {len(pymupdf.open(feito[0]))} páginas {guia.stat().st_size // 1024} KB;',
            f'{len(apertos)} apertadas; {len(demais)} em duas páginas {demais or ""};',
            f'resoluções {len(pymupdf.open(CACHE / f"{faixa}-resolucoes-word.pdf"))} páginas',
        )


if __name__ == '__main__':
    main()
