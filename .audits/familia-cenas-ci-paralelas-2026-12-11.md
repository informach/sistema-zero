# F69 — cenas independentes no CI

CI48874944226 em0a74d5ab93 terminou CANCELLED: o job150301051955 atingiu45min.
A anotação oficial confirma o limite; não foi cancelamento solicitado por nós.
Os demais jobs passaram. O job agregado já tinha executado as cenas ampliadas,
telas administrativas/escolares e Pinta→Estúdio; foi interrompido na prova de
texturas do Molda. A ausência de falhas anteriores não qualifica a parte cortada.

As cenas (`bun run e2e:scenes`, sem filtro ou shard novo) passam a rodar num runner
próprio, em paralelo. Sua fixture gera os bundles/CSS diretamente e não depende
do build Next anterior. Cada job conserva orçamento45min e os limites dos testes
permanecem. O restante do job original conserva todos os comandos, exceto o que
foi movido. Chromium e apt assinados são preparados na nova bateria.

O deploy staging espera explicitamente as duas baterias. O verificador de futura
promoção a produção também inclui o novo job; não houve ação no ambiente de
produção. Artefatos das cenas têm nome próprio por SHA e são preservados inclusive
em falha/cancelamento. Necessária qualificação oficial no novo SHA integrado.
