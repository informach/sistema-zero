"""Receita oficial de PDF, com paginação medida no navegador e área exclusiva para rodapé."""
from pathlib import Path
import json,copy
from playwright.sync_api import sync_playwright
from gerar_conteudo import ROOT,COMMON,dump

PAGINATE=r'''() => {
 const result={splits:0,errors:[],pages:0,minGap:9999,pageChecks:[]};
 const footerLimit=sheet=>sheet.querySelector('.page-no').getBoundingClientRect().top-28;
 for(let guard=0;guard<5000;guard++){
   let changed=false;
   for(const sheet of [...document.querySelectorAll('.page:not(.capa)')]){
     const content=sheet.querySelector('.content');if(!content)continue;
     const limit=footerLimit(sheet),items=[...content.children];
     const index=items.findIndex(item=>item.getBoundingClientRect().bottom>limit);
     if(index<0)continue;
     if(index===0){
       const first=items[0],img=first.querySelector('img');
       if(img){
         const safeHeight=img.getBoundingClientRect().height-(first.getBoundingClientRect().bottom-limit)-16;
         const minimum=document.body.classList.contains('band-faisca')?260:180;
         if(safeHeight<minimum){result.errors.push(sheet.dataset.id+': imagem sem área legível');return result;}
         img.style.height=Math.floor(safeHeight)+'px';changed=true;break;
       }
       const paragraphs=[...first.querySelectorAll('p')];
       const p=paragraphs.find(p=>p.textContent.length>500);
       if(p){
         const text=p.textContent;const mid=Math.floor(text.length/2);let cut=text.lastIndexOf('. ',mid);
         if(cut<mid/2)cut=text.indexOf(' ',mid);if(cut<0){result.errors.push(sheet.dataset.id+': bloco sem ponto de divisão');return result;}
         const tail=first.cloneNode(true);const tailp=tail.querySelectorAll('p')[paragraphs.indexOf(p)];
         p.textContent=text.slice(0,cut+1);tailp.textContent=text.slice(cut+1).trim();
         for(const extra of [...tail.querySelectorAll('p')])if(extra!==tailp)extra.remove();
         content.insertBefore(tail,first.nextSibling);changed=true;break;
       }
       result.errors.push(sheet.dataset.id+': bloco individual excede área segura');return result;
     }
     const next=sheet.cloneNode(false),inner=sheet.querySelector('.inner').cloneNode(false),header=sheet.querySelector('.cabecalho').cloneNode(true),body=content.cloneNode(false);
     next.dataset.id=sheet.dataset.id+'-continuacao';next.dataset.continuation='true';
     const kicker=header.querySelector('.kicker');if(kicker)kicker.textContent=kicker.textContent.replace(/ · Continuação$/,'')+' · Continuação';
     for(const item of items.slice(index))body.append(item);
     inner.append(header,body);next.append(inner,sheet.querySelector('.page-no').cloneNode(true));sheet.after(next);
     result.splits++;changed=true;break;
   }
   if(!changed)break;
   if(guard===4999)result.errors.push('Paginação não estabilizou.');
 }
 const sheets=[...document.querySelectorAll('.page')];result.pages=sheets.length;
 for(const [i,sheet]of sheets.entries()){
   const foot=sheet.querySelector('.page-no');if(foot)foot.lastElementChild.textContent=`${i+1} / ${sheets.length}`;
   if(sheet.classList.contains('capa'))continue;
   const bounds=sheet.getBoundingClientRect(),limit=footerLimit(sheet),content=sheet.querySelector('.content');
   if(content){
     const gap=sheet.querySelector('.page-no').getBoundingClientRect().top-content.getBoundingClientRect().bottom;
     result.minGap=Math.min(result.minGap,gap);
     result.pageChecks.push({page:i+1,id:sheet.dataset.id,footerGap:Math.round(gap*10)/10,words:content.innerText.trim().split(/\s+/).length,images:content.querySelectorAll('img').length});
     for(const item of content.querySelectorAll('*')){
       const b=item.getBoundingClientRect();
       if(b.bottom>limit+1||b.left<bounds.left+8||b.right>bounds.right-8)result.errors.push(sheet.dataset.id+': '+item.tagName+' fora da área segura');
     }
   }
 }
 result.errors=[...new Set(result.errors)];return result;
}'''

