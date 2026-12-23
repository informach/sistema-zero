"""Word editável com capa canônica e seções/cards adaptados à faixa, com rodapé reservado."""
from pathlib import Path
import json,copy
from PIL import Image
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.section import WD_SECTION_START
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from gerar_conteudo import ROOT,COMMON,BANDS,dump

def background_image(doc,path):
    p=doc.add_paragraph();p.paragraph_format.space_before=Pt(0);p.paragraph_format.space_after=Pt(0)
    p.paragraph_format.line_spacing=Pt(1);run=p.add_run();run.font.size=Pt(1)
    inline=run.add_picture(str(path),width=Cm(21),height=Cm(29.7))._inline
    anchor=OxmlElement('wp:anchor')
    for k,v in dict(distT='0',distB='0',distL='0',distR='0',simplePos='0',relativeHeight='0',behindDoc='1',locked='0',layoutInCell='1',allowOverlap='1').items():anchor.set(k,v)
    sp=OxmlElement('wp:simplePos');sp.set('x','0');sp.set('y','0');anchor.append(sp)
    for axis in ['H','V']:
        pos=OxmlElement('wp:position'+axis);pos.set('relativeFrom','page');off=OxmlElement('wp:posOffset');off.text='0';pos.append(off);anchor.append(pos)
    anchor.append(copy.deepcopy(inline.find(qn('wp:extent'))))
    anchor.append(OxmlElement('wp:wrapNone'))
    for tag in ['wp:docPr','wp:cNvGraphicFramePr','a:graphic']:
        e=inline.find(qn(tag))
        if e is not None:anchor.append(copy.deepcopy(e))
    inline.getparent().replace(inline,anchor)

def set_cell(cell,color):
    pr=cell._tc.get_or_add_tcPr();shade=OxmlElement('w:shd');shade.set(qn('w:fill'),color);pr.append(shade)
    margins=OxmlElement('w:tcMar')
    for side in ['top','left','bottom','right']:
        e=OxmlElement('w:'+side);e.set(qn('w:w'),'90');e.set(qn('w:type'),'dxa');margins.append(e)
    pr.append(margins)

def text_card(doc,text,size,kind='blue'):
    colors={'blue':'E8F2FB','yellow':'FFF4DC','green':'E3F3EA','plain':'FFFFFF'}
    table=doc.add_table(rows=1,cols=1);table.autofit=False;table.columns[0].width=Cm(17.7)
    row=table.rows[0];pr=row._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
    cell=row.cells[0];set_cell(cell,colors[kind]);p=cell.paragraphs[0]
    p.paragraph_format.space_after=Pt(2);p.paragraph_format.line_spacing=1.25
    r=p.add_run(text);r.font.size=Pt(size);r.font.color.rgb=RGBColor.from_string('20334B')
    gap=doc.add_paragraph();gap.paragraph_format.space_after=Pt(2);gap.paragraph_format.space_before=Pt(0);gap.paragraph_format.line_spacing=Pt(2);gap.add_run().font.size=Pt(2)

def main():
    index=json.loads((COMMON/'pesquisa/html-gerados.json').read_text(encoding='utf8'));results=[]
    for book in index:
        pdf=ROOT/book['output'];data=json.loads((ROOT/book['conteudo']).read_text(encoding='utf8'));pages=json.loads(pdf.with_name(book['stem']+'.paginacao.json').read_text(encoding='utf8'));band=data['band'];adult=band in ['realizador','professores'];small=band=='faisca';explorer=band=='explorador'
        doc=Document();sec=doc.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7)
        normal=doc.styles['Normal'];normal.font.name='Atkinson Hyperlegible Next' if adult else 'Nunito';normal.font.size=Pt(18 if small else 13 if explorer else 11.5);normal.paragraph_format.space_after=Pt(4);normal.paragraph_format.line_spacing=1.25
        color=BANDS.get(book['band'],BANDS['realizador'])['cor'][1:]
        for name in ['Title','Heading 1','Heading 2']:
            doc.styles[name].font.name='Bricolage Grotesque' if adult else 'Baloo 2';doc.styles[name].font.color.rgb=RGBColor.from_string(color)
        doc.styles['Heading 1'].font.size=Pt(30 if small else 23);doc.styles['Heading 1'].paragraph_format.space_after=Pt(10)
        background_image(doc,pdf.with_name(book['stem']+'-capa.png'))
        sec=doc.add_section(WD_SECTION_START.NEW_PAGE);sec.top_margin=Cm(1.2);sec.bottom_margin=Cm(2.6);sec.left_margin=Cm(1.5);sec.right_margin=Cm(1.5);sec.footer_distance=Cm(.9)
        sec.footer.is_linked_to_previous=False;footer=sec.footer.paragraphs[0];footer.paragraph_format.line_spacing=1;footer.paragraph_format.space_after=Pt(0)
        r=footer.add_run(BANDS.get(book['band'],dict(nome=book['band'].capitalize()))['nome']+' | '+data['booktype']+'     ');r.font.size=Pt(8.5);r.font.color.rgb=RGBColor.from_string(color)
        field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
        for i,page in enumerate(pages):
            p=doc.add_paragraph();p.paragraph_format.space_after=Pt(5);r=p.add_run(page['kicker'].upper());r.font.size=Pt(10);r.font.bold=True;r.font.color.rgb=RGBColor.from_string(color)
            # A quebra pertence ao primeiro conteúdo da próxima página. Um
            # parágrafo de quebra separado pode transbordar após o último card
            # e criar uma página vazia no Word.
            p.paragraph_format.page_break_before=bool(i)
            borders=OxmlElement('w:pBdr');top=OxmlElement('w:top')
            for k,v in [('val','single'),('sz','18'),('space','6'),('color',color)]:top.set(qn('w:'+k),v)
            borders.append(top);p._p.get_or_add_pPr().append(borders)
            doc.add_paragraph(page['title'],'Heading 1')
            for item in page['items']:
                if item['kind']=='image' and item['path']:
                    path=ROOT/item['path'];w,h=Image.open(path).size;maxheight=(item['height'] or 300)*.75
                    scale=min(Cm(17.5).pt/w,maxheight/h)
                    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.space_after=Pt(8)
                    r=p.add_run();r.add_picture(str(path),width=Pt(w*scale),height=Pt(h*scale))
                    for e in p._p.xpath('.//wp:docPr'):e.set('descr','Ilustração matemática relacionada à seção.')
                elif item['text'].strip():
                    text=item['text'].strip();kind='green' if 'Confira o raciocínio' in text or text.startswith('Para conferir') or text.startswith('Mostre sua ideia') else 'yellow' if 'Desafio' in text or 'Questões' in page['kicker'] else 'blue'
                    size=18 if small else 13 if explorer else 11.5
                    text_card(doc,text,size,kind)
        doc.core_properties.title=data['title'];doc.core_properties.author='Sistema Zero';doc.core_properties.subject='Apoio opcional ao curso e à prática interativa'
        target=pdf.with_suffix('.docx');doc.save(target);results.append(dict(course=book['band'],book=book['stem'],arquivo=str(target.relative_to(ROOT)),paginasPlanejadas=len(pages)+1,rodapeReservadoMm=26,receita='caderno-visual adaptado em OOXML; texto editável e capa ilustrada'))
        print(book['band'],book['stem'],'Word',len(pages)+1,flush=True)
    dump(COMMON/'pesquisa/word-canonico.json',results)

if __name__=='__main__':main()
