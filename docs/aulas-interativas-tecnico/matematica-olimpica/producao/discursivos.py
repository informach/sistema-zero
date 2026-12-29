"""Problemas reservados autorais, com três subitens ligados à mesma situação."""

PROBLEMS = {
 'obmep-1-fase-2': [
  ('Uma coleção tem 120 peças. Primeiro separam-se um terço delas. Depois, um quarto das que restaram. As peças de cada separação são retiradas da coleção.',
   ['Quantas peças restam depois da primeira separação?', 'Quantas peças restam depois das duas separações?', 'Se a coleção inicial tiver N peças, com N múltiplo de 12, que fração dela restará? Justifique sem escolher outro valor para N.'],
   ['120−40=80 peças.', 'Um quarto de 80 é 20; restam 60 peças.', 'Restam (2/3)×(3/4)N=N/2. A segunda fração usa o que sobrou, e não o total inicial.']),
  ('Considere um número inteiro n. Vamos comparar o produto n(n+1) e o número n²−1.',
   ['Para n=8, calcule os dois números.', 'Prove que n(n+1) é par para todo inteiro n.', 'Determine para quais restos de n na divisão por 3 o número n²−1 é divisível por 3. Justifique os três casos.'],
   ['8×9=72 e 8²−1=63.', 'Entre n e n+1 há um par; seu produto é par, inclusive para zero ou inteiros negativos.', 'Para restos 0, 1 e 2, os restos de n²−1 são 2, 0 e 0. Portanto, serve exatamente n não divisível por 3.']),
  ('Um retângulo de 10 por 8 quadradinhos unitários tem um retângulo de 2 por 1 retirado de cada um dos quatro cantos, sem sobrepor as retiradas.',
   ['Qual era a área antes das retiradas?', 'Qual área resta?', 'O perímetro da figura restante mudou? Compare os segmentos retirados e acrescentados em cada canto.'],
   ['10×8=80 unidades quadradas.', 'São quatro retiradas de área 2: restam 80−8=72 unidades quadradas.', 'O perímetro continua 36. Em cada canto saem segmentos de comprimentos 2 e 1 e entram segmentos dos mesmos comprimentos.']),
  ('Um código usa apenas A, B e C. A ordem importa e duas letras vizinhas não podem ser iguais.',
   ['Quantos códigos têm duas letras?', 'Quantos têm três letras? Organize a contagem para não repetir nem esquecer códigos.', 'Para n≥1, explique por que a quantidade de códigos com n letras é 3×2^(n−1).'],
   ['Há 3 escolhas para a primeira e 2 para a segunda: 6.', 'Cada código de duas letras admite 2 terminações: 12.', 'A primeira letra tem 3 escolhas. Cada posição seguinte tem exatamente 2, diferentes da vizinha anterior. As escolhas sucessivas produzem cada código uma única vez.']),
  ('Uma sacola contém 4 peças vermelhas, 5 azuis e 6 verdes. As retiradas acontecem sem olhar e sem reposição.',
   ['É possível tirar três peças sem obter duas da mesma cor? Mostre uma possibilidade.', 'Qual é o menor número de retiradas que garante duas peças da mesma cor? Justifique também por que uma retirada a menos não basta.', 'Qual é o menor número que garante pelo menos uma peça de cada cor? Apresente o pior caso.'],
   ['Sim: uma peça de cada cor.', 'Quatro. Com três pode haver uma de cada; a quarta repete alguma das três cores.', 'Doze. Podem sair todas as 5 azuis e 6 verdes, faltando vermelho em 11 retiradas. Em 12 não pode faltar nenhuma cor: sem vermelho há só 11, sem azul só 10 e sem verde só 9.']),
  ('Num tabuleiro 4×4, linhas e colunas são numeradas de 1 a 4. Casas cuja soma das coordenadas é par são claras; as outras são escuras. Um dominó cobre duas casas vizinhas por um lado.',
   ['Quantas casas de cada cor há antes de retirar casas?', 'Retire (1,1) e (4,4). É possível cobrir o restante com dominós? Justifique por uma propriedade de cada dominó.', 'Em outro tabuleiro igual, retire (1,1) e (1,2). Mostre uma cobertura do restante. Ter cores em igual quantidade, sozinho, é uma construção?'],
   ['Oito claras e oito escuras.', 'Não. As duas casas retiradas são claras; restam 6 claras e 8 escuras. Cada dominó cobre uma de cada.', 'Cubra as duas casas restantes da primeira linha com um dominó horizontal e cada uma das outras três linhas com dois horizontais: 7 dominós. Igualdade de cores é condição necessária, mas a cobertura precisa ser exibida ou provada.']),
 ],
 'obmep-2-fase-2': [
  ('Dois números reais não negativos x e y têm soma 12.',
   ['Encontre x e y quando x−y=6.', 'Qual é o maior produto xy? Mostre um par que o atinge.', 'Se a soma fosse S, com S>0, prove que o produto não poderia ultrapassar S²/4.'],
   ['Somando as equações, 2x=18; x=9 e y=3.', 'O máximo é 36, em x=y=6. Como (x−y)²≥0, 144−4xy≥0.', 'De (x−y)²=(x+y)²−4xy≥0 segue xy≤S²/4. A igualdade ocorre em x=y=S/2, um par admissível.']),
  ('Um retângulo tem lados 6 cm e 8 cm. Uma segunda figura é um retângulo com lados 12 cm e 8 cm.',
   ['Calcule a diagonal do primeiro.', 'Calcule a área e a diagonal do segundo.', 'O segundo retângulo é semelhante ao primeiro? Justifique usando razões de lados correspondentes e explique por que dobrar apenas um lado não dobra necessariamente a diagonal.'],
   ['Pela relação de Pitágoras, a diagonal é 10 cm.', 'Área 96 cm²; diagonal √208=4√13 cm.', 'Não: as razões dos lados são 2 e 1. A diagonal depende da soma dos quadrados dos dois lados, e só um deles dobrou.']),
  ('Um triângulo tem base 12 cm e altura perpendicular 8 cm. Um segmento paralelo à base une os pontos médios dos outros dois lados.',
   ['Calcule a área do triângulo inteiro.', 'Calcule a área do triângulo menor e a da região entre o segmento e a base.', 'Se o triângulo menor tivesse razão linear t em relação ao inteiro, com 0<t<1, qual seria sua razão de áreas? Explique a relação entre base e altura.'],
   ['12×8/2=48 cm².', 'A razão linear é 1/2; a área menor é 12 cm² e a região restante tem 36 cm².', 'A razão é t²: base e altura perpendicular são ambas multiplicadas por t; a expressão base×altura/2 ganha o fator t².']),
  ('Numa malha, parta de (0,0) até (3,2), usando somente passos unitários para a direita ou para cima.',
   ['Quantos caminhos há ao todo?', 'Quantos passam por (1,1)? Explique como juntar as partes do caminho.', 'Quantos evitam (1,1)? Justifique por que sua subtração não perde nem repete caminhos.'],
   ['São C(5,2)=10: escolher as duas posições dos passos para cima.', 'Há 2 maneiras de chegar a (1,1) e 3 de ir dali a (3,2). São 6 caminhos.', 'São 10−6=4. Todo caminho ou passa pelo ponto ou o evita; as duas classes são disjuntas e esgotam os caminhos.']),
  ('Uma urna tem duas peças vermelhas e três azuis. Cada peça tem a mesma chance em cada retirada. Retiram-se duas sem reposição.',
   ['Qual é a chance de a primeira ser vermelha?', 'Qual é a chance de as duas serem vermelhas?', 'Qual é a chance de sair uma de cada cor, em qualquer ordem? Mostre os dois casos disjuntos.'],
   ['2/5.', '(2/5)×(1/4)=1/10.', 'VA tem chance (2/5)×(3/4)=3/10; AV tem (3/5)×(2/4)=3/10. A soma é 3/5.']),
  ('Há duas caixas com 4 e 10 peças. Uma jogada transfere uma peça de uma caixa não vazia para a outra. Caixas vazias são permitidas.',
   ['Mostre como obter 7 peças em cada caixa.', 'É possível obter 8 em cada uma? Apresente uma razão que valha para qualquer quantidade de jogadas.', 'Descreva todos os pares de quantidades alcançáveis e prove que cada par descrito pode ser obtido.'],
   ['Transfira três peças da segunda para a primeira.', 'Não: toda jogada conserva a soma 14, mas 8+8=16.', 'São (k,14−k), para inteiros 0≤k≤14. Para k≥4, transfira k−4 da segunda para a primeira; para k<4, transfira 4−k no sentido contrário. Há peças suficientes em cada caso.']),
 ],
 'obmep-3-fase-2': [
  ('Considere f(x)=x²−6x+13 para x real.',
   ['Calcule f(1).', 'Determine o mínimo e todos os pontos em que ocorre.', 'Determine todos os x para os quais f(x)≥5, justificando as fronteiras.'],
   ['f(1)=8.', 'f(x)=(x−3)²+4. O mínimo é 4, somente em x=3.', 'É preciso (x−3)²≥1, equivalente a x≤2 ou x≥4. Os extremos entram porque a desigualdade permite igualdade.']),
  ('Considere P(x)=x³−3x²−4x+12.',
   ['Mostre que 2 é raiz.', 'Fatore P completamente nos reais e encontre todas as raízes.', 'Qual é o resto na divisão por x−1? Explique por que a avaliação num ponto determina esse resto.'],
   ['P(2)=8−12−8+12=0.', 'P(x)=(x−3)(x²−4)=(x−3)(x−2)(x+2). As raízes são −2, 2 e 3.', 'O resto é P(1)=6. Escrevendo P(x)=(x−1)Q(x)+r e substituindo x=1, fica P(1)=r.']),
  ('Uma sequência começa com a1=1 e obedece a(n+1)=2a(n)+1 para n≥1.',
   ['Calcule a2, a3 e a4.', 'Prove por indução que a(n)=2^n−1.', 'Determine para quais n o termo a(n) é divisível por 3. Justifique o padrão para todos os índices.'],
   ['3, 7 e 15.', 'Base: 1=2¹−1. Se a(k)=2^k−1, então a(k+1)=2(2^k−1)+1=2^(k+1)−1.', 'Exatamente para n par. Como 2≡−1 módulo 3, 2^n−1 tem resto zero para n par e resto um para n ímpar.']),
  ('Distribuem-se seis peças idênticas em três caixas identificadas A, B e C. Só as quantidades finais distinguem distribuições.',
   ['Quantas distribuições há permitindo caixas vazias?', 'Quantas deixam todas as caixas não vazias?', 'Quantas deixam exatamente uma caixa vazia? Confira a contagem separando também as distribuições com duas caixas vazias.'],
   ['Seis estrelas e duas barras: C(8,2)=28.', 'Reserve uma peça por caixa; sobram três peças e duas barras: C(5,2)=10.', 'Escolha a caixa vazia de 3 maneiras e reparta seis positivamente entre as outras duas de 5 maneiras: 15. Com duas vazias há 3 distribuições; 10+15+3=28.']),
  ('Um cartão é sorteado uniformemente entre os números de 1 a 12. A é o evento de sair número par; B, de sair múltiplo de 3.',
   ['Calcule P(A), P(B) e P(A∩B).', 'Sabendo que ocorreu A, qual é a chance de B? Descreva o novo universo.', 'A e B são independentes? São disjuntos? Justifique as duas respostas por critérios distintos.'],
   ['P(A)=6/12=1/2; P(B)=4/12=1/3; a interseção é {6,12}, com chance 1/6.', 'Entre {2,4,6,8,10,12}, B ocorre em 6 e 12: chance 2/6=1/3.', 'São independentes, pois 1/6=(1/2)(1/3). Não são disjuntos: a interseção contém 6 e 12.']),
  ('Seis pessoas podem ter conexões entre si. Cada conexão liga duas pessoas distintas, não tem direção e não se repete. O grau de uma pessoa é sua quantidade de conexões.',
   ['Pode haver ao mesmo tempo uma pessoa de grau 0 e outra de grau 5? Justifique.', 'Prove que duas das seis pessoas têm o mesmo grau.', 'Prove que a quantidade de pessoas de grau ímpar é par. O argumento deve contar o efeito de cada conexão.'],
   ['Não. A pessoa de grau 5 estaria conectada a todas as outras, incluindo a que teria grau 0.', 'Os graus possíveis são 0 a 5, mas 0 e 5 não coexistem. Há no máximo cinco valores para seis pessoas; pelo princípio das gavetas, dois graus são iguais.', 'Cada conexão acrescenta 2 à soma dos graus; a soma é par. A soma dos graus pares é par, então a soma dos ímpares também é par. Isso exige quantidade par de parcelas ímpares.']),
 ],
}


def problem(exam, index, topic):
    context, questions, answers = PROBLEMS[exam][index]
    prompt=context+'\n\n'+'\n\n'.join(f'{chr(97+i)}) {q}' for i,q in enumerate(questions))
    solution='\n\n'.join(f'{chr(97+i)}) {a}' for i,a in enumerate(answers))
    return dict(topic=topic,prompt=prompt,answer=solution,kind='justification',solution=solution,rubric=[
        'Item a: resposta e procedimento coerente, até 4 pontos.',
        'Item b: relações e cálculo justificados, até 6 pontos.',
        'Item c: argumento completo, domínio e condições conferidos, até 10 pontos. Aceitar métodos alternativos corretos.',
    ],hints=[])
