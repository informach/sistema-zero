# O que falta nas aulas de Matemática, do Construtor ao Realizador

Comparação de 27/12/2026 entre a fala e a prática das 205 aulas, as habilidades da BNCC de cada faixa e os 59 assuntos do programa das provas (OBMEP e Canguru). **Nenhuma aula foi mudada**: esta lista serve para planejar.

- A evidência por código fica em [`cobertura-2026-12-27.csv`](cobertura-2026-12-27.csv): veredito, aulas que comprovam, o que falta e o jogo da biblioteca que já treina o assunto.
- Vale mais que a coluna `condicao` do [`programa-para-curso.csv`](programa-para-curso.csv), que marca tudo como `ensino-no-proprio-curso`: aquela coluna diz onde o assunto deveria estar, e não que a aula o ensina.
- "Ensina" só quando a aula explica tudo o que o código pede. Na dúvida, "em parte". Foi lido o texto, não a tela.
- "Aulas novas" é estimativa por assunto; o número certo sai do plano de cada faixa. O modelo é o Explorador (18 para 32 aulas, `docs/aulas-interativas/explorador/ALINHAMENTO.md`).
- Educação Financeira já trata de juros compostos (Visionário e Realizador, aulas 5 e 13) e de inflação (Visionário 6, 7, 9, 10 e 13; Realizador 6, 7, 9 e 10). Conferir antes de criar aula igual.

| Faixa | Aulas | BNCC: ensina / em parte / não aparece | Provas: ensina / em parte / não aparece | Aulas novas (estimativa) |
|---|---|---|---|---|
| Construtor | 25 | 4 / 30 / 19 | 12 / 13 / 1 | 9 |
| Inventor | 32 | 7 / 30 / 34 | 18 / 15 / 3 | 15 |
| Arquiteto | 38 | 4 / 21 / 25 | 26 / 16 / 3 | 18 |
| Visionário | 42 | 3 / 21 / 19 | 35 / 22 / 2 | 21 |
| Realizador | 68 | 0 / 65 / 63 (128 códigos documentados) | 29 / 29 / 1 | 15 |

**Como ler a linha do Realizador.** A faixa retoma conteúdos do 6º ano ao Ensino Médio. Dos 164 códigos da BNCC listados para Inventor, Arquiteto e Visionário, a planilha traz uma avaliação de 128 para o Realizador. Os outros 36 ficaram fora da contagem. A versão inicial do resumo os classificava como ensinados. Antes de confirmar essa classificação, é preciso registrar na planilha, por código, as aulas que demonstram a cobertura. O zero indica quantos registros do Realizador têm o veredito “ensina” nessa parte da planilha.

## Construtor (4º e 5º ano · 9 e 10 anos)

Provas: OBMEP Mirim 2 e Canguru P e E.

