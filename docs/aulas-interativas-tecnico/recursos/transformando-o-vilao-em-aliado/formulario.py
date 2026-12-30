"""A4 com campos privados e índice navegável. Requer Playwright, PyMuPDF e pypdf."""
import io
import sys
from pathlib import Path
import pymupdf as pdf
from pypdf import PdfReader
from playwright.sync_api import sync_playwright

source, target = map(Path,sys.argv[1:])
with sync_playwright() as pw:
    try:
        browser=pw.chromium.launch(channel='chrome')
    except Exception:
        browser=pw.chromium.launch()
    page=browser.new_page(device_scale_factor=2)
    page.goto(source.as_uri())
    page.emulate_media(media='print')
    page.evaluate("document.fonts.ready")
    capa=page.locator('.capa-familia')
    assert capa.locator('image').count()==3 and capa.evaluate("e=>e.scrollHeight<=e.clientHeight+1")
    assert capa.locator('text').all_text_contents()==['assistir','jogar','comunicar','pesquisar','criar']
    assert capa.locator('text').evaluate_all("ns=>ns.every(n=>n.getBBox().x+n.getBBox().width<n.parentElement.querySelector('rect').getBBox().width)")
    capa.screenshot(path=str(Path(__file__).with_name('capa-apostila.png')))
    layout=page.locator('.page').evaluate_all(r"""pages=>pages.map(p=>{
      const rect=p.getBoundingClientRect()
      const box=e=>{const r=e.getBoundingClientRect();return [r.left-rect.left,r.top-rect.top,r.right-rect.left,r.bottom-rect.top].map(x=>x*.75)}
      return {title:p.querySelector('h2')?.innerText,
        fields:[...p.querySelectorAll('.blank')].map(e=>[e.previousElementSibling.innerText,box(e)]),
        links:[...p.querySelectorAll('.mapa-card,[data-destino]')].map(e=>[Number(e.innerText.match(/Página (\d+)/)[1]),box(e)]),
        free:p.querySelector('.content')?rect.bottom-p.querySelector('.content').getBoundingClientRect().bottom:100}
    })""")
    print('Margem inferior (px)',[round(p['free']) for p in layout])
    assert all(x['free']>=65 for x in layout)
    doc=pdf.open(stream=page.pdf(prefer_css_page_size=True,print_background=True),filetype='pdf')
    browser.close()
assert len(doc)==len(layout)
names=[]
for i,meta in enumerate(layout):
    page=doc[i]
    for j,(label,rect) in enumerate(meta['fields']):
        w=pdf.Widget()
        w.field_name=f'folha{i+1}_resposta{j+1}'
        names.append(w.field_name)
        w.field_label=label
        w.field_type=pdf.PDF_WIDGET_TYPE_TEXT
        w.field_flags=pdf.PDF_TX_FIELD_IS_MULTILINE
        w.text_maxlen=130
        w.text_fontsize=11
        w.text_color=(.07,.2,.29)
        w.rect=pdf.Rect(rect)+(4,2,-4,-2)
        page.add_widget(w)
    # O navegador também imprime os destinos do sumário. Substituí-los por um por ficha.
    if meta['links']:
        for link in page.get_links():
            page.delete_link(link)
    for number,rect in meta['links']:
        page.insert_link({'kind':pdf.LINK_GOTO,'from':pdf.Rect(rect),'page':number-1})
doc.set_toc([[1,item['title'],i+1] for i,item in enumerate(layout) if i])
raw=doc.tobytes(garbage=4,deflate=True)
reader=PdfReader(io.BytesIO(raw))
def field_name(widget):
    while '/T' not in widget:
        widget=widget['/Parent']
    return widget['/T']
widgets=[field_name(a.get_object()) for p in reader.pages for a in p.get('/Annots',[]) if a.get_object().get('/Subtype')=='/Widget']
assert set(reader.get_fields())==set(names)==set(widgets)
print('Verificação',len(names),len(widgets),len(doc),len(doc[1].get_links()))
assert len(names)==len(widgets)==28 and len(doc)==18 and len(doc[1].get_links())==len(doc)-2
target.write_bytes(raw)
print(len(doc),'páginas,',len(names),'campos e',len(doc[1].get_links()),'links no índice.')
doc.close()
