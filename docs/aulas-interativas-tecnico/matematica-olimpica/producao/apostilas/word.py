"""As apostilas em Word, para quem quer editar.

Rode depois de gerar.ts e imprimir.py: `python word.py construtor familia ...`. A capa vem do PDF, os
desenhos são imagens e o resto é texto e tabela de verdade. Cada aula ocupa as mesmas duas páginas do PDF: o
Word mede, a página cheia é refeita com os desenhos menores, e a sobra vira espaço de resposta.
"""
import json
import re
import sys
from importlib import import_module
from io import BytesIO
from pathlib import Path

import pymupdf
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT, WD_TAB_LEADER
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding='utf-8')
AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[4]
CACHE = RAIZ / '.cache/apostilas'
sys.path[:0] = [str(AQUI.parent), str(AQUI.parent / 'caderno-de-desafios')]
caderno = import_module('word')
assert Path(caderno.__file__).parent != AQUI, 'O Word do Caderno de desafios tem de ser achado antes deste arquivo.'
TINTA, LARGURA = '0F1A33', 17.8
QUEM = {'dede': 'Dedé', 'debinha': 'Debinha', 'zappy': 'Zappy', 'helena': 'Helena', 'julio': 'Júlio', 'andre': 'André', 'debora': 'Débora'}
# O corpo do texto acompanha a letra de cada faixa no PDF.
TAMANHO = {'faisca': 15.5, 'explorador': 12.5, 'construtor': 12.2, 'inventor': 11.6, 'arquiteto': 11, 'visionario': 10.7, 'realizador': 10.7}
# Potência, índice, raiz, fração em pé e negrito: as marcas de `modelo.ts`.
MARCA = re.compile(r'(\*\*)|\^\{([^{}]*)\}|_\{([^{}]*)\}|√\{([^{}]*)\}|\{\{([^{}|]*)\|([^{}|]*)\}\}')


def nome_de(quem):
    return QUEM[quem.split('-')[0]]


def simples(texto):
    """O texto sem as marcas, para título e conferência."""
    texto = re.sub(r'[\^_]\{([^{}]*)\}|√\{([^{}]*)\}', lambda m: m[1] or '√' + (m[2] or ''), texto)
    return limpo(re.sub(r'\{\{([^{}|]*)\|([^{}|]*)\}\}', r'\1/\2', texto))


def conta(p, tipo, partes, tam, negrito, tinta):
    """Fração ou raiz como equação do Word, que se edita como texto."""
    def pedaco(texto):
        r = OxmlElement('m:r')
        if negrito:
            m, s = OxmlElement('m:rPr'), OxmlElement('m:sty')
            s.set(qn('m:val'), 'b')
            m.append(s)
            r.append(m)
        w = OxmlElement('w:rPr')
        fonte = OxmlElement('w:rFonts')
        for lado in ('ascii', 'hAnsi'):
            fonte.set(qn(f'w:{lado}'), 'Cambria Math')
        w.append(fonte)
        for nome, valor in (('color', tinta), ('sz', str(round(tam * 2)))):
            e = OxmlElement(f'w:{nome}')
            e.set(qn('w:val'), valor)
            w.append(e)
        r.append(w)
        x = OxmlElement('m:t')
        x.text = texto
        r.append(x)
        return r

    fora = OxmlElement('m:oMath')
    if tipo == 'raiz':
        dentro = OxmlElement('m:rad')
        pr, some = OxmlElement('m:radPr'), OxmlElement('m:degHide')
        some.set(qn('m:val'), '1')
        pr.append(some)
        dentro.append(pr)
        dentro.append(OxmlElement('m:deg'))
        casas = ['e']
    else:
        dentro, casas = OxmlElement('m:f'), ['num', 'den']
    for casa, texto in zip(casas, partes):
        e = OxmlElement(f'm:{casa}')
        e.append(pedaco(texto))
        dentro.append(e)
    fora.append(dentro)
    p._p.append(fora)


