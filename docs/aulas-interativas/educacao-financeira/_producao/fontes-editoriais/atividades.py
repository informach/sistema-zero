"""Banco autoral: variações de raciocínio, com nível relativo ao perfil."""
from pathlib import Path
from decimal import Decimal
import json,random,hashlib,math
from conteudos import TOPICS
from perfis import PROFILES
from projeto import BASE

# Duas distinções por conceito. Cada tripla contém resposta válida e dois erros plausíveis.
FACTS={
'dinheiro':[
('O dinheiro facilita trocas e comparação de preços.','Só serve para ser guardado.','Cria produtos quando é transferido.'),
('Saldo e meio de pagamento são informações diferentes.','Ter cartão significa possuir dinheiro ilimitado.','O Pix fabrica o valor enviado.')],
'pagamentos':[
('Um Pix movimenta valores entre contas.','Um Pix é sempre um investimento.','Um Pix cria uma nova receita para quem paga.'),
('Crédito usado cria compromisso de pagamento.','O limite do cartão é uma parte do salário.','Uma compra no crédito nunca precisa ser paga.')],
'necessidades':[
('A necessidade depende da situação e da finalidade.','Todo objeto tem a mesma prioridade para todas as pessoas.','Tudo que dá vontade de comprar é essencial.'),
('O brinde precisa ser avaliado junto do custo completo.','Qualquer brinde torna uma oferta melhor.','O valor de uma pessoa depende do que ela compra.')],
'orcamento':[
('O saldo compara entradas e saídas do mesmo período.','O saldo é sempre igual à receita.','O limite do cartão deve ser somado à receita.'),
('Uma despesa recorrente pode mudar de valor.','Toda conta mensal tem valor fixo.','Toda despesa variável é dispensável.')],
'precos':[
('Para comparar preço por unidade, considere quantidade e custo.','A menor etiqueta sempre representa o menor custo.','Embalagens diferentes contêm sempre a mesma quantidade.'),
('Frete pode alterar a comparação entre duas ofertas.','Frete não entra no total de uma compra.','O pacote maior sempre é a melhor compra para qualquer objetivo.')],
'metas':[
('O valor já guardado reduz o que falta para uma meta.','A meta deve ignorar o que já foi guardado.','Uma meta é atingida só por estar planejada.'),
('Um plano pode ser revisto se preço ou recursos mudarem.','Todo plano precisa ser mantido sem revisão.','Poupar e receber juros são a mesma coisa.')],
'porcentagem':[
('Metade corresponde a50% de um total.','Metade corresponde sempre a50reais.','Duas partes de tamanhos diferentes são duas metades.'),
('A quantidade correspondente a uma porcentagem depende da base.','20% representam sempre20reais.','Uma porcentagem não depende de nenhum total.')],
'descontos':[
('O preço final é o preço inicial menos o desconto.','O valor do desconto é sempre o preço final.','Todo desconto aumenta o preço da mesma etapa.'),
('Mudanças sucessivas podem usar bases diferentes.','Aumentar e reduzir a mesma taxa sempre retorna ao valor inicial.','Toda sequência de taxas pode ser somada como cálculo exato.')],
'juros-simples':[
('No regime simples, a taxa incide sobre o capital inicial.','No regime simples, a base cresce obrigatoriamente a cada período.','Juros simples significam ausência de prazo.'),
('Montante é capital mais juros acumulados.','Montante é apenas o valor dos juros.','Capital é somente o acréscimo do último mês.')],
'juros-compostos':[
('O saldo atualizado vira base do período seguinte.','A base nunca muda nos juros compostos.','Todo aumento de saldo é causado por juros.'),
('Um aporte é dinheiro novo colocado na aplicação.','Um aporte é sempre juro recebido.','Juro e depósito adicional são o mesmo movimento.')],
'credito':[
('A soma das parcelas ajuda a conhecer o custo nominal total.','A menor parcela sempre indica a compra mais barata.','Parcelas iguais provam que não existem juros.'),
('Amortização é devolução do principal.','Amortização é receber um brinde.','Amortização é toda receita da pessoa.')],
'inflacao':[
('Inflação se refere ao nível geral de preços de um período.','A alta de um item mede sozinha a inflação de todo o país.','Inflação é o lucro de uma empresa.'),
('Rendimento nominal positivo não garante maior poder de compra.','Mais reais garantem sempre mais compras.','Preços e renda nunca precisam ser comparados no mesmo período.')],
'selic':[
('O Copom define a meta da Selic no Banco Central.','Uma loja decide a meta da Selic nacional.','A meta da Selic é uma medida de produção de mercadorias.'),
('A Selic influencia juros, mas não fixa sozinha cada preço.','Todos os empréstimos têm obrigatoriamente a mesma taxa da Selic.','Se a Selic muda, todos os preços mudam igual no mesmo dia.')],
'pib':[
('O PIB se refere à produção de bens e serviços finais num território e período.','O PIB mede apenas a quantidade de notas em circulação.','O PIB é o saldo bancário de cada família.'),
('O PIB sozinho não mostra a distribuição da renda.','Um PIB maior garante que todas as famílias ganharam igualmente.','O PIB é uma medida completa de toda qualidade de vida.')],
'poupar':[
('Poupar é separar recursos para outro momento.','Poupar significa ter obrigatoriamente uma caderneta de poupança.','Guardar numa caixa cria juros automaticamente.'),
('Investir envolve condições e riscos que precisam ser conhecidos.','Qualquer aplicação tem risco zero.','Só é possível aprender finanças investindo dinheiro real.')],
'risco':[
('Liquidez envolve obter dinheiro no momento e nas condições necessários.','Liquidez é sempre o maior lucro.','Liquidez é sinônimo de não existir oscilação de preço.'),
('Crédito, mercado e liquidez são fatores diferentes de risco.','Todo risco se resolve escolhendo a maior taxa.','Uma garantia de crédito elimina toda perda de mercado.')],
'renda-fixa':[
('Na renda fixa, a regra da remuneração é conhecida na contratação.','Renda fixa significa ausência de qualquer risco.','Na renda fixa, o preço nunca pode oscilar.'),
('No pós-fixado, a regra é conhecida e o resultado acompanha uma referência.','No pós-fixado, nem a regra pode ser conhecida.','Prefixado e pós-fixado significam sempre o mesmo resultado.')],
'indexadores':[
('IPCA e IGP-M são índices de inflação com métodos diferentes.','IPCA é o nome da bolsa de valores.','IGP-M é o valor da renda de toda família.'),
('100% do CDI significa acompanhar a referência contratada, não dobrar o capital.','100% do CDI sempre dobra o capital no período.','110% do CDI significa110%de ganho direto sobre o capital.')],
'poupanca':[
('Poupar é uma ação; caderneta de poupança é um produto.','Todo ato de guardar dinheiro usa necessariamente uma caderneta.','Poupança é outro nome para ação de empresa.'),
('A data de aniversário influencia o crédito de rendimento da poupança.','A poupança credita rendimento ao cliente em qualquer minuto.','Poder sacar prova que todo o rendimento do ciclo será recebido.')],
'titulos-publicos':[
('Em títulos públicos federais, o devedor é o Tesouro Nacional.','CDB é um título emitido pelo Tesouro Nacional.','Comprar título público equivale a virar sócio do governo.'),
('Os títulos podem ter regras e fluxos de pagamento diferentes.','Todos os títulos públicos têm o mesmo prazo e fluxo.','Um título para educação garante vaga numa faculdade.')],
'cdb':[
('CDB representa um empréstimo ao banco emissor.','CDB representa participação societária em qualquer empresa.','CDB é um índice de inflação.'),
('Debênture é dívida; ação é participação societária.','Debênture e ação têm sempre a mesma obrigação de pagamento.','Comprar debênture significa ser sócio da empresa.')],
'garantias':[
('Cobertura depende de produto, instituição e regras.','Tudo que é vendido num banco recebe proteção do FGC.','O FGC cobre qualquer perda de preço de ação.'),
('Créditos cobertos do mesmo conglomerado são considerados em conjunto.','Cada CDB do mesmo banco cria um limite ordinário novo.','Uma garantia elimina a necessidade de conferir o emissor.')],
'acoes':[
('Uma ação representa participação numa empresa.','Uma ação garante juro fixo mensal.','Uma ação é sempre uma dívida do Tesouro Nacional.'),
('Retorno considera variação de preço e distribuições, quando houver.','Uma distribuição garante lucro total.','O passado garante a mesma rentabilidade no futuro.')],
'bolsa':[
('B3 é a instituição; Ibovespa é um índice.','Ibovespa é um banco que emite CDB.','B3 e inflação são a mesma informação.'),
('É preciso conhecer os ativos de um fundo, não apenas seu nome.','Todo ETF investe obrigatoriamente apenas em ações.','Todo fundo garante o mesmo pagamento mensal.')],
'retorno-real':[
('Resultado real compara crescimento do dinheiro e preços.','Resultado real é sempre a taxa bruta anunciada.','Resultado líquido ignora todos os custos.'),
('Taxas e inflação devem se referir ao mesmo período para uma comparação consistente.','É correto comparar uma taxa mensal com inflação anual sem conversão.','Subtrair taxas é sempre o cálculo real exato.')],
'valor-tempo':[
('Fluxos em datas diferentes precisam de uma referência temporal.','Todas as parcelas devem ser tratadas como pagamento no último dia.','O tempo é irrelevante em qualquer cálculo financeiro.'),
('No composto, taxas equivalentes são relacionadas por fatores.','Dobrar o prazo sempre dobra exatamente o saldo.','A taxa mensal composta sempre equivale à anual dividida por12.')],
'digital':[
('Custo completo inclui condições como frete e recorrência.','A menor etiqueta basta para decidir qualquer compra virtual.','Um teste gratuito nunca pode prever cobrança futura.'),
('Uma pressão por segredo ou código de segurança exige interromper e verificar.','É necessário enviar um código para qualquer pessoa que prometa retorno.','Uma promessa de ganho sem risco dispensa verificação.')],
'prova':[
('A operação deve responder ao que a pergunta pede.','Todo número do texto precisa entrar na conta.','Encontrar qualquer número de uma alternativa comprova a resposta.'),
('É útil rever o conceito e tentar outra situação depois de um erro.','Memorizar letras é suficiente para dominar o conteúdo.','Um acerto isolado prova domínio de todas as variações.')]
}