| Assunto | O que falta | Situação | Onde cabe | Códigos |
|---|---|---|---|---|
| Números com vírgula | Ler, escrever, comparar e marcar na reta números como 0,5 e 2,75, ligados a reais e centavos. | Nenhuma aula | Aula nova | EF04MA10, EF05MA02, EF05MA05 |
| Tabela, gráfico e pesquisa | Ler tabela e gráfico, fazer uma pesquisa e escrever a conclusão. | Nenhuma aula | Aula nova e aula 11 | EF04MA27, EF04MA28, EF05MA24, EF05MA25 |
| Chance | O que tem mais chance de sair, listar os resultados e escrever a chance como 3 em 8. | Nenhuma aula | Aula nova | EF04MA26, EF05MA22, EF05MA23 |
| Negar uma frase | O contrário de “todo”, “nenhum” e “algum”. | Nenhuma aula | Aula 12 | P24 |
| Frações | Frações que valem o mesmo (1/2 e 2/4), comparar, 1/5, 1/10 e 1/100, maior que um inteiro e na reta. Hoje há metade, terço e quarto. | Falta quase tudo | Aula nova, junto da 4 | EF04MA09, EF05MA03, EF05MA04, EF05MA05 |
| Comprimento, litro e temperatura | Quilômetro e milímetro, litro e mililitro, graus e a maior e a menor temperatura do dia. | Falta quase tudo | Aula 22, que hoje só tem massa | EF04MA23, EF04MA24, EF05MA19 |
| Espelhar, deslizar e ampliar | Simetria, completar a outra metade, deslizar sem girar e ampliar na malha. A aula 7 só gira. | Falta quase tudo | Aula nova | EF04MA19, EF05MA18, P06, P20 |
| Prisma, pirâmide, cilindro e cone | Nomes, faces, quinas e o molde aberto de cada um. | Falta quase tudo | Aula nova | EF04MA17, EF05MA16, P12 |
| Contas com vírgula | Somar e tirar com vírgula, 3 × 4,50 e 10 ÷ 4. | Em parte | Aula nova | EF05MA07, EF05MA08 |
| Números grandes | Ler, escrever e comparar números de quatro a seis algarismos. A aula 1 para em três. | Em parte | Aula 1 | EF04MA01, EF04MA02, EF05MA01 |
| Conta de mais com troca e estimativa | A soma com troca só aparece pronta, para conferir. E ninguém estima antes de calcular. | Em parte | Aula 19 | EF04MA03, P02, P14 |
| Dividir por número de dois algarismos | Contas como 372 ÷ 12, usar que multiplicar desfaz dividir e mudar a ordem para facilitar. | Em parte | Aula 18, que repete a 21 | EF04MA05, EF04MA07, EF04MA13 |
| Sequências, múltiplos e restos | Sequências que crescem, como 2, 5, 8, 11, e o que se repete na fila de um número. | Em parte | Aula 3 | EF04MA11, EF04MA12, P04 |
| Número escondido | Achar o número em contas de menos e de dividir, e pôr o mesmo dos dois lados. Hoje só se tira. | Em parte | Aula 5, que repete a balança da 17 | EF04MA14, EF04MA15, EF05MA10, EF05MA11, P18 |
| Dobro, triplo e proporção | Dobro e triplo, preço por quantidade, receita, partes diferentes, 50% e 75%. | Em parte | Aula 14 | EF05MA06, EF05MA12, EF05MA13, P03 |
| Troco e formas de pagar | Calcular o troco, comparar à vista e em parcelas. | Em parte | Conferir com Educação Financeira | EF04MA25 |
| Perímetro, área e volume | A palavra perímetro, a volta de figuras em L, mesma volta com áreas diferentes, metades de quadradinho e a ideia de volume. | Em parte | Aulas 6, 8 e 24 | EF04MA20, EF04MA21, EF05MA20, EF05MA21, P23 |
| Relógio, semanas e meses | Segundos, relógio de ponteiros, dias no calendário e dia da semana. | Em parte | Aula 23, que repete a 2 | EF04MA22, P07 |
| Canto reto e nome das figuras | Canto reto, maior ou menor que ele, pentágono, hexágono, tipos de triângulo e de quadrilátero. | Em parte | Aula nova | EF04MA18, EF05MA17, P05, P19 |
| Mapa e coordenadas | Ruas paralelas e que se cruzam, casa B3, par de números e caminho com viradas. | Em parte | Aula nova | EF04MA16, EF05MA14, EF05MA15, P09 |

**Aulas que ensinam o mesmo assunto:** 2 e 23 (minutos até a hora cheia), 18 e 21 (divisão com sobra), 5 e 17 (balança).

**Título maior que o conteúdo**

- Aula 1, Contar, comparar e transformar quantidades: falta transformar quantidades (juntar, tirar ou trocar).
- Aula 2, Tempo, unidades e escalas: falta escalas e outras unidades além de hora e minuto.
- Aula 3, Padrões em números, tabelas e desenhos: falta padrões em filas de números e em tabelas.
- Aula 8, Área e perímetro são perguntas diferentes: falta perímetro: a aula só avisa que somar os lados não dá a área; o contorno aparece na aula 24, sem esse nome.
- Aula 11, Ler dados antes de calcular: falta ler dados em tabela e em gráfico.
- Aula 14, Razões, proporcionalidade e situações que não são proporcionais: falta situações que não são proporcionais e razão entre duas quantidades.
- Aula 18, Escolher e conferir as quatro operações: falta escolher entre somar, tirar, multiplicar e dividir, e conferir cada conta.
- Aula 19, Somar e subtrair entendendo as trocas: falta soma com troca (juntar dez e passar para a casa da esquerda).
- Aula 22, Comprimento, massa e capacidade: a unidade importa: falta comprimento e capacidade (litro e mililitro).
- Aula 23, Semanas, meses e intervalos de tempo: falta semanas e meses.

## Inventor (6º e 7º ano · 11 e 12 anos)

