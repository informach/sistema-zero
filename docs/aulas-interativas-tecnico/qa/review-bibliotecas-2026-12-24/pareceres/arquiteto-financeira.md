# Educação financeira do Arquiteto (13–14 anos): parecer

## Quanto foi visto
- **Li** as 432 rodadas (48 jogos × 3 rodadas × 3 níveis) e as 20 questões do desafio.
- **Vi em foto** todas as rodadas e o desafio, em folhas de contato.
- **Joguei 25 rodadas**, dos quatro tipos de jogo (controles, fichas por linha, ligar bilhetes, marcar frases):
  básico 3.2, 5.2, 8.3, 9.2, 13.1, 15.2, 26.2, 33.2, 37.2; intermediário 7.2, 8.3, 13.1, 13.2, 47.2;
  avançado 2.1, 3.2 (o exemplo), 8.3, 9.2, 10.2, 11.2, 24.2, 31.2, 37.2, 43.2, 46.2.
  Errei de propósito em 13 delas. No desafio, abri o plano e a questão 1.
- **Contas:** 220 refeitas em python (146 do básico e do intermediário, 74 do avançado e do desafio). Nenhum gabarito de
  conta errado. Só uma previsão está com a resposta trocada (int. 12.2).

## Achados
42 no total: 2 graves, 7 altos, 25 médios e 8 baixos. Ver `arquiteto-financeira.jsonl`.

## Básico
**O que funciona**
- Conta histórias da idade: rádio da escola, feira, podcast, festival, câmera para o curta.
- Pede para descobrir, não para copiar: 8.2 (que aumento recupera o preço), 9.2 (que taxa dá R$ 72), 45.2 (que peso deixa a alta em 8%), 46.2 (a carência mais longa que ainda serve).
- Os erros dizem o que falta: “Na oferta A, a quantidade ainda é insuficiente.”
- Na rodada 3 o caso continua na tela e só uma condição muda (“E se…”). É o melhor formato da biblioteca.

**O que se repete**
- Em 3.2, 15.2, 33.2 e 37.2 a segunda pergunta usa números que saíram da tela, e ali não há “Consultar dados”.
- Em 16.2, 17.2, 22.2, 41.2 e 48.2 a segunda pergunta muda de assunto.
- CDI (17.1) e a regra da poupança (19.3) são cobrados antes de ser ensinados.
- Em 38 jogos a mensagem do acerto na rodada 2 é a própria dica.

## Intermediário
**O que funciona**
- A rodada 3 explica o acerto com frase própria, sem repetir a dica (8.3: “Os percentuais eram iguais, mas a segunda base era maior.”).
- Bons casos: 1 (venda, troca e reserva), 14.3 (PIB sobe e a parte dos mais pobres cai), 22.3 e 42 (FGC por grupo), 27 (golpe), 38.3 (seis galpões, um inquilino só), 48.3 (queda de 20% pede alta de 25%).

**O que se repete**
- 16 dos 24 jogos de controles só pedem para copiar os números do enunciado (9.2, 10.2, 18.2, 48.2).
- Em 20 deles o erro diz só “Aumente” ou “Reduza o valor de…”.
- Nos 24 jogos de fichas, a previsão é a primeira linha do próprio jogo.
- 12.1 e 25.1 são iguais; 23 e 40, quase.

## Avançado
**O que funciona**
- 9 e 10 (voltar do saldo ao capital), 11 (separar a conta de amanhã antes de comprar), 14.2 (a receita sobe com menos peças), 43 (orçamento com várias saídas certas), 44 (as duas curvas juntas), 45 (média com pesos) e 47 (perda e frete).

**O que se repete**
- Os 20 jogos de fichas ficam mais fáceis que os do intermediário: 13 têm alternativas absurdas e 7 se resolvem casando palavras iguais.
- 14 jogos abrem com a mesma frase genérica, sem caso.
- Jogos repetidos: 18.2 = 30.2; 12 e 25; 22 e 37.
- O 46 ensina imposto de 15% para prazo curto.

## A escada sobe?
**Em parte.** Nas contas do avançado há um degrau de verdade (caminho inverso, taxa real exata, perdas e frete). Nos jogos de
conceito, a dificuldade desce: as opções erradas ficam mais fáceis de descartar. Os três níveis percorrem os mesmos 48 temas na
mesma ordem, e o que falta na prova não entra em nenhum. O intermediário é o elo fraco: menos descoberta que o básico.

