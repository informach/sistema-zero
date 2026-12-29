"""O conteúdo da BNCC do 2º e do 3º ano e das provas que entrou no curso do Explorador em 24/12/2026: aulas 19 a 32.

Só o Explorador usa: as faixas mais velhas ensinam os mesmos assuntos pelos fundamentos delas (`editorial.SUPPLEMENTS`).
A fala, os títulos dos clipes e o objetivo vêm de `explorador_video/m5.py` e `m6.py`; aqui ficam o resumo da apostila,
o engano comum e a verificação de cada aula. Regra: `docs/aulas-interativas-tecnico/DIRETRIZES-PEDAGOGICAS.md`
(a prova e a BNCC do ano mandam no conteúdo; o Guia de Perfis, no jeito)."""


def _n(prompt, valor, solucao, unit=None):
    return dict(topic='ano', kind='numeric', prompt=prompt, answer=str(valor), value=float(valor), solution=solucao, unit=unit,
                hints=['Mostre os dados com desenho ou peças.', 'Volte à pergunta e confira.'])


def _j(prompt, resposta, rubric):
    return dict(topic='ano', kind='justification', prompt=prompt, answer=resposta, solution=resposta, rubric=rubric,
                hints=['Mostre com desenho ou peças.', 'Diga como você conferiu.'])


def _a(id, titulo, teoria, tecnologia, erro, verificacao, prerequisitos):
    return dict(id=id, titulo=titulo, teoria=teoria, experiencia=tecnologia, erro=erro, verificacao=verificacao, prerequisitos=prerequisitos)