Provas: OBMEP 1 e Canguru E e B.

| Assunto | O que falta | Situação | Onde cabe | Códigos |
|---|---|---|---|---|
| Números negativos | O que são, onde ficam na reta, qual é maior e as quatro contas. Nenhuma aula tem um número negativo. | Nenhuma aula | Aula nova, ou a 21, que promete “sinais” | EF07MA03, EF07MA04, EF07MA10, P27 |
| Fluxograma e passo a passo | Ler e montar um desenho com caixas e setas, e escrever os próprios passos. | Nenhuma aula | Aula nova | EF06MA04, EF06MA23, EF06MA34, EF07MA07, EF07MA26, EF07MA28 |
| Circunferência e pi | Centro, raio, diâmetro e a volta do círculo. | Nenhuma aula | Aula nova | EF07MA22, EF07MA33 |
| Números com vírgula | As quatro contas com vírgula e passar de fração para vírgula e de volta. | Falta quase tudo | Aula nova | EF06MA08, EF06MA11, EF06MA01 |
| Letra que muda e regra da sequência | Sequências que crescem, a regra com letra (3 vezes n mais 1) e duas regras que dão o mesmo. | Falta quase tudo | Aula nova, junto da 9 | EF07MA13, EF07MA14, EF07MA15, EF07MA16, P31 |
| Ângulos e retas | Medir com transferidor na tela, giros, ponteiros, retas paralelas e perpendiculares e os ângulos entre elas. | Falta quase tudo | Aula nova e a 26, que repete a 11 | EF06MA22, EF06MA25, EF06MA26, EF06MA27, EF07MA23, P32 |
| Espelhar, deslizar, girar e ampliar | Mover uma figura na malha e dizer o que não muda. | Falta quase tudo | Aula nova, ou a 10, que promete movimentos | EF06MA21, EF07MA19, EF07MA20, EF07MA21, P06, P20 |
| Gráficos e pesquisa | Ler gráfico, também o de pizza, planejar a pesquisa e apresentar o resultado. Nenhuma aula mostra um gráfico. | Falta quase tudo | Duas aulas novas | EF06MA31, EF06MA32, EF06MA33, EF07MA35, EF07MA36, EF07MA37 |
| Chance por experiência | Repetir o sorteio muitas vezes, comparar com a conta e escrever a chance em porcentagem. | Falta quase tudo | Aula 16 | EF06MA30, EF07MA34 |
| Frações | Comparar, simplificar, somar, tirar e dividir frações, e dois terços ou três quartos de uma quantidade. | Em parte | Duas aulas novas, junto da 2 | EF06MA07, EF06MA09, EF06MA10, EF07MA08, EF07MA11, EF07MA12, P30 |
| Potências e ordem das contas | 3 ao quadrado, 2 elevado a 5 e o que se faz primeiro numa conta com parênteses. | Em parte | Aula nova | P28 |
| Primos e divisores | O que é divisor e número primo, o maior divisor comum e as regras para dividir por 3, 4, 6, 8 e 9. | Em parte | Aula nova, junto da 7 | EF06MA05, EF06MA06, EF07MA01, P29 |
| Sistema de numeração e arredondar | Números romanos, para que serve o zero e arredondar. | Em parte | Aula 1 | EF06MA02, EF06MA12 |
| Razão e proporção | 2 partes para 3, dividir quando uma parte é o dobro da outra e a proporção inversa. Hoje só há escala de mapa. | Em parte | Aula 4 | EF06MA15, EF07MA09, EF07MA17 |
| Equações | Montar a equação a partir da história e resolver com subtração ou com o número escondido dos dois lados. | Em parte | Aula 8, que hoje não diz o que é equação | EF06MA14, EF07MA18 |
| Triângulos e quadriláteros | Os tipos de cada um, quando três medidas fecham um triângulo, por que ele não entorta e cada ângulo do polígono regular. | Em parte | Aula nova | EF06MA18, EF06MA19, EF06MA20, EF07MA24, EF07MA25, EF07MA27, P05, P19 |
| Sólidos, vistas e plantas | Faces, arestas e vértices, o que se vê de frente, de lado e de cima, a caixa aberta e a planta da casa. | Em parte | Aula 13 | EF06MA17, EF06MA28, P09, P33 |
| Áreas | Triângulo, paralelogramo, losango e trapézio, e o que acontece com a volta quando o lado dobra. Hoje só há retângulo. | Em parte | Aula nova, junto da 12 | EF06MA29, EF07MA31, EF07MA32 |
| Litro, temperatura e metro cúbico | Litro e mililitro, graus e quanto cabe num metro cúbico. | Em parte | Aula 30, que hoje só tem massa | EF06MA24, EF07MA30 |
| Semanas e meses | Dias de cada mês e em que dia da semana cai uma data. | Em parte | Aula 31 | P07 |
| Contagem | Somar casos, filas sem repetir, três escolhas ou mais e contar caminhos na malha. | Em parte | Aula 14 | P11, P22, P35 |
| Códigos e o contrário de uma frase | Decifrar com uma tabela, negar “todos” e resolver quem mente e quem fala a verdade. | Em parte | Aulas 17 e 19 | P17, P24 |