## A troca de pergunta
| Situação | Rodadas |
|---|---|
| Falta dado e não há como consultar | bás. 3.2, 15.2, 33.2, 37.2; av. 37.2 |
| Falta dado, mas “Consultar dados” mostra | bás. 5.2, 9.2; int. 10.2, 47.2; av. 9.2, 10.2, 11.2 |
| Muda de assunto ou traz caso novo | bás. 16.2, 17.2, 22.2, 41.2, 48.2; int. 7.2, 12.2, 21.2, 27.2, 46.2; av. 12.2, 20.2, 33.2, 41.2 |
| A resposta já está no cartão | av. 26.2, 46.2, 48.2 |
| Explicação de outro assunto | av. 31.2 |
| Pergunta clara, com pequeno ajuste | bás. 30.2 (“dessa referência”: escrever “do CDI”) |

## Cobertura
| Conteúdo | Jogos (número igual nos três níveis, salvo aviso) | Situação |
|---|---|---|
| OL-01 história da moeda | int. 1, bás. 2 (Pix) | falta |
| OL-02 sistema financeiro | 2, 21, 22, 29 | parcial: falta banco que capta e empresta, financeira, consórcio |
| OL-03 porcentagem e dinheiro | 5, 7, 8, 47, 48 | coberto |
| OL-04 juros simples e compostos | 9, 10, 11, 26, 44 | coberto |
| OL-05 Selic e Copom | 2, 13 | coberto |
| OL-06 inflação e poder de compra | 12, 25, 45 | coberto |
| OL-07 PIB | 14 | parcial: falta crescimento com responsabilidade |
| OL-08 e OL-09 orçamento | 3, 4, 6, 43 | parcial: falta reserva de emergência |
| OL-10 à vista, parcelado, amortização | 11, av. 33 | coberto |
| OL-11 aposentadoria | 20, 33 (RendA+) | falta como assunto |
| OL-12 e OL-13 renda fixa, pré, pós, híbrido | 17, 18, 32, 46 | coberto (híbrido sem conta) |
| OL-14 índices | 13, 18, 30 | parcial: IGP-M só numa dica; TR sem explicação |
| OL-15 riscos e gráficos | 16, 24, 48 | parcial: riscos sim, gráfico quase não |
| OL-16 FGC e FGCoop | 22, 36, 37, 42 | coberto |
| OL-17 poupança | 19, 31, 41 | parcial: falta isenção de imposto |
| OL-18 Tesouro | 20, 32, 33, 34 | coberto; regra do Tesouro Reserva muda entre jogos |
| OL-19 CDB, LCI, LCA, RDB | 21, 35, 36 | parcial: falta a isenção de LCI e LCA |
| OL-20 e OL-21 debêntures, ações, dividendos | 21, 23, 40, bás. 48 | coberto |
| OL-22 história das bolsas | nenhum (B3 só no bás. 24) | falta |
| OL-23 índice, FII, Fiagro, ETF, BDR | 24, 38, 39 | coberto |
| OL-24 diversificar e prazo longo | int. 38.3, desafio Q19 | falta como assunto |
| EF08MA04 porcentagem | 7, 8, 48 | coberto |
| EF09MA05 percentuais seguidos e taxas | 8, 9, 10, 41, 44, 48 | coberto, ponto forte |
| EF08MA13 e EF09MA08 proporção | 5, 47 | coberto |
| EF08MA25 média | 45 (com pesos) | parcial |
| EF09MA06 funções | 9, 10, 44 (curvas) | parcial |
| EF09MA21 gráfico que engana | nenhum | falta |

## Desafio
- As 20 respostas estão certas e há 5 alternativas, como na prova.
- Oito enunciados começam com “Na organização de um torneio.”, solto.
- Não há dificuldade crescente: Q4 e Q10 são de 6º ano e da Q11 em diante não há conta.
- Fica de fora: Selic, PIB, CDB, LCI, LCA, taxa real, reserva, moeda, bolsa, tabela e gráfico.
- A tela diz 1h40 e sugere 4 trechos de 38 min (2h32).

## Regras da vida real para conferir (dependem de lei ou de valor que muda)
- Imposto da renda fixa no av. 46: a tabela que conheço é 22,5%, 20%, 17,5% e 15%, conforme o prazo.
- Tesouro Reserva: horário de resgate e crédito.
- Certos pelo que conheço, mas a revisar todo ano: FGC de R$ 250 mil por grupo e R$ 1 milhão em 4 anos; poupança com 70% da
  meta até 8,5% ao ano; Educa+ com 60 e RendA+ com 240 pagamentos.

## O que não deu para conferir
- As regras acima, porque a revisão foi sem internet.
- A tela de correção do desafio: li as explicações, mas não entreguei a prova.