def limpo(texto):
    """As mesmas junções do PDF: o valor com o R$, o número com a unidade e a conta na mesma linha."""
    texto = re.sub(r'R\$ (?=\d)', 'R$\u00a0', texto)
    texto = re.sub(r'(?<!\d)(\d{1,3}) (?=\d{3}(?!\d))', '\\1\u00a0', texto)
    texto = re.sub(r'(\d) (?=(?:cm|m|km|mm|g|kg|mg|mL|L|min|h)\b)', '\\1\u00a0', texto)
    return re.sub(r' ([+−×÷=]) (?=[\d(])', '\u00a0\\1\u00a0', texto)


def escreve(p, texto, tam, negrito=False, tinta='33405C', depois=3, antes=0, letra=None):
    f = p.paragraph_format
    f.space_before, f.space_after, f.line_spacing = Pt(antes), Pt(depois), 1.08
    forte = False

    def corre(pedaco, sobe=None):
        if not pedaco:
            return
        r = p.add_run(pedaco)
        r.font.size, r.font.bold = Pt(tam), negrito or forte
        r.font.color.rgb = RGBColor.from_string(TINTA if forte else tinta)
        if sobe:
            setattr(r.font, sobe, True)
        if letra:
            r.font.name = letra

    texto, onde = limpo(texto), 0
    for m in MARCA.finditer(texto):
        corre(texto[onde : m.start()])
        onde = m.end()
        if m[1]:
            forte = not forte
        elif m[2] is not None:
            corre(m[2], 'superscript')
        elif m[3] is not None:
            corre(m[3], 'subscript')
        else:
            partes = [m[4]] if m[4] is not None else [m[5], m[6]]
            conta(p, 'raiz' if m[4] is not None else 'fração', partes, tam, negrito or forte, TINTA if forte else tinta)
    corre(texto[onde:])
    return p


def fundo(el, cor):
    e = OxmlElement('w:shd')
    for k, v in (('val', 'clear'), ('color', 'auto'), ('fill', cor)):
        e.set(qn(f'w:{k}'), v)
    el.append(e)


def tabela(dono, linhas, larguras, borda='D5DDEE'):
    t = dono.add_table(rows=linhas, cols=len(larguras))
    t.alignment, t.autofit = WD_TABLE_ALIGNMENT.CENTER, False
    caderno.bordas(t, borda)
    for linha in t.rows:
        caderno.inteira(linha)
        for c, w in zip(linha.cells, larguras):
            c.width = Cm(w)
    return t


def pinta(celula, cor):
    fundo(celula._tc.get_or_add_tcPr(), cor)


def grade(t, cor='D5DDEE'):
    """Linhas de dentro da tabela, para o quadro de preencher."""
    caixa = t._tbl.tblPr.find(qn('w:tblBorders'))
    for lado in ('insideH', 'insideV'):
        e = OxmlElement(f'w:{lado}')
        for k, v in {'val': 'single', 'sz': '6', 'space': '0', 'color': cor}.items():
            e.set(qn(f'w:{k}'), v)
        caixa.append(e)