def money(n):return f'R$ {n:,.2f}'.replace(',','X').replace('.',',').replace('X','.')
def choice(prompt,good,bad1,bad2,explanation,family):
    return dict(responseType='choice',prompt=prompt,options=[good,bad1,bad2],correctAnswer=good,explanation=explanation,family=family)
def numeric(prompt,answer,explanation,family,unit='reais'):
    return dict(responseType='numeric',prompt=prompt,correctAnswer=answer,unit=unit,explanation=explanation,family=family,tolerance=.005 if unit=='reais' else 0)

def applied(key,p,tier,variant):
    young=p['slug'] in ['faisca','explorador'];middle=p['slug']=='construtor'
    n=10 if young else 80 if middle else p['units']; b=variant+1
    if key=='orcamento':
        incoming=8+b if young else n+20*b;expense=3+b if young else n//2+10*b
        extra=1 if young else 5*b
        if tier=='intermediario':return numeric(f'Entraram {incoming} '+('fichas' if young else 'reais')+f' e saíram {expense}. Depois entrou mais {extra}. Quanto ficou?',incoming-expense+extra,f'{incoming} − {expense} + {extra} = {incoming-expense+extra}. O segundo movimento é uma entrada.','saldo-movimentos', 'fichas' if young else 'reais')
        return choice(f'A personagem tem {incoming} e já comprometeu {expense}. Uma nova compra custa {incoming-expense+extra}. Sem nova entrada, qual conclusão vale?',f'Faltam {extra} para essa nova compra.','A compra cabe porque o valor inicial era maior.','O dinheiro comprometido pode ser usado de novo.',f'Depois do compromisso restam {incoming-expense}; a nova compra supera esse valor em {extra}.','saldo-compromisso')
    if key=='precos':
        a=4+b if young else 30+5*b;shipping=1 if young else 8+b
        if tier=='intermediario':return numeric(f'O mesmo item custa {a} reais mais {shipping} de entrega em A. Em B custa {a+shipping+2} com entrega incluída. Quantos reais A custa a menos?',2,f'A custa {a+shipping}; B custa {a+shipping+2}. A diferença é2.','preco-custo-completo')
        return choice(f'O pacote de2itens custa {2*a-1} reais; uma unidade custa {a}. A personagem precisa de um único item e não dará uso ao outro. Qual justificativa considera o objetivo?',f'Comprar uma unidade gasta {a} reais; o menor preço por item do pacote não reduz esse desembolso.','O pacote é obrigatório porque tem menor preço por unidade.','O item extra não consome dinheiro do orçamento.',f'O pacote custa {2*a-1}, que é maior que {a}. A necessidade é de apenas uma unidade.','preco-quantidade-finalidade')
    if key=='metas':
        target=8 if young else 90+10*b;start=2 if young else 20;deposit=2 if young else 15+b*5
        needed=math.ceil((target-start)/deposit)
        if tier=='intermediario':return numeric(f'A meta é de {target}. Já existem {start}. Em cada rodada serão guardados mais {deposit}, sem juros. Quantas novas rodadas completas são necessárias?',needed,f'Faltam {target-start}; {needed-1}rodadas não bastam e {needed}atingem a meta.','meta-prazo-aporte','rodadas')
        return choice(f'O plano atingia uma meta de {target} com {start}iniciais e depósitos de{deposit}. O preço aumentou{deposit}, e os depósitos ficaram iguais. O que o plano exige?', 'Recalcular o prazo ou alterar os aportes; o plano anterior pode não bastar.','Manter a conclusão anterior porque a vontade não mudou.','Tratar o aumento de preço como juro recebido.','A meta mudou; a soma dos recursos precisa ser comparada ao novo valor.','meta-revisao')
    if key=='porcentagem':
        total=8+4*variant if young else 80+40*variant
        if tier=='intermediario':return numeric(f'Uma coleção tem {total}. A metade será separada. Quantos ficam nessa metade?',total//2,f'Duas partes de{total//2}formam o total{total}.','metade-outro-total','itens')
        return choice(f'Duas coleções têm{total}e{total*2}itens. Separamos metade de cada uma. Qual comparação está correta?',f'As metades são{total//2}e{total}; a segunda tem o dobro de itens.','As duas metades têm o mesmo número porque ambas são50%.','A porcentagem aumenta só porque a coleção é maior.','A relação metade fica igual, mas a base da segunda coleção é o dobro.','porcentagem-bases')
    if key=='descontos':
        if young:
            return choice('Um preço cai de10para8. Depois volta para10. Qual grupo representa o que mudou?', 'Na primeira mudança saíram2; na segunda entraram2.','Na primeira mudança saíram8; na segunda entraram10.','A compra final custa2.','Compare cada etiqueta com a imediatamente anterior; o valor que muda não é o preço final.','etiquetas-variacao-'+str(variant))
        original=100+100*variant;up=20 if tier=='avancado' and not middle else 10;after=original*(1+up/100)*(1-up/100)
        return numeric(f'Um item de{money(original)}aumenta{up}% e depois recebe{up}%de desconto sobre o novo preço. Quanto custa ao final?',round(after,2),f'Use os fatores{1+up/100}e{1-up/100}. As bases das duas mudanças são diferentes.','mudancas-sucessivas')
    if key in ['juros-simples','juros-compostos']:
        if young or middle:
            return choice('A tabela A mostra100→110→120. A tabela B mostra100→110→121. Para explicar a segunda passagem, qual informação é relevante?', 'A usou100como base; B usou o novo saldo110.','As duas usaram sempre a mesma base.','B só mudou porque recebeu um depósito adicional informado.','Não foi informado aporte. A diferença é a base do cálculo do segundo acréscimo.','juros-tabelas-'+str(variant))
        capital=100*(variant+1);rate=10;periods=2 if tier=='intermediario' else 3
        final=capital*(1+.1*periods) if key=='juros-simples' else capital*1.1**periods
        if tier=='intermediario':return numeric(f'Capital de{money(capital)}, taxa de10%por período, {periods}períodos e regime '+('simples' if key=='juros-simples' else 'composto')+'. Qual é o montante, sem outros movimentos?',round(final,2),'A base é constante no simples e é atualizada a cada período no composto. Some o capital ao rendimento.','calculo-'+key)
        return numeric(f'Um capital chegou a{money(final)}após{periods}períodos de10%, em regime '+('simples' if key=='juros-simples' else 'composto')+'. Sem outros movimentos, qual era o capital inicial?',capital,'Faça o caminho inverso: divida o montante pelo fator total correspondente ao regime e ao prazo.','inverso-'+key)
    if key=='credito':
        cash=6 if young else 180+20*variant;count=3 if young else 4;inst=3 if young else (cash+20+20*variant)/count;total=count*inst
        if tier=='intermediario':return numeric(f'Um item custa{cash}reais à vista ou{count}parcelas de{inst:g}. Qual é o custo adicional nominal do parcelamento?',total-cash,f'Total parcelado{total:g}; subtraia{cash}. A conta não determina a taxa efetiva mensal.','credito-total')
        return choice(f'Uma compra tem custo total menor à vista, mas usaria um recurso necessário a uma despesa essencial amanhã. Qual dado ainda precisa entrar na decisão?','A disponibilidade para a despesa e as condições completas das alternativas.','Só o menor total, ignorando a despesa de amanhã.','Somente o valor da menor parcela anunciada.','Menor custo e disponibilidade no prazo são critérios diferentes; não há uma escolha responsável só pela etiqueta.','credito-restricao')
    if key in ['inflacao','retorno-real']:
        if young or middle:return choice('Antes,10fichas compravam5itens. Agora compram apenas2dos mesmos itens. O que mudou nesta comparação?', 'O poder de compra das10fichas diminuiu.','A quantidade de fichas aumentou.','A cesta ficou necessariamente mais barata.','As mesmas fichas compram menos itens equivalentes.','poder-compra-concreto-'+str(variant))
        rate=10+variant*2;infl=5+variant
        if tier=='intermediario':return choice(f'O saldo cresce{rate}%e a cesta cresce{infl}%no mesmo período, sem custos. Qual conclusão cabe nesse modelo?','O poder de compra aumenta.','O poder de compra necessariamente diminui.','Só o número de reais muda; a comparação é impossível com os dados dados.','O fator de crescimento do saldo é maior que o fator de crescimento da cesta, nas hipóteses dadas.','retorno-poder-compra')
        real=((1+rate/100)/(1+infl/100)-1)*100
        return numeric(f'No mesmo período, o saldo líquido rende{rate}%e a inflação é{infl}%. Qual é o ganho real, em porcentagem, arredondado a duas casas?',round(real,2),'Divida o fator do retorno pelo fator da inflação e subtraia1. A diferença simples é uma aproximação.','retorno-real-fatores','porcentagem')
    if key=='indexadores' and not (young or middle):
        ref=8+variant*2;mult=100+10*variant
        if tier=='intermediario':return numeric(f'Num modelo simplificado de um período, a referência rendeu{ref}%. Quanto corresponde a{mult}%dessa referência, em porcentagem?',ref*mult/100,f'Calcule{ref}×{mult/100}. Trata-se do modelo de um período, não de regra universal de acumulação diária.','cdi-modelo-periodo','porcentagem')
        return choice(f'Uma aplicação rende{mult}%de uma referência. O valor dessa referência no futuro não foi informado. O que sabemos?','A regra é conhecida, mas o rendimento nominal futuro depende da referência.','O retorno futuro é exatamente'+str(mult)+'%do capital.','O retorno não tem regra contratada.','O percentual multiplica a referência; ele não informa sozinho o percentual sobre o capital.','indexador-dado-ausente')
    if key=='acoes':
        if young:return choice('O cartão de uma participação valia5. Depois pode aparecer com4ou6. Qual frase respeita as duas possibilidades?','O valor pode diminuir ou aumentar.','Na próxima vez sempre será maior.','É impossível que uma participação perca valor.','As duas trajetórias são possíveis; nenhuma promete o próximo resultado.','participacao-oscilacao-'+str(variant))
        buy=50+10*variant;sell=buy-4;income=6+2*variant
        if tier=='intermediario':return numeric(f'Uma participação custou{buy}, distribuiu{income}e foi vendida por{sell}. Qual o resultado bruto, sem custos?',sell+income-buy,'Some venda e distribuição; subtraia o valor pago. Conte cada fluxo uma vez.','acao-retorno-total')
        return choice(f'Uma participação pagou{income}de distribuição. O preço de venda e o valor pago não foram informados. O que podemos concluir?','A distribuição sozinha não demonstra o retorno total.','A distribuição prova lucro total de'+str(income)+'.','A distribuição impede perda na venda.','O retorno total depende também da variação de preço e dos custos aplicáveis.','acao-informacao-ausente')
    if key=='valor-tempo':
        capital=100*(variant+1);future=round(capital*1.1**2,2)
        if tier=='intermediario':return numeric(f'Com taxa hipotética de10%por período, qual valor de hoje equivale a{money(future)}daqui a2períodos, sem custos?',capital,'Traga os dois períodos para a mesma data: valor futuro dividido por1,10².','valor-presente')
        return choice('Duas propostas têm o mesmo total, mas uma paga tudo hoje e outra em datas diferentes. Para comparar por valor do dinheiro no tempo, o que falta?','A taxa e as datas de cada fluxo, com uma data de referência.','Só contar o número de parcelas.','Afirmar que os totais iguais tornam todas as condições iguais.','A equivalência exige levar cada fluxo à mesma data sob hipóteses explícitas.','fluxos-condicoes')
    return None

# Casos que exigem aplicação ou comparação qualitativa.
CASES={
'dinheiro':[
('Duas pessoas querem trocar objetos, mas só uma deseja o objeto da outra. Que função do dinheiro ajuda?','Permitir receber um valor e usá-lo noutra troca.','Obrigar todos a quererem o mesmo objeto.','Produzir o objeto que falta.','A moeda facilita combinar trocas que não ocorreriam diretamente.'),
('Uma carteira recebeu uma nota maior e perdeu várias menores. Podemos concluir que seu valor aumentou só contando as notas?','Não; é preciso somar o valor de cada nota.','Sim; a maior quantidade de notas sempre vale mais.','Sim; toda nota tem o mesmo valor.','Quantidade de cédulas e valor monetário são grandezas distintas.')],
'pagamentos':[
('Uma personagem quer pagar um serviço e outra quer contratar um seguro. Que correspondência faz sentido?','Pagamento com serviço de conta; seguro com seguradora.','Os dois serviços só podem ser feitos pela bolsa.','Seguro é uma função do índice de inflação.','Os serviços e as instituições não são intercambiáveis.'),
('Um banco comercial oferece um CDB. Ele pode decidir a meta nacional da Selic por oferecer esse título?','Não; emitir CDB e decidir a meta da Selic são funções diferentes.','Sim; o banco com maior taxa define a meta.','Sim; toda instituição financeira tem essa função.','A meta da Selic é decidida pelo Copom no Banco Central.')],
'necessidades':[
('A mesma bicicleta seria usada por uma pessoa para deslocamento necessário e por outra como um modelo extra. Como avaliar a necessidade?','Pela finalidade, pelas alternativas e pelas condições de cada pessoa.','Pelo preço apenas.','Pelo que os amigos consideram mais bonito.','O contexto altera a prioridade; o objeto não define sozinho a necessidade.'),
('Um anúncio oferece um brinde de que a personagem não precisa, mas aumenta o total. Qual comparação ajuda?','Comparar o conjunto com comprar apenas o que atende ao objetivo.','Aceitar porque o brinde elimina qualquer custo.','Usar o limite do cartão como nova renda.','O custo de uma oferta inclui o conjunto e aquilo a que se renuncia.')],
'selic':[
('Uma notícia informa aumento da meta da Selic. Isso significa que a inflação do mês teve exatamente essa taxa?','Não; Selic é referência de juros e inflação mede preços.','Sim; os dois nomes são sinônimos.','Sim; todo indicador econômico mede a mesma coisa.','Juros e preços se relacionam, mas são variáveis distintas.'),
('Após uma decisão do Copom, um empréstimo tem taxa diferente da Selic. Essa diferença é impossível?','Não; risco e custos podem compor a taxa do empréstimo.','Sim; a Selic é o limite de toda taxa contratada.','Sim; nenhum contrato pode ter taxa própria.','A referência de juros não é a taxa obrigatória de todo empréstimo.')],
'pib':[
('Uma cidade produz mais e ainda tem famílias com baixa renda. Os fatos podem coexistir?','Sim; produção agregada não mostra sozinha como a renda foi distribuída.','Não; mais PIB elimina toda desigualdade.','Não; PIB e renda individual são sempre iguais.','É preciso outra informação para examinar a distribuição.'),
('O valor em reais da produção cresceu e os preços também. Isso prova aumento da quantidade produzida na mesma proporção?','Não; precisamos separar variação de preços e de volume.','Sim; valores nominais e quantidades sempre crescem igual.','Sim; preços nunca afetam medidas em reais.','O valor nominal pode variar por volume, preços ou ambos.')],
'poupar':[
('Uma caixa tinha10 e recebeu um depósito de5; não havia regra de rendimento. O que explica o saldo15?','O novo aporte de5.','Cinco de juros criados pela caixa.','Uma valorização garantida de toda aplicação.','O crescimento veio de dinheiro colocado, não de rendimento.'),
('Duas pessoas têm objetivos com prazos diferentes. Devem escolher sempre a mesma aplicação?','Não; finalidade, prazo, acesso e riscos precisam ser comparados.','Sim; há um produto melhor para todo mundo.','Sim; só a taxa anunciada determina a escolha.','A adequação depende da situação e das condições.')],
'risco':[
('A reserva será usada amanhã; uma aplicação só libera em90dias. O maior retorno resolve esse problema?','Não; ela não atende ao prazo.','Sim; a maior taxa substitui o acesso ao dinheiro.','Sim; um nome conhecido elimina a restrição.','A necessidade de uso exclui uma opção com prazo incompatível.'),
('Um título tem proteção de crédito e pode variar de preço antes do vencimento. Qual frase distingue os riscos?','Proteção de crédito não elimina automaticamente perda de mercado.','Toda garantia mantém qualquer preço fixo.','Oscilação de preço é sempre inadimplência do emissor.','Crédito e mercado são fontes diferentes de risco.')],
'renda-fixa':[
('A regra diz100%de um indicador que muda. O que é conhecido antes?','A regra contratada, embora o resultado dependa do indicador.','O resultado exato em reais, sem saber indicador ou capital.','Nenhuma regra, porque é pós-fixado.','Pós-fixado não significa ausência de regra.'),
('Um título prefixado foi vendido antes do vencimento. Podemos prometer sempre o valor projetado para o vencimento?','Não; a venda antecipada pode ter preço diferente.','Sim; renda fixa impede qualquer oscilação.','Sim; a data da venda não importa.','A regra contratada e o preço de saída antecipada são aspectos distintos.')],
'indexadores':[
('Um relatório mistura IPCA, Selic e CDI como se fossem todos índices de inflação. Como corrigir?','IPCA mede inflação; Selic e CDI se relacionam a juros.','Todos medem apenas preços.','Todos representam a produção do país.','A função de cada indicador precisa ser identificada.'),
('Duas aplicações acompanham referências diferentes. Qual dado é necessário para comparar um período passado?','O resultado das referências no mesmo período e as condições de cada aplicação.','Somente o nome mais conhecido.','Somente o maior número do anúncio.','Sem período e condições equivalentes, os números não respondem à comparação.')],
'poupanca':[
('A pessoa sacou antes da data de aniversário da poupança. Poder sacar prova que o rendimento do ciclo sobre o valor retirado será recebido?','Não; acesso e crédito de rendimento são coisas diferentes.','Sim; todo saque inclui o rendimento do mês inteiro.','Sim; o aniversário não tem função.','A regra usa o período e o menor saldo; é necessário observar as condições.'),
('Uma frase diz que a poupança sempre remunera pela mesma parcela adicional, em qualquer cenário da Selic. Qual problema existe?','A regra depende do cenário e da data dos depósitos.','Não existe; toda regra financeira é imutável.','A frase só erra porque poupança é ação de empresa.','As condições e o patamar da Selic precisam ser considerados.')],
'titulos-publicos':[
('Uma pessoa quer reconhecer o título que organiza pagamentos mensais durante5anos a partir de uma data. Qual desenho corresponde?','Tesouro Educa+.','Uma ação com dividendo mensal garantido.','Qualquer CDB, sempre com o mesmo fluxo.','Educa+ tem desenho próprio; não garante vaga em faculdade.'),
('Um material atribui a todos os títulos as condições de disponibilidade do Tesouro Reserva. O que revisar?','As regras específicas de cada título, pois não são automaticamente iguais.','Só a cor do anúncio.','Nada; todos têm o mesmo fluxo e acesso.','Tesouro Reserva, Selic, Prefixado e outros têm características que devem ser distinguidas.')],
'cdb':[
('A empresa captou recursos com obrigação de devolução por debênture. O investidor virou sócio por isso?','Não; nesse instrumento ele é credor.','Sim; toda captação transforma credores em sócios.','Sim; debênture é sinônimo de ação.','Dívida e participação societária são relações diferentes.'),
('RDC e CDB aparecem em dois cartões. Qual relação ajuda a distingui-los?','RDC se liga à cooperativa; CDB ao banco emissor.','Ambos são índices de inflação.','RDC é sempre uma ação estrangeira.','Identificar o emissor e a natureza do compromisso esclarece as siglas.')],
'garantias':[
('Uma corretora vende fundos, CDB e debêntures. Podemos atribuir a garantia ordinária do FGC a todos só pelo canal de venda?','Não; o produto e o emissor precisam ser elegíveis.','Sim; o aplicativo protege tudo da mesma forma.','Sim; o nome corretora substitui as regras.','O canal da compra não define a cobertura.'),
('Dois produtos cobertos do mesmo conglomerado somam300mil reais. O limite ordinário de250mil se aplica a cada um separadamente?','Não; os créditos cobertos são somados nesse conglomerado.','Sim; cada produto cria um limite novo.','Sim; trocar o nome do produto elimina o teto.','É necessário considerar o conjunto e também as demais regras de cobertura.')],
'bolsa':[
('Uma pessoa quer uma carteira que acompanhe um índice, em vez de escolher cada ativo separadamente. Que descrição corresponde?','Um fundo de índice, como um ETF.','Uma garantia de lucro fixo da bolsa.','Um limite de cartão.','O ETF procura acompanhar uma referência; ainda tem custos e riscos.'),
('Um fundo está ligado a ativos imobiliários e outro ao agronegócio. Quais nomes ajudam a distinguir?','FII e Fiagro.','CDB e saldo de cartão.','IPCA e limite de crédito.','Os nomes se relacionam ao tipo de ativos e à estrutura dos produtos.')],
'digital':[
('Uma oferta de preço menor acrescenta frete e assinatura. O que precisa ser comparado?','O custo completo e a duração do compromisso.','Apenas o primeiro número anunciado.','Apenas o valor do cupom, sem as condições.','Uma cobrança recorrente pode mudar o total e a adequação.'),
('Uma mensagem promete ganho certo, exige segredo e pede um código. Como continuar com segurança?','Interromper e verificar por um canal oficial, sem entregar o código.','Enviar o código para não perder a oferta.','Usar outro código pessoal para testar.','Código e urgência não devem substituir verificação; o estudo não exige transação real.')],
'prova':[
('O problema pede os juros; a pessoa respondeu o montante. Qual revisão resolve o tipo de erro?','Separar capital e juros e responder à grandeza pedida.','Trocar a letra sem rever a conta.','Somar todos os dados novamente, sem ler a pergunta.','A resposta precisa ter significado e unidade coerentes com o pedido.'),
('Depois de acertar um exemplo conhecido, como conferir compreensão?','Resolver uma situação nova e explicar o critério usado.','Repetir a letra da mesma questão.','Medir apenas a velocidade do clique.','Aplicar em outra situação ajuda a distinguir compreensão e memorização.')]
}

YOUNG={
'dinheiro':[
('A personagem tem5fichas e usa2. Qual grupo continua com ela?','3fichas.','5fichas.','2fichas.','As2usadas saíram do grupo disponível:5−2=3.'),
('Há5fichas. Uma escolha custa3e outra custa4. É possível fazer as duas sem receber mais?','Não; juntas custam7.','Sim; cada escolha custa menos que5.','Sim; as fichas usadas continuam disponíveis.','As escolhas usam o mesmo grupo de5. Somar os custos mostra que faltam2.')],
'pagamentos':[
('A conta desenhada tem5. Um pagamento de2faz o saldo passar a3. O celular criou fichas novas?','Não; ajudou a movimentar o valor.','Sim; criou2fichas.','Sim; o saldo passa a7.','O pagamento retirou2do saldo de5.'),
('O desenho mostra um cartão e uma conta vazia. Só ter o cartão significa ter dinheiro de presente?','Não; é preciso conhecer o saldo e o combinado.','Sim; todo cartão cria dinheiro.','Sim; nunca é necessário pagar depois.','O cartão não é uma fonte ilimitada de recursos.')],
'necessidades':[
('A personagem está na chuva. O que atende a ficar protegida agora?','Uma capa adequada.','Um brinquedo sem relação com a chuva.','Uma embalagem vazia.','A escolha precisa atender à situação apresentada.'),
('A personagem tem proteção e guardou fichas para um brinquedo. Pode ser uma escolha diferente da anterior?','Sim; a situação e a finalidade mudaram.','Não; todo brinquedo é sempre proibido.','Não; todas as pessoas precisam escolher igual.','Desejos podem ser planejados; o contexto muda a prioridade.')],
'orcamento':[
('Chegaram8fichas e3saíram. Quantas ficaram?','5.','8.','3.','Separe as3usadas e conte as5que ficaram.'),
('Há5fichas. Duas já foram separadas para um compromisso. Restam quantas para uma nova escolha?','3.','5.','7.','As mesmas2fichas não podem cumprir o compromisso e uma nova compra ao mesmo tempo.')],
'precos':[
('O mesmo item custa3fichas em A e4em B. Onde são usadas menos fichas?','Em A.','Em B.','É igual.','A quantidade e o item são iguais;3é menor que4.'),
('Em A, o item custa3e a entrega custa2. Em B, o mesmo item custa4com entrega incluída. Qual total é menor?','B, com4.','A, com3.','Os dois custam3.','A custa5no total e B custa4.')],
'metas':[
('A meta tem6espaços. Já foram preenchidos2. Quantos faltam?','4.','2.','6.','Compare o que já está preenchido com o total de6.'),
('A meta era6. A personagem já tem4. Se guardar mais2, chega à meta?','Sim;4+2=6.','Não; sempre precisa de mais6.','Sim, porque a caixa cria o que falta.','A chegada vem do novo aporte de2, não de fichas criadas pela caixa.')],
'poupar':[
('Uma caixa tinha3fichas e recebeu mais1. Por que agora tem4?','Porque alguém colocou mais1.','Porque a caixa sempre fabrica fichas.','Porque as3desapareceram.','O aumento veio da nova ficha colocada.'),
('A personagem quer guardar2fichas. Qual imagem deve escolher?','Duas fichas separadas para depois.','As duas fichas gastas e ainda contadas como guardadas.','Nenhuma ficha, com promessa de que já guardou duas.','Guardar mantém um recurso disponível para outro momento.')],
'risco':[
('A personagem precisa da ficha amanhã. A caixa A abre hoje; B só depois de muitas rodadas. Qual atende ao prazo?','A.','B.','A quantidade desenhada na tampa dispensa conferir o prazo.','É preciso conseguir usar a ficha no momento necessário.'),
('Agora a personagem só precisa depois de todas essas rodadas. Ainda é possível escolher apenas pelo prazo?','Não; é preciso conhecer os outros combinados.','Sim; a caixa B passa a ser sempre a melhor.','Sim; a maior promessa elimina qualquer cuidado.','A mudança do prazo permite outra comparação, mas não resolve todos os critérios.')],
'renda-fixa':[
('Antes de entregar fichas num empréstimo, qual pergunta ajuda?','O que foi combinado para devolver?','Qual cartão tem a cor mais bonita?','Como gastar a mesma ficha duas vezes?','Conhecer o compromisso é diferente de escolher a aparência.'),
('Dois cartões têm o mesmo número inicial, mas datas diferentes para devolver. Qual informação precisa ser comparada?','A data e o combinado de cada um.','Só o desenho da capa.','Só o tamanho do papel.','Condições diferentes podem atender a necessidades diferentes.')],
'titulos-publicos':[
('No desenho de um título público, a pessoa empresta ao governo. Quem recebeu o valor?','O governo.','Uma caixa que criou novas fichas.','A pessoa que entregou as fichas.','A seta indica de quem saiu e para quem foi o recurso.'),
('A seta mostra um empréstimo ao governo. Isso é o mesmo que guardar fichas numa caixa de casa?','Não; há um compromisso de pagamento do governo.','Sim; uma caixa de casa assume o compromisso do governo.','Sim; toda ficha guardada é título público.','Guardar fisicamente e ter um compromisso de um devedor são situações diferentes.')],
'acoes':[
('O cartão da participação valia5e depois vale4. O valor aumentou ou diminuiu?','Diminuiu.','Aumentou.','Ficou sempre5.','A nova imagem mostra uma ficha a menos.'),
('Um cartão pode ir de5para4ou de5para6. Podemos prometer que sempre sobe?','Não; as duas trajetórias mostram possibilidades diferentes.','Sim; toda participação só aumenta.','Sim; basta gostar da empresa.','A participação pode mudar de valor; gostar não garante resultado.')],
'bolsa':[
('Um cartão mostra a participação negociada. Outro mostra o lugar organizado de negociação. Eles têm a mesma função?','Não; um é o que se negocia, outro é onde se organiza a negociação.','Sim; o lugar é sempre o objeto.','Sim; o lugar promete que todo valor subirá.','Distinguir objeto e ambiente ajuda a compreender a situação.'),
('No lugar organizado, uma pessoa quer comprar e outra vender. O lugar garante que ninguém terá um resultado menor?','Não; organizar a negociação não é prometer ganho.','Sim; todo lugar organizado cria lucro certo.','Sim; não é preciso olhar o que está sendo negociado.','Organização não transforma resultado variável em promessa.')]
}

from texto import clean

def build_question(key,p,tier,v):
    is_faisca=p['slug']=='faisca'
    if is_faisca:
        case=YOUNG[key][0 if tier=='basico' else 1]
        q=choice(*case,f'concreto-{key}-{tier}')
        if v==1:
            variations={
            'dinheiro':('Agora havia seis fichas e duas foram usadas. Mostre o que ficou.','Quatro fichas.','Separe as duas usadas e conte ou pareie as quatro que ficaram.'),
            'pagamentos':('A conta desenhada tem cinco fichas. Um pagamento usa duas. Mostre a conta depois.','Três fichas.','O pagamento retirou duas das cinco, deixando três.'),
            'necessidades':('A personagem já ganhou o material que faltava. Agora aparecem duas escolhas que ela pode adiar. Mostre o que mudou.','A falta inicial já foi atendida; é preciso comparar as novas finalidades.','Não manter a prioridade anterior sem olhar a nova situação.'),
            'orcamento':('Comece com seis fichas. Primeiro saem duas; depois sai mais uma. Mostre o que ficou.','Três fichas.','As duas saídas usam três das seis fichas; ficam três.'),
            'precos':('O mesmo item custa quatro fichas em A e cinco em B. Agora A cobra mais duas pela entrega. Mostre o total de cada lugar.','A custa seis; B custa cinco com a entrega incluída.','A entrega muda a comparação entre quatro e cinco para seis e cinco.'),
            'metas':('O alvo agora é oito. Já há quatro marcas preenchidas. Cada cartão acrescenta duas. Mostre quantos cartões faltam.','Dois cartões.','Quatro mais duas mais duas completam oito.'),
            'poupar':('A caixa ficou com quatro fichas. Ninguém colocou ou retirou nada. Mostre o que há na próxima rodada, sem rendimento.','Continuam quatro.','A caixa não fabrica uma nova ficha.'),
            'risco':('Uma caixa abre hoje. Outra abre depois de três rodadas. A personagem precisa da ficha na segunda rodada. Mostre qual atende ao prazo.','A que abre hoje.','A terceira rodada chega depois da necessidade na segunda.'),
            'renda-fixa':('Um cartão promete devolver depois de duas rodadas; outro, depois de quatro. A personagem precisa após três. Mostre qual prazo pode atender.','O prazo de duas rodadas pode atender; ainda precisamos conhecer os demais combinados.','Quatro rodadas ultrapassam a necessidade; o prazo sozinho não resolve todas as condições.'),
            'titulos-publicos':('Agora a seta mostra um empréstimo a um banco, em vez do governo. Mostre quem recebeu e diga se continua sendo o mesmo devedor.','O banco recebeu; o devedor mudou.','Reconhecer a mudança de quem assume o compromisso, sem exigir o nome técnico do produto.'),
            'acoes':('A participação valia cinco e agora vale seis. Mostre o que mudou e se isso promete que subirá de novo.','Aumentou uma; isso não promete outra alta.','Observar o movimento ocorrido sem transformar a observação em promessa.'),
            'bolsa':('No lugar organizado, o preço do cartão ficou menor. Mostre se mudou o preço do que é negociado ou se o lugar virou o cartão.','Mudou o preço do que é negociado; o lugar continua com outra função.','Distinguir ativo e ambiente, com cartões e fala.')}
            prompt='Mostre com fichas, imagens, gesto ou fala por que a escolha da situação anterior funciona.'
            answer=case[1];explanation=case[4]
            if tier=='avancado':prompt,answer,explanation=variations[key]
            q=dict(responseType='justification',prompt=prompt,correctAnswer=answer,explanation=explanation,family=f'concreto-{key}-{tier}-explicar',rubric=['Relaciona a escolha a uma quantidade, necessidade ou condição visível.','Aceita mediação de leitura e operação, com a decisão da criança.','No avançado, compara a pequena variação apresentada sem cobrar resposta rápida.'])
        if tier=='avancado':
            q['reflection']='Apresente a situação com uma condição alterada: outra quantidade disponível, outro prazo ou outra necessidade. Convide a criança a prever o efeito e conferir usando as imagens, sem cobrar resposta rápida.'
        q['access']='Adulto lê as alternativas; imagens/fichas ou comunicação assistida podem representar a resposta. A operação do aparelho não é o critério.'
        return q
    if tier=='basico':
        fact=FACTS[key][v]
        return choice('Qual afirmação explica corretamente esta ideia: '+TOPICS[key]['title']+'?',fact[0],fact[1],fact[2],fact[0]+' Observe a função dos termos e as condições da situação.','reconhecer-'+key+'-'+str(v))
    applied_q=applied(key,p,tier,v)
    if applied_q:return applied_q
    cases=CASES.get(key)
    if not cases:
        # Os conceitos quantitativos têm aplicação explícita acima.
        raise ValueError(('Caso não definido',key,p['slug'],tier))
    case=cases[0 if tier=='intermediario' else 1]
    if key=='garantias' and p['slug'] in ['explorador','construtor']:
        case=cases[0]
    if v==0:return choice(*case,f'aplicar-{key}-{tier}')
    return dict(responseType='justification',prompt=case[0]+' Explique a decisão e diga qual dado ou condição precisaria ser diferente para você rever essa conclusão.',correctAnswer=case[1],explanation=case[4],family=f'argumentar-{key}-{tier}',rubric=['Relacionar a resposta aos dados ou às funções explicadas.','Apontar uma condição pertinente que alteraria a análise; não basta trocar nomes.','Distinguir o que a situação informa daquilo que não permite concluir.'],access='Aceitar fala, áudio, desenho, demonstração ou escrita; registrar o apoio de leitura utilizado.')

def generate():
    out=BASE/'treinamento';out.mkdir(exist_ok=True)
    compiled=[];total=0
    courses=json.loads((BASE/'autoria/cursos-compilados.json').read_text(encoding='utf-8'))
    for p,c in zip(PROFILES,courses):
        folder=out/p['slug'];folder.mkdir(exist_ok=True)
        route={a['topic']:(l['key'],a['key']) for l in c['lessons'] for a in l['parts']}
        parts_by_topic={a['topic']:a for l in c['lessons'] for a in l['parts']}
        for tier in ['basico','intermediario','avancado']:
            lib=dict(key=f"olitef-{p['slug']}-{tier}-autoral",name=f"Educação financeira • {p['name']} • "+{'basico':'Básico','intermediario':'Intermediário','avancado':'Avançado'}[tier],internalAlignment='OLITEF2027',ageBand=p['slug'],difficultyWithinBand=tier,state='autoria-local-nao-publicada',activities=[])
            for order,key in enumerate(route,1):
                t=TOPICS[key];part=parts_by_topic[key];act=dict(key=f"{lib['key']}-{key}",title=part['title'],concept=key,macro=t['macro'],objective=part['objective'],prerequisiteVideoPart=route[key][1],supports=p['support'],questions=[])
                for v in range(2):
                    q=build_question(key,p,tier,v);q['key']=act['key']+f'-q{v+1}'
                    if v and clean(q['prompt'])==act['questions'][0]['prompt']:
                        first=act['questions'][0]
                        q=dict(key=q['key'],responseType='justification',prompt='Na situação anterior, mostre quais dados sustentam a resposta. Conte como a regra se relaciona com esses dados.',correctAnswer=str(first['correctAnswer'])+' '+first['explanation'],explanation=first['explanation'],family='explicar-aplicacao-'+key+'-'+tier,rubric=['Relacionar os dados à regra usada, por fala, representação ou escrita.','Usar os dados da situação que foi respondida.','Nos perfis iniciais, aceitar apontar e comparar cartões com leitura apoiada.'])
                    for attr in ['prompt','correctAnswer','explanation']:
                        if isinstance(q.get(attr),str):q[attr]=clean(q[attr])
                    if q['responseType']=='choice':
                        q['options']=[clean(x) for x in q['options']]
                        random.Random(q['key']).shuffle(q['options'])
                        q['feedbackByChoice']={o:('Isso. '+q['explanation'] if o==q['correctAnswer'] else 'Reveja esta relação: '+q['explanation']) for o in q['options']}
                    q['promptAudioText']=q['prompt']
                    q['source']='Autoria Sistema Zero; conteúdo alinhado ao tópico do curso. Não é questão oficial.'
                    q['reservedForAssessment']=False
                    act['questions'].append(q);total+=1
                lib['activities'].append(act)
            (folder/f'{tier}.json').write_text(json.dumps(lib,ensure_ascii=False,indent=2),encoding='utf-8')
            lines=[f"# {lib['name']}",'','Atividades autorais • pratique após as explicações em vídeo. As respostas comentadas ficam no arquivo de mediação.','']
            answers=[f"# Mediação e respostas • {lib['name']}",'']
            for a in lib['activities']:
                lines += [f"## {a['title']}",'']
                answers += [f"## {a['title']}",'']
                for n,q in enumerate(a['questions'],1):
                    lines += [f"### Situação {n}",q['prompt'],'']
                    if q['responseType']=='choice':lines += [f"- {chr(65+i)}. {x}" for i,x in enumerate(q['options'])]+['']
                    elif q['responseType']=='numeric':lines += ['Resposta: __________ '+q['unit'],'']
                    else:lines += ['Você pode responder por fala, desenho, demonstração ou escrita.','']
                    if q.get('reflection'):lines += [q['reflection'],'']
                    answers += [f"**Situação {n}:** {q['correctAnswer']}",'',q['explanation'],'']
                    if q.get('rubric'):answers += ['**Observar:** '+' '.join(q['rubric']),'']
            (folder/f'{tier}-atividades.md').write_text('\n'.join(lines),encoding='utf-8')
            (folder/f'{tier}-mediacao.md').write_text('\n'.join(answers),encoding='utf-8')
            compiled.append(lib)
    (out/'catalogo.json').write_text(json.dumps(compiled,ensure_ascii=False,indent=2),encoding='utf-8')
    counts={p['slug']:{t:sum(len(a['questions']) for l in compiled if l['ageBand']==p['slug'] and l['difficultyWithinBand']==t for a in l['activities']) for t in ['basico','intermediario','avancado']} for p in PROFILES}
    (out/'contagens.json').write_text(json.dumps(dict(questions=total,libraries=len(compiled),counts=counts),ensure_ascii=False,indent=2),encoding='utf-8')
    print(total,'questões autorais em',len(compiled),'bibliotecas')
    return compiled

if __name__=='__main__':generate()
