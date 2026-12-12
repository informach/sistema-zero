from pathlib import Path
import json,random
from atividades import choice,numeric,clean,money,BASE

def cq(prompt,good,bad,explanation):
    assert len(bad)==4 and good not in bad and len(set(bad))==4
    return dict(prompt=clean(prompt),options=[clean(good)]+[clean(x) for x in bad],correctAnswer=clean(good),explanation=clean(explanation),responseType='choice')
def nq(prompt,value,wrong,explanation,unit='reais'):
    fmt=lambda x:money(x) if unit=='reais' else str(x)+' '+unit
    return cq(prompt,fmt(value),[fmt(x) for x in wrong],explanation)

def initial(older):
    shift=1 if older else 0
    qs=[
    cq('Numa troca direta, uma pessoa não quer o objeto oferecido pela outra. Que uso do dinheiro pode ajudar?','Receber um valor e usá-lo para comprar o que precisa.',['Criar qualquer produto desejado.','Fazer todos desejarem o mesmo objeto.','Impedir qualquer comparação de preços.','Garantir que todos os preços serão iguais.'],'O dinheiro permite separar venda e compra; os desejos não precisam combinar diretamente.'),
    cq('Uma conta desenhada tem18reais. Um Pix de7reais foi enviado, sem outros movimentos. O que aconteceu?','O saldo passou a11reais.',['O Pix criou mais7reais na conta de quem pagou.','O saldo continua18porque foi pagamento digital.','O saldo passou a25reais.','A transferência foi um rendimento.'],'O pagamento movimentou7do saldo:18−7=11.'),
    nq('A personagem recebeu24reais e usou9para um item e5para outro. Quanto ficou?',10,[14,19,24,38],'Some as saídas:9+5=14. Saldo:24−14=10.'),
    cq('A mesma cesta custava20reais e agora custa25. Se a personagem continua com20reais, o que esta comparação mostra?','Ela já não consegue comprar a mesma cesta inteira.',['Seu poder de compra aumentou.','O dinheiro disponível passou a25automaticamente.','Todos os preços da economia aumentaram exatamente igual.','O preço da cesta diminuiu.'],'O mesmo saldo não acompanha o novo preço. Um preço isolado não mede sozinho a inflação de toda a economia.'),
    nq('Dois itens iguais custam18reais juntos na loja A. Na loja B, uma unidade custa10reais. Comprando os dois de que precisa, quantos reais a personagem economiza em A?',2,[1,9,10,18],'Em B, os dois custam20; em A,18. A diferença é2.'),
    cq('Uma sequência já calculada mostra100→110→121, sem depósitos novos. Qual explicação corresponde à segunda passagem?','O segundo acréscimo foi calculado sobre110.',['O segundo acréscimo foi necessariamente um depósito de11.','A base continuou100e o acréscimo foi sempre10.','Não houve nenhum acréscimo.','Todo saldo acima de100precisa resultar de um presente.'],'A atualização da base explica os11do segundo acréscimo, no modelo composto.'),
    nq('Há30reais. Um compromisso já usa12. Uma nova compra custa20. Quanto falta para cumprir os dois sem nova entrada?',2,[0,8,10,18],'Os compromissos somam32; há30. As mesmas fichas não podem ser contadas duas vezes.'),
    nq('A meta era36reais. Já havia12e o plano era guardar6por rodada. Antes de começar, o preço foi para42. Quantas novas rodadas serão necessárias, sem rendimento?',5,[3,4,6,7],'Agora faltam30. Guardando6por rodada, serão5aportes. O plano antigo de4não basta.','rodadas'),
    cq('Uma aplicação informa uma regra de pagamento ao contratar. Isso permite afirmar que nada pode dar errado?','Não; conhecer a regra não elimina todos os riscos.',['Sim; qualquer regra significa ganho sem risco.','Sim; renda fixa significa preço que nunca muda.','Sim; não é necessário saber quem deve pagar.','Sim; qualquer prazo atende a qualquer objetivo.'],'Regra conhecida, risco, prazo e possibilidade de acesso são informações diferentes.'),
    cq('Num título público federal, a pessoa empresta recursos. Quem assume o compromisso?','O Tesouro Nacional.',['O índice de inflação.','O saldo do cartão.','A personagem que já emprestou.','O brinquedo que será comprado.'],'O título é um compromisso do emissor público; não é participação societária.'),
    cq('Um cartão descreve CDB. Outro descreve debênture. Qual ligação de emissor está correta?','CDB: banco; debênture: empresa emissora.',['CDB: Tesouro Nacional; debênture: banco emissor.','CDB: banco; debênture: Tesouro Nacional.','CDB: empresa não financeira; debênture: índice de preços.','Os dois são sempre ações.'],'Identificar quem recebeu o empréstimo ajuda a distinguir os produtos.'),
    cq('O dinheiro será usado amanhã. A permite acesso nas condições necessárias; B só após90dias e promete mais retorno. Qual atende à necessidade de amanhã?','A, porque o prazo de acesso é compatível.',['B, porque uma taxa maior substitui o acesso.','B, porque90é um número maior.','As duas, independentemente do prazo.','Nenhuma decisão precisa considerar a data de uso.'],'A aplicação B não atende ao prazo informado; não basta olhar o retorno.'),
    cq('Uma vitrine reúne produtos diferentes. A personagem afirma que todos têm a mesma proteção só porque estão no mesmo aplicativo. O que falta verificar?','Produto, emissor e regras de cobertura.',['Somente a taxa de rendimento.','Somente o prazo de vencimento.','Nada; a proteção é sempre igual.','Somente a maior taxa anunciada.'],'O canal de venda não determina a cobertura de todos os produtos.'),
    cq('O cartão de uma participação passou de10para8em uma trajetória e de10para12em outra. Qual conclusão respeita os exemplos?','O valor da participação pode variar para mais ou para menos.',['Toda participação só aumenta.','Uma participação sempre paga juro fixo.','A primeira trajetória é impossível por ter diminuído.','A trajetória passada garante a seguinte.'],'Participação e resultado variável não são promessa de ganho.'),
    cq('Qual par distingue instituição e indicador do mercado de ações brasileiro?','B3: instituição; Ibovespa: índice.',['B3: inflação; Ibovespa: banco.','B3: cartão; Ibovespa: limite.','B3: índice de ações; Ibovespa: instituição.','Os dois são nomes da taxa básica de juros.'],'A instituição organiza ambientes; o índice acompanha uma carteira por metodologia.')]
    if older:
        qs[4]=nq('Uma caixa de3itens custa24reais. O mesmo item avulso custa9. Se a pessoa precisa dos3, quanto economiza com a caixa?',3,[1,6,8,9],'Três avulsos custam27; a caixa custa24. A economia é3.')
        qs[6]=nq('Uma família fictícia tem120reais para três despesas de35,40e50. Quanto precisa reduzir para que o total caiba sem empréstimo?',5,[0,10,15,85],'As despesas somam125; o recurso é120. A diferença é5.')
    return qs

