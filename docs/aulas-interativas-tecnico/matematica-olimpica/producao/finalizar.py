"""Sincroniza imagens, falas e índices a partir das mesmas fontes editoriais."""
import json,hashlib,shutil,re
from pathlib import Path
from collections import Counter
from gerar_conteudo import ROOT,BASE,COMMON,BANDS,NS,folder,bibliotecas,dump,write,speech,bibliotecas_v2
from ilustracoes import Drawing,question_figure
from didatica import PROFILES,MOVES
from pecas_faisca import adaptar

def main():
    catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf8'))
    # Remover somente sobras dos nossos próprios manifestos, dentro das pastas autorizadas.
    removed=[]
    for meta in catalog:
        out=ROOT/meta['pasta'];c=json.loads((out/'curso-editorial.json').read_text(encoding='utf8'))
        expected={f'{a["numero"]:02d}-{a["id"]}' for a in c['aulas']}
        for p in (out/'aulas').glob('*.manifesto.json'):
            stem=p.name.removesuffix('.manifesto.json')
            if stem in expected:continue
            m=json.loads(p.read_text(encoding='utf8'))
            if m.get('courseSlug')!=c['slug']:continue
            for suffix in ['.manifesto.json','.roteiro.md','.elevenlabs.txt']:
                target=p.parent/(stem+suffix)
                if target.exists() and target.resolve().parent==p.parent.resolve():target.unlink();removed.append(str(target.relative_to(ROOT)))
    dump(COMMON/'pesquisa/limpeza-de-sobras.json',removed)
    rows=[];voices=[];figures=0
    for band in BANDS:
        out=folder(band);bank=json.loads((bibliotecas(band)/'banco-autoral.json').read_text(encoding='utf8'));byid={q['id']:q for q in bank}
        levelnumbers=Counter();lista=Path(__file__).parent/'nomes'/f'{band}.json'
        nomes=json.loads(lista.read_text(encoding='utf8')) if lista.exists() else {}
        for q in bank:
            levelnumbers[q['difficulty']]+=1
            label={'basic':'Básico','intermediate':'Intermediário','advanced':'Avançado'}[q['difficulty']]
            # O nome do jogo sai de nomes/<faixa>.json; a Faísca e o Explorador guardam o rótulo antigo.
            q['referenceLabel']=nomes.get(q['id'],f'{label} · Desafio {levelnumbers[q["difficulty"]]:02d}')
            fig=question_figure(q)
            if fig:
                q['figure']=fig
                figures+=1
        dump(bibliotecas(band)/'banco-autoral.json',bank)
        bandvoices={}
        def voice(text,role,activity,step):
            spoken=speech(text);key=hashlib.sha256(spoken.encode()).hexdigest()[:18]
            row=bandvoices.setdefault(key,dict(id=key,personagem='Zappy',texto=spoken,roteiro='[engaging, conversational voice] '+spoken,estado='texto-pronto-audio-pendente',ocorrencias=[]))
            row['ocorrencias'].append(dict(atividade=activity,etapa=step,funcao=role))
        v2=bibliotecas_v2(band)
        for p in sorted((bibliotecas(band)/'importacao').glob('*.json')):
            d=json.loads(p.read_text(encoding='utf8'))
            # Biblioteca v2 (jogos do catálogo): nem o manifesto novo nem o histórico são reescritos.
            if d['library']['slug'] in v2:continue
            for a in d['activities']:
                if a['sourceNamespace']!=NS:continue
                c=a['content'];key=a['key']
                if key in byid:c['title']=byid[key]['referenceLabel']
                c['professionalGuidance']=list(PROFILES[band].values())
                if key in byid:adaptar(a,byid[key])
                c['startingInstructions']=('Ouça a pergunta. Mostre sua ideia. Depois confira.' if band=='faisca' else 'Faça uma previsão. Escolha uma representação e teste sua ideia. Você pode pedir uma pista e continuar depois.')
                voice(c['startingInstructions'],'abertura',key,'iniciar')
                for variant in c['variants']:
                    for step in variant['steps']:
                        it=step['workspace'].get('interaction')
                        if not it:continue
                        if it['kind'] in ['numeric','choice','justification']:it['representationTools']='math-board'
                        q=byid.get(key)
                        if q:
                            if band=='faisca' and it['kind']!='pieces':
                                starts={'f-contar':'Faça pares com as peças.','f-operar':'Mostre o que chegou ou saiu.','f-padrao':'Mostre a parte que recomeça.','f-forma':'Passe o dedo pelo contorno.','f-caminho':'Marque o começo do caminho.','f-medida':'Compare usando a mesma unidade.','f-pistas':'Confira uma pista de cada vez.','f-chance':'Olhe todas as peças da caixa.','f-tempo':'Mostre o que mudou de uma imagem para outra.','f-montagem':'Olhe a borda e o espaço de dentro.'}
                                it['hints']=[starts[q['topic']],'Compare sua ideia com as peças ou o desenho.']
                            elif q['topic'] in MOVES:it['hints']=[MOVES[q['topic']]]+it['hints'][1:]
                        if q and q.get('figure') and it['kind']!='pieces' and step['key']!='contar-depois':it['figure']=q['figure']
                        if 'oficina-pecas' in key and step['key']=='resolver':
                            mount=next(s for s in variant['steps'] if s['key']=='montar')['workspace']['interaction']
                            sizes=[len(p['celulas']) for p in mount['config']['challenge']['pecas']]
                            fig=Drawing('As unidades de cada peça','Cada quadradinho desenhado representa uma unidade. As peças estão separadas para contar sem repetir nenhuma.')
                            for i,n in enumerate(sizes):
                                x=35+(i%3)*255;y=45+(i//3)*135
                                fig.text(x,y+20,'Peça '+str(i+1),22)
                                for j in range(n):fig.rect(x+j%7*28,y+40+j//7*28,25,25,['teal','amber','blue','violet','green','red','teal'][i],True)
                            it['figure']=fig.data
                        voice(it['prompt'],'pergunta',key,step['key'])
                        for hint in it['hints']:voice(hint,'pista',key,step['key'])
                        # Conteúdo de solução fica em arquivo de produção, nunca no desenho público.
                        voice(it['solution']['explanation'],'correcao-depois-da-tentativa',key,step['key'])
                if 'oficina-pecas' in key:
                    lv=['basic','intermediate','advanced'].index(c['record']['pedagogicalClassifications'][0]['difficulty']['from'])
                    dump(out/'experiencias/nativas'/('oficina-'+['basic','intermediate','advanced'][lv]+'.json'),dict(schemaVersion=1,kind='activity',**a))
            dump(p,d)
        dump(out/'vozes/zappy/catalogo.json',list(bandvoices.values()))
        for row in bandvoices.values():write(out/'vozes/zappy/textos'/(row['id']+'.elevenlabs.txt'),row['roteiro']+'\n')
        # Retira apenas arquivos gerados cujo nome ainda corresponde ao hash do
        # texto original; uma edição manual fica preservada para revisão.
        texts=(out/'vozes/zappy/textos').resolve()
        for stale in texts.glob('*.elevenlabs.txt'):
            identity=stale.name.removesuffix('.elevenlabs.txt')
            if identity in bandvoices or not stale.resolve().is_relative_to(texts):continue
            text=stale.read_text(encoding='utf8').strip();prefix='[engaging, conversational voice] '
            if text.startswith(prefix) and hashlib.sha256(text[len(prefix):].encode()).hexdigest()[:18]==identity:
                stale.unlink()
        voices.append(dict(faixa=band,textosUnicos=len(bandvoices),estado='aguarda-geracao-escuta-e-registro-no-dicionario-nativo'))
        comp=json.loads((bibliotecas(band)/'composicao.json').read_text(encoding='utf8'))
        for lib in comp:
            acts=lib['atividades'];new=sum(a['namespace']==NS for a in acts)
            rows.append(dict(faixa=band,dificuldade=lib['dificuldade'],existentes=len(acts)-new,novas=new,total=len(acts),oficinas=1))
        # O HTML é um laboratório local adicional; os desafios de peças são atividades nativas.
        write(out/'experiencias/index.html',f'<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Experiências · {BANDS[band]["nome"]}</title><meta http-equiv="refresh" content="0;url=../../../matematica-olimpica/experiencias/index.html?faixa={band}"><p><a href="../../../matematica-olimpica/experiencias/index.html?faixa={band}">Abrir as experiências de matemática</a></p></html>')
        write(out/'vozes/zappy/README.md','# Voz do Zappy\n\nAs falas são extraídas dos próprios manifestos, incluindo abertura, pergunta, pistas e correção. O catálogo registra usos e elimina duplicatas por texto. Cada arquivo em `textos/` pode ser copiado no ElevenLabs com a voz do Zap já cadastrada. Não há áudio gerado nesta entrega. Gerar, ouvir, ajustar pronúncia e registrar o MP3 no dicionário de vozes é a etapa de mídia.\n\nA atividade nativa já tem Zappy e botão Ouvir. Não criar outro leitor concorrente. Leitura é apoio de acesso; pista é apoio de solução e precisa de registro separado. Não incluir pistas ou correção durante a tentativa reservada. A prévia HTML usa a voz disponível no navegador, identificada como prévia.\n')
        for p in (out/'simulados').glob('*.privado.json'):
            exam=json.loads(p.read_text(encoding='utf8'));lookup={q['id']:q for q in exam['items']}
            manifest=out/'simulados/importacao'/(exam['id']+'.json');data=json.loads(manifest.read_text(encoding='utf8'))
            for act in data['activities']:
                for step in act['content']['variants'][0]['steps']:
                    fig=question_figure(lookup[step['learning']['sourceItemId']])
                    if fig:step['workspace']['interaction']['figure']=fig
            dump(manifest,data)
    shutil.copyfile(COMMON/'producao/laboratorio.html',COMMON/'experiencias/index.html') if (COMMON/'experiencias').exists() else None
    (COMMON/'experiencias').mkdir(exist_ok=True);shutil.copyfile(COMMON/'producao/laboratorio.html',COMMON/'experiencias/index.html')
    dump(COMMON/'pesquisa/resumo-bibliotecas.json',rows);dump(COMMON/'pesquisa/producao-zappy.json',voices)
    dump(COMMON/'pesquisa/sincronizacao-visual.json',dict(figurasDeQuestoes=figures,limpezaArquivos=len(removed),vozes=voices))
    print(json.dumps(dict(figuras=figures,atividades=sum(r['total'] for r in rows),novas=sum(r['novas'] for r in rows),falas=sum(r['textosUnicos'] for r in voices),sobrasRemovidas=len(removed))))

if __name__=='__main__':main()
