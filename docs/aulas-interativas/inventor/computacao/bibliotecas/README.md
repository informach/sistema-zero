# Computação • Inventor • Básico

**Rali Lunar** reúne quatro atividades para 11 e 12 anos. O aluno pode começar em qualquer atividade do mapa. Cada uma tem três rodadas em sequência, seguidas de um desafio para explicar a estratégia. O laboratório permite repetir a corrida com outros valores e comparar a previsão com o resultado.

## Cobertura da BNCC Computação

| Atividade | Habilidades | Evidência |
| --- | --- | --- |
| Um placar confiável | EF06CO01, EF06CO05, EF06CO02 | Classifica as entradas e o tipo de saída, programa um laço com bônus condicional e localiza o primeiro total divergente em duas partidas. |
| A foto em pacotes | EF06CO07 | Usa dois caminhos, reordena as partes de uma imagem e solicita a retransmissão da parte ausente. |
| Revisão entre colegas | EF06CO09 | Testa a mesma pista em duas telas, relata o defeito com respeito e combina a próxima verificação. |
| Duas opiniões | EF07CO08 | Reconhece a razão de outra pessoa, defende uma escolha e testa a visibilidade da chegada e da pontuação. |

O Básico cobre seis das 21 habilidades previstas para o Inventor. O plano reserva sete para o Intermediário e oito para o Avançado. A rede e os colegas são simulados. Para observar a comunicação em uma dupla real, use as perguntas da área do adulto. As observações podem ser baixadas em texto antes de fechar o painel.

## Publicação e conferência

1. Importar [basico.json](basico.json) no Admin com a chave `computacao-inventor-basico`. Revisar as quatro atividades, a variante **Explorar o Rali Lunar** e o [mapa de evidências](mapa-basico.json).
2. Publicar as atividades e a biblioteca. Vincular a biblioteca completa à trilha de Computação do Inventor e publicar a trilha. As aulas de Missão Aurora permanecem independentes.
3. Com um aluno autorizado, conferir a retomada após a primeira estrela, o reenvio de uma gravação interrompida, as 12 estrelas na conta e o retorno à trilha. Rejogar mantém a pontuação.
4. Conferir o diário em texto, a imagem da chegada em PNG e a ficha de observações. Os rascunhos, a escolha visual, os testes livres, as anotações e as preferências ficam no navegador por aluno, biblioteca e revisões. O texto livre fica fora das tentativas e da narração.

## Manutenção

O [roteiro](../../../../../packages/community-kids/public/computacao-inventor/basico/roteiro.json) alimenta o jogo e o gerador. Ao alterar a interação, conferir a resposta em `jogos.js`, o gerador e as evidências no [painel da BNCC](../../../../../packages/community-kids/public/computacao-explorador/bncc.html). As fontes e os ícones seguem as [licenças da biblioteca](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/inventor/computacao/bibliotecas/basico.ts
bunx biome format --write docs/aulas-interativas/inventor/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-*.test.ts)
```
