"""Conferência pedagógica explícita por público, além da aparência."""
from pathlib import Path
import json
from projeto import BASE
CONTRACTS={
'faisca':dict(start='Observar escolha, contagem e acesso; não exigir leitura.',teach='Uma ação concreta e um efeito, por história oral e imagem; manter objetos e estados visíveis.',evidence='Apontar, mover com apoio, falar ou representar o que mudou; pequena variação concreta.',avoid=['memorização de siglas','fórmulas','explicação abstrata de condições','escrita obrigatória','câmera 3D livre','rapidez como critério']),
'explorador':dict(start='Observar pequenas sequências, vocabulário e repertório numérico.',teach='Imagem e narração; previsão de uma mudança; sequência curta; comparar outro caso.',evidence='Mostrar o efeito e reaplicar; leitura compartilhada não retira a decisão.',avoid=['leitura fluente presumida','tabuada presumida','porcentagem geral sem ensino','planejamento longo sem apoio']),
'construtor':dict(start='Observar operações, dinheiro, frações e porcentagens usuais.',teach='Ligar desenho, tabela e conta; separar instrução, tentativa e conferência; formalizar depois do significado.',evidence='Selecionar dados, comparar uma previsão e explicar uma revisão com representação.',avoid=['álgebra formal antecipada','inversão de juros por fórmula','retorno real exato antes dos fatores','muitos produtos para decorar']),
'inventor':dict(start='Observar frações, decimais, porcentagem, potências e leitura de tabelas.',teach='Ensinar a passagem do caso numérico à regra; uma representação nova de cada vez.',evidence='Distinguir dado e hipótese e mostrar uma conta com unidade e período.',avoid=['pressupor fundamentos pela idade','confundir reprodução com transferência']),
'arquiteto':dict(start='Observar base, período e variáveis antes de generalizar.',teach='Comparar cenários, critérios e uma condição alterada; construir contraexemplos com dados.',evidence='Justificar escolha, reconhecer informação ausente e rever a conclusão.',avoid=['segurança verbal como prova de domínio','retirar representação visual por idade']),
'visionario':dict(start='Retomar fatores, funções e fluxos necessários ao modelo.',teach='Explicitar premissas, calcular, testar uma hipótese e discutir limites.',evidence='Justificar o modelo e indicar dados que mudariam a conclusão.',avoid=['experiência de investidor presumida','modelo apresentado como previsão garantida']),
'realizador':dict(start='Propósito e fundamentos observados, com tratamento adulto; recorte de aluno 18 a 24.',teach='Base financeira até Ensino Médio numa trilha única; retomada sem infantilizar; casos fictícios.',evidence='Aplicar e justificar critério em situação nova, com apoio registrado.',avoid=['seleção de série na plataforma','renda ou dívida pessoal obrigatória','papel parental ou docente presumido']),
'realizador-responsaveis':dict(start='Fundamentos financeiros comuns sem presumir domínio por ser responsável.',teach='Caso de acompanhamento, contraste entre apoio e resposta, decisão e plano de retomada.',evidence='Escolher intervenção que preserve a autoria da criança e justificar por evidência.',avoid=['responder pela criança','rotular caráter por gasto ou poupança','prometer medalha']),
'realizador-educadores':dict(start='Fundamentos financeiros e barreiras de acesso observados.',teach='Matriz, diagnóstico, exemplo de ensino, mediação, avaliação e revisão por tópico.',evidence='Plano de ensino alinhado e análise da relação que precisa de retomada.',avoid=['ocupação como garantia de conhecimento','atividade geométrica como prova automática de finanças'])}

def generate():
    core=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))
    roles=json.loads((BASE/'autoria/cursos-realizador-papeis.json').read_text(encoding='utf-8'))
    for c in core+roles:
        band=c['profile'];c['didacticContract']=CONTRACTS[band]
        c['illustrationCharacters']=(dict(names=['Dedé','Debinha'],stage='infantil') if band in ['faisca','explorador','construtor'] else dict(names=['Dedé','Debinha'],stage='adolescente') if band in ['inventor','arquiteto','visionario'] else dict(names=['André','Débora'],stage='adulto'))
        (BASE/'cursos'/band/'curso.json').write_text(json.dumps(c,ensure_ascii=False,indent=2),encoding='utf-8')
    (BASE/'autoria/cursos-compilados.json').write_text(json.dumps(core,ensure_ascii=False,indent=2),encoding='utf-8');(BASE/'autoria/cursos-realizador-papeis.json').write_text(json.dumps(roles,ensure_ascii=False,indent=2),encoding='utf-8')
    for p in (BASE/'treinamento').glob('*/*.json'):
        if p.stem not in ['basico','intermediario','avancado']:continue
        lib=json.loads(p.read_text(encoding='utf-8'));lib['didacticContract']=CONTRACTS[lib['ageBand']];lib['masteryIsNotVideoCompletion']=True
        for a in lib['activities']:a['evidence']=dict(accept=['fala','gesto','apontar','desenho','comunicação assistida','escrita quando escolhida'],recordSupport=True,transferToNewCase=True,speedIsNotCriterion=True)
        p.write_text(json.dumps(lib,ensure_ascii=False,indent=2),encoding='utf-8')
    (BASE/'autoria/contratos-didaticos.json').write_text(json.dumps(CONTRACTS,ensure_ascii=False,indent=2),encoding='utf-8')
    print('Contratos de ensino, apoios e evidências registrados nos nove públicos.')
if __name__=='__main__':generate()