class Livro:
    def __init__(self, nome, menor, folga):
        self.nome, self.menor, self.folga = nome, menor, folga
        self.d = json.loads((CACHE / f'{nome}.json').read_text('utf8'))
        self.pasta = CACHE / f'{nome}-desenhos'
        self.medidas = json.loads((self.pasta / 'medidas.json').read_text('utf8'))
        self.n, self.aluno = 0, 'vez' in self.d['aulas'][0]
        self.tam = TAMANHO.get(nome, 11)
        self.trechos = []  # a primeira linha de cada página que tem de começar no lugar certo
        self.doc = self.comeca()

    def comeca(self):
        doc = Document()
        s = doc.sections[0]
        s.page_width, s.page_height = Cm(21), Cm(29.7)
        s.left_margin = s.right_margin = Cm(1.6)
        s.top_margin, s.bottom_margin, s.footer_distance = Cm(1.3), Cm(1.5), Cm(0.6)
        s.different_first_page_header_footer = True
        doc.core_properties.title, doc.core_properties.author = self.d['titulo'], 'Sistema Zero'
        doc.core_properties.language = 'pt-BR'
        normal = self.estilo_normal = doc.styles['Normal']
        normal.font.name = 'Nunito'
        lingua = OxmlElement('w:lang')
        lingua.set(qn('w:val'), 'pt-BR')
        normal.element.get_or_add_rPr().append(lingua)
        for estilo, tam in (('Heading 1', 20), ('Heading 2', 14.5), ('Heading 3', 12)):
            e = doc.styles[estilo]
            e.font.name, e.font.size, e.font.color.rgb = 'Baloo 2', Pt(tam), RGBColor.from_string(TINTA)
            for tema in ('asciiTheme', 'hAnsiTheme', 'eastAsiaTheme', 'cstheme'):
                e.element.rPr.rFonts.attrib.pop(qn(f'w:{tema}'), None)
        pagina = pymupdf.open(RAIZ / self.d['pasta'] / 'apostila.pdf')[0].get_pixmap(dpi=150)
        capa = CACHE / f'{self.nome}-capa.jpg'
        Image.frombytes('RGB', (pagina.width, pagina.height), pagina.samples).save(capa, quality=88)
        import_module('word-canonico').background_image(doc, capa)
        doc.element.body.find('.//' + qn('wp:docPr')).set('descr', 'Capa: ' + self.d['titulo'])
        self.rodape(s)
        return doc

    def rodape(self, s):
        p = s.footer.paragraphs[0]
        # O estilo do rodapé traz duas paradas de tabulação que jogariam o número no meio.
        p.style = self.estilo_normal
        escreve(p, self.d['rodape'] + '\t', 8.5, tinta='5D6A83', depois=0)
        p.paragraph_format.tab_stops.add_tab_stop(Cm(LARGURA), WD_TAB_ALIGNMENT.RIGHT)
        r = p.add_run()
        r.font.size, r.font.color.rgb = Pt(8.5), RGBColor.from_string('5D6A83')
        for tipo in ('begin', None, 'end'):
            e = OxmlElement('w:fldChar' if tipo else 'w:instrText')
            if tipo:
                e.set(qn('w:fldCharType'), tipo)
            else:
                e.text = 'PAGE'
            r._r.append(e)

    def titulo(self, texto, estilo, cor, antes=0, depois=3, nova=False):
        p = self.doc.add_paragraph(style=estilo)
        f = p.paragraph_format
        f.page_break_before, f.keep_with_next = nova, True
        f.space_before, f.space_after, f.line_spacing = Pt(antes), Pt(depois), 1.0
        p.add_run(simples(texto)).font.color.rgb = RGBColor.from_string(cor)
        if nova:
            self.trechos.append(simples(texto))
        return p

    def texto(self, texto, **o):
        return escreve(self.doc.add_paragraph(), texto, o.pop('tam', self.tam), **o)

    def faixa(self, texto, cor, depois=5, **o):
        """Uma frase num quadro de cor."""
        t = tabela(self.doc, 1, [LARGURA], cor)
        pinta(t.cell(0, 0), cor)
        escreve(t.cell(0, 0).paragraphs[0], texto, o.pop('tam', self.tam), depois=0, **o)
        self.vao(depois)

    def vao(self, pontos):
        p = self.doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = Pt(max(1, pontos))

    def desenho(self, escala):
        self.n += 1
        w, h, descricao = self.medidas[str(self.n)]
        p = self.doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_before, p.paragraph_format.space_after = Pt(2), Pt(3)
        p.paragraph_format.keep_with_next = True
        p.add_run().add_picture(str(self.pasta / f'{self.n}.png'), width=Cm(min(w, LARGURA) * escala))
        # Texto alternativo: quem usa leitor de tela ouve o que está desenhado.
        p._p.find('.//' + qn('wp:docPr')).set('descr', descricao)

    def abertura(self):
        d, (forte, clara) = self.d, [c[1:] for c in self.d['cor']]
        self.titulo('Como usar esta apostila', 'Heading 1', TINTA, nova=True, depois=6)
        self.texto(d['palavras']['lead'], tam=13, depois=8, tinta=TINTA)
        passos = d['palavras']['passos']
        t = tabela(self.doc, -(-len(passos) // 2), [LARGURA / 2] * 2, 'FFFFFF')
        grade(t, 'FFFFFF')
        for i, (a, b) in enumerate(passos):
            c = t.cell(i // 2, i % 2)
            pinta(c, clara)
            escreve(c.paragraphs[0], a, 13.5, True, forte, letra='Baloo 2')
            escreve(c.add_paragraph(), b, 12, depois=6)
        self.vao(12)
        t = tabela(self.doc, 1, [6.5, LARGURA - 6.5], 'FFF6DB')
        for c in t.rows[0].cells:
            pinta(c, 'FFF6DB')
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p = t.cell(0, 0).paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.add_run().add_picture(str(self.pasta / 'quem.png'), height=Cm(9.6))
        p._p.find('.//' + qn('wp:docPr')).set('descr', nome_de(d['quem']))
        escreve(t.cell(0, 1).paragraphs[0], d['palavras']['fala'], 14, depois=0)
        abre = lambda n: 3 + len(d['indice']) + (n - 1) * 2
        if d.get('diario'):
            self.titulo('As aulas e o seu caminho', 'Heading 1', TINTA, nova=True, depois=6)
            self.faixa(d['diario']['lead'], clara)
            t = tabela(self.doc, len(d['aulas']) + 1, [1.3, 6.7, 1.7, 2.6, 5.5])
            grade(t)
            for c, x in zip(t.rows[0].cells, ['Aula', '', 'Página', 'Fiz em', d['diario']['coluna']]):
                pinta(c, clara)
                escreve(c.paragraphs[0], x, 10, True, TINTA, depois=0)
            for i, a in enumerate(d['aulas'], 1):
                linha = t.rows[i]
                linha.height, linha.height_rule = Cm(20.5 / len(d['aulas'])), WD_ROW_HEIGHT_RULE.AT_LEAST
                for c, x, cor in zip(linha.cells, [i, a['titulo'], abre(i)], [forte, TINTA, forte]):
                    escreve(c.paragraphs[0], str(x), 11, True, cor, depois=0)
            return
        # Com poucas aulas por página, o índice cresce para não ficar miúdo no alto da folha.
        folga = len(d['aulas']) / len(d['indice']) < 24
        # Todas as folhas do índice usam a mesma letra: quem decide é a mais cheia.
        maior = max(sum(m['ate'] - m['de'] + 2 for m in modulos) for modulos in d['indice'])
        cresce = (13.5, 6) if maior < 26 else (13, 4) if maior < 29 else (12.4, 2)
        for i, modulos in enumerate(d['indice']):
            self.titulo('O que tem em cada aula' + (' (continuação)' if i else ''), 'Heading 1', TINTA, nova=True, depois=4)
            linhas = []
            for m in modulos:
                linhas.append((m['t'], None, m['cor'][0][1:]))
                linhas += [(f'{n}\t{d["aulas"][n - 1]["titulo"]}', abre(n), m['cor'][0][1:]) for n in range(m['de'], m['ate'] + 1)]
            if i == len(d['indice']) - 1:
                linhas.append(('\tRespostas do “Sua vez”', d['respostasNa'], forte))
            # Uma página cheia aperta a letra, para o índice não passar para a folha seguinte.
            letra, solta = cresce if folga else (10.4, 0.6) if len(linhas) + len(modulos) / 2 < 45 else (9.8, 0.2)
            for texto, pagina, cor in linhas:
                if pagina is None:
                    self.texto(texto, tam=letra + 1.6, negrito=True, tinta=cor, antes=(10 if maior < 29 else 8) if folga else 4, depois=3 if folga else 1, letra='Baloo 2')
                    continue
                p = self.texto(texto, tam=letra, negrito=True, tinta=TINTA, depois=solta)
                p.paragraph_format.tab_stops.add_tab_stop(Cm(0.9))
                p.paragraph_format.tab_stops.add_tab_stop(Cm(LARGURA), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
                escreve(p, f'\t{pagina}', letra, True, cor, depois=solta)

    def frente(self, a, n, forte, clara):
        e = self.menor.get(len(self.trechos), 1)
        self.titulo(f'{n}. {a["titulo"]}', 'Heading 1', forte, nova=True, depois=5)
        self.faixa(('**A ideia.** ' if self.aluno else '') + a['ideia'], clara)
        for b in a['partes']:
            self.titulo(b['t'], 'Heading 2', forte, antes=3, depois=1)
            for x in b['antes']:
                self.texto(x)
            if b.get('problema'):
                self.faixa(b['problema'], 'FFF6DB', negrito=True, tinta=TINTA, depois=2)
            self.desenho(e)
            for x in b['depois']:
                self.texto(x)

    def rosto(self, quem):
        """O rosto redondo do PDF, sobre a cor da fala."""
        foto = Image.open(self.pasta / f'{quem}.png').convert('RGB')
        lado = min(foto.size)
        foto = foto.crop((0, 0, lado, lado))
        mascara = Image.new('L', (lado * 4, lado * 4), 0)
        ImageDraw.Draw(mascara).ellipse((8, 8, lado * 4 - 8, lado * 4 - 8), fill=255)
        redonda = Image.composite(foto, Image.new('RGB', foto.size, '#FFF1EE'), mascara.resize(foto.size, Image.Resampling.LANCZOS))
        arquivo = BytesIO()
        redonda.save(arquivo, 'PNG')
        arquivo.seek(0)
        return arquivo

    def verso_do_aluno(self, a, n, forte, clara):
        k = len(self.trechos)
        e, sobra = self.menor.get(k, 0.92), self.folga.get(k, 0)
        g = a['engano']
        self.titulo(g['t'], 'Heading 2', 'C03B2B', nova=True, depois=4)
        t = tabela(self.doc, 1, [1.9, LARGURA - 1.9], 'FFF1EE')
        for c in t.rows[0].cells:
            pinta(c, 'FFF1EE')
            c.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        t.cell(0, 0).paragraphs[0].add_run().add_picture(self.rosto(g['quem']), width=Cm(1.35))
        t.cell(0, 0).paragraphs[0]._p.find('.//' + qn('wp:docPr')).set('descr', nome_de(g['quem']))
        escreve(t.cell(0, 1).paragraphs[0], f'{nome_de(g["quem"])}: “{g["diz"]}”', self.tam, True, TINTA, depois=0)
        self.vao(3)
        self.desenho(e)
        for x in g['p']:
            self.texto(x)
        self.vao(3)
        self.faixa('**Lembre.** ' + a['lembre'], 'FFEEB8', negrito=True, tinta=TINTA)
        self.titulo('Sua vez', 'Heading 2', forte, antes=2, depois=3)
        for i, v in enumerate(a['vez'], 1):
            p = self.texto(f'{i}. {v["p"]}', negrito=True, tinta=TINTA)
            p.paragraph_format.keep_with_next = True
            if v.get('fig'):
                self.desenho(e)
            for j in range(v.get('linhas', 1)):
                p = self.texto(('' if j else v.get('onde', 'Resposta:')) + '\t', tam=10.4, tinta='5D6A83', depois=5, antes=(4 if v.get('fig') or j else 14) + sobra)
                p.paragraph_format.tab_stops.add_tab_stop(Cm(LARGURA), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.LINES)
        self.vao(3)
        self.faixa(a['convite'], clara, tam=11, depois=0)

    def verso_do_adulto(self, a, n, forte, clara):
        sobra = self.folga.get(len(self.trechos), 0)
        self.titulo('Guarde isto', 'Heading 2', forte, nova=True, depois=4)
        t = tabela(self.doc, 1, [LARGURA / 3] * 3, 'FFFFFF')
        grade(t, 'FFFFFF')
        for c, (x, y) in zip(t.rows[0].cells, a['guarde']):
            pinta(c, clara)
            escreve(c.paragraphs[0], x, 12, True, forte, letra='Baloo 2', depois=1)
            escreve(c.add_paragraph(), y, 10.2)
        self.titulo('Dois casos para decidir', 'Heading 2', forte, antes=8, depois=4)
        t = tabela(self.doc, 1, [LARGURA / 2] * 2)
        grade(t)
        for c, x in zip(t.rows[0].cells, a['casos']):
            escreve(c.paragraphs[0], x['caso'], 10.2)
            escreve(c.add_paragraph(), x['pergunta'], 10.2, True, TINTA)
            escreve(c.add_paragraph(), x['r'], 10.2)
        s = a['semana']
        self.titulo(s['t'], 'Heading 2', forte, antes=8, depois=3)
        for i, x in enumerate(s['passos'], 1):
            self.texto(f'{i}. {x}' if len(s['passos']) > 1 else x)
        q = s['quadro']
        # As larguras do PDF: milímetros fixos e o resto repartido.
        partes = q.get('larguras', ' '.join(['1fr'] * len(q['cab']))).split()
        fixo = sum(float(x[:-2]) / 10 for x in partes if x.endswith('mm'))
        frs = sum(float(x[:-2]) for x in partes if x.endswith('fr'))
        larguras = [float(x[:-2]) / 10 if x.endswith('mm') else (LARGURA - fixo) * float(x[:-2]) / frs for x in partes]
        self.vao(3)
        t = tabela(self.doc, len(q['linhas']) + 1, larguras)
        grade(t)
        for c, x in zip(t.rows[0].cells, q['cab']):
            pinta(c, clara)
            escreve(c.paragraphs[0], x, 10, True, TINTA, depois=0)
        for linha, l in zip(t.rows[1:], q['linhas']):
            linha.height, linha.height_rule = Cm(1 + sobra / len(q['linhas'])), WD_ROW_HEIGHT_RULE.AT_LEAST
            for i, (c, x) in enumerate(zip(linha.cells, l)):
                escreve(c.paragraphs[0], x, 10, i == 0, '33405C' if i else TINTA, depois=0)
        self.vao(5)
        self.faixa('**Deu certo se:** ' + a['sinal'], 'E0F4EA', depois=0)

    def respostas(self, cores):
        s = self.doc.add_section(WD_SECTION.NEW_PAGE)
        s.different_first_page_header_footer = False
        self.titulo('Respostas do “Sua vez”', 'Heading 1', TINTA, depois=4)
        self.trechos.append('Respostas do “Sua vez”')
        self.faixa(self.d.get('antesDasRespostas', 'Resolva primeiro. Depois confira aqui. Se deu diferente, volte à aula e ache onde o caminho mudou.'), self.d['cor'][1][1:])
        s = self.doc.add_section(WD_SECTION.CONTINUOUS)
        colunas = s._sectPr.find(qn('w:cols'))
        if colunas is None:
            colunas = OxmlElement('w:cols')
            s._sectPr.append(colunas)
        colunas.set(qn('w:num'), '2')
        colunas.set(qn('w:space'), '450')
        letra = min(11, max(10, self.tam - 1.1))
        for n, a in enumerate(self.d['aulas'], 1):
            self.titulo(f'Aula {n}', 'Heading 3', cores(n)[0], antes=5, depois=1)
            for i, v in enumerate(a['vez'], 1):
                p = self.texto(f'**{i}.** {v["r"]}', tam=letra, depois=1)
                p.paragraph_format.keep_together = True
                p.paragraph_format.keep_with_next = i < len(a['vez'])

    def monta(self):
        def cores(n):
            m = next(m for m in self.d['modulos'] if m['de'] <= n <= m['ate'])
            return [c[1:] for c in m['cor']]

        self.abertura()
        for n, a in enumerate(self.d['aulas'], 1):
            self.frente(a, n, *cores(n))
            (self.verso_do_aluno if self.aluno else self.verso_do_adulto)(a, n, *cores(n))
        if self.aluno:
            self.respostas(cores)
        assert self.n == len(self.medidas), f'{self.n} desenhos no Word, {len(self.medidas)} no PDF'
        return self.doc


def medidas(pdf, trechos):
    """Quantas páginas cada trecho ocupa e quantos centímetros sobram embaixo dele."""
    achados = []
    for i, pagina in enumerate(pymupdf.open(pdf)):
        if not i:
            continue
        linhas = [
            (l['bbox'][3], ''.join(x['text'] for x in l['spans']).strip())
            for b in pagina.get_text('dict')['blocks']
            for l in b.get('lines', [])
        ]
        fim = max([l[0] for l in linhas if l[0] < pagina.rect.height - 40] + [d['rect'].y1 for d in pagina.get_drawings() if d['rect'].y1 < pagina.rect.height - 34] or [0])
        sobra = (pagina.rect.height - 1.5 / 2.54 * 72 - fim) / 72 * 2.54
        corrido = ' '.join(' '.join(x[1] for x in sorted(linhas)).split()).replace('\u00a0', ' ')
        quer = trechos[len(achados)].replace('\u00a0', ' ') if len(achados) < len(trechos) else None
        if quer and corrido.startswith(quer):
            achados.append([1, sobra])
        else:
            achados[-1][0] += 1
            achados[-1][1] = sobra
    assert len(achados) == len(trechos), f'{pdf.name}: {len(achados)} de {len(trechos)} trechos achados; faltou {trechos[len(achados)]}'
    return achados


def main(nomes):
    ruim = 0
    for nome in nomes:
        menor, folga = {}, {}
        for volta in range(8):
            livro = Livro(nome, menor, folga)
            saida = RAIZ / livro.d['pasta'] / 'apostila.docx'
            caderno.grava(livro.monta(), saida)
            caderno.CACHE = CACHE
            feito = caderno.no_word([saida])[0]
            achados = medidas(feito, livro.trechos)
            # As respostas podem ocupar mais de uma página: elas são o último trecho.
            cheios = [k for k, (n, _) in enumerate(achados) if n > 1 and not (livro.aluno and k == len(achados) - 1)]
            print(nome, 'volta', volta + 1, len(pymupdf.open(feito)), 'páginas; cheias:', cheios)
            if volta and not cheios:
                break
            for k in cheios:
                if folga.pop(k, 0) <= 0:
                    menor[k] = menor.get(k, 1) - 0.08
            if not volta:
                # Um centímetro e pouco de reserva, para quem abrir sem as fontes da apostila.
                folga = {k: max(0, s - 1.6) * (1 if not livro.aluno else 28.35 / 4) for k, (n, s) in enumerate(achados) if n == 1}
        ruim += len(cheios)
        print(nome, f'{saida.stat().st_size // 1024} KB;', len(cheios), 'páginas com problema; menor desenho', round(min(menor.values(), default=1), 2))
    return ruim


if __name__ == '__main__':
    if not sys.argv[1:]:
        sys.exit('Diga quais: por exemplo, explorador familia professores.')
    sys.exit(1 if main(sys.argv[1:]) else 0)