**Frases para corrigir**

- Aula 4: “Duzentos metros é pouco mais que duas voltas” na quadra. Numa quadra de 40 por 20 metros, a volta tem 120 metros: são menos de duas.
- Aula 5: “O atalho funciona para grupos de dez, de cinco e de dois.” O último algarismo só mostra a sobra direto em grupos de dez: 27 em grupos de cinco termina em 7 e sobram 2.

**Aulas que ensinam o mesmo assunto:** 8 e 21 (soma e diferença, com o mesmo problema), 11 e 26 (soma dos ângulos), 5, 25 e 29 (divisão com resto).

**Título maior que o conteúdo**

- Aula 1, Contar, comparar e transformar quantidades: falta contar coleções e transformar quantidades (juntar, tirar, repartir); a aula só compara números.
- Aula 4, Razões, proporcionalidade e situações que não são proporcionais: falta razão entre duas quantidades (2 para 3) e como reconhecer quando algo não é proporcional; há só uma frase sobre idade e altura.
- Aula 7, Fatores, primos, representações e relações: falta fatores e números primos.
- Aula 8, Transformar relações em equações: falta equações: a aula não usa letra nem escreve uma igualdade com número escondido.
- Aula 10, Pontos e movimentos no plano: falta movimentos de figuras: deslizar, espelhar e girar.
- Aula 13, Construções, vistas, planificações e volume: falta construções, vistas e planificações.
- Aula 14, Contagem em etapas e por casos: falta contar separando em casos e somando os casos.
- Aula 21, Sinais, frações e operações com significado: falta sinais (números negativos) e frações: nenhum dos dois aparece na aula.
- Aula 29, Escolher e conferir as quatro operações: falta escolher entre somar, subtrair, multiplicar e dividir; a aula só trabalha com divisão.
- Aula 30, Comprimento, massa e capacidade: a unidade importa: falta comprimento e capacidade (litro e mililitro).
- Aula 31, Semanas, meses e intervalos de tempo: falta semanas e meses.

## Arquiteto (8º e 9º ano · 13 e 14 anos)

Provas: OBMEP 2 e Canguru B e C.

