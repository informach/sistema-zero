"""Famílias autorais de problemas. Sementes de avaliação não aparecem na prática."""
from fractions import Fraction
from math import comb, gcd
from itertools import product
from complementos import extra_problem

def N(topic,prompt,value,explanation,hints=None,unit=None):
    return dict(topic=topic,prompt=prompt,answer=str(value),value=float(value),kind='numeric',solution=explanation,
                hints=hints or ['Represente as quantidades e identifique a pergunta.','Procure a relação que permanece ou organize os casos.'],unit=unit)
def J(topic,prompt,sample,rubric,hints=None):
    return dict(topic=topic,prompt=prompt,answer=sample,kind='justification',solution=sample,rubric=rubric,
                hints=hints or ['Teste um caso pequeno e registre sua estratégia.','Explique por que a ideia funciona para todos os casos permitidos.'])

def problem(topic,level,v):
    extra=extra_problem(topic,level,v,N,J)
    if extra is not None:return extra
    a=2+v%5;b=3+v%4;n=4+v%5
    if topic=='f-contar':
        if level==0:return N(topic,f'Coloque {a} peças em fila e conte uma por vez. Quantas peças há?',a,f'Cada peça é contada uma vez; o último número é {a}.')
        if level==1:return N(topic,f'Você tem {a} peças. Espalhe-as sem colocar nem tirar nenhuma. Quantas peças há agora?',a,'Mudar a posição não muda a quantidade de peças.')
        return J(topic,f'Monte dois grupos com {a} peças cada, um em fila e outro espalhado. Mostre como conferir que são iguais, sem confiar no comprimento da fila.',f'Formar {a} pares, um objeto de cada grupo, sem sobrar peças.',['Faz correspondência um a um.','Mostra que não sobrou objeto.','Mantém a quantidade ao mudar a disposição.'])
    if topic=='f-operar':
        if level==0:return N(topic,f'Há {a} peças. Chegam mais 2. Quantas ficam?',a+2,f'{a}+2={a+2}. Mostre as duas peças novas.')
        if level==1:return N(topic,f'Há {a+3} peças. Saem 2 e chega 1. Quantas ficam?',a+2,f'{a+3}−2+1={a+2}. Acompanhe cada mudança.')
        return J(topic,f'Há {a+2} peças em um grupo e {a} em outro. Você pode transferir peças. Deixe os grupos iguais e mostre por que funciona.',f'Transferir uma peça: ambos ficam com {a+1}. O grupo maior perde uma e o menor ganha uma.',['Mostra uma transferência.','Confere as duas quantidades.','Explica as duas mudanças.'])
    if topic=='f-padrao':
        seq=['sol','lua','lua'];pos=4+v%5
        if level==0:return N(topic,'A regra é repetir sol, lua. Quantas posições tem o bloco que se repete?',2,'O bloco tem sol e lua: duas posições.')
        if level==1:return J(topic,f'A regra é repetir sol, lua, lua. Qual figura fica na posição {pos}? Mostre o bloco.',seq[(pos-1)%3],['Mantém a regra declarada.','Conta posições sem pular o primeiro termo.'])
        return J(topic,'Crie um bloco com três posições e dois tipos de figura. Repita-o três vezes e esconda uma figura do meio. Mostre como a regra permite descobri-la.','Por exemplo, sol, lua, lua; três repetições mantêm o bloco. A figura escondida deve coincidir com a posição correspondente do bloco.',['Define bloco de três posições.','Repete sem mudar a regra.','Justifica a figura escondida pela posição.'])
    if topic=='f-forma':
        if level==0:return N(topic,'Quantos lados retos tem um triângulo?',3,'Um triângulo é formado por três lados retos.')
        if level==1:return N(topic,'Gire um quadrado. Quantos lados ele tem depois do giro?',4,'O giro muda a posição e conserva os quatro lados.')
        return J(topic,'Um colega diz que um quadrado deixa de ser quadrado quando uma ponta fica para baixo. Mostre uma maneira de conferir a ideia.','Girar uma peça quadrada e comparar seus lados e cantos; eles permanecem os mesmos.',['Usa a mesma peça antes e depois.','Compara lados ou cantos.','Distingue forma de posição.'])
    if topic=='f-caminho':
        if level==0:return N(topic,f'Uma peça começa no lugar 1 de uma fila. Avança {a} espaços. Em que lugar chega?',a+1,f'A partida é o lugar 1; depois de {a} movimentos, chega a {a+1}.')
        if level==1:return N(topic,'Uma peça avança três espaços e volta um, na mesma fila. Quantos espaços à frente da partida termina?',2,'Três para a frente e um para trás deixam avanço de dois.')
        return J(topic,'Crie dois caminhos diferentes para a mesma peça chegar ao mesmo destino numa malha pequena. Mostre o começo e o fim.','Por exemplo: direita e cima; ou cima e direita. Ambos chegam à casa diagonalmente vizinha.',['Marca a mesma partida.','Mostra duas ordens diferentes de passos.','Confere o mesmo destino.'])
    if topic=='f-medida':
        if level==0:return N(topic,f'Uma fita cobre {a} blocos iguais e outra cobre {a+2}. Quantos blocos a segunda cobre a mais?',2,f'{a+2}−{a}=2, usando a mesma unidade.')
        if level==1:return N(topic,'Uma fita cobre seis blocos pequenos. Cada bloco grande ocupa o mesmo que dois pequenos. Quantos grandes cobrem a fita?',3,'Agrupar os seis pequenos em pares produz três grandes.')
        return J(topic,'Duas fitas parecem diferentes porque uma começa mais à frente. Como conferir qual é mais comprida?','Alinhar os começos e comparar as pontas, ou medir ambas com a mesma unidade.',['Alinha o início ou escolhe a mesma unidade.','Não compara só a posição final.','Mostra uma conferência.'])
    if topic=='f-pistas':
        if level==0:return J(topic,'Entre círculo, quadrado e triângulo, escolha uma figura com três lados retos.','Triângulo.',['Identifica três lados retos.'])
        if level==1:return J(topic,'Uma peça deve ter quatro lados e todos do mesmo tamanho. Entre um círculo, um quadrado e um retângulo de lados 2 e 4, qual serve?','Quadrado; satisfaz as duas condições.',['Verifica quatro lados.','Verifica igualdade dos lados.'])
        return J(topic,'A pista diz somente: a peça tem quatro lados. Há um quadrado e um retângulo de lados diferentes. Mostre se dá para escolher uma única peça.','Não. As duas respeitam a pista; falta uma informação para decidir.',['Apresenta as duas possibilidades.','Verifica a pista em ambas.','Reconhece que os dados não garantem unicidade.'])
    if topic=='f-chance':
        if level==0:return J(topic,'Uma caixa tem somente três peças com estrela. Tirar uma peça com lua é certo, possível ou impossível?','Impossível, pois nenhuma peça tem lua.',['Relaciona a conclusão ao conteúdo da caixa.'])
        if level==1:return J(topic,'Uma caixa tem duas peças com estrela e uma com lua. Sair estrela é certo ou apenas possível?','É possível, mas não é certo: também pode sair lua.',['Reconhece a possibilidade.','Mostra um resultado que impede a certeza.'])
        return J(topic,'Monte duas caixas: em uma, sair estrela deve ser certo; na outra, deve ser possível, mas não certo. Mostre como conferir.','Primeira caixa só com estrelas; segunda com estrela e pelo menos um outro símbolo.',['Constrói uma situação de certeza.','Constrói uma de possibilidade sem certeza.','Explica a diferença usando os conteúdos.'])
    if topic=='decimal':
        if level==0:return N(topic,f'Um número tem {a} centenas, {b} dezenas e 2 unidades. Qual é ele?',100*a+10*b+2,f'{a}×100+{b}×10+2={100*a+10*b+2}.')
        if level==1:return N(topic,f'Forme o maior número de três algarismos usando uma vez cada um: 0, {a}, {a+1}.',100*(a+1)+10*a,f'A maior ordem recebe {a+1}, depois {a}; zero fica na unidade.')
        return J(topic,f'Com 0, {a} e {a+1}, forme todos os números de três algarismos sem repetição. Quantos existem? Explique por que não falta nenhum.',f'Existem quatro: a primeira posição tem duas escolhas não nulas e a segunda tem duas escolhas; a última fica determinada.',['Exclui zero na centena.','Organiza as duas primeiras escolhas.','Justifica 2×2=4 e a ausência de repetição.'])
    if topic=='igualdade':
        if level==0:return N(topic,f'{a}+□={a+b}. Qual é o número escondido?',b,f'{a+b}−{a}={b}.')
        if level==1:return N(topic,f'Duas peças iguais e mais {a} unidades somam {2*b+a}. Quanto vale cada peça?',b,f'Retire {a}: sobram {2*b}; divida por duas peças: {b}.')
        return J(topic,f'Uma coleção tem o triplo de outra. Ao transferir {a} peças da maior para a menor, elas ficam iguais. Quantas havia em cada uma? Justifique.',f'Na menor havia {a}; na maior, {3*a}. Se a menor é x, 3x−{a}=x+{a}, então x={a}.',['Representa a razão inicial.','Considera perda e ganho na transferência.','Confere os dois totais finais.'])
    if topic=='ciclo':
        pos=13+v;block=['estrela','círculo','quadrado']
        if level==0:return N(topic,f'A sequência começa em {a} e aumenta sempre de 3 em 3. Qual é o quarto termo?',a+9,f'Existem três saltos: {a}+3×3={a+9}.')
        if level==1:return J(topic,f'Repete-se estrela, círculo, quadrado. Qual símbolo ocupa a posição {pos}? Explique.',f'{block[(pos-1)%3]}; use o resto da posição na divisão por três, com resto zero indicando o terceiro símbolo.',['Identifica o bloco de três.','Relaciona resto e posição corretamente.'])
        return J(topic,f'A posição {pos} de um padrão está no símbolo {block[(pos-1)%3]}. O bloco declarado é estrela, círculo, quadrado. Em quais das posições {pos}, {pos+1}, {pos+2}, {pos+3}, {pos+4}, {pos+5} aparece o mesmo símbolo? Justifique sem desenhar tudo.',f'Nas posições {pos} e {pos+3}. O bloco tem comprimento três; posições com diferença múltipla de três têm o mesmo símbolo.',['Usa o período declarado.','Identifica as duas posições.','Justifica pela diferença ou pelos restos.'])
    if topic=='fila':
        total=12+v%5;left=3;right=4
        if level==0:return N(topic,f'Há {total} pessoas em fila. Uma está em terceiro lugar da esquerda. Quantas estão antes dela?',2,'Antes da terceira posição existem duas posições.')
        if level==1:return N(topic,f'Numa fila de {total} pessoas, A está na posição {left} da esquerda e B na posição {right} da direita. Quantas pessoas há entre elas?',total-left-right,f'B está na posição {total-right+1} da esquerda. Entre eles: {total-right+1}−{left}−1={total-left-right}.')
        return J(topic,'Uma pessoa é a quinta da esquerda e a sétima da direita na mesma fila. Quantas pessoas há? Explique por que não se somam simplesmente as duas posições.','Há 11: 5+7−1. A pessoa foi contada nas duas posições, então deve ser retirada uma contagem.',['Interpreta as duas posições.','Retira a dupla contagem.','Confere com uma representação.'])
    if topic=='relogio':
        mins=20+v%5*5
        if level==0:return N(topic,f'Uma tarefa começa às 9h e dura {mins} minutos. Quantos minutos depois das 9h ela termina?',mins,f'Termina às 9h{mins:02d}; o intervalo é {mins} minutos.')
        if level==1:return N(topic,f'Uma sessão começa às 8h{mins:02d} e termina às 10h10. Quantos minutos dura?',130-mins,f'Das 8h{mins:02d} às 9h são {60-mins} minutos; mais 70 até 10h10: {130-mins}.',unit='min')
        return J(topic,f'Um sinal toca {a+2} vezes, com intervalos iguais de {b} segundos. Quanto tempo passa do primeiro ao último toque? Justifique.',f'Passam {(a+1)*b} segundos. Entre {a+2} toques há {a+1} intervalos, cada um com {b} segundos.',['Distingue toques e intervalos.','Conta um intervalo a menos.','Multiplica e informa a unidade.'])
    if topic=='regua':
        if level==0:return N(topic,f'Uma fita começa na marca {a} e termina na marca {a+b} de uma régua em centímetros. Quanto mede?',b,f'{a+b}−{a}={b} cm.',unit='cm')
        if level==1:return N(topic,f'Uma fita mede {a} metros e outra mede {100*a+35} centímetros. Qual é a diferença, em centímetros?',35,f'{a} m={100*a} cm; a diferença é 35 cm.',unit='cm')
        return J(topic,'Dois colegas medem a mesma mesa. Um usa uma peça de 10 cm e conta 12; outro usa uma de 15 cm e conta 8. Sem espaços nem sobreposição, as duas medidas podem estar corretas?','Sim: 12×10=120 cm e 8×15=120 cm. A quantidade de unidades depende do tamanho da unidade.',['Converte ambas para a mesma unidade.','Confere os dois produtos.','Explica a diferença nas contagens.'])
    if topic=='fracoes':
        total=6*a
        if level==0:return N(topic,f'Uma fita de {total} cm é repartida em seis partes iguais. Quanto mede cada parte?',a,f'{total}÷6={a} cm.',unit='cm')
        if level==1:return N(topic,f'Uma coleção tem {total} peças. Usa-se metade dela e depois um terço do que restou. Quantas peças sobram?',2*a,f'Após usar metade, restam {3*a}. Um terço dessas é {a}; sobram {2*a}.')
        return J(topic,f'Duas pessoas usam uma coleção de {12*a} peças: A usa metade e depois um terço do restante. B usa um terço e depois metade do restante. Compare o que sobra e explique.',f'Ambas deixam {4*a}. Os fatores de sobra são 1/2 e 2/3; em qualquer ordem, sobra (1/2)×(2/3)=1/3 do total.',['Atualiza a base em cada etapa.','Calcula ou representa as duas sobras.','Explica por que os fatores produzem a mesma proporção.'])
    if topic=='porcentagem':
        if level==0:return N(topic,f'Quanto é 25% de {20*a}?',5*a,f'25% é um quarto: {20*a}÷4={5*a}.')
        if level==1:return N(topic,f'Uma quantidade de {100*a} aumenta 20% e depois diminui 25% do novo valor. Qual é o resultado?',90*a,f'{100*a}×1,2×0,75={90*a}.')
        return J(topic,'Uma quantidade aumenta 20% e depois diminui 20%. Ela volta ao início? Prove com fatores e explique a diferença entre as bases.','Não. O fator é 1,2×0,8=0,96: fica 4% abaixo do início. O desconto usa a base já aumentada.',['Usa bases sucessivas.','Calcula o fator 0,96.','Interpreta a redução de 4% sobre a base inicial.'])
    if topic=='proporcao':
        if level==0:return N(topic,f'Para cada {a} peças claras há {b} escuras. Se há {2*a} claras, quantas escuras mantêm a razão?',2*b,'Dobrar uma quantidade exige dobrar a outra para conservar a razão.')
        if level==1:return N(topic,f'Um mapa tem escala 1:{1000*a}. Um segmento de 3 cm representa quantos metros?',30*a,f'3×{1000*a} cm={3000*a} cm={30*a} m.',unit='m')
        return J(topic,'Uma figura é ampliada com todos os comprimentos dobrados. Um colega diz que a área também dobra. Mostre se isso é correto e explique.','Não: a área quadruplica. Um retângulo de lados x,y passa a 2x,2y e sua área vira 4xy; a decomposição em unidades quadradas mostra o mesmo fator.',['Distingue comprimento e área.','Apresenta uma demonstração ou decomposição.','Explica o fator quadrático.'])
    if topic=='perimetro':
        if level==0:return N(topic,f'Um retângulo tem lados {a} cm e {b} cm. Qual é o perímetro?',2*(a+b),f'{a}+{b}+{a}+{b}={2*(a+b)} cm.',unit='cm')
        if level==1:return N(topic,f'Dois quadrados de lado {a} cm são unidos por um lado inteiro. Qual é o perímetro externo?',6*a,f'A soma dos perímetros é {8*a}; o lado compartilhado foi contado duas vezes: {8*a}−{2*a}={6*a}.',unit='cm')
        return J(topic,f'Usando {2*a} quadradinhos em um retângulo de duas linhas, compare seu perímetro com o de uma fila com os mesmos quadradinhos. Qual é maior e por quê?',f'O retângulo 2×{a} tem perímetro {2*a+4}; a fila 1×{2*a} tem perímetro {4*a+2}. A fila tem mais bordas expostas.',['Mantém a área de 2a unidades.','Compara dois retângulos válidos.','Relaciona o perímetro às bordas externas.'])
    if topic=='area':
        if level==0:return N(topic,f'Um retângulo tem {a} linhas e {b} colunas de quadradinhos unitários. Qual é a área?',a*b,f'{a}×{b}={a*b} unidades quadradas.')
        if level==1:return N(topic,f'De um retângulo {a+3} por {b+2}, retira-se um retângulo 3 por 2, sem sobreposição adicional. Qual área sobra?',(a+3)*(b+2)-6,f'Área total {(a+3)*(b+2)}, menos 6: {(a+3)*(b+2)-6}.')
        return J(topic,'Um triângulo e um retângulo têm a mesma base e a mesma altura perpendicular. Compare suas áreas e explique usando uma composição.','O triângulo tem metade da área do retângulo. Duas cópias congruentes do triângulo formam um paralelogramo com essa base e altura; a área total é base×altura.',['Usa altura perpendicular.','Apresenta composição ou decomposição válida.','Conclui a razão de metade.'])
    if topic=='cubos':
        if level==0:return N(topic,f'Um bloco tem {a} cubinhos de comprimento, 2 de largura e 2 de altura, sem vazios. Quantos cubinhos há?',4*a,f'São duas camadas com {2*a} cubos: {4*a}.')
        if level==1:return N(topic,f'Uma construção tem três colunas de alturas {a}, {a+1} e {a+2}, todas apoiadas na mesa e completas. Quantos cubinhos há?',3*a+3,f'Somando as alturas: {a}+{a+1}+{a+2}={3*a+3}.')
        return J(topic,'Uma vista de frente mostra alturas 2 e 2; uma vista de lado também mostra 2 e 2. O alvo é uma base 2×2, sem cubos suspensos. As vistas obrigam a existência de oito cubos? Dê duas montagens e justifique.','Não. Quatro colunas de altura 2 usam oito cubos. Duas colunas de altura 2 em cantos diagonais e as outras vazias usam quatro e produzem as mesmas alturas máximas em cada vista.',['Constrói duas montagens sem cubos suspensos.','Confere as duas projeções.','Distingue informação de vista e contagem total.'])
    if topic=='transformacoes':
        if level==0:return N(topic,'Uma seta aponta para cima. Quantos quartos de volta no mesmo sentido a trazem à direção inicial?',4,'Quatro quartos de volta completam uma volta.')
        if level==1:return N(topic,f'Uma roda avança um quarto de volta horário a cada passo. Após {n+8} passos, quantos quartos horários desde a posição inicial descrevem a posição final?',(n+8)%4,f'Reduza {n+8} módulo quatro: resto {(n+8)%4}.')
        return J(topic,'Girar uma peça e depois refleti-la no mesmo espelho sempre dá o mesmo resultado que refletir primeiro e depois girar? Mostre um contraexemplo com uma marca assimétrica.','Não. Use uma seta para a direita, giro horário de 90° e espelho vertical. Girar e refletir deixa seta para baixo; refletir e girar deixa seta para cima.',['Especifica giro e eixo.','Acompanha a mesma peça.','Mostra resultados diferentes.'])
    if topic=='conjuntos':
        if level==0:return N(topic,f'Um grupo tem {a+b} participantes; {a} usam somente A e os demais somente B. Quantos usam B?',b,f'{a+b}−{a}={b}.')
        if level==1:return N(topic,f'{a+7} pessoas usam A, {b+6} usam B e 3 usam ambos. Quantas usam pelo menos um?',a+b+10,f'Some e retire a interseção: {a+7}+{b+6}−3={a+b+10}.')
        return J(topic,f'Em um grupo de {a+b+12}, {a+7} usam A, {b+6} usam B e 3 usam ambos. Quantas não usam nenhum? Mostre uma divisão em regiões que confira o total.',f'União: {a+b+10}. Nenhum: 2. Só A={a+4}; só B={b+3}; ambos=3; nenhum=2.',['Conta a interseção uma vez.','Determina o complemento.','Confere regiões disjuntas e total.'])
    if topic=='contagem':
        if level==0:return N(topic,f'Há {a} símbolos e {b} molduras. Cada símbolo pode usar qualquer moldura. Quantos pares diferentes existem?',a*b,f'Para cada símbolo há {b} molduras; {a}×{b}={a*b}.')
        if level==1:return N(topic,f'Há {a} símbolos e {b} molduras. Exatamente um par é proibido e todos os outros são permitidos. Quantos pares podem ser feitos?',a*b-1,f'{a*b} pares totais menos um proibido: {a*b-1}.')
        return J(topic,f'Forme códigos de duas letras distintas usando {a+2} letras. Trocar a ordem muda o código. Depois explique como a resposta muda se a ordem deixar de importar.',f'Com ordem: {(a+2)*(a+1)}. Sem ordem: {(a+2)*(a+1)//2}. Cada par não ordenado aparece em duas ordens, e as letras são distintas.',['Distingue com e sem ordem.','Conta sem repetição.','Justifica a divisão por dois.'])
    if topic=='caminhos':
        x=2+v%3;y=2
        if level==0:return N(topic,f'Um trajeto tem {x} passos para a direita e {y} para cima, sem voltas. Quantos passos tem?',x+y,f'{x}+{y}={x+y}.')
        if level==1:return N(topic,f'Numa malha sem obstáculos, quantos caminhos usam exatamente {x} passos para a direita e {y} para cima, em qualquer ordem?',comb(x+y,y),f'Escolha as {y} posições dos passos para cima entre {x+y}: C({x+y},{y})={comb(x+y,y)}.')
        through=comb(x,1)*2
        return J(topic,f'Na malha sem obstáculos, parta de (0,0) e chegue a ({x},2), só para a direita ou para cima. Quantos caminhos passam por ({x-1},1)? Quantos evitam esse ponto? Justifique.',f'Passam {through}: C({x},1) até o ponto e duas ordens depois. Totais C({x+2},2)={comb(x+2,2)}. Evitam {comb(x+2,2)-through}.',['Divide o caminho no ponto obrigatório.','Combina as duas partes sem repetição.','Usa o complementar para evitar o ponto.'])
    if topic=='divisibilidade':
        if level==0:return N(topic,f'Dividindo {a*b+1} por {b}, qual é o resto?',1,f'{a*b+1}={b}×{a}+1; 1 é menor que {b}.')
        if level==1:return N(topic,f'Um número deixa resto 2 na divisão por 5. Qual resto seu triplo mais 1 deixa por 5?',2,'3×2+1=7, cujo resto por 5 é 2.')
        return J(topic,'Prove que a soma de três inteiros consecutivos é divisível por três. Depois diga se o produto deles também é divisível por três e por quê.','A soma é n+(n+1)+(n+2)=3(n+1). Entre três consecutivos há um múltiplo de três, então o produto também é divisível por três.',['Representa os três consecutivos.','Demonstra a soma.','Justifica a existência de um fator múltiplo de três.'])
    if topic=='mdc':
        if level==0:return N(topic,f'Qual é o máximo divisor comum de {6*a} e {9*a}?',3*a,f'{6*a}=2×{3*a}; {9*a}=3×{3*a}; como 2 e 3 são coprimos, o MDC é {3*a}.')
        if level==1:return N(topic,f'Dois sinais repetem a cada {4*a} e {6*a} segundos. Tocam juntos agora. Daqui a quantos segundos voltam a coincidir?',12*a,f'MMC({4*a},{6*a})={12*a}.',unit='s')
        return J(topic,f'Você tem tiras de {6*a} e {9*a} cm. Quer cortá-las em pedaços iguais do maior comprimento inteiro possível, sem sobra. Qual comprimento serve? Por que não pode ser maior?',f'{3*a} cm, o MDC. Um comprimento que serve deve dividir os dois; todo divisor comum é no máximo o MDC.',['Traduz ausência de sobra em divisibilidade.','Calcula o MDC.','Justifica maximalidade.'])
    if topic=='paridade':
        if level==0:return N(topic,f'Qual é o resto de {2*n+1} na divisão por 2?',1,'Um número ímpar deixa resto um ao ser repartido em pares.')
        if level==1:return J(topic,'É possível que a soma de três números ímpares seja par? Explique por pares ou por expressões.','Não. Dois ímpares somam um par; somar outro ímpar produz ímpar.',['Usa a paridade de cada parcela.','Explica a soma dos três, não só um exemplo.'])
        return J(topic,'Um tabuleiro 5×5 alterna duas cores e tem os quatro cantos da mesma cor. Pode ser coberto por dominós 1×2 sem cortar nem sobrepor? Apresente uma razão geral.','Não. Há 25 casas, número ímpar, e cada dominó cobre duas. Também há 13 casas de uma cor e 12 da outra, enquanto cada dominó cobre uma de cada.',['Apresenta uma obstrução geral.','Relaciona cada dominó a duas casas ou às cores.','Conclui impossibilidade sem depender de tentativas.'])
    if topic=='gavetas':
        if level==0:return N(topic,f'Você distribui {a+1} peças em {a} caixas. Qual é a menor quantidade que alguma caixa certamente terá, ou mais?',2,'Se cada caixa tivesse no máximo uma, só caberiam '+str(a)+' peças.')
        if level==1:return N(topic,f'Qual é a menor quantidade de peças que garante pelo menos quatro numa mesma caixa, usando {a} caixas?',3*a+1,f'Sem quatro, cabem no máximo três por caixa: {3*a}; mais uma garante quatro.')
        return J(topic,f'Qual é a menor quantidade de peças que garante pelo menos {b} numa das {a} caixas? Prove que sua quantidade garante e que uma a menos não garante.',f'{a*(b-1)+1}. Sem {b}, cada caixa comporta no máximo {b-1}, total {a*(b-1)}. Essa distribuição é possível; acrescentar uma força o objetivo.',['Calcula o limite do pior caso.','Prova a garantia.','Constrói distribuição que falha com uma peça a menos.'])
    if topic=='equacao':
        if level==0:return N(topic,f'Resolva 3x+{a}={3*b+a}.',b,f'3x={3*b}; x={b}. Conferir na equação inicial.')
        if level==1:return N(topic,f'Dois números somam {a+b}; a diferença entre o maior e o menor é {abs(a-b)}. Qual é o maior?',max(a,b),f'Somando as equações, duas vezes o maior é {a+b+abs(a-b)}; maior={max(a,b)}.')
        return J(topic,f'Uma pessoa escreve x²={a*a} e conclui que x={a}. A conclusão contém todas as soluções reais? Justifique e depois explique o que muda se x for uma medida de comprimento positiva.',f'As soluções reais são {a} e −{a}. Se x representa comprimento positivo, só {a} é admissível.',['Encontra as duas raízes.','Confere ambas na equação.','Distingue solução algébrica e restrição contextual.'])
    if topic=='potencias':
        if level==0:return N(topic,f'Quanto vale 2 elevado a {a}?',2**a,f'Multiplique {a} fatores iguais a dois: {2**a}.')
        if level==1:return N(topic,f'Calcule a raiz quadrada principal de {a*a*4}.',2*a,f'{2*a}²={4*a*a}; a raiz principal é não negativa.')
        return J(topic,f'Uma pessoa afirma que a raiz quadrada de ({a*a}+{b*b}) é sempre {a+b}. Dê uma conta que teste a afirmação e explique o erro geral.',f'(a+b)²=a²+2ab+b², e 2ab>0 para estes a,b positivos. Logo a raiz de a²+b² é menor que a+b.',['Compara quadrados ou dá contraexemplo correto.','Explica a parcela 2ab.','Não distribui raiz sobre soma.'])
    if topic=='angulos':
        if level==0:return N(topic,f'Um triângulo tem ângulos de {30+a}° e {60-a}°. Quanto mede o terceiro?',90,'A soma dos dois é 90°; 180°−90°=90°.',unit='graus')
        if level==1:return N(topic,f'Um polígono regular tem {n} lados. Quanto mede a soma dos ângulos internos?',(n-2)*180,f'De um vértice, dividimos em {n-2} triângulos: {(n-2)*180}°.',unit='graus')
        return J(topic,'Em um triângulo, o ângulo externo num vértice é igual à soma dos dois internos não adjacentes. Prove essa relação.','O externo e o interno adjacente somam 180°. Os três internos também somam 180°. Subtrair o adjacente nas duas expressões deixa a soma dos outros dois.',['Usa suplementares.','Usa a soma interna do triângulo.','Relaciona as duas igualdades.'])
    if topic=='pitagoras':
        if level==0:return N(topic,f'Um triângulo retângulo tem catetos {3*a} e {4*a} cm. Qual é a hipotenusa?',5*a,f'({3*a})²+({4*a})²={25*a*a}; raiz={5*a}.',unit='cm')
        if level==1:return N(topic,f'Um retângulo tem um lado {5*a} e diagonal {13*a}. Qual é o outro lado?',12*a,f'Outro lado²=({13*a})²−({5*a})²={144*a*a}; lado={12*a}.')
        return J(topic,'Um colega afirma que qualquer triângulo de lados 6, 8 e 10 é retângulo. Justifique a conclusão sem depender do desenho.','6²+8²=36+64=100=10². Pela recíproca de Pitágoras, o triângulo é retângulo, com hipotenusa 10.',['Identifica o maior lado.','Confere a igualdade dos quadrados.','Usa a recíproca e não uma aparência.'])
    if topic=='circulo':
        if level==0:return N(topic,f'Qual é a área dividida por π de um círculo de raio {a}?',a*a,f'A=πr²={a*a}π.')
        if level==1:return N(topic,f'Um setor circular tem raio {a*2} e ângulo de 90°. Qual é sua área dividida por π?',a*a,f'É um quarto do círculo: π×{4*a*a}/4={a*a}π.')
        return J(topic,'O raio de um círculo dobra. Compare o comprimento da circunferência e a área e explique por que os fatores são diferentes.','Comprimento dobra: 2π·2r=2(2πr). Área quadruplica: π(2r)²=4πr².',['Usa as duas relações corretas.','Identifica fator linear e quadrático.','Distingue as grandezas e unidades.'])
    if topic=='coordenadas':
        if level==0:return N(topic,f'O ponto ({a},{b}) anda três unidades para a direita. Qual fica sendo sua coordenada horizontal?',a+3,f'Apenas x aumenta três: x={a+3}.')
        if level==1:return N(topic,f'A=(0,0) e B=({6*a},{8*a}). Qual é a distância AB?',10*a,f'Pitágoras: raiz de {36*a*a}+{64*a*a}={10*a}.')
        return J(topic,'Os pontos A=(0,0), B=(4,0), C=(4,3) formam um triângulo. Encontre o ponto médio de AC e explique por que ele equidista dos três vértices.','M=(2; 1,5), onde 1,5 é a coordenada vertical. MA=MC=2,5; MB também é raiz de 2²+1,5²=2,5. É o ponto médio da hipotenusa de um triângulo retângulo.',['Calcula o ponto médio.','Compara as três distâncias.','Explica a relação geométrica ou algébrica.'])
    if topic=='semelhanca':
        if level==0:return N(topic,f'Uma figura tem um lado de {a} cm e é ampliada por fator 3. Quanto mede o lado correspondente?',3*a,'Medidas correspondentes são multiplicadas pelo fator três.',unit='cm')
        if level==1:return N(topic,f'Dois triângulos semelhantes têm razão linear 2. O menor tem área {a*3}. Qual é a área do maior?',12*a,f'A razão das áreas é 2²=4; área={12*a}.')
        return J(topic,'Em um triângulo, um segmento une os pontos médios de dois lados. Explique por que o triângulo menor tem um quarto da área do maior.','O segmento é paralelo ao terceiro lado; os triângulos são semelhantes com razão linear 1/2. A razão de áreas é (1/2)²=1/4.',['Justifica semelhança.','Identifica razão dos lados.','Aplica razão quadrática às áreas.'])
    if topic=='funcao':
        if level==0:return N(topic,f'Se f(x)=2x+{a}, quanto vale f({b})?',2*b+a,f'Substituindo x={b}: 2×{b}+{a}={2*b+a}.')
        if level==1:return N(topic,f'As regras f(x)=2x+{a} e g(x)=x+{a+b} têm a mesma saída para qual x?',b,f'2x+{a}=x+{a+b}; x={b}.')
        return J(topic,f'Para x real, qual é o menor valor de (x−{a})²+{b}? Justifique e diga quando ocorre.',f'O mínimo é {b}, em x={a}, pois o quadrado é não negativo e zera nesse ponto.',['Usa não negatividade do quadrado.','Exibe o ponto que atinge o limite.','Informa valor mínimo e entrada.'])
    if topic=='polinomio':
        if level==0:return N(topic,f'P(x)=x²−{a}x+{b}. Calcule P(1).',1-a+b,f'P(1)=1−{a}+{b}={1-a+b}.')
        if level==1:return N(topic,f'Qual é o resto de x³+{a}x+{b} na divisão por x−2?',8+2*a+b,f'Pelo teorema do resto, P(2)=8+{2*a}+{b}={8+2*a+b}.')
        return J(topic,f'P(x)=x²−{a+b}x+{a*b}. Fatore, encontre as raízes e explique como soma e produto confirmam a fatoração.',f'P(x)=(x−{a})(x−{b}); raízes {a} e {b}, com multiplicidade se forem iguais. Soma={a+b}, produto={a*b}.',['Apresenta produto equivalente.','Encontra as raízes.','Confere coeficientes por expansão ou soma e produto.'])
    if topic=='recorrencia':
        if level==0:return N(topic,f'Uma PA começa em {a} e tem razão 3. Qual é o décimo termo?',a+27,f'a10={a}+9×3={a+27}.')
        if level==1:return N(topic,f'Uma sequência tem a1=1, a2={a}; depois cada termo é a soma dos dois anteriores. Qual é a5?',3*a+2,f'a3={a+1}; a4={2*a+1}; a5={3*a+2}.')
        return J(topic,'Uma sequência começa em 1 e 2. Cada novo termo é o resto da soma dos dois anteriores na divisão por 3. Encontre um ciclo e explique por que a repetição de um par determina o futuro.','Termos: 1,2,0,2,2,1,0,1,1,2,... O par (1,2) reaparece nas posições 9 e 10. Como a regra depende só do par anterior, os oito termos se repetem.',['Calcula restos em cada etapa.','Identifica repetição do par e não de um termo isolado.','Justifica determinação do futuro pela regra.'])
    if topic=='inducao':
        if level==0:return N(topic,f'Calcule a soma dos primeiros {n} números ímpares, sabendo que ela é n².',n*n,f'{n}²={n*n}. Este cálculo aplica a fórmula; não é uma prova por indução.')
        if level==1:return J(topic,'Prove o passo de indução da soma dos primeiros n ímpares: suponha que a soma até k é k² e mostre a soma até k+1.','O termo novo é 2k+1. A soma fica k²+2k+1=(k+1)².',['Identifica o termo novo.','Usa a hipótese somente na soma antiga.','Obtém a expressão para k+1.'])
        return J(topic,'Prove por indução que 1+2+...+n=n(n+1)/2 para todo inteiro n≥1. Explicite base, hipótese e passo.','Base n=1: 1=1·2/2. Hipótese até k. Para k+1: k(k+1)/2+(k+1)=(k+1)(k+2)/2. A indução conclui para todo n≥1.',['Verifica a base.','Declara e usa a hipótese.','Demonstra o passo e o domínio.'])
    if topic=='combinatoria':
        if level==0:return N(topic,f'Entre {n} pessoas, quantos pares diferentes podem ser escolhidos, sem cargos?',comb(n,2),f'C({n},2)={n}×{n-1}/2={comb(n,2)}.')
        if level==1:return N(topic,f'Distribua {a} objetos idênticos entre três caixas identificadas, permitindo caixas vazias. Quantas distribuições existem?',comb(a+2,2),f'Objetos e dois separadores: escolher duas posições em {a+2}, total {comb(a+2,2)}.')
        return J(topic,f'Quantos grupos de três podem ser escolhidos entre {n+2} pessoas se duas pessoas específicas não podem ficar juntas? Justifique pelo complementar.',f'Total C({n+2},3)={comb(n+2,3)}. Proibidos: as duas fixas e uma entre {n}, total {n}. Permitidos={comb(n+2,3)-n}.',['Conta grupos sem ordem.','Identifica exatamente os proibidos.','Justifica ausência de dupla contagem.'])
    if topic=='probabilidade':
        if level==0:return N(topic,f'Uma urna tem {a} peças A e {b} peças B, todas com igual chance de retirada. Qual é a chance de A, como fração?',Fraction(a,a+b),f'Casos favoráveis={a}; possíveis={a+b}; chance={a}/{a+b}.')
        if level==1:return N(topic,f'Uma urna tem {a} peças A e {b} peças B. Retiram-se duas sem reposição. Qual é a chance de ambas serem A?',Fraction(a*(a-1),(a+b)*(a+b-1)),f'Primeira A: {a}/{a+b}. Segunda A, após A: {a-1}/{a+b-1}. Multiplique.')
        return J(topic,'Dois dados justos são lançados. Um colega diz que as somas 2 a 12 têm a mesma chance. Refute calculando as chances de soma 2 e soma 7.','Há 36 pares ordenados equiprováveis. Soma 2 só tem (1,1): 1/36. Soma 7 tem seis pares: 6/36=1/6. As somas não são equiprováveis.',['Define pares ordenados.','Conta os dois eventos.','Distingue resultados elementares e somas.'])
    if topic=='condicional':
        if level==0:return N(topic,'Um dado justo foi lançado e sabemos que saiu número par. Qual é a probabilidade de ter saído 6?',Fraction(1,3),'O novo universo é {2,4,6}, três possibilidades equiprováveis.')
        if level==1:return N(topic,'Dois lançamentos independentes de uma moeda justa são feitos. Qual é a chance de pelo menos uma cara?',Fraction(3,4),'O contrário é nenhuma cara, com chance 1/4. Logo, 1−1/4=3/4.')
        return J(topic,'Num lançamento de dado justo, A é sair par e B é sair múltiplo de três. Eles são independentes? E são disjuntos? Justifique.','P(A)=1/2; P(B)=1/3; interseção={6}, chance 1/6, igual ao produto. São independentes e não disjuntos, pois 6 pertence a ambos.',['Calcula marginais e interseção.','Usa o critério de independência.','Distingue disjunção.'])
    if topic=='trigonometria':
        if level==0:return N(topic,f'Num triângulo retângulo, os catetos são {3*a} e {4*a}. Qual é o seno do ângulo oposto ao cateto {3*a}?',Fraction(3,5),f'A hipotenusa é {5*a}. Seno=oposto/hipotenusa={3*a}/{5*a}=3/5.')
        if level==1:return N(topic,f'Um triângulo tem lados {2*a} e {2*b} formando ângulo de 30°. Qual é a área?',a*b,f'A=ab·senθ/2; aqui ({2*a})×({2*b})×(1/2)/2={a*b}.')
        return J(topic,'Dois lados de um triângulo medem 5 e 7. Qual é a maior área possível? Justifique e diga quando ocorre.','A=5·7·senθ/2≤35/2. O máximo é 17,5, quando o ângulo entre os lados é 90°.',['Usa o ângulo entre os lados.','Demonstra um limite superior.','Exibe a configuração que atinge o limite.'])
    if topic=='espacial':
        if level==0:return N(topic,f'Um bloco retangular tem dimensões {a}, {b} e 2. Qual é seu volume?',2*a*b,f'V={a}×{b}×2={2*a*b}.')
        if level==1:return N(topic,f'Uma pirâmide tem área da base {3*a*b} e altura 2. Qual é seu volume?',2*a*b,f'V=Ab×h/3={3*a*b}×2/3={2*a*b}.')
        return J(topic,'Um recipiente cilíndrico tem raio dobrado e altura reduzida à metade. Compare os volumes e explique.','Vnovo=π(2r)²(h/2)=2πr²h: o volume dobra.',['Aplica os dois fatores.','Distingue área da base e altura.','Explica a razão de volumes.'])
    if topic=='analitica3d':
        if level==0:return N(topic,'Qual é a distância da origem ao ponto (2,3,6)?',7,'Raiz de 2²+3²+6²=raiz de 49=7.')
        if level==1:return N(topic,f'Na reta (x,y,z)=(0,0,0)+t(1,2,3), qual t produz um ponto no plano x+y+z={6*a}?',a,f't+2t+3t={6*a}; t={a}.')
        return J(topic,'Uma reta é (x,y,z)=(1,0,0)+t(1,1,0). Ela encontra o plano z=2? Justifique e explique o que aconteceria com o plano z=0.','Não encontra z=2 porque todos os pontos da reta têm z=0. No plano z=0, a reta inteira está contida.',['Substitui as coordenadas no plano.','Distingue ausência de interseção e inclusão.','Justifica para todo parâmetro.'])
    if topic=='funcional':
        if level==0:return N(topic,f'f(x)=3x é definida nos reais. Quanto vale f({a})?',3*a,f'3×{a}={3*a}.')
        if level==1:return N(topic,f'f é definida nos inteiros, satisfaz f(x+y)=f(x)+f(y) e f(1)={a}. Quanto vale f({b})?',a*b,f'Somar 1 a si mesmo {b} vezes dá f({b})={b}f(1)={a*b}.')
        return J(topic,'Nos racionais, f(x+y)=f(x)+f(y) e f(1)=3. Determine f(p/q), com p inteiro e q inteiro positivo, e justifique.','Aditividade dá f(0)=0 e f(−x)=−f(x). Como q·f(1/q)=f(1)=3, f(1/q)=3/q; somando ou usando sinal, f(p/q)=3p/q.',['Usa aditividade e domínio.','Trata frações por soma q vezes.','Inclui zero e negativos ou explica sua extensão.'])
    if topic=='invariante':
        if level==0:return J(topic,'Uma operação retira duas peças de uma coleção. A paridade da quantidade muda?','Não. Subtrair dois conserva o resto na divisão por dois.',['Relaciona a operação à paridade.'])
        if level==1:return J(topic,'Você começa com 5 peças e cada jogada acrescenta ou retira duas. Pode chegar a 12? Justifique.','Não. Todas as quantidades alcançadas são ímpares; 12 é par.',['Identifica a propriedade inicial.','Mostra conservação em ambas as jogadas.','Compara com o objetivo.'])
        return J(topic,'Numa operação, dois inteiros a e b são trocados por a+1 e b−1. Partindo de (3,9), é possível chegar a (5,8)? Justifique. Depois descreva um objetivo alcançável.','Não: a soma inicial é 12, o objetivo soma 13 e toda operação conserva a soma. (5,7) é alcançável em duas operações.',['Demonstra conservação da soma.','Exclui o objetivo incompatível.','Apresenta e verifica um objetivo alcançável.'])
    if topic=='logica':
        if level==0:return J(topic,'Todos os cartões triangulares são listrados. Um cartão é triangular. O que se pode concluir?','Ele é listrado.',['Aplica a implicação na direção dada.'])
        if level==1:return J(topic,'Todos os cartões triangulares são listrados. Um cartão é listrado. Ele precisa ser triangular? Dê uma justificativa.','Não. Pode existir cartão quadrado listrado; isso respeita a regra sobre os triângulos.',['Não inverte a implicação.','Constrói um contraexemplo permitido.'])
        return J(topic,'Neste conjunto há cartões triangulares. Negue corretamente: todo cartão triangular é listrado. Depois explique por que nenhum cartão triangular é listrado é uma afirmação mais forte que a negação.','Negação: existe ao menos um cartão triangular que não é listrado. Isso permite outros triângulos listrados; nenhum excluiria todos.',['Troca todo por existe um contraexemplo.','Nega a propriedade corretamente.','Distingue um contraexemplo da exclusão de todos.'])
    if topic=='dados':
        if level==0:return N(topic,f'Uma tabela tem frequências {a}, {b} e 3 em categorias exclusivas. Qual é o total?',a+b+3,f'Somando as três frequências: {a+b+3}.')
        if level==1:return N(topic,f'As medidas são {a}, {a+2} e {a+7}. Qual é a mediana?',a+2,'Os valores estão em ordem; a mediana é o central.')
        return J(topic,f'As medidas são {a}, {a+2} e {a+7}. Acrescenta-se {a+100}. Qual medida de centro, média ou mediana, muda mais? Mostre os cálculos e explique.',f'Média inicial={(3*a+9)/3}; final={(4*a+109)/4}. Mediana inicial={a+2}; final={a+4.5}. A média muda 24,25; a mediana muda 2,5. O valor extremo pesa mais na média.',['Calcula os centros antes e depois.','Compara mudanças absolutas.','Relaciona o efeito ao valor extremo.'])
    raise ValueError('Tema sem problema: '+topic)

