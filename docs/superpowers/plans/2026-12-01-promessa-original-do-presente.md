# Promessa original do presente

**Objetivo:** conservar na entrega o prazo anunciado já capturado no resgate, inclusive a ausência explícita desse prazo, sem adotar alterações posteriores do catálogo.

**Arquitetura:** Referrals envia `advertisedAccessDays` junto da política original e da âncora existentes. Members valida a combinação antes de resolver o catálogo e grava a promessa na autoridade independente original da transação existente. O campo ausente mantém o protocolo anterior; `null` significa ausência capturada, sem fallback ao catálogo.

**Escopo:** compatibilidade de presentes do item 6 de `2026-12-01-leitores-efetivos-dos-acessos.md`. Não qualifica retrospectivamente benefícios antigos, não altera a duração real, não abre o consumidor financeiro e não acessa ambientes remotos.

1. [x] Reproduzir a perda da promessa em retomada e a adoção indevida de anúncio posterior quando o original não tinha anúncio. Conferir também a serialização do cliente.
2. [x] Acrescentar o campo opcional no contrato privado Referrals/Members e no DTO HTTP. Exigir política e âncora originais quando o campo existir; anúncio numérico precisa ser inteiro positivo e menor que o prazo real em dias. `null` vale também para presentes em meses e vitalícios.
3. [x] Provar com HTTP/HMAC e SQL reais que recibo, original independente e janelas preservam a promessa; repetição não a altera. Combinações inválidas não geram matrículas nem marcador.
4. [x] Revisar os diffs, executar regressões pertinentes e tipos completos de Members/Referrals/testes Multiplayer, registrar evidências e comitar localmente. A recuperação histórica completa continua pendente.

Revisão: `docs/qa/multiplayer/MP-13-promessa-original-do-presente.md`. Nenhuma etapa inteira de MP-13 foi encerrada por esta correção de compatibilidade.