| Assunto | O que falta | Situação | Onde cabe | Códigos |
|---|---|---|---|---|
| Desigualdades | Resolver “é maior que” e “é no máximo” com letra. | Nenhuma aula | Aula nova | P42 |
| Deslizar, espelhar e girar | Os três movimentos, um depois do outro, e o que não muda. | Nenhuma aula | Aula nova | EF08MA18, P06, P20 |
| Construções na tela | Mediatriz, bissetriz, ângulos de 90, 60, 45 e 30 graus e polígonos regulares. | Nenhuma aula | Aula nova | EF08MA15, EF08MA16, EF08MA17, EF09MA15 |
| Contrário de uma frase | Negar “todo”, “algum”, “e”, “ou”, e problemas de verdade e mentira. | Nenhuma aula | Aula 21 | P24 |
| Potências e notação científica | Expoente maior que 2, zero e negativo, 360.000 como 3,6 × 10⁵ e unidades muito grandes ou muito pequenas. | Falta quase tudo | Aula nova | EF08MA01, EF09MA18, P28, P37 |
| Raízes, irracionais e dízimas | Raízes que não são exatas, seu lugar na reta, contas com elas, expoente em fração e a fração que gera 0,777… | Falta quase tudo | Duas aulas novas, junto da 23 | EF08MA02, EF08MA05, EF09MA01, EF09MA02, EF09MA03, EF09MA04 |
| Ângulos entre paralelas | Quais são iguais, quais somam 180 graus e por que o triângulo soma 180. | Falta quase tudo | Aula 31, que repete a 17 | EF09MA10, P32 |
| Gráficos, amostra e pesquisa | Escolher o gráfico, achar o que engana, juntar em faixas, sortear quem responde e fazer a pesquisa. Falta também a moda e a amplitude. | Falta quase tudo | Duas aulas novas, junto da 25 | EF08MA23, EF08MA24, EF08MA25, EF08MA26, EF08MA27, EF09MA21, EF09MA22, EF09MA23, P44 |
| Contagem | Contar caminhos na malha e escolher grupos de três ou mais. | Falta quase tudo | Aula 19 | P11, P43 |
| Negativos e expressões | As contas com negativos, a reta numérica e trocar a letra por um número negativo. | Em parte | A aula 26, que promete “sinais” e repete a 9 e a 10 | EF08MA06, P27 |
| Proporção e velocidade | A proporção inversa, dividir em partes proporcionais, quilômetros por hora e habitantes por km². Hoje só há escala. | Em parte | Aula nova, junto da 12 | EF08MA12, EF08MA13, EF09MA07, EF09MA08, P38 |
| Descobrir a porcentagem da mudança | De R$ 200 para R$ 240 foi quanto por cento? E problemas de juros. | Em parte | Aula 11 | EF09MA05 |
| Reta e gráfico de função | Desenhar a reta de uma equação, ler onde sobe e onde desce e achar a regra a partir de dois pontos. | Em parte | Aula nova, junto da 13 | EF08MA07, EF09MA06, P45 |
| Equação do 2º grau | As duas respostas, o quadrado da soma e da diferença com letras e a fatoração. | Em parte | Duas aulas novas | EF08MA09, EF09MA09 |
| Sequências e fluxograma | Sequências em que cada número nasce do anterior, a regra das que crescem e o desenho dos passos. | Em parte | Aula 3 | EF08MA10, EF08MA11, P31 |
| Triângulos iguais, semelhantes e Tales | Os casos de triângulos iguais e semelhantes, retas paralelas cortadas (Tales), sombra e altura. | Em parte | Duas aulas novas, junto da 15 | EF08MA14, EF09MA12, EF09MA13, EF09MA14, P41 |
| Círculo e áreas | O número pi, a volta e a área do círculo, ângulos no círculo, paralelogramo, trapézio e losango. | Em parte | Duas aulas novas | EF08MA19, EF09MA11, P40 |
| Vistas, cilindro e litro | O que se vê de frente, de cima e de lado, o sólido aberto, o volume do cilindro e 1 metro cúbico em litros. | Em parte | Aula nova, junto da 18 | EF08MA20, EF09MA17, EF09MA19, P09, P33 |
| Figuras no plano com coordenadas | Ponto do meio, distância entre dois pontos quaisquer, perímetro e área. | Em parte | Aula 16, que repete a 14 | EF09MA16 |
| Chance | As chances somam 100%, e o que muda quando uma retirada não afeta a outra. | Em parte | Aula 20 | EF08MA22, EF09MA20 |
| Semanas e meses | Que dia da semana será e intervalos que passam de um mês para o outro. | Em parte | Aula 34 | P07 |

**Frases para corrigir**

- Aula 36: Os algarismos de 3.156 são ditos na ordem errada: “seis, um, cinco e três”. Da unidade para o milhar é seis, cinco, um e três. O resultado está certo.

**Aulas que ensinam o mesmo assunto:** 9, 10 e 26 (soma e diferença), 17 e 31 (soma dos ângulos), 7, 32 e 38 (divisão com resto), 8 e 22 (pares e ímpares), 14 e 16 (distância).

**Título maior que o conteúdo**

- Aula 1, Contar, comparar e transformar quantidades: falta contar e transformar quantidades: a aula só compara números de três algarismos.
- Aula 11, Bases diferentes e porcentagens de trás para frente: falta porcentagem de trás para frente: achar o preço de antes aparece numa frase só, sem exemplo e sem prática.
- Aula 12, Razões, proporcionalidade e situações que não são proporcionais: falta situações que não são proporcionais: há só uma frase sobre o tempo de caminhada; e proporção fora da escala.
- Aula 18, Construções, vistas, planificações e volume: falta construções com instrumentos, vistas e planificações: nada disso aparece.
- Aula 23, Reais, raízes e potências sem regras inventadas: falta números reais que não são fração (√2, π) e potências além do quadrado.
- Aula 26, Sinais, frações e operações com significado: falta números com sinal (negativos) e frações: não aparecem.
- Aula 32, Escolher e conferir as quatro operações: falta somar, subtrair e multiplicar, e escolher qual das quatro operações usar: a aula só trata da divisão.
- Aula 33, Comprimento, massa e capacidade: a unidade importa: falta comprimento: a aula só cita a palavra; metros e centímetros estão na aula 12.
- Aula 34, Semanas, meses e intervalos de tempo: falta semanas, que não aparecem; e meses, que são só uma frase com o número de dias.
- Aula 36, Somar e subtrair entendendo as trocas: falta somar com trocas: a soma só aparece como conferência.

