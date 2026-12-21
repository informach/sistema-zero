# Computação • Inventor

Os dois níveis cobrem 13 das 21 habilidades da faixa. As oito restantes estão previstas para o Avançado.

## Básico • Rali Lunar

**Rali Lunar** reúne quatro atividades para 11 e 12 anos. O aluno pode começar em qualquer atividade do mapa. Cada uma tem três rodadas em sequência, seguidas de um desafio para explicar a estratégia. O laboratório permite repetir a corrida com outros valores e comparar a previsão com o resultado.

### Cobertura da BNCC Computação

| Atividade | Habilidades | Evidência |
| --- | --- | --- |
| Um placar confiável | EF06CO01, EF06CO05, EF06CO02 | Classifica as entradas e o tipo de saída, programa um laço com bônus condicional e localiza o primeiro total divergente em duas partidas. |
| A foto em pacotes | EF06CO07 | Usa dois caminhos, reordena as partes de uma imagem e solicita a retransmissão da parte ausente. |
| Revisão entre colegas | EF06CO09 | Testa a mesma pista em duas telas, relata o defeito com respeito e combina a próxima verificação. |
| Duas opiniões | EF07CO08 | Reconhece a razão de outra pessoa, defende uma escolha e testa a visibilidade da chegada e da pontuação. |

A rede e os colegas são simulados. Para observar a comunicação em uma dupla real, use as perguntas da área do adulto. As observações podem ser baixadas em texto antes de fechar o painel.

### Publicação e conferência

1. Importar [basico.json](basico.json) no Admin com a chave `computacao-inventor-basico`. Revisar as quatro atividades, a variante **Explorar o Rali Lunar** e o [mapa de evidências](mapa-basico.json).
2. Publicar as atividades e a biblioteca. Vincular a biblioteca completa à trilha de Computação do Inventor e publicar a trilha. As aulas de Missão Aurora permanecem independentes.
3. Com um aluno autorizado, conferir a retomada após a primeira estrela, o reenvio de uma gravação interrompida, as 12 estrelas na conta e o retorno à trilha. Rejogar mantém a pontuação.
4. Conferir o diário em texto, a imagem da chegada em PNG e a ficha de observações. Os rascunhos, a escolha visual, os testes livres, as anotações e as preferências ficam no navegador por aluno, biblioteca e revisões. O texto livre fica fora das tentativas e da narração.

## Intermediário • Missão Órbita

Seis atividades para 11 e 12 anos, cada uma com três rodadas em sequência e um desafio de explicação. O aluno entra por qualquer atividade do mapa. Depois de executar um programa, pode rever entrada, estado e saída em **Passo a passo**. Os laboratórios são opcionais e não geram estrelas.

| Atividade | Habilidades | Evidência |
| --- | --- | --- |
| Uma moeda só | EF07CO02, EF06CO03 | Localiza a primeira divergência, escolhe uma hipótese, monta o programa e verifica A → B → A. Ocultar a moeda e guardar o código são soluções válidas. |
| Fichas de missão | EF07CO01 | Edita um registro e programa a busca no vetor. Distingue o código ausente Z9 da carga zero de C3. |
| Conexões da turma | EF07CO04 | Cria uma aresta, conta os vizinhos, percorre o caminho mínimo e verifica se a retirada de uma aresta separa a rede. |
| Pasta de produção | EF06CO08 | Compara edições, guarda uma cópia compactada e recupera a rota pela data, autoria e conteúdo. |
| Conta protegida | EF07CO07 | Reconhece sinais de risco, encerra um acesso desconhecido e experimenta a verificação em duas etapas. |
| A conversa saiu do rumo | EF07CO09 | Identifica a exposição repetida e justifica como combinar apoio reservado e denúncia. Complete a atividade com debate mediado sobre o caso fictício. |

### Publicação e conferência

1. Importar [intermediario.json](intermediario.json) com a chave `computacao-inventor-intermediario`. Conferir os títulos, a variante **Explorar a Missão Órbita** e o [mapa de evidências](mapa-intermediario.json). Publicar as seis atividades, a biblioteca e seu vínculo na trilha de Computação do Inventor.
2. Conferir a retomada das estrelas pela conta, a repetição de uma gravação interrompida e a conclusão em 18/18. A estratégia da moeda, os rascunhos, os laboratórios e o diário ficam separados por aluno, biblioteca e revisões no navegador. O texto livre não vai para a conta nem para a narração.
3. Conferir os laboratórios de moedas e fichas, o diário e as sete observações do painel do adulto. Abrir `missao.zip` e conferir `mapa.svg`, `rota.txt` e `metadados.json`. A compactação ocorre no dispositivo. Nuvem, sessões e mensagens são simuladas. Não solicitar dados pessoais ou relatos reais.

## Manutenção

Os roteiros do [Básico](../../../../../packages/community-kids/public/computacao-inventor/basico/roteiro.json) e do [Intermediário](../../../../../packages/community-kids/public/computacao-inventor/intermediario/roteiro.json) alimentam cada jogo e seu gerador. Ao alterar a interação, conferir a resposta em `jogos.js`, o gerador e as evidências no [painel da BNCC](../../../../../packages/community-kids/public/computacao-explorador/bncc.html). As fontes e os ícones seguem as [licenças da biblioteca](../../../../../packages/community-kids/public/computacao-faisca/LICENCAS.txt).

Na raiz do repositório, executar

```sh
bun docs/aulas-interativas/inventor/computacao/bibliotecas/basico.ts
bun docs/aulas-interativas/inventor/computacao/bibliotecas/intermediario.ts
bunx biome format --write docs/aulas-interativas/inventor/computacao/bibliotecas/*.json
(cd packages/community-kids && bun test tests/computacao-*.test.ts)
```
