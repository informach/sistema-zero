# A catraca por eventos

Construir um autômato e depurar transições com uma sequência de eventos.

EF09CO03 · EF09CO02

## Dois estados

computacao-arquiteto-a05-p01

A catraca pode estar fechada ou aberta. Um ingresso válido abre a passagem. Ao passar uma pessoa, a catraca fecha. Receber um evento inesperado não deve abrir uma passagem extra. Programe as mudanças e siga o histórico de estados.

**Na tela.** Exibir os dois estados e as setas. Pulsar a seta usada por cada evento.

**Faça você.** Abra com ingresso válido e feche após a passagem.

**Pistas.** Sem abrir, ninguém consegue passar. Confira se o mesmo ingresso permite duas passagens.

## Tempo esgotado

computacao-arquiteto-a05-p02

Às vezes a pessoa valida o ingresso e desiste. Sem uma transição para o fim do prazo, a passagem fica aberta. Reproduza o erro. Mude só a regra que falhou e experimente uma passagem depois do prazo.

**Na tela.** Executar ingresso, fim de prazo e passagem. Comparar o estado após o segundo evento nas duas versões.

**Faça você.** Corrija a falha sem bloquear o ingresso válido.

**Pistas.** A entrada válida ainda precisa abrir. Qual evento vem imediatamente antes da passagem indevida?

## Para observar

Escolham eventos em ordem diferente. Quem testa tenta encontrar uma sequência que deixe a catraca aberta por engano.