TOPICS = {
 'faisca':['f-contar','f-operar','f-padrao','f-forma','f-caminho','f-medida','f-pistas','f-chance'],
 'explorador':['decimal','igualdade','ciclo','fila','relogio','regua','contagem','caminhos','transformacoes','cubos','logica','dados'],
 'construtor':['decimal','igualdade','ciclo','fila','relogio','regua','fracoes','porcentagem','proporcao','perimetro','area','cubos','transformacoes','conjuntos','contagem','caminhos','logica','dados'],
 'inventor':['fracoes','porcentagem','proporcao','perimetro','area','cubos','divisibilidade','mdc','paridade','gavetas','equacao','potencias','angulos','circulo','coordenadas','contagem','caminhos','probabilidade','invariante','logica','dados'],
 'arquiteto':['divisibilidade','mdc','paridade','gavetas','equacao','potencias','angulos','pitagoras','circulo','coordenadas','semelhanca','funcao','polinomio','combinatoria','probabilidade','invariante','logica','dados','espacial'],
 'visionario':['divisibilidade','gavetas','equacao','potencias','angulos','pitagoras','circulo','semelhanca','funcao','polinomio','recorrencia','inducao','combinatoria','probabilidade','condicional','trigonometria','espacial','analitica3d','funcional','invariante','logica','dados'],
}
TOPICS['realizador']=list(dict.fromkeys(t for band in list(TOPICS) for t in TOPICS[band] if not t.startswith('f-')))