def school(level):
    k=level
    qs=[
    cq('Um município quer comparar trocas e registrar preços na mesma unidade. Que função do dinheiro está em uso?','Unidade de conta, além de facilitar pagamentos.',['Garantia de que todo preço será fixo.','Garantia de que qualquer pessoa tem a mesma renda.','Criação automática de recursos por cartão.','Substituição de todo planejamento.'],'Uma unidade comum permite expressar e comparar valores.'),
    cq('Uma pessoa quer contratar seguro e outra quer intermediar compra de investimentos. Qual correspondência é adequada?','Seguradora e corretora de valores, respectivamente.',['Índice de inflação e salário.','Cartão de crédito e moeda.','Somente uma loja de bens de consumo.','As instituições têm todas exatamente a mesma função.'],'Os serviços são diferentes; é necessário reconhecer a função institucional.'),
    nq('No período entram750reais. Saem280,170e140. Quanto permanece?',160,[140,170,590,750],'Saídas de590; saldo de750−590=160.'),
    cq('Um anúncio usa urgência e um brinde para antecipar uma compra fora do plano. Qual verificação é pertinente?','Utilidade, custo completo e efeito sobre os outros compromissos.',['Somente o tamanho do brinde.','Somar limite do cartão à renda.','Ignorar as demais despesas.','Comprar antes de conhecer o total.'],'O anúncio não demonstra adequação ao orçamento ou ao objetivo.'),
    cq('A meta da Selic é diferente do IPCA porque:','A primeira é referência de juros decidida pelo Copom; o segundo é índice de inflação.',['As duas expressões são sinônimos de PIB.','IPCA é o órgão que decide a Selic.','Selic é uma taxa máxima que toda loja cobra.','As duas medem exclusivamente o lucro das empresas.'],'Identifique as variáveis antes de relacionar efeitos.'),
    nq('Um item custa160reais e recebe25%de desconto. Qual é o preço final?',120,[25,40,135,200],'Um quarto de160é40. Preço final160−40=120.'),
    nq('Um capital de200reais cresce10%por período, em regime composto, por2períodos. Sem outros movimentos, qual é o montante?',242,[20,40,220,240],'200×1,10×1,10=242. O segundo acréscimo usa o saldo220.'),
    cq('O PIB cresceu. Podemos afirmar, só com isso, que a renda de todas as famílias cresceu na mesma proporção?','Não; o indicador não mostra sozinho a distribuição.',['Sim; toda família recebe a mesma fração do PIB.','Sim; PIB é o extrato individual de cada pessoa.','Sim; crescimento elimina qualquer desigualdade.','A produção de serviços nunca entra no PIB.'],'Produção agregada e distribuição são informações diferentes.'),
    nq('Uma meta custa420reais. Já há60. Depois de guardar80em cada uma de3rodadas, o preço sobe20reais. Quantos reais ainda faltam?',140,[60,100,120,200],'O saldo é60+240=300. A nova meta é440. Faltam140.'),
    nq('Uma receita de900tem despesas equivalentes a70%. A pessoa quer guardar150e comprar um item de180com o que sobra. Quanto falta para fazer os dois sem nova entrada?',60,[0,30,90,270],'As despesas são630, sobra270. Meta e compra somam330; faltam60.'),
    cq('Um título paga100%do CDI, cujo valor futuro não foi informado. O que já é conhecido?','A regra de remuneração, mas não necessariamente o valor nominal futuro.',['Um ganho certo de100%sobre o capital.','O preço futuro de todas as ações.','A ausência de qualquer regra.','Uma taxa de inflação obrigatoriamente igual ao CDI.'],'Conhecer a regra não é conhecer o valor que a referência ainda terá.'),
    cq('O recurso precisa estar disponível em10dias. Uma aplicação só libera em180dias. Qual condição impede sua adequação?','A restrição de liquidez diante do prazo necessário.',['Uma rentabilidade abaixo da inflação, que não foi informada.','A existência de taxa anual.','Uma mudança da meta Selic, que não foi informada.','A preferência pessoal pelo número180.'],'O prazo de acesso não atende à necessidade.'),
    cq('Qual desenho de compromisso corresponde ao Tesouro Educa+?','Pagamentos mensais por5anos a partir de uma data, conforme as regras do produto.',['Garantia de vaga universitária.','Retorno definido pela nota do aluno.','Dividendo fixo perpétuo de uma empresa.','Um CDB de cooperativa, obrigatoriamente.'],'É um título público com fluxo próprio; o nome não garante vaga ou uso obrigatório numa instituição.'),
    cq('Uma debênture foi comprada num aplicativo de banco. Isso a torna coberta pela garantia ordinária do FGC?','Não; o produto não recebe essa cobertura por causa do canal de venda.',['Sim; qualquer ativo no aplicativo recebe a garantia.','Sim; toda dívida de empresa é depósito bancário.','Sim; a taxa define o direito à cobertura.','A garantia ordinária cobre qualquer perda de preço.'],'A elegibilidade depende de produto, emissor e regras, não do aplicativo.'),
    cq('Uma empresa quer recursos por dívida e outra por participação societária. Qual par corresponde?','Debêntures e ações, respectivamente.',['Ações e CDB emitido pela empresa não financeira.','IPCA e TR.','Saldo e limite de cartão.','Pix e orçamento.'],'Dívida cria compromisso de pagamento; participação tem outra relação de risco e resultado.'),
    cq('Um material afirma que poder sacar a poupança em qualquer dia significa receber o rendimento completo de um ciclo ainda não encerrado. Qual é o erro?','Confundir liquidez com o momento e a regra de crédito de rendimento.',['Confundir PIB com produção industrial apenas.','Tratar o limite de crédito como prazo.','Não chamar toda aplicação de ação.','Não é erro: sacar sempre garante o ciclo integral.'],'A regra da poupança usa período, menor saldo e aniversário; o acesso é uma questão diferente.'),
    cq('Dois saldos líquidos foram comparados com índices de inflação de períodos diferentes. O que precisa ser corrigido primeiro?','Colocar rendimentos e inflação no mesmo período de comparação.',['Escolher a maior taxa sem olhar o período.','Somar os nomes dos produtos.','Afirmar que qualquer ganho nominal é real.','Ignorar os custos já descontados.'],'A comparação de poder de compra exige uma base temporal consistente.'),
    cq('Uma garantia cobre crédito elegível, mas o título pode oscilar antes do vencimento. Qual conclusão está correta?','A garantia de crédito não elimina automaticamente o risco de mercado ou de liquidez.',['Toda garantia fixa o preço de qualquer venda.','Oscilação é sempre a mesma coisa que inadimplência.','Cobertura significa resgate instantâneo de qualquer produto.','Não é preciso conhecer o devedor.'],'As fontes de risco e as proteções devem ser analisadas separadamente.'),
    cq('Qual correspondência de produto e característica é adequada?','ETF busca acompanhar um índice; FII se liga a ativos imobiliários.',['Todo ETF investe somente em uma ação.','FII é uma taxa de inflação.','BDR é o nome de uma conta corrente nacional.','Fiagro investe exclusivamente em ações de bancos.'],'A classificação depende da estrutura e dos ativos; não garante rendimento fixo.'),
    nq('Uma participação custou80reais, distribuiu7e foi vendida por76. Sem custos, qual foi o resultado bruto?',3,[-4,4,7,11],'76+7−80=3. Considerar só a venda deixaria a distribuição de fora.')]
    if level>=2:
        qs[5]=nq('Um preço de200reais aumenta20%e depois recebe25%de desconto sobre o novo preço. Quanto fica?',180,[150,190,200,240],'200×1,20=240;240×0,75=180. A segunda base é240.')
        qs[6]=nq('Uma dívida chegou a363reais após2períodos de10%compostos, sem pagamentos intermediários. Qual era o capital?',300,[330,326.7,290.4,360],'O fator é1,10²=1,21.363÷1,21=300.')
        qs[16]=nq('Num modelo anual sem custos, a inflação é4%e a taxa real é5%. Qual é o rendimento nominal exato?',9.2,[9,5,4,20],'1,04×1,05−1=0,092. Somar taxas produz apenas aproximação.','porcentagem')
    if level==3:
        qs[8]=nq('Aportes no fim de3períodos serão100,120e140reais, sem rendimento. Já existem50, e o objetivo passou de400para450. Quanto ainda falta após os3aportes?',40,[0,20,50,90],'Os aportes somam360; com50iniciais,410. A nova meta450deixa40a completar.')
        qs[9]=nq('Uma pessoa dispõe de1000reais hoje. Duas obrigações de330e440vencem após1e2períodos. Sob taxa hipotética de10%por período e sem custos, qual é a soma dos valores presentes dessas obrigações?',round(330/1.1+440/(1.1**2),2),[770,700,630,600],'Cada fluxo volta à data de hoje:330÷1,10+440÷1,10²≈663,64. As hipóteses são de modelo, não previsão.')
    return qs

