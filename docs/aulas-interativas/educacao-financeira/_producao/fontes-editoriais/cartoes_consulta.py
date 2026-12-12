"""Consulta visual de uma relação por vez; não é aula em texto nem lista para decorar."""
from pathlib import Path
import json,html
from portal_entrega import layout,hero
from perfis import PROFILES
from realizador_papeis import profiles_and_courses
from cenas_didaticas import building,text,rect,coin,box
from projeto import BASE
TERMS=[
('Banco Central','Supervisiona seu campo financeiro; o Copom, no Banco Central, decide a meta da Selic.','instituicao'),
('CVM','Acompanha o mercado de valores mobiliários.','instituicao'),
('Susep','Atua com seguros e previdência complementar aberta.','instituicao'),
('Previc','Atua com previdência complementar fechada.','instituicao'),
('Selic','Referência de juros. Sua meta é decidida pelo Copom.','referencia'),
('CDI','Referência ligada aos juros de operações entre instituições financeiras.','referencia'),
('IPCA','Índice de inflação: acompanha preços por uma metodologia.','referencia'),
('IGP-M','Outro índice de inflação, com metodologia diferente da do IPCA.','referencia'),
('TR','Significa Taxa Referencial; aparece em regras como a da poupança.','referencia'),
('PIB','Produção final de bens e serviços em um território e período.','referencia'),
('CDB','Dívida de um banco: conhecer emissor, regra, prazo e condições.','divida'),
('RDB','Recibo de Depósito Bancário. Não é a mesma sigla que RDC.','divida'),
('RDC','Recibo de Depósito Cooperativo, ligado à cooperativa de crédito.','divida'),
('LCI','Letra de crédito ligada ao setor imobiliário; não é a propriedade de uma casa.','divida'),
('LCA','Letra de crédito ligada ao agronegócio; não é participação direta numa fazenda.','divida'),
('Debênture','Dívida da empresa emissora. O comprador é credor, não vira sócio por esse título.','divida'),
('Tesouro Selic','Título público com referência ligada à Selic.','divida'),
('Tesouro Prefixado','Título público com taxa definida na contratação.','divida'),
('Tesouro IPCA+','Combina inflação e taxa real, conforme as regras do título.','divida'),
('Tesouro Educa+','Organiza pagamentos mensais por cinco anos, a partir de uma data. Não garante matrícula.','divida'),
('Tesouro RendA+','Organiza pagamentos mensais por vinte anos, a partir de uma data. Não é renda eterna.','divida'),
('Tesouro Reserva','Tem condições próprias de remuneração e acesso; não confundir com todos os demais títulos.','divida'),
('Poupança','Produto com regra de remuneração e data de crédito de rendimento; diferente do hábito de poupar.','divida'),
('FGC','Protege créditos e produtos elegíveis, dentro das condições e dos limites. Não cobre todo investimento.','protecao'),
('FGCoop','Mecanismo de proteção das cooperativas, com regras próprias. Não trocar pelo nome FGC.','protecao'),
('Ação','Participação numa empresa. Pode variar de preço e não promete ganho fixo.','participacao'),
('Dividendos','Distribuições de resultados quando realizadas; não são juro fixo mensal garantido.','participacao'),
('FII','Fundo ligado a ativos imobiliários. Conhecer carteira, riscos e condições.','participacao'),
('Fiagro','Fundo ligado às cadeias do agronegócio. Conhecer carteira, riscos e condições.','participacao'),
('ETF','Fundo que busca acompanhar um índice; há índices de ações e de renda fixa.','participacao'),
('BDR','Certificado negociado no Brasil que representa ativo do exterior. Ler o que ele representa.','participacao'),
('B3','Instituição que organiza ambientes de negociação. Não é o mesmo que o Ibovespa.','instituicao'),
('Ibovespa','Índice de uma carteira definida por metodologia; não é a própria bolsa.','referencia')]
YOUNG=[('Trocar','Um recurso muda de mãos numa troca.','divida'),('Usar','O que foi usado não continua disponível para outra escolha.','referencia'),('Guardar','Deixar um recurso para depois; a caixa não fabrica fichas.','divida'),('Escolher','Olhar o que a personagem precisa fazer.','referencia'),('Comparar','Olhar a mesma quantidade e o custo completo.','referencia'),('Emprestar','Conhecer o combinado de devolver.','divida'),('Participar','O valor de um cartão de participação pode subir ou cair.','participacao'),('Pedir apoio','Você pode parar e pedir ajuda a uma pessoa de confiança.','protecao')]
def illustration(kind):
    s=rect(0,0,700,250,'#EDF4FA',25)
    if kind in ['instituicao','divida']:s+=building(350,100,'',scale=1)
    elif kind=='protecao':s+='<path d="M350 35 430 65v80q-7 50-80 80-73-30-80-80V65Z" fill="#DCF0E4" stroke="#0B7A54" stroke-width="7"/>'+text(350,147,'?',61)
    elif kind=='participacao':
        s+='<circle cx="350" cy="130" r="82" fill="#DBE8FA"/><path d="M350 130V48a82 82 0 0 1 82 82Z" fill="#1B5CF3"/>'
    else:s+='<path d="M180 190h340m-340 0V50" fill="none" stroke="#46536E" stroke-width="4"/><path d="M190 160 270 100 345 140 430 75 510 120" fill="none" stroke="#0B7A54" stroke-width="8" stroke-linecap="round"/>'
    return '<svg class="lookup-picture" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 250" aria-hidden="true">'+s+'</svg>'
