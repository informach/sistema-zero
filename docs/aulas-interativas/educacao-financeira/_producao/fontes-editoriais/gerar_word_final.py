from pathlib import Path
from docx import Document
from docx.shared import Pt,RGBColor,Cm
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from visual_educacao import BASE,generate_word,make_fonts,embed_fonts

def admin_documents():
    # Reutiliza somente as funções de conversão, evitando executar o lote antigo.
    import ast
    path=BASE/'autoria/gerar_entrega.py';tree=ast.parse(path.read_text(encoding='utf-8'))
    definitions=[n for n in tree.body if isinstance(n,(ast.Import,ast.ImportFrom,ast.FunctionDef)) and (not isinstance(n,ast.ImportFrom) or n.module not in ['conteudos','perfis'])]
    namespace={};exec(compile(ast.Module(body=definitions,type_ignores=[]),str(path),'exec'),namespace)
    fonts=make_fonts()
    for source in BASE.glob('0[0-8]-*.md'):
        target=BASE/'documentos'/('Equipe-'+source.stem+'.docx')
        namespace['md_docx'](source.read_text(encoding='utf-8'),target)
        doc=Document(target)
        for name in ['Normal','Body Text']:
            style=doc.styles[name];style.font.name='Nunito';style.font.size=Pt(10.5);style.paragraph_format.keep_together=False
        for name in ['Title','Heading 1','Heading 2','Heading 3']:
            style=doc.styles[name];style.font.name='Baloo 2';style.font.color.rgb=RGBColor.from_string('0A2A7A')
        for style in doc.styles:
            for node in style.element.findall('.//'+qn('w:rFonts')):
                for attr in ['asciiTheme','hAnsiTheme','eastAsiaTheme','cstheme']:node.attrib.pop(qn('w:'+attr),None)
        for sec in doc.sections:
            sec.header.paragraphs[0].text='SISTEMA ZERO  /  EQUIPE DE PRODUÇÃO'
            sec.top_margin=Cm(2.7);sec.header_distance=Cm(0.8)
            sec.header.paragraphs[0].paragraph_format.space_after=Pt(0)
            for run in sec.header.paragraphs[0].runs:run.font.name='Nunito';run.font.size=Pt(8.5)
            sec.bottom_margin=Cm(2.8);sec.footer_distance=Cm(1)
        if source.stem.startswith(('02-','06-')):
            sec=doc.sections[0];sec.page_width=Cm(29.7);sec.page_height=Cm(21);sec.left_margin=sec.right_margin=Cm(1.4)
        for table in doc.tables:
            for i,row in enumerate(table.rows):
                for cell in row.cells:
                    for p in cell.paragraphs:
                        for r in p.runs:r.font.name='Nunito';r.font.size=Pt(8.5)
                    if i==0:
                        pr=cell._tc.get_or_add_tcPr();shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E2EBFF');pr.append(shade)
        doc.save(target);embed_fonts(target,fonts)
    print('Nove documentos de equipe editáveis com tipografia da identidade.')

if __name__=='__main__':generate_word();admin_documents()
