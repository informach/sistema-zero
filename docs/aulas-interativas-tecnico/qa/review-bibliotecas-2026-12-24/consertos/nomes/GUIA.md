# Nomes dos jogos de Matemática

Hoje estes jogos se chamam "Básico · Desafio 81". Quem joga lê isso na lista e não sente vontade de entrar.
Cada um precisa de um nome tirado da SUA história ou do SEU problema, como os da Faísca e do Explorador:
"A régua quebrada", "Quem mora em cada casa?", "O trem que entra no túnel", "Contado duas vezes",
"A receita que não cabe na panela", "As meias no escuro", "Dois descontos e uma armadilha".

## Regras
1. De 2 a 6 palavras, até 38 caracteres. Só a primeira letra maiúscula (e nomes próprios). Sem ponto final e sem
   exclamação; pergunta pode, com "?".
2. Tem de ser verdade: fala do que está no enunciado (`q`). Se o problema é de figurinhas em pacotes, o nome é de
   figurinhas e pacotes. Nada de prometer mistério, monstro ou aventura que não existe ali.
3. Não entrega a resposta (`r`) nem a dica do caminho.
4. Desperta curiosidade: o objeto da história com o que tem de estranho nele ("O pacote que não fecha"), a dúvida
   ("Cabe mais uma volta?") ou a situação ("Sete amigos, um banco").
5. Problema sem história (conta pura, figura, letra): o nome conta o que acontece ali ("O zero na frente",
   "Metade da metade", "O ponto do outro lado").
6. Nenhum nome repetido na faixa inteira, nem igual a um de `<faixa>-ja-existem.json`. Partidas parecidas do mesmo
   jogo ganham nomes que mostram a diferença entre elas (o objeto, o lugar, a virada da história), nunca "1", "2",
   "de novo" ou "outra vez" como muleta.
7. Varie o jeito. No máximo 1 em cada 4 começa com "O/A/Os/As", no máximo 1 em cada 5 é pergunta. Não repita
   muletas ("mistério", "segredo", "desafio", "enigma", "código", "missão": no máximo 3 vezes cada na faixa).
8. Nada de palavra interna: nível, básico, rodada, novo encontro, habilidade, exercício, questão, função (salvo quando
   for a palavra do assunto para a idade), "problema de".
9. Português do Brasil simples e com acento certo. Debinha, Dedé, Helena e Júlio sem artigo e só quando estão no
   enunciado. Nunca Vivi. Não use nome de marca.
10. Jeito por idade: Construtor (9 e 10 anos), concreto e brincalhão. Inventor (11 e 12), esperto. Arquiteto (13 e 14) e
    Visionário (15 a 17), nada infantil, seco e com graça. Realizador (adultos), direto, da vida real.

## Entrada
`<faixa>-1.jsonl`, `-2`, `-3`: uma linha por jogo. `k` é a chave, `n` o nível, `jogo` o nome do lugar no mapa (não o
repita como nome), `hoje` o nome antigo quando é "... novo encontro", `q` o enunciado, `r` a resposta explicada.

## Saída
Grave `<faixa>-nomes.json`: um objeto `{ "chave": "Nome" }` com TODAS as chaves da faixa, UTF-8.
Escreva os nomes você mesmo, lendo cada enunciado. Não gere por programa nem por molde.
Rode `python conferir.py <faixa>` nesta pasta até dar "OK". Depois releia a lista inteira com olhos de quem joga
e troque os fracos, os falsos e os que contam a resposta.