AULAS_DO_ANO = [
 _a('numeros-ate-o-milhar', 'Números até o milhar',
    'Cada algarismo vale pela casa em que está. Em 243, o 2 vale 200, o 4 vale 40 e o 3 vale 3. Dez unidades formam uma dezena, dez dezenas formam uma centena e dez centenas formam um milhar. O zero guarda a casa vazia: em 1040 não há centenas soltas nem unidades. Para comparar, comece pela casa que vale mais.',
    'Peças de cem, de dez e de um num quadro de casas; o número aparece enquanto as peças entram.',
    'Ler o algarismo sem olhar a casa, ou comparar dois números pelo último algarismo.',
    _n('Um pote tem 3 pacotes de 100 clipes, 5 pacotes de 10 e 6 clipes soltos. Quantos clipes tem o pote?', 356, '300, mais 50, mais 6: 356 clipes.'),
    'Contar até 100 e formar grupos de dez.'),
 _a('reta-dos-numeros', 'A reta dos números e a conta de cabeça',
    'Na reta, os números ficam em ordem. Andar para a direita soma; andar para a esquerda tira. Para chegar longe, dê primeiro os saltos grandes, de 100 em 100, e depois os pequenos, de 10 em 10. A reta também mostra de que centena um número está perto: 280 está a 20 do 300 e a 80 do 200. Na conta de cabeça, 45 mais 19 é um salto de 20 e um passo de volta.',
    'Reta com pino e saltos de 100, 10 e 1; o caminho andado fica marcado.',
    'Contar as marcas em vez dos saltos, ou trocar um salto de dez por um de um.',
    _n('Na reta, você sai do 400, dá 3 saltos de 100 para a direita e 2 saltos de 10 para a esquerda. Em que número chega?', 680, '400, 500, 600, 700. Voltando 20: 680.'),
    'Ler números até 1000 (aula 19).'),
 _a('somar-e-tirar-com-troca', 'Somar e tirar com troca',
    'Na conta armada, unidade fica embaixo de unidade e dezena embaixo de dezena. Se as unidades passam de nove, dez delas viram uma dezena. Para tirar, se faltam unidades, abra uma dezena: ela vira dez unidades. O número muda de arrumação, mas não de valor. A conta de mais confere a de menos: o que ficou, mais o que saiu, dá o que havia.',
    'Blocos com botões de trocar dez e de abrir uma dezena, ao lado da conta armada.',
    'Esquecer a dezena que veio da troca, ou tirar o menor do maior sem olhar qual está em cima.',
    _n('Um livro tem 82 páginas. Você já leu 47. Quantas páginas faltam?', 35, 'Abra uma dezena: 12 menos 7 dá 5, e 7 dezenas menos 4 dá 3. Faltam 35. Para conferir: 35 mais 47 dá 82.'),
    'Trocar dez unidades por uma dezena (aula 19).'),
 _a('grupos-iguais-e-tabuada', 'Vezes e a tabuada',
    'Vezes conta grupos iguais. Três vasos com quatro flores são 4 mais 4 mais 4: três vezes quatro são doze. Fileiras e colunas mostram a mesma conta de dois jeitos: 2 fileiras de 6 e 6 fileiras de 2 têm 12. Nas tabuadas do 2, do 3, do 4, do 5 e do 10, conte aos saltos desse tamanho.',
    'Fileiras e colunas que crescem com botões; a conta de vezes acompanha o desenho.',
    'Somar os dois números da conta de vezes, ou contar grupos de tamanhos diferentes.',
    _n('São 5 mesas com 3 cadeiras em cada uma. Quantas cadeiras há ao todo?', 15, 'Cinco grupos de 3: 3, 6, 9, 12, 15.'),
    'Contar aos saltos de 2, de 5 e de 10.'),
 _a('repartir-metade-e-dobro', 'Repartir, metade, dobro e triplo',
    'Repartir é dar o mesmo tanto para cada um. Quinze repartidos em 3 partes iguais dão 5 em cada: 15 dividido por 3 é 5. Uma dessas partes é a terça parte. A metade reparte em 2 partes iguais. O dobro junta 2 iguais, e o triplo junta 3. O vezes confere a divisão: 3 grupos de 5 dão 15.',
    'Objetos que vão um a um para os pratos, até não sobrar nenhum.',
    'Trocar metade por dobro, ou responder a quantidade de grupos em vez do que há em cada um.',
    _n('Reparta 18 bolinhas igualmente em 3 potes. Quantas ficam em cada pote?', 6, 'Uma para cada pote, até acabar: 6 em cada. 3 vezes 6 dá 18.'),
    'Montar grupos iguais (aula 22).'),
 _a('partes-do-inteiro', 'Metade, terça, quarta, quinta e décima parte',
    'O nome da parte diz em quantos pedaços iguais o inteiro foi cortado: metade em 2, terça parte em 3, quarta em 4, quinta em 5 e décima em 10. Se os pedaços são diferentes, os nomes não valem. No mesmo inteiro, quanto mais pedaços, menor é cada um. A parte também pode ser de uma coleção: a quarta parte de 20 morangos são 5.',
    'Figura repartida em partes iguais, para pintar uma ou mais partes.',
    'Chamar de terça parte um pedaço qualquer de três, sem ver se são iguais.',
    _n('Quanto é a quinta parte de 15 figurinhas?', 3, 'Reparta as 15 em 5 grupos iguais: 3 em cada grupo.'),
    'Repartir em grupos iguais (aula 23).'),
 _a('solidos-e-caixa-aberta', 'Sólidos e a caixa aberta',
    'Cubo e bloco retangular têm 6 faces planas; no cubo, todas são quadradas e iguais. A pirâmide tem uma base e uma ponta. O cilindro tem dois círculos, e o cone tem um círculo e uma ponta. A esfera é redonda por todos os lados. A caixa aberta mostra todas as faces: é a planificação. Onde duas faces se encontram há uma aresta; a ponta se chama vértice.',
    'Objetos do dia a dia para levar ao sólido parecido, e caixas abertas para ligar ao sólido que formam.',
    'Confundir o cone com a pirâmide, ou esquecer as faces de cima e de baixo.',
    _n('Quantas faces tem uma caixa de sapato fechada?', 6, 'Em cima, embaixo e quatro em volta: 6 faces.'),
    'Reconhecer quadrado, retângulo, triângulo e círculo.'),
 _a('figuras-planas-e-iguais', 'Figuras planas e figuras congruentes',
    'Uma figura se reconhece pelos lados e pelos cantos, não pela posição. O quadrado de ponta para cima continua quadrado. O paralelogramo tem dois pares de lados paralelos; o trapézio tem um par só. Figuras com os mesmos lados e os mesmos cantos são congruentes, mesmo giradas ou em outro lugar.',
    'Figuras giradas para separar por lados e malha para copiar uma figura sem mudar o tamanho.',
    'Achar que a figura mudou de nome porque foi girada, ou que figuras de tamanhos diferentes são congruentes.',
    _j('Desenhe um quadrado e outro igual, girado. Como você mostra que os dois são congruentes?', 'Os quatro lados têm a mesma medida e os cantos são iguais. Recortando um, ele cobre o outro.', ['Compara os lados.', 'Compara os cantos ou põe um sobre o outro.']),
    'Contar lados e cantos.'),
 _a('espelho-dobra-e-deslize', 'Espelho, dobra e deslize',
    'No espelho, cada ponto fica à mesma distância, do outro lado da linha, e a esquerda vira direita. A linha se chama eixo de simetria. Deslizar é diferente: a figura muda de lugar sem virar. Num papel dobrado ao meio, o furo passa pelas duas camadas; aberto, aparecem dois furos, um de cada lado da dobra.',
    'Malha com a linha do espelho, a dobra ou a seta do deslize; as casas são pintadas uma a uma.',
    'Copiar a figura sem virar, ou contar só o furo de um lado da dobra.',
    _n('Um papel foi dobrado ao meio e furado 3 vezes, longe da dobra. Quantos furos há no papel aberto?', 6, 'Cada furo passa pelas duas camadas: 3 e mais 3 são 6.'),
    'Contar casas numa malha.'),
 _a('horas-e-minutos', 'Horas, minutos e segundos',
    'O ponteiro pequeno diz a hora, e o grande conta os minutos. De um número para o outro, o grande anda 5 minutos. O relógio digital mostra a hora e os minutos separados por dois pontos. Uma hora tem 60 minutos e um minuto tem 60 segundos. Para saber quanto falta, complete até 60.',
    'Relógio de ponteiros e relógio digital que andam juntos, de cinco em cinco minutos.',
    'Ler o número do ponteiro grande como se fossem os minutos.',
    _n('São 7:35. Quantos minutos faltam para as 8 horas?', 25, 'De 35 até 60: 25 minutos.', 'min'),
    'Contar de 5 em 5 até 60.'),
 _a('litro-quilo-e-metro', 'Litro, quilo e metro',
    'Litro e mililitro medem o que cabe: 1 litro são 1000 mililitros. Quilo e grama medem o peso do dia a dia: 1 quilo são 1000 gramas. Metro, centímetro e milímetro medem o comprimento: 1 metro são 100 centímetros, e 1 centímetro são 10 milímetros. Para coisas grandes, use a unidade grande; para as pequenas, a pequena.',
    'Jarra, balança e régua com peças que se juntam até completar a medida.',
    'Comparar só os números, sem olhar a unidade.',
    _n('Quantos copos de 250 mL enchem uma garrafa de 1 litro?', 4, '1 litro são 1000 mL: 250, 500, 750, 1000. Quatro copos.'),
    'Somar de 100 em 100 até 1000.'),
 _a('vai-sair-a-chance', 'Vai sair? A chance',
    'Antes de dizer o que vai sair, liste o que pode sair. Num saco com 3 bolas amarelas e 1 azul, a amarela tem mais chance, mas a azul também pode sair. É certo quando só existe aquela cor. É impossível quando não há nenhuma. Pouca chance não é impossível.',
    'Saco com bolas à vista para montar uma situação certa, impossível, com mais ou com menos chance.',
    'Achar que mais chance é certeza, ou que pouca chance é impossível.',
    _j('Num saco há 4 bolas verdes e 1 amarela. O que tem mais chance de sair? É certo que sai?', 'A verde tem mais chance, porque há mais verdes. Não é certo: a amarela também pode sair.', ['Compara as quantidades.', 'Diz que a amarela também pode sair.']),
    'Comparar quantidades até 10.'),
 _a('pesquisa-da-turma', 'A pesquisa da turma',
    'Uma pesquisa começa com uma pergunta. Conte cada resposta uma vez só e marque numa tabela. No gráfico, cada categoria ganha uma coluna, e cada quadradinho é uma resposta. A coluna mais alta mostra o mais escolhido. Para saber quantos a mais, compare as duas colunas. Para saber quantos responderam, junte todas.',
    'Cartões de resposta para marcar e gráfico que cresce coluna por coluna.',
    'Responder a coluna inteira quando a pergunta pede a diferença.',
    _n('Numa pesquisa, 9 pessoas escolheram futebol e 5 escolheram vôlei. Quantas escolheram futebol a mais?', 4, 'De 5 até 9 faltam 4.'),
    'Ler uma tabela simples (aula 8).'),
 _a('pistas-pares-e-verdade', 'Pistas, pares e verdade',
    'Use primeiro a pista que só deixa um lugar; depois tire o que não combina com as outras. Um número é par quando dá para juntar tudo em duplas sem sobrar; se sobra um, é ímpar. Para saber quem fala a verdade, suponha um caso, confira todas as frases e veja se combina. Se não combinar, teste o próximo.',
    'Tabela de pistas, objetos para juntar em pares e frases para testar.',
    'Parar no primeiro caso sem conferir todas as pistas ou frases.',
    _j('Debinha, Dedé e Júlio escolheram cores diferentes entre azul, verde e roxo. A Debinha não escolheu azul. O Dedé escolheu verde. Qual é a cor de cada um?', 'O Dedé ficou com o verde. A Debinha não escolheu azul e o verde já foi escolhido. Ela ficou com o roxo. Sobrou o azul para o Júlio.', ['Usa primeiro a pista do Dedé.', 'Confere que cada cor ficou com uma pessoa.']),
    'Ler pistas curtas, com ajuda para a leitura se precisar.'),
]
