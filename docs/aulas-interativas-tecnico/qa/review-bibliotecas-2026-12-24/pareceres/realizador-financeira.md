# Educação financeira do Realizador (18+, começando do zero)

**Quanto olhei.** Li as 432 rodadas dos três níveis e as 20 questões do simulado, com dica, retorno e explicação. Vi as fotos de todas. Joguei até o fim 21 rodadas dos quatro tipos (controles, ligar, duas fichas e marcar frases), mais o simulado inteiro (errei 4 de propósito), e abri a segunda pergunta de outras 5. Refiz as contas de cabeça e por script. Li também as investigações do básico, o “Outro cenário” do intermediário e a “Prática extra” do avançado.

**Achados:** 34 (3 GRAVE, 8 ALTA, 18 MEDIA, 5 BAIXA), em `realizador-financeira.jsonl`.

## Parecer por biblioteca

### Básico: o melhor dos três
- **Funciona bem:** casos adultos de verdade (aluguel, caução, conserto do carro, MEI, 13º), sem sermão e sem recomendar compra. Os controles pedem descoberta (“Receba R$ 288 em quatro meses. Descubra a taxa mensal”). O golpe (27) mostra o que fazer, não só o que evitar. O jogo 16 separa bem calote, preço e prazo. A investigação da terceira estrela usa os números do próprio caso.
- **Problemas:** a segunda pergunta de 3.2, 15.2, 17.2, 30.2, 33.2 e 37.2 pede números que saíram da tela. O Tesouro Reserva é ensinado ao contrário do real (34). O rotativo do cartão corre por meses (10). Títulos de cineclube, filmagem e ingresso ficaram em histórias de reforma, autoescola e geladeira.

### Intermediário: bom conteúdo, menos descoberta
- **Funciona bem:** 9 (juro do mês × dívida toda), 11 (parte da parcela que abate a dívida), 21 (emprestar × ser sócio), 22 e 37 (vender × garantir), 39.3 (a mesma empresa por dois caminhos). Registrar duas condições antes de decidir ajuda a comparar.
- **Problemas:** erro de programa no “Outro cenário” do 42, que mostra o teste errado. A resposta do 31.3 contradiz o enunciado. Várias segundas perguntas mudam de assunto (27.2 sai da mensalidade e vai para golpe).

### Avançado: metade sobe, metade copia
- **Funciona bem:** 9, 10, 43 e 47 fazem trabalhar de trás para a frente ou com duas condições. 11 e 4 separam dinheiro livre de dinheiro comprometido. 20.3 ensina a conferir uma corrente de mensagens. A “Prática extra” tem 48 casos com contas certas, e a explicação diz a resposta. É o modelo a seguir no resto.
- **Problemas:** 12, 14, 18, 22, 37 e 42, entre outros, só pedem para copiar os números do texto nos controles. O imposto de 15% em 6 e 9 meses está errado (46). A pergunta do 44.2 traz um número diferente do da tela.

### Simulado: correto, mas estreito
- **Funciona bem:** as 20 respostas e contas estão certas, a posição da certa varia, dá para pular e voltar, não há pressa, a correção vem só no fim e só a questão 10 segue o molde de uma do Visionário.
- **Problemas:** nenhuma questão de inflação, Selic, Tesouro, poupança, fundos, cartão ou golpe. As últimas são das mais fáceis. O “Vale treinar” não diz o que treinar.

## A troca de pergunta
Depois de conferir, somem o enunciado e o tabuleiro, e fica só o cartão “Você descobriu”.

| Situação | Rodadas |
|---|---|
| Falta um número, e não há “Consultar dados” | bás 3.2, 15.2, 17.2, 30.2, 33.2, 37.2; int 33.2 |
| O número saiu do cartão, mas “Consultar dados” resolve | bás 5.2, 9.2, 45.2; int 47.2 |
| Usa um valor da rodada anterior | av 11.2 |
| Muda de assunto ou traz caso novo | int 7.2, 12.2, 27.2, 46.2; av 15.2, 16.2, 24.2, 32.2 |
| O número da pergunta não é o da tela | av 44.2 |
| A resposta já está no cartão | bás 8.2; av 3.2, 5.2, 26.2, 48.2 |

Na terceira estrela o caso continua na tela e a troca funciona bem.

## Problemas que se repetem
1. Em 39 rodadas de fichas, a explicação do acerto é só outra pergunta.
2. A certa é a opção mais comprida em 102 de 166 perguntas de texto (61%).
3. São seis exemplos de treino por nível, repetidos oito vezes, fora do assunto do jogo.
4. Termos sem explicação: debênture, conglomerado, elegível, TR, lastro, IOF.

## A escada sobe?
Em parte. O básico faz descobrir; o intermediário e o avançado, em muitos jogos de controles, fazem copiar. Alguns números voltam iguais (R$ 5.000 a 110% de um CDI de 8% no básico 18 e no avançado 18). O avançado cresce de verdade nos jogos 9, 10, 11, 43 e 47.

