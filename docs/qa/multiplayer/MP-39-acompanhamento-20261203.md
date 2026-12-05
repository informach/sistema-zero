# MP-39: acompanhamento da entrega em andamento

Estado: implementação externa incompleta, recebida somente para acompanhamento. Não houve integração, aceite ou alteração dos arquivos da outra sessão pela frente principal.

Inventário somente leitura: worktree `C:\Users\tocha\projects\sistema-zero-mp39-turtle`, branch `feat/multiplayer-turtle-mp39`, HEAD `ba53aa459`, árvore limpa. Oito commits locais depois de `22274bf8d`, de `eb27df2aa` a `ba53aa459`. Logs preservados em `.cache/mp39-logs/` nessa worktree.

## Retomada combinada

A bateria local da frente principal terminou. Memória livre conferida depois do aviso: aproximadamente 4,5 GiB. A outra sessão pode retomar correções e testes com um processo por vez; não haverá outra bateria local pesada da frente principal enquanto ela executa a qualificação. Não foi fechado ou alterado nenhum programa da dona.

Ordem: corrigir os sete achados com provas negativas, concluir os 23 arquivos restantes, repetir Chromium e ciclos separadamente, conferir tipos do escopo e produzir o relatório/Estado. Os 517 casos já informados são evidência parcial da sessão externa, sem equivaler à rodada integral ou à revisão de integração.

## Achados que impedem a entrega

1. Reenvio integral do desenho por tick e fila de lotes sem limite.
2. Falta de ressincronização após recusa de lote.
3. Tecla presa com modificadores ou após `bye()`.
4. Camada da partida interferindo nos quadros e no medidor do programa da criança.
5. Captura incluindo pista privada e tartarugas de outras pessoas.
6. Placar antigo após troca de sala.
7. Validação de listas com buracos e comentário de restart mais amplo que a implementação.

Conservar os limites globais e o desenho reconstruível, sem SDK provisório. O limite de 32 pontos informado pela sessão é uma decisão local documentada, não um novo orçamento global aprovado por este acompanhamento. A revisão de integração deve conferir sua coerência com o kernel, a experiência pedagógica e os demais motores.

## Achados do kernel para a frente principal

Relatos ainda não reproduzidos ou confirmados por esta frente:

- Duas criações no mesmo tick disputam geração e a segunda pode receber `STALE_GENERATION`, inclusive depois de uma primeira operação recusada por turno. Produzir caso mínimo com quadro, ordem, recibos e estado anterior/posterior antes de alterar a semântica.
- Uma regra de tick que repete `result` depois do fim pode encerrar a sala com `RUNTIME_BUDGET_EXCEEDED`. Exercitar o tick seguinte ao término no kernel e nas fixtures de Mundo 3D, sem esconder o problema interrompendo o teste no primeiro resultado.

Esses pontos ficam com a frente principal; a outra sessão mantém o kernel e os contratos comuns intocados. Não se altera o aceite histórico da MP-08 a partir de um relato ainda sem reprodução independente, nem se encerra a revisão dos consumidores afetados.

## Integração posterior

Conferir registro do spec no CI, geração e release do runtime Python que contém o canal oficial. Receber SHA final, commits ordenados, logs da retomada e as correções antes de incorporar. O novo código deve passar pela composição atual Família/Kids, sem restaurar contratos de conta pagadora como autora. A MP-39 continua aberta e não foi iniciada uma MP seguinte em seu lugar.