def main():
    books=json.loads((COMMON/'pesquisa/html-gerados.json').read_text(encoding='utf8'));reports=[];counts=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True)
        for b in books:
            b={**b,**{key:str(ROOT/b[key]) for key in ['html','conteudo','output']}}
            page=browser.new_page(viewport={'width':794,'height':1123},device_scale_factor=1)
            page.goto(Path(b['html']).as_uri(),wait_until='load');page.emulate_media(media='print')
            page.evaluate('''async () => {await Promise.all(['16px Nunito','16px "Baloo 2"','16px Atkinson','16px Bricolage'].map(s=>document.fonts.load(s)));await document.fonts.ready;}''')
            media=page.evaluate('''() => ({images:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),fonts:document.fonts.check('16px Nunito')&&document.fonts.check('16px "Baloo 2"')})''')
            if media['images'] or not media['fonts']:raise RuntimeError(str(media))
            report=page.evaluate(PAGINATE);report.update(band=b['band'],stem=b['stem'],receita='caderno-visual/visual.ts',media=media)
            if report['errors']:
                dump(COMMON/'pesquisa/layout-canonico-erros.json',report);raise RuntimeError(str(report)[:1600])
            page.pdf(path=b['output'],format='A4',print_background=True,prefer_css_page_size=True,display_header_footer=False)
            cover=Path(b['output']).with_name(b['stem']+'-capa.png');page.locator('.capa').screenshot(path=str(cover))
            if page.locator('.opening-art').count():
                opening=Path(b['output']).with_name(b['stem']+'-abertura.png')
                page.locator('.opening-art').screenshot(path=str(opening))
                page.locator('.opening-art').evaluate('(e,path)=>{e.dataset.type="image";e.dataset.path=path}',opening.relative_to(ROOT).as_posix())
            # A mesma paginação medida orienta o Word editável; o texto continua separado da arte.
            layout=page.evaluate('''() => {const read=e=>e.dataset.type==='unit'?[...e.children].flatMap(read):e.classList.contains('map-grid')?[...e.children].map(c=>({kind:'support',text:c.innerText,path:null,height:null})):[{kind:e.dataset.type||'support',text:e.innerText,path:e.dataset.path||null,height:(e.tagName==='IMG'?e:e.querySelector('img'))?.getBoundingClientRect().height||null}];return [...document.querySelectorAll('.page:not(.capa)')].map(s=>({id:s.dataset.id,title:s.querySelector('h2')?.textContent||'',kicker:s.querySelector('.kicker')?.textContent||'',opening:s.classList.contains('opening'),items:[...s.querySelectorAll('.content > *')].flatMap(read)}));}''')
            dump(Path(b['output']).with_name(b['stem']+'.paginacao.json'),layout)
            Path(b['html']).write_text(page.content(),encoding='utf8')
            reports.append(report);counts.append(dict(course=b['band'],book=b['stem'],pages=report['pages']))
            print(b['band'],b['stem'],report['pages'],'páginas; margem',round(report['minGap'],1),'px',flush=True)
            page.close()
        browser.close()
    dump(COMMON/'pesquisa/layout-canonico.json',reports);dump(COMMON/'pesquisa/auditoria-layout.json',dict(receita='caderno-visual/visual.ts',pages=[dict(document=r['band']+'/'+r['stem'],**p) for r in reports for p in r['pageChecks']],errors=[e for r in reports for e in r['errors']]))
    dump(COMMON/'pesquisa/documentos-gerados.json',counts)

if __name__=='__main__':main()