## Visionário (Ensino Médio · 15 a 17 anos)

Provas: OBMEP 3 e Canguru J e S.

| Assunto | O que falta | Situação | Onde cabe | Códigos |
|---|---|---|---|---|
| Juros, exponencial e logaritmo | Juros simples e compostos, o que cresce multiplicando sempre pelo mesmo número e o logaritmo. | Nenhuma aula | Duas aulas novas; Educação Financeira já ensina juros compostos | EM13MAT303, EM13MAT304, EM13MAT305, EM13MAT403 |
| Índices da economia | Como se calculam inflação, IDH, desemprego e renda por habitante. | Nenhuma aula | Educação Financeira já fala de inflação; faltam os outros | EM13MAT104 |
| Progressões | Progressão aritmética e geométrica: termo geral e soma. | Falta quase tudo | Aula nova, junto da 9 | EM13MAT507, EM13MAT508 |
| Gráficos, amostra e desvio | Ler pesquisa publicada e achar o que engana, fazer a pesquisa, histograma, diagrama de caixa, desvio padrão e a reta de tendência. | Falta quase tudo | Três aulas novas, junto da 28 | EM13MAT102, EM13MAT202, EM13MAT316, EM13MAT406, EM13MAT407, EM13MAT510, P44 |
| Decidir com risco | Usar a chance para comparar seguro, exame ou tratamento, e a chance de cair numa região. | Falta quase tudo | Aula nova, junto da 20 | EM13MAT106, EM13MAT511 |
| Movimentos, ladrilhos e mapas | Deslizar, espelhar e girar, cobrir o chão com peças diferentes e como o mapa deforma o globo. | Falta quase tudo | Aula nova | EM13MAT105, EM13MAT505, EM13MAT509, P06, P20, P41 |
| Planilha, fluxograma e programa | Planilha com fórmulas para decidir, desenhar os passos e escrever um programa. | Falta quase tudo | Conferir com Computação, que já usa planilha e programa | EM13MAT203, EM13MAT315, EM13MAT405 |
| Função do 2º grau | A parábola, o ponto mais alto ou mais baixo, a equação do 2º grau e as desigualdades. | Em parte | Três aulas novas | EM13MAT302, EM13MAT402, EM13MAT502, EM13MAT503, P42, P59 |
| Reta e leitura de gráficos | Passar da fórmula para o desenho, ler onde sobe e onde desce, a inclinação e regras por faixa, como a conta de água. | Em parte | Aula nova e a 7, que promete gráficos | EM13MAT101, EM13MAT401, EM13MAT404, EM13MAT501, EM13MAT506, P45, P47 |
| Trigonometria | Cosseno, tangente, lei dos senos, lei dos cossenos e as ondas de maré e de som. | Em parte | Duas aulas novas | EM13MAT306, EM13MAT308, P55 |
| Círculo e figuras planas | Pi, área do círculo, tangentes, paralelas, triângulos iguais, Tales e as áreas de paralelogramo, trapézio e losango. | Em parte | Duas aulas novas | EM13MAT307, P32, P40, P51 |
| Cilindro, cone e esfera | Volume e área total, vistas, o sólido aberto e a ligação com o litro. | Em parte | A aula 26, que repete a 18, e uma nova | EM13MAT201, EM13MAT309, EM13MAT504, P33, P53 |
| Reta e circunferência com coordenadas | Equação da reta e da circunferência no plano, distância no espaço e a esfera. | Em parte | Aula nova e a 25 | P52, P54 |
| Negativos, potências e raízes | Regra dos sinais, reta numérica, regras de potência, dízimas e simplificar raízes. | Em parte | As aulas 29 e 34, que prometem isso, e uma nova | P27, P28, P37, P46 |
| Notação científica e medidas | Algarismos que contam, erro de medida, megabyte e gigabyte, velocidade, densidade e energia. | Em parte | Aula nova e a 36 | EM13MAT103, EM13MAT313, EM13MAT314 |
| Contagem | Grupos de três ou mais, trocas de ordem, letras repetidas e caminhos na malha. | Em parte | A aula 33, que repete a 11, e uma nova | EM13MAT310, P11, P43, P50, P56 |