## Comparação com o Visionário
Mesma ordem, mesmos tipos de jogo nas 432 rodadas, 143 de 144 títulos iguais e 50 segundas perguntas idênticas. As histórias são próprias e adultas: só o Realizador fala de rotativo, consignado, FGTS, imposto de renda e MEI. Falta um caminho próprio, com dívida, cartão, golpe e aposentadoria.

## Cobertura da OLITEF nível 3

| Código | Assunto | Jogos | Situação |
|---|---|---|---|
| OL-01 | História da moeda | int 1 (só troca direta) | parcial |
| OL-02 | Sistema financeiro | 13, 21, 29, 36 | parcial: falta consórcio |
| OL-03 | Porcentagem | 7, 8; simulado 4, 5 | coberto |
| OL-04 | Juros simples e compostos | 9, 10, 44; simulado 6, 7 | coberto |
| OL-05 | Selic e Copom | bás 13, int 13, av 2 e 13 | coberto; fora do simulado |
| OL-06 | Inflação e ganho real | 12, 25, 45 | coberto; fora do simulado |
| OL-07 | PIB e crescimento | int 14 | parcial |
| OL-08 | Receitas e despesas | 4, 6; simulado 1, 2, 3, 8, 16 | coberto |
| OL-09 | Orçamento e reserva | 6, 43, bás 34, av 34 | coberto |
| OL-10 | À vista, parcelado, amortização | 11; simulado 4, 9 | coberto |
| OL-11 | Aposentadoria | bás 29 e 33, int 20 e 33, av 33 | parcial: falta INSS |
| OL-12 | Renda fixa | 17, 18; simulado 15, 18 | coberto |
| OL-13 | Pré, pós e híbrido | 17, 18, int 32 | coberto |
| OL-14 | CDI, IPCA, IGP-M, Selic, TR | bás 18, 30, 41 | parcial: IGP-M só no bás 18.3; TR sem explicação |
| OL-15 | Riscos | 16, 46, bás 48 | coberto |
| OL-16 | FGC e FGCoop | 22, 36, 37, 42; simulado 14 | coberto, com jogos demais |
| OL-17 | Poupança | 19, 31, 41 | coberto; fora do simulado |
| OL-18 | Tesouro Direto | 20, 32, 33, 34 | coberto, com erro no Reserva |
| OL-19 | CDB, LCI, LCA, RDB | 18, 21, 35, 36 | coberto, com prazo errado de LCI e LCA |
| OL-20 | Debêntures | int 21, bás 16 e 48 | coberto no intermediário; palavra sem explicação no básico |
| OL-21 | Ações | bás e int 21, 23, av 40; simulado 20 | coberto |
| OL-22 | História das bolsas até a B3 | nenhum | falta |
| OL-23 | Ibovespa, FII, Fiagro, ETF, BDR | 24, 38, 39, 40 | coberto; fora do simulado |
| OL-24 | Diversificar e longo prazo | int 39.3, av 15; simulado 13, 19 | parcial: a palavra nunca aparece |

## Cobertura da BNCC do Ensino Médio

| Habilidade | Jogos | Situação |
|---|---|---|
| EM13MAT101, gráficos e variação | 9, 10, 44 | coberto |
| EM13MAT104, taxas e índices | 12, 45, int 14 | coberto |
| EM13MAT203, orçamento e simuladores | 4, 6, 43 | coberto |
| EM13MAT303, simples × compostos | 44 | coberto |
| EM13MAT304 e 508, crescimento exponencial e PG | 10, av 26 | parcial: sem o nome nem a regra geral |
| EM13MAT305, logaritmo (em quanto tempo) | nenhum | falta aqui; pode ficar em Matemática |
| EM13MAT404, funções por partes (tabela do imposto) | 41 (regra dos 8,5%) | parcial: falta a tabela do imposto |
| EM13MAT503, máximo e mínimo | nenhum | falta aqui; pode ficar em Matemática |

## Vida real do adulto
Bem tratados: aluguel, reserva, golpe por mensagem e ligação, compra por impulso. Pouco: consignado, previdência, imposto. Ausentes: renegociar dívida, nome sujo, regra atual do cartão, consórcio, aposta, pirâmide, devolução do Pix de golpe, Procon.

## Valores e regras que mudam
Conferidos com `regua/regras-atuais.md` (24/12/2026): FGC certo (R$ 250 mil e R$ 1 milhão em 4 anos); Tesouro Reserva, prazo de LCI e LCA e imposto de 15% errados. **Não conferidos** (não estão na lista): regra do rotativo e teto de juros, limite de juros entre pessoas, correção do FGTS, regra dos 8,5% da poupança. A Selic aparece com valores diferentes por jogo (15% no básico 13; 11,25% no intermediário e no avançado 13): pôr “no exemplo” ou a data.