def generate():
    for p in PROFILES+[p for p,c in profiles_and_courses()]:
        band=p['slug'];terms=YOUNG if band=='faisca' else TERMS;folder=BASE/'treinamento'/band;folder.mkdir(exist_ok=True)
        cards=[dict(key=band+'-consulta-'+str(i+1),term=t,explanation=d,kind=k,spokenText=t+'. '+d,readingRequired=False,state='consulta-local-sem-audio-elevenlabs') for i,(t,d,k) in enumerate(terms)]
        (folder/'cartoes-consulta.json').write_text(json.dumps(dict(profile=band,cards=cards),ensure_ascii=False,indent=2),encoding='utf-8')
        body=hero(p['name'],'Uma ideia por vez','Consulta opcional. Você pode ouvir o nome e sua função e voltar à atividade.',band)+'<div class="actions"><a class="btn secondary" href="percurso.html">Voltar ao percurso</a></div><div class="panel" style="margin-top:24px">'
        for i,c in enumerate(cards):
            body+='<article class="lookup-card"'+(' hidden' if i else '')+'><span class="eyebrow">'+str(i+1)+' / '+str(len(cards))+'</span><h2>'+html.escape(c['term'])+'</h2>'+illustration(c['kind'])+'<p class="spoken-lookup">'+html.escape(c['explanation'])+'</p></article>'
        body+='<div class="actions"><button class="btn secondary" onclick="change(-1)">← Anterior</button><button class="btn" onclick="listen()">Ouvir</button><button class="btn secondary" onclick="change(1)">Próximo →</button></div></div><p class="small" style="margin-top:20px">Prévia local: voz do navegador. A produção usará a voz do Zappy. Não é necessário decorar todas as cartas.</p><style>.lookup-picture{width:100%;height:220px}.spoken-lookup{font-size:22px;max-width:760px}.lookup-card[hidden]{display:none}</style><script>let index=0;const cards=[...document.querySelectorAll(".lookup-card")];function change(d){if(window.speechSynthesis)window.speechSynthesis.cancel();cards[index].hidden=true;index=(index+d+cards.length)%cards.length;cards[index].hidden=false}function listen(){if(!window.speechSynthesis)return;window.speechSynthesis.cancel();const t=cards[index].querySelector("h2").textContent+". "+cards[index].querySelector("p").textContent;const s=new SpeechSynthesisUtterance(t);s.lang="pt-BR";window.speechSynthesis.speak(s)}</script>'
        (folder/'cartoes-consulta.html').write_text(layout('Cartões de consulta',body,2,p['name']),encoding='utf-8')
    print('Cartões de consulta por público, exibidos um de cada vez.')
if __name__=='__main__':generate()
