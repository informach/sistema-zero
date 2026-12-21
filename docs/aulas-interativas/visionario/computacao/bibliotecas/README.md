# Computação • Visionário • Básico

**Festival em Dados** é um percurso individual de 15 a 17 anos. O estudante abre uma das oito atividades pelo mapa. As três rodadas avançam em sequência e o desafio de explicação é opcional. Os oito simuladores permitem anotar uma previsão e testar outra condição sem alterar as estrelas.

## Evidências do Básico

A seleção de oito habilidades segue a matriz da faixa. O Ensino Médio tem 26 habilidades. As outras 18 estão previstas para o Intermediário e o Avançado. A atividade da fila trabalha tanto a modelagem quanto a interpretação dos dados.

| Atividade | BNCC | O que observar |
| --- | --- | --- |
| A previsão da fila | EM13CO11 · EM13CO13 | Construir um modelo de fila, alterar uma entrada e confrontar a previsão com os saldos observados. |
| Quanto tempo na fila? | EM13CO13 | Filtrar registros, calcular a média sem substituir ausências por zero e comparar representações. |
| Uma peça reaproveitável | EM13CO01 | Reutilizar um contador, compor filtros e testar listas vazias, cancelamentos e reentradas. |
| O novo compartilhamento | EM13CO08 | Revisar permissões após uma atualização e reagir a uma solicitação indevida de código. |
| Profissões em transformação | EM13CO09 | Avaliar ferramentas digitais usadas no som e na logística e distinguir medição de decisão profissional. |
| Segunda fonte | EM13CO14 | Rastrear uma notícia, comparar horários equivalentes e distinguir coincidência de causa. |
| O sistema em uma página | EM13CO21 | Produzir um infográfico que explicite o fluxo, as unidades e um limite do modelo de previsão. |
| Atenção e bem-estar | EM13CO24 | Ajustar notificações e reprodução automática e planejar pausas para avaliar hábitos digitais. |

Os dados são fictícios. As simulações de compartilhamento, denúncia e contato não enviam mensagens. O aluno toma todas as decisões. Em **Para o adulto**, é possível conferir as habilidades, registrar evidências e baixar o registro de observação.

## Cadastro e conferência

1. Importar [basico.json](basico.json) no Admin com a chave `computacao-visionario-basico`. Conferir as oito atividades, a variante **Explorar o Festival em Dados** e as 24 rodadas no [mapa de evidências](mapa-basico.json).
2. Publicar as atividades e a biblioteca e vinculá-la à trilha de Computação do Visionário. O deploy do Kids e o cadastro no catálogo são operações separadas.
3. Na fila, testar uma ordem que registre o saldo cedo demais. Em **Passo a passo**, comparar o valor anotado com o real. Corrigir a ordem, concluir uma rodada e conferir a estrela ao reabrir com a mesma conta.
4. No contador, comparar o lote de teste com uma reentrada. Em profissões, verificar os ganhos de 2, 3 e 4 dB com escuta. Em comunicação, criar o título e a frase, ampliar a prévia e baixar o PNG.
5. Interromper uma rodada e retomar no mesmo navegador. O serviço da plataforma registra as estrelas. Rascunhos, previsões, notas e personalizações do infográfico ficam no dispositivo, separados por aluno, biblioteca e revisão. O diário pode ser baixado como texto.

## Manutenção

O [roteiro](../../../../../packages/community-kids/public/computacao-visionario/basico/roteiro.json) contém os textos, as evidências e os critérios de resposta. O [gerador](basico.ts) valida a publicação de cada atividade antes de escrever os dois arquivos.

```sh
bun docs/aulas-interativas/visionario/computacao/bibliotecas/basico.ts
bunx biome format --write docs/aulas-interativas/visionario/computacao/bibliotecas/*.json
bun test ./packages/community-kids/tests/computacao-festival-dados-visionario.test.ts
```
