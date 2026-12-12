"""Retifica prosa canônica sem mudar identidades nem respostas corretas."""
import json
from projeto import TARGETS
from texto import clean

def revise(value,key=''):
    if isinstance(value,dict):return {k:revise(v,k) for k,v in value.items()}
    if isinstance(value,list):return [revise(v,key) for v in value]
    if isinstance(value,str) and key not in ['key','prerequisiteVideoPart','source','family']:
        value=clean(value)
        if value.startswith('Qual afirmação explica corretamente esta ideia: '):
            subject=value.removeprefix('Qual afirmação explica corretamente esta ideia: ').rstrip('?')
            value='Pense nesta pergunta: '+subject+'? Escolha a explicação.'
        if value=='Agora a personagem só precisa depois de todas essas rodadas. Ainda é possível escolher apenas pelo prazo?':
            value='A caixa A abre hoje; B abre após 3 rodadas. A personagem precisa após 4 rodadas. Saber apenas esses prazos basta para decidir?'
        if value=='A personagem quer guardar 2 fichas. Qual imagem deve escolher?':
            value='A personagem quer guardar 2 fichas para usar depois. Qual escolha faz isso?'
        return value
    return value

if __name__=='__main__':
    count=0
    for folder in TARGETS.values():
        for path in (folder/'bibliotecas').glob('*.json'):
            if path.stem not in ['basico','intermediario','avancado']:continue
            data=json.loads(path.read_text(encoding='utf-8'));updated=revise(data)
            if updated!=data:
                path.write_text(json.dumps(updated,ensure_ascii=False,indent=2)+'\n',encoding='utf-8');count+=1
    print('Bancos com prosa e contexto retificados:',count)