**Frases para corrigir**

- Aula 25: “O número do plano precisa ser múltiplo da soma das coordenadas da direção.” Vale no exemplo da aula, mas não sempre: com direção 2, 2, 2 e plano 9, o ponto é 3, 3, 3, e 9 não é múltiplo de 6.

**Aulas que ensinam o mesmo assunto:** 18 e 26 (pirâmide), 11 e 33 (repartir em três caixas), 6 e 29 (soma e diferença), 3, 37 e 41 (dia da semana), 22 e 23 (mesma prática).

**Título maior que o conteúdo**

- Aula 7, Ligar tabelas, expressões e gráficos: falta gráficos: a fala só usa tabela e equação, sem desenhar nem ler a reta de cada função.
- Aula 18, Construções, vistas, planificações e volume: falta construções, vistas de um sólido e planificações.
- Aula 25, Retas, planos e distâncias em três dimensões: falta distâncias em três dimensões, como a distância entre dois pontos do espaço.
- Aula 26, Área e volume nos sólidos usuais: falta área dos sólidos e o volume de cilindro, cone e esfera.
- Aula 29, Sinais, frações e operações com significado: falta contas com números negativos e contas com frações.
- Aula 34, Raízes, estimativas e operações que preservam o valor: falta operações com raízes que mantêm o valor, como multiplicar raízes e simplificar raiz de 72.
- Aula 35, Escolher e conferir as quatro operações: falta escolher entre somar, subtrair, multiplicar e dividir: a aula só tem problemas de divisão.
- Aula 36, Comprimento, massa e capacidade: a unidade importa: falta comprimento e capacidade: a aula só trabalha massa.

## Realizador (18 anos ou mais)

Provas: OBMEP 1 a 3 e Canguru, todos os níveis.

| Assunto | O que falta | Situação | Onde cabe | Códigos |
|---|---|---|---|---|
| Proporção inversa e partes | Mais pessoas, menos tempo, e repartir em 2 partes para um e 3 para o outro. | Nenhuma aula | Aula nova | P38 |
| Círculo e pi | A volta e a área do círculo. | Nenhuma aula | Aula nova | P40 |
| Negativos, ordem das contas e potências | A regra dos sinais, a reta numérica, o que se faz primeiro e as regras de potência. | Em parte | Aulas 59 e 62, que prometem isso, e duas novas | P27, P28, P37 |
| Frações e divisores | Somar, tirar e comparar frações, as regras para dividir sem fazer a conta e o maior divisor comum. | Em parte | Aula nova | P29, P30 |
| Raízes | Simplificar, somar raízes iguais, raiz cúbica e expoente em fração. | Em parte | Aula 68, que hoje só estima | P46 |
| 2º grau, desigualdades e polinômios | A fórmula, a soma e o produto das raízes, “é maior que” com letra e contas com polinômios. | Em parte | Duas aulas novas e a 33 | P42, P48, P59 |
| Reta e gráfico de função | Desenhar a reta, a inclinação e achar a equação por dois pontos. | Em parte | Aula nova e a 35, que promete gráficos | P45, P47 |
| Deslizar, espelhar e girar | Hoje só há giro e ampliação. Nenhuma aula mostra uma figura e a cópia deslizada ou espelhada. | Em parte | Aula 27, que promete movimentos, ou nova | P06, P20, P41 |
| Figuras, paralelas e triângulos iguais | Tipos de triângulo e de quadrilátero, hexágono, ângulos entre paralelas, triângulos iguais e semelhantes e Tales. | Em parte | Duas aulas novas | P05, P19, P32, P51 |
| Sólidos | O cubo aberto, a área por fora, cilindro e esfera com conta. | Em parte | A aula 66, que repete a 29, e uma nova | P33, P53 |
| Reta e circunferência com coordenadas | Ponto do meio, reta, circunferência, plano e distância no espaço. | Em parte | Aula nova | P52, P54 |
| Trigonometria | Usar cosseno e tangente, os ângulos de 30, 45 e 60 graus e as duas leis. As aulas 27 e 37 dizem que falta uma relação, e o curso nunca a ensina. | Em parte | Aula nova, junto da 44 | P55 |
| Contagem | Grupos de três ou mais, trocas de ordem e letras repetidas. Hoje só se escolhem dois. | Em parte | Aula 38 e uma nova | P43, P56 |
| Códigos e o contrário de uma frase | Escrever e ler com uma chave, e negar “todos”, “e” e “ou”. | Em parte | Aulas 46 e 48 | P17, P24 |
| Relógio de ponteiros e meses | Ler os ponteiros e quantos dias tem cada mês. | Em parte | Aula 51 | P07 |

