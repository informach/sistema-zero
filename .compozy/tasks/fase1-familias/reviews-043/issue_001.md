---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/family-profile-sources.reader.ts
severity: medium
author: codex
provider_ref: c16aa05ef-future-source
---

# Fonte futura precisa aparecer para preparação

startsAt<=now ocultava a compra futura embora a reserva aceite preparar o
perfil antes do início. Retirada a exclusão; ainda exige concessão ativa da
versão atual, família e fim não vencido. SQL confirma fonte na seleção e o
avaliador de licença recusa o uso agora, aceitando somente no início futuro.
RED esperado fonte/recebido[]; GREEN6/24. Não antecipa vigência comercial.
