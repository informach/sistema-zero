---
status: resolved
file: packages/member-shell/src/routes/guardian-signup.ts
severity: medium
author: codex
provider_ref: independent-guardian-management-review
---

# Sessão recém-emitida precisava de compensação na interrupção do cadastro

A resposta do Auth podia chegar depois do aborto do pedido ou a escrita de
cookies podia falhar. A sessão emitida não poderia ficar sem tentativa explícita
de retirada nesses caminhos.

O BFF captura o envelope de emissão antes de conferir aborto e valida o usuário
e a sessão parental publicada antes de trocar cookies. Um finally retira a nova
sessão não entregue, sem herdar o sinal abortado; ACK confirmado impede retirada
duplicada. Falha nessa compensação é registrada sem segredo e não é declarada
como sucesso. A conta já criada é preservada e a interface orienta login.

RED: dois cenários falharam. GREEN: arquivo7/37; após acrescentar o caso de senha
configurada, regressão conjunta32/225 em cinco arquivos, zero falhas. Revisão
independente confirmou o delta. Evidências gestao-responsaveis-regressao-bff.log
e registros dirigidos da revisão em D:/sistema-zero-review-fase1-20261129-evidencias.

Isso qualifica a compensação do BFF; não substitui a autoridade SQL nem o aceite
integrado da P1-02. Navegador real permanece pendente no GitHub.
