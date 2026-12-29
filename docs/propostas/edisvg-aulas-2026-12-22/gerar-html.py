"""Gera uma apresentação local do plano técnico, sem alterar a proposta visual."""
from pathlib import Path
from html import escape
import re,unicodedata

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
def inline(text):
 saved=[]
 def code(m):saved.append('<code>'+escape(m[1])+'</code>');return f'CODETOKEN{len(saved)-1}END'
 text=re.sub(r'`([^`]+)`',code,text)
 text=escape(text)
 text=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'<a href="\2">\1</a>',text)
 for i,s in enumerate(saved):text=text.replace(f'CODETOKEN{i}END',s)
 return text

def render(lines):
 out=[];i=0
 while i<len(lines):
  line=lines[i].strip()
  if not line:i+=1;continue
  if line.startswith('### '):out.append('<h3 style="margin-top:30px">'+inline(line[4:])+'</h3>');i+=1;continue
  if line.startswith('|'):
   rows=[]
   while i<len(lines) and lines[i].strip().startswith('|'):
    cells=[c.strip() for c in lines[i].strip().strip('|').split('|')];i+=1
    if all(re.fullmatch(r'[-: ]+',c) for c in cells):continue
    rows.append(cells)
   head='<tr>'+''.join('<th>'+inline(c)+'</th>' for c in rows[0])+'</tr>'
   body=''.join('<tr>'+''.join('<td>'+inline(c)+'</td>' for c in row)+'</tr>' for row in rows[1:])
   out.append('<div class="table-wrap" tabindex="0" role="region" aria-label="Tabela de planejamento, com rolagem horizontal"><table><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>');continue
  if re.match(r'\d+\. ',line):
   items=[]
   while i<len(lines) and re.match(r'\d+\. ',lines[i].strip()):items.append(re.sub(r'^\d+\. ','',lines[i].strip()));i+=1
   out.append('<ol>'+''.join('<li>'+inline(s)+'</li>' for s in items)+'</ol>');continue
  para=[line];i+=1
  while i<len(lines) and lines[i].strip() and not lines[i].strip().startswith(('|','### ')) and not re.match(r'\d+\. ',lines[i].strip()):para.append(lines[i].strip());i+=1
  out.append('<p>'+inline(' '.join(para))+'</p>')
 return ''.join(out)

def main():
 source=(HERE/'PLANO-TECNICO.md').read_text(encoding='utf-8')
 parts=re.split(r'^## (.+)$',source,flags=re.M)
 first=parts[0].splitlines();title=first[0][2:];intro=render(first[1:]);chapters=[];nav=[]
 for n in range(1,len(parts),2):
  heading=parts[n];body=parts[n+1];slug=unicodedata.normalize('NFKD',heading).encode('ascii','ignore').decode().lower();slug=re.sub(r'[^a-z0-9]+','-',slug).strip('-')
  nav.append(f'<a href="#{slug}">{escape(heading)}</a>')
  chapters.append(f'<section class="chapter" id="{slug}"><p class="chapter-number">PLANO TÉCNICO · {((n+1)//2):02}</p><h2>{escape(heading)}</h2>{render(body.splitlines())}</section>')
 css=(HERE.parent/'aulas-animadas-2026-12-21/estudo.css').read_text(encoding='utf-8')+'''
 h1{font-family:Nunito,system-ui,sans-serif;font-size:clamp(2.8rem,5vw,5.4rem);line-height:1.12}.cover .intro{margin-top:25px}.cover p{max-width:900px}.flow{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:30px}.flow article{padding:19px 14px;background:#e9effb;border:1px solid #d1dced;border-radius:13px;font-size:.88rem;line-height:1.45}.flow b{display:block;font-size:1rem;margin:5px 0}.flow span{color:#1b5cf3;font-size:.75rem;font-weight:900}.toc a{font-size:.78rem;padding:9px 7px}.chapter h3{font-size:1.3rem;margin-bottom:17px}.chapter>ol{max-width:920px}.chapter>ol li{padding-left:4px;margin:13px 0}.masthead>a:last-child{font-size:.86rem}.footer{line-height:1.6}
 @media(max-width:900px){.flow{grid-template-columns:1fr 1fr}.flow article:last-child{grid-column:1/-1}.masthead>a:last-child{font-size:.7rem;max-width:130px}}@media(max-width:400px){.flow{grid-template-columns:1fr}.flow article:last-child{grid-column:auto}}@media print{h1{font-size:35pt}.flow{display:grid;grid-template-columns:repeat(5,1fr)}.flow article{font-size:8pt;padding:9px}.flow b{font-size:9pt}.chapter h3{font-size:14pt}.masthead{display:none!important}}
 '''
 flow='<div class="flow">'+''.join(f'<article><span>{i:02}</span><b>{title}</b>{detail}</article>' for i,(title,detail) in enumerate([
 ('Roteiro','Fala e intenção pedagógica.'),('Identidade + elenco','Kit da plataforma e arte aprovada.'),('Voz + boquinhas','Áudio aprovado e lip sync editável.'),('Cena + atuação','Objetos, gestos e câmera no mesmo relógio.'),('EdiAula','Montagem, revisão e filme final.')],1))+'</div>'
 html=f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="Plano técnico de evolução do EdiSVG: identidade da plataforma por faixa, elenco, lip sync PT-BR e produção de aulas com EdiAula."><link rel="icon" href="../../../packages/ui/assets/marca/icon-familia.svg"><title>{escape(title)} · plano técnico</title><style>{css}</style></head><body><header class="masthead"><a href="#inicio" class="brand"><img src="../../../packages/ui/assets/marca/icon-familia.svg" alt=""><span>SISTEMA ZERO<small>EDISVG · PLANO DE PRODUÇÃO</small></span></a><span class="edition">22 DEZ 2026 · REVISÃO 9</span><a href="../aulas-animadas-2026-12-21/index.html">Voltar à proposta de aulas</a></header><div class="layout"><nav class="toc" aria-label="Capítulos do plano técnico"><div class="label">MUDANÇAS POR PRIORIDADE</div>{''.join(nav)}</nav><main><section class="cover" id="inicio"><p class="eyebrow">Identidade · atuação · voz · produção</p><h1>{escape(title)}</h1><div class="intro">{intro}</div><p class="status">Execução local · pilotos e ferramentas de produção</p>{flow}</section>{''.join(chapters)}<footer class="footer">Plano técnico de 22/12/2026 · diagnóstico inicial em 376ec6b1 e balanço da revisão 9.<br><a href="PLANO-TECNICO.md">Texto-fonte em Markdown</a> · <a href="../aulas-animadas-2026-12-21/index.html">Proposta audiovisual revisada</a></footer></main></div></body></html>'''
 (HERE/'index.html').write_text(html,encoding='utf-8')
 print(f'Plano técnico: {len(chapters)} capítulos, {len(html):,} caracteres.')

if __name__=='__main__':main()