**Frases para corrigir**

- Aula 24: “Primo é o número que só se divide por um e por ele mesmo.” Assim, o 1 seria primo. Falta dizer que o primo é maior que 1.
- Aula 37: “Oito e doze não fecham com vinte.” Quem ouve soma 8 com 12 e acha 20. O que não fecha são os quadrados: 64 mais 144 dá 208, e não 400.
- Aula 48: A fala usa “cento e dezesseis menos setenta e um” sem apresentar o 116. O número só aparece escrito na tela.
- Aula 57: “Uma placa de oito lados iguais: quanto mede cada canto?” Lados iguais não garantem cantos iguais. O enunciado precisa dizer os dois.

**Aulas que ensinam o mesmo assunto:** 2, 12 e 26 (posição no bloco), 25, 33 e 59 (soma e diferença), 7, 18 e 30 (pares menos os proibidos), 11 e 17 (figura em L), 28 e 57 (ângulos), 29 e 66 (pirâmide), 38 e 67 (três caixas), 20 e 34 (porcentagem), 22, 49 e 56 (divisão), 8 e 58 (mediana), 6 e 10 (caminhos).

**Título maior que o conteúdo**

- Aula 2, Blocos repetidos e sequências que crescem: falta sequências que crescem: a aula só tem blocos que se repetem.
- Aula 3, Reconhecer formas em qualquer posição: falta reconhecer triângulos, quadrados e retângulos virados: a aula só conta pilhas pelas vistas.
- Aula 6, Localizar, girar e mudar de perspectiva: falta girar figuras e mudar de perspectiva: há só uma frase dizendo que o ponto não muda quando a pessoa vira.
- Aula 12, Padrões em números, tabelas e desenhos: falta padrões em tabelas de números e em desenhos que crescem: só há bloco repetido.
- Aula 14, Tempo, unidades e escalas: falta escalas: só há tempo; a escala de mapa está na aula 21.
- Aula 27, Pontos e movimentos no plano: falta movimentos no plano: deslizar, espelhar e girar figuras.
- Aula 29, Construções, vistas, planificações e volume: falta construções, vistas e planificações: a aula só trata do volume da pirâmide.
- Aula 35, Ligar tabelas, expressões e gráficos: falta gráficos: nem a fala nem a prática mostram o gráfico das duas regras.
- Aula 38, Ordem, repetição e restrições: falta contagens em que a ordem importa, como filas e pódios.
- Aula 45, Dependência, condicionamento e equiprobabilidade: falta dependência e condicionamento: todos os casos da aula são independentes; a chance que muda está na aula 31.
- Aula 46, Argumentos com quantificadores e conectivos: falta os conectivos “e”, “ou” e “não” e o quantificador “existe”.
- Aula 48, Códigos e números escondidos: falta códigos: trocar letras ou figuras por números com uma chave.
- Aula 49, Escolher e conferir as quatro operações: falta escolher entre as quatro operações: só há divisão, com a multiplicação para conferir.
- Aula 51, Semanas, meses e intervalos de tempo: falta semanas e meses: só uma frase diz que cada mês tem o seu número de dias.
- Aula 54, Somar e subtrair entendendo as trocas: falta somar entendendo as trocas: a soma só aparece para conferir.
- Aula 59, Sinais, frações e operações com significado: falta contas com números negativos e com frações.
- Aula 62, Reais, raízes e potências sem regras inventadas: falta regras de potências e o que são os números reais.
- Aula 66, Área e volume nos sólidos usuais: falta área da superfície dos sólidos.
- Aula 68, Raízes, estimativas e operações que preservam o valor: falta operações que preservam o valor: a aula só estima raízes.
