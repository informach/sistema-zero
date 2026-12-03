---
status: resolved
file: packages/member-shell/src/routes/parent-age-declaration.ts
line: 45
severity: medium
author: codex
provider_ref: parent-age-regularization-edge
---

# Rota ausente não pode ser apresentada como guarda recusada

O novo transporte convertia qualquer404 em403/FORBIDDEN, inclusive NOT_FOUND
de produtor/rota ausente. Isso orientava a família a resolver o cadastro quando
o serviço estava indisponível. Somente PROFILE_NOT_FOUND conhecido permite a
recusa;404 desconhecido agora retorna503. Cobertura real das duas factories
GET/POST, preservando privacidade e mensagens mínimas:6 testes/48 asserções.

Revisão independente somente leitura não apontou outros achados concretos no
backend ou na integração preparada. Não equivale a CI ou aceite implantado.
