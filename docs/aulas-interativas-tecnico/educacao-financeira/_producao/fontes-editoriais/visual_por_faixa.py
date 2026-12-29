from pathlib import Path
import json,base64
from visual_educacao import BASE,PALETTES,cover,card,sheet,style,esc,icon,summary,TAKE
from cenas_didaticas import scene,captions,case_diagram
from perfis import PROFILES
from realizador_papeis import profiles_and_courses
from paginacao_apostila import CLIENT_SCRIPT

def illustrated_scene(topic,band):
    photo=BASE/'ilustracoes/guardar-mais-uma.png'
    if band=='faisca' and topic=='poupar' and photo.exists():
        src='data:image/png;base64,'+base64.b64encode(photo.read_bytes()).decode()
        return f'<img class="cena-didatica" style="object-fit:contain;border-radius:26px" src="{src}" alt="Duas fichas na caixa e mais uma na mão da criança, sendo colocada.">'
    return scene(topic,band)

def generate():
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))
    target=BASE/'apostilas';target.mkdir(exist_ok=True);manifest=[]
    for p,c in list(zip(PROFILES,courses))+profiles_and_courses():
        band=p['slug'];tiny=band=='faisca';little=band in ['faisca','explorador','construtor'];pages=[cover(p)]
        if tiny:
            photo=BASE/'ilustracoes/troca-no-mercado.png';src='data:image/png;base64,'+base64.b64encode(photo.read_bytes()).decode()
            welcome=f'<img class="cena-abertura" src="{src}" alt="Dedé e Debinha fazem uma troca numa loja de brincadeira."><p class="frase-grande">Veja. Ouça. Mostre sua escolha.</p>'
        elif band=='explorador':welcome=scene('dinheiro',band)+'<p class="frase-grande">Acompanhe a história. Mostre o que mudou.</p>'
        else:
            welcome=card('A aula acontece em vídeo','Esta apostila é uma consulta opcional. Acompanhe as explicações, observe as imagens e volte ao vídeo quando precisar.',ico='filme')
            welcome+=card('Seu caminho','Curso em vídeo → prática básica → intermediária → avançada → revisão final.','amarelo','mapa')
            if c.get('foundationModule'):welcome+=card('Primeiro, os fundamentos','São 14 aulas comuns de educação financeira; depois, seis aulas próprias deste papel. Consulte também a apostila do estudante adulto.','verde','livro')
        pages.append(sheet('Vamos descobrir?' if tiny else 'Para acompanhar e descobrir','Educação financeira','' if little else p['promise'],welcome,p,'abertura'))
        if not tiny:
            overview='<div class="mapa">'+''.join(f'<div class="mapa-item"><span class="mapa-num">{j:02d}</span><p>{esc(l["title"])}</p></div>' for j,l in enumerate(c['lessons'],1))+'</div>'
            pages.append(sheet('O caminho das aulas','Mapa do curso','Uma ideia por parte. Volte ao vídeo sempre que precisar.',overview,p,'mapa'))
        content_pages=[]
        for li,l in enumerate(c['lessons'],1):
            for si,a in enumerate(l['parts'],1):
                simple=captions(a['topic'],p,a)
                core=summary(a['script']);example=a.get('resolvedExample',a['script'].split('\n\n')[-1]);take=a.get('takeaway',TAKE.get(a['topic'],a['objective']))
                if simple:
                    core=simple['main'];example=simple['example'];take=simple['question']
                    body=illustrated_scene(a['topic'],band)+f'<p class="frase-grande">{esc(core)}</p>'
                    if example:body+=f'<p class="legenda-cena">{esc(example)}</p>'
                    body+=f'<div class="pergunta-visual">{icon("olho")}<p>{esc(take)}</p></div>'
                else:body=scene(a['topic'],band)+card('Entenda a ideia',core,ico='livro')+'<div class="application-block">'+case_diagram(a['topic'],p)+card('Outro exemplo resolvido',example,'amarelo','olho')+f'<div class="guarde">{esc(take)}</div></div>'
                pages.append(sheet(a['title'],f'Aula {li:02d} • Parte {si}','',body,p,a['key']))
                content_pages.append(dict(part=a,lesson=li,position=si,summary=core,example=example,takeaway=take,presentation='imagem-conduz-a-compreensao' if little else 'diagrama-e-raciocinio',independentReadingRequired=False,wordBudget=simple['maxWords'] if simple else 300))
                if a['optionalActivity']:
                    x=a['optionalActivity']
                    body=scene(a['topic'],band)
                    body+=(f'<div class="pergunta-visual">{icon("toque")}<p>{esc(simple["question"])}</p></div>' if little else card('O que comparar',x['instructions'],'amarelo','toque')+card('Confira depois de tentar',x['feedback'],'verde','certo'))
                    pages.append(sheet(x['title'],f'Aula {li:02d} • Vamos experimentar?','',body,p,a['key']+'-experiencia'))
        closing=scene('metas',band)+'<p class="frase-grande">Experimente. Conte ou mostre o que descobriu.</p>' if tiny else card('Seu próximo passo','Experimente as atividades. Depois de uma tentativa, volte ao vídeo quando precisar e teste um novo caso.','amarelo','mapa')
        pages.append(sheet('Sua próxima descoberta' if tiny else 'Aprender, praticar e voltar','Vamos continuar','',closing,p,'fechamento'))
        height=520 if tiny else 390 if band=='explorador' else 365 if band=='construtor' else 360
        fs=20 if tiny else 16 if band=='explorador' else 14 if band=='construtor' else 11.2
        extra=f'.cena-didatica{{display:block;width:100%;height:{height}px;flex:none}}.cena-abertura{{width:100%;height:490px;object-fit:cover;border-radius:24px;display:block}}.content>p.frase-grande{{font-size:{fs}pt;line-height:1.4;font-weight:800;margin:18px 4px}}.content>p.legenda-cena{{font-size:{fs-1}pt;line-height:1.45;margin:10px 4px}}.pergunta-visual{{display:flex;gap:16px;align-items:center;background:{PALETTES[band][2]};border-radius:20px;padding:18px 22px;margin-top:16px}}.pergunta-visual .icone{{width:36px;height:36px;flex:none}}.pergunta-visual p{{font-size:{fs}pt;font-weight:800;line-height:1.4}}'
        extra+='.page{--area-segura-rodape:144px}.inner{padding-bottom:38mm}.cena-didatica{overflow:hidden}.application-block{display:flex;flex-direction:column;gap:14px;break-inside:avoid}.case-diagram{display:block;width:100%;height:190px;flex:none}.page-no{bottom:9mm;min-height:12mm;align-items:flex-end;gap:8mm}.page-no .brand{max-width:85%;font-size:8.5pt;line-height:1.25}.page-no .contador{white-space:nowrap;font-size:8.5pt}'
        document=f'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Apostila ilustrada • Educação financeira • {esc(p["name"])}</title><style>{style(p)+extra}</style><body class="perfil-{band}">'+''.join(pages)+CLIENT_SCRIPT+'</body></html>'
        path=target/f'{band}.html';path.write_text(document,encoding='utf-8')
        (target/f'{band}-conteudo.json').write_text(json.dumps(content_pages,ensure_ascii=False,indent=2),encoding='utf-8')
        support=f'# Apoio do adulto • {p["name"]}\n\nEste documento é do acompanhante ou da equipe. Não faz parte da fala para a criança nem da apostila ilustrada.\n\n{p["support"]}\n\n{p["limit"]}\n\n'
        for row in content_pages:
            a=row['part'];support+=f'## {a["title"]}\n\nObjetivo: {a["objective"]}\n\nVídeo: `{a["key"]}`.\n\n'
            if a['optionalActivity']:support+=a['optionalActivity']['instructions']+'\n\nDevolutiva: '+a['optionalActivity']['feedback']+'\n\nObservar: '+a['optionalActivity']['evidence']+'\n\n'
        (target/f'{band}-apoio-adulto.md').write_text(support,encoding='utf-8')
        manifest.append(dict(profile=band,name=p['name'],html=str(path),pdf=str(BASE/'pdf'/f'Apostila-Educacao-Financeira-{p["name"]}.pdf'),screenshots=str(BASE/'autoria/visual-final'/band),kind='apostila-ilustrada-por-perfil',theme=PALETTES[band]))
    (BASE/'autoria/manifesto-visual.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    return manifest