def generate():
    out=BASE/'avaliacoes';out.mkdir(exist_ok=True)
    specs=[('explorador','Anos Iniciais',initial(False)),('construtor','Anos Iniciais',initial(True)),('inventor','Nível1',school(1)),('arquiteto','Nível2',school(2)),('visionario','Nível3',school(3))]
    total=0;allsets=[]
    for band,level,qs in specs:
        first=8 if len(qs)==15 else 10;second=5 if len(qs)==15 else 8
        dataset=dict(key='olitef-'+band+'-simulado-autoral',publicName='Simulado de educação financeira',internalLevel=level,ageBand=band,state='autoria-local-nao-publicada',durationMinutes=90 if len(qs)==15 else 100,questions=[])
        for i,q in enumerate(qs):
            q['key']=dataset['key']+f'-q{i+1:02d}';q['family']='avaliacao-reservada-'+band+'-'+str(i+1)
            q['reservedForAssessment']=True;q['macro']='MA01' if i<first else 'MA02' if i<first+second else 'MA03'
            if len(qs)==15:q['targetDifficulty']=('fácil' if i<4 else 'médio' if i<6 else 'difícil') if i<8 else ('fácil' if i<11 else 'médio' if i==11 else 'difícil') if i<13 else 'fácil'
            else:q['targetDifficulty']=('fácil' if i<5 else 'médio' if i<8 else 'difícil') if i<10 else ('fácil' if i<13 else 'médio' if i<16 else 'difícil') if i<18 else 'fácil'
            q['points']={'fácil':3,'médio':4,'difícil':5}[q['targetDifficulty']]
            random.Random(q['key']).shuffle(q['options']);dataset['questions'].append(q)
        dataset['maximumPoints']=sum(q['points'] for q in qs)
        assert len({q['family'] for q in qs})==len(qs)
        (out/f'{band}.json').write_text(json.dumps(dataset,ensure_ascii=False,indent=2),encoding='utf-8')
        student=['# Simulado de educação financeira',f'Perfil de apresentação: {band}. Confirme com a escola a etapa escolar correspondente.','Responda antes de consultar a correção. Os recursos de acesso permitidos devem estar combinados.','']
        answer=['# Respostas comentadas • simulado',f'Perfil: {band}. Conteúdo de mediação, separado da tentativa.','']
        for i,q in enumerate(qs,1):
            student += [f'## Questão{i}',q['prompt']]+[f'- {chr(65+j)}. {o}' for j,o in enumerate(q['options'])]+['']
            letter=chr(65+q['options'].index(q['correctAnswer']))
            answer += [f'## Questão{i} • {letter}',q['correctAnswer'],q['explanation'],'']
        (out/f'{band}-simulado.md').write_text('\n'.join(student),encoding='utf-8')
        (out/f'{band}-correcao.md').write_text('\n'.join(answer),encoding='utf-8')
        allsets.append(dataset);total+=len(qs)
    (out/'encaminhamento-realizador.json').write_text(json.dumps(dict(publicName='Revisão final de educação financeira',profile='realizador',routing='Trilha adulta única até o Ensino Médio; sem seleção de série. Simulado final de Nível 3 e outros níveis como prática complementar.',requiresSchoolYearSelection=False,finalAssessment='olitef-visionario-simulado-autoral',complementarySets={x['internalLevel']:x['key'] for x in allsets},officialEligibility='A preparação comum não altera a elegibilidade da prova oficial, definida no regulamento.'),ensure_ascii=False,indent=2),encoding='utf-8')
    (out/'catalogo-reservado.json').write_text(json.dumps(allsets,ensure_ascii=False,indent=2),encoding='utf-8')
    print(total,'questões em5simulados autorais, com correção separada.')
    return allsets
def young_challenge():
    from atividades import YOUNG
    questions=[]
    for i,k in enumerate(['orcamento','precos','metas','risco','acoes','bolsa'],1):
        case=YOUNG[k][0];q=choice(*case,'encerramento-faisca-'+k)
        q.update(key=f'faisca-desafio-q{i}',prompt=clean(q['prompt']),correctAnswer=clean(q['correctAnswer']),explanation=clean(q['explanation']),access='Adulto pode ler e operar segundo a decisão da criança. Usar fichas, cartões e comunicação habitual; sem limite de tempo ou nota.')
        q['options']=[clean(o) for o in q['options']];random.Random(q['key']).shuffle(q['options']);questions.append(q)
    (BASE/'avaliacoes/faisca-desafio.json').write_text(json.dumps(dict(publicName='Desafio das pequenas escolhas',state='autoria-local-nao-publicada',kind='desafio-de-compreensao-sem-nota',notFormalExam=True,questions=questions),ensure_ascii=False,indent=2),encoding='utf-8')
if __name__=='__main__':generate();young_challenge()
