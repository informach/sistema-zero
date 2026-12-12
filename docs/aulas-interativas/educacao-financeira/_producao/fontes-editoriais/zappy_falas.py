"""Um registro de textos por estado: exportação de voz sem cobrança de API."""
from pathlib import Path
import json,hashlib,re
from projeto import BASE

def generate():
    registry=[]
    def entry(owner,state,text,band):
        digest=hashlib.sha256(('zappy-pt-BR\n'+text).encode()).hexdigest()[:20]
        row=dict(key='zappy-educacao-financeira-'+digest,owner=owner,state=state,ageBand=band,displayText=text,spokenText=text,elevenLabsText='[engaging, energetic, conversational voice] '+text,voice='Zappy configurado na plataforma',provider='ElevenLabs',voiceId=None,autoplay=False,audioProduced=False,audioListened=False,mediaFocus='interromper fala incompatível; não sobrepor vídeo',textRevision=hashlib.sha256(text.encode()).hexdigest())
        registry.append(row);return row['key']
    for path in (BASE/'treinamento').glob('*/*.json'):
        if path.stem not in ['basico','intermediario','avancado']:continue
        lib=json.loads(path.read_text(encoding='utf-8'));band=lib['ageBand']
        lib['activityGuide']=dict(character='Zappy',control='Ouvir',autoplay=False,voiceProvider='ElevenLabs',productionState='textos-prontos-sem-mp3',nativeReference='packages/member-shell/src/components/zappy-ouvir-button.tsx')
        for a in lib['activities']:
            for q in a['questions']:
                q['promptAudioText']=q['prompt']
                q['zappyVoiceKeys']={'instruction':entry(q['key'],'instrucao',q['prompt'],band),'feedback':entry(q['key'],'devolutiva-apos-tentativa',q['explanation'],band)}
                q['spokenInstructionChunks']=re.split(r'(?<=[.!?])\s+',q['prompt']) if band in ['faisca','explorador'] else [q['prompt']]
                if band in ['faisca','explorador']:
                    q['spokenInstructionChunks']=[chunk for sentence in q['spokenInstructionChunks'] for chunk in re.split(r';\s*',sentence) if chunk]
                q['didacticSequence']=[dict(key=q['key']+f'-etapa-{i+1}',instruction=chunk,voiceKey=entry(q['key'],f'instrucao-etapa-{i+1}',chunk,band),keepPreviousDataVisible=True,requiresWrittenResponse=False) for i,chunk in enumerate(q['spokenInstructionChunks'])]
        path.write_text(json.dumps(lib,ensure_ascii=False,indent=2),encoding='utf-8')
    for path in (BASE/'treinamento').glob('*/cartoes-consulta.json'):
        data=json.loads(path.read_text(encoding='utf-8'))
        for card in data['cards']:
            card['voiceKey']=entry(card['key'],'consulta-opcional',card['spokenText'],data['profile'])
        path.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
    experiences=json.loads((BASE/'experiencias/atividades-experimentais.json').read_text(encoding='utf-8'))
    for band in ['realizador-responsaveis','realizador-educadores']:
        role_path=BASE/'cursos'/band/'atividades-de-formacao.json';role=json.loads(role_path.read_text(encoding='utf-8'))
        for a in role['activities']:
            a['zappyVoiceKeys']=dict(instruction=entry(a['key'],'instrucao-do-caso',a['prompt'],band),feedback=entry(a['key'],'pontos-para-revisao','Compare sua proposta com esta relação: '+a['expectedAnswer'],band))
        role_path.write_text(json.dumps(role,ensure_ascii=False,indent=2),encoding='utf-8')
    for x in experiences:
        x['zappy']['voiceKeys']={stage:entry(x['key'],stage,x['zappy'][stage],x['ageBand']) for stage in ['opening','chooseDestination','observe','explain','transfer']}
    (BASE/'experiencias/atividades-experimentais.json').write_text(json.dumps(experiences,ensure_ascii=False,indent=2),encoding='utf-8')
    out=BASE/'audio-zappy';out.mkdir(exist_ok=True)
    (out/'zappy-falas.json').write_text(json.dumps(dict(state='roteiros-sem-audio-gerado',presenter='Helena ou Júlio nos vídeos; Zappy somente nas atividades',nativeBehavior='Ouvir sob demanda; texto e fila mudam por etapa; foco de mídia comum; MP3 vinculado ao texto e perfil efetivos.',records=registry),ensure_ascii=False,indent=2),encoding='utf-8')
    global_unique={r['key']:r for r in registry}
    (out/'lote-unico.elevenlabs.txt').write_text('\n\n[long pause]\n\n'.join(r['elevenLabsText'] for r in global_unique.values()),encoding='utf-8')
    (out/'lote-unico.indice.json').write_text(json.dumps(list(global_unique.values()),ensure_ascii=False,indent=2),encoding='utf-8')
    for band in sorted({x['ageBand'] for x in registry}):
        unique={r['key']:r for r in registry if r['ageBand']==band}
        (out/f'{band}.elevenlabs.txt').write_text('\n\n[long pause]\n\n'.join(x['elevenLabsText'] for x in unique.values()),encoding='utf-8')
        (out/f'{band}.indice.json').write_text(json.dumps(list(unique.values()),ensure_ascii=False,indent=2),encoding='utf-8')
    print(len(registry),'referências de falas;',len({r['key'] for r in registry}),'textos/vozes por faixa sem MP3 gerado.')

if __name__=='__main__':generate()