SKILL_TOPIC = {
 'contar-e-comparar':['decimal','igualdade','fila'],'sequencias-iniciais':['ciclo'],'formas-e-posicoes':['cubos','transformacoes'],
 'problemas-com-desenho':['igualdade','logica'],'medir-e-comparar':['regua','relogio'],'orientacao-espacial':['caminhos','transformacoes'],
 'contagem-inicial':['contagem'],'tabelas':['dados'],'balancas':['igualdade'],'caminhos':['caminhos'],'composicao-de-figuras':['area','cubos'],
 'padroes-iniciais':['ciclo'],'tempo-e-medidas':['relogio','regua'],'fracoes':['fracoes'],'simetria':['transformacoes'],'medidas':['area','perimetro'],
 'contagem':['contagem'],'logica':['logica'],'porcentagem':['porcentagem'],'proporcao':['proporcao'],'restos':['divisibilidade'],
 'paridade':['paridade'],'estruturas-numericas':['mdc','potencias','divisibilidade'],'equacoes':['equacao'],'padroes':['ciclo'],
 'coordenadas':['coordenadas'],'geometria-plana':['angulos','circulo','area'],'espaco':['espacial','cubos'],'contagem-casos':['contagem','caminhos'],
 'gavetas':['gavetas'],'probabilidade':['probabilidade'],'invariantes':['invariante'],'equacoes-em':['equacao','potencias'],
 'porcentagem-n2':['porcentagem'],'funcoes':['funcao'],'semelhanca':['semelhanca'],'pitagoras':['pitagoras'],'combinacoes':['combinatoria'],
 'logica-n2':['logica'],'polinomios':['polinomio'],'recorrencias':['recorrencia'],'inducao':['inducao'],'coordenadas-em':['coordenadas','analitica3d'],
 'trigonometria':['trigonometria'],'probabilidade-em':['condicional'],'logica-em':['logica'],'argumentacao-em':['invariante','logica'],
 'conjuntos':['conjuntos'],'reais-potencias':['potencias'],'funcoes-funcionais':['funcional'],'analitica-espacial':['analitica3d'],'espaco-volumes':['espacial'],
 'codigos':['igualdade'],'estatistica':['dados'],'inteiros-racionais':['equacao']
}
