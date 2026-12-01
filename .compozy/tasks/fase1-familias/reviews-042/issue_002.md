---
status: resolved
file: packages/payments/src/infrastructure/persistence/drizzle/credit-application.repository.ts
severity: medium
author: codex
provider_ref: p105-credit-balance-snapshot
---

# Saldo precisa de um snapshot para razão e reservas

Dois SELECTs em READ COMMITTED podiam observar razão antes de aplicar uma
reserva e reservas depois da aplicação. O saldo exibido era5000, embora antes
e depois fosse0. A reserva protegida por trava não foi demonstrada como
sobregasto: o defeito confirmado é leitura incoerente do saldo.

Agora uma única consulta agrega razão e reservas no mesmo snapshot, com
centavos inteiros seguros. Prova SQL usa trava real da tabela de reservas,
confirma pg_blocking_pids e aplica débito/transição em uma transação concorrente.
Sem interceptação de SQL. RED esperava0/recebeu5000; GREEN5/19. Revisão
independente final sem residual. Não altera integração Efí nem cria cobrança.
