---
status: resolved
file: packages/members/src/application/profile-admission/family-profile-sources.service.ts
severity: medium
author: codex
provider_ref: c16aa05ef-d2-window
---

# Consumidor D2 precisa validar relógio e prazo depois da leitura

Frame checkedAt no futuro era aceito; também faltava guard após o reader e a
projeção final, permitindo retorno depois da janela. Gateway/serviço agora
capturam clock antes da RPC, validam frame/eco/futuro/recuo e prazo original;
serviço confere depois do await e DTO. Falha de dependência nunca vira negativa
factual nem lista vazia. Token da rota é obrigatório mesmo fora de produção e
respostas privadas não são cacheadas. SQL6/24 e transporte4/37, revisão final
independente sem residual. Não é aceite de D1–D4 nem da P1-02 completa.
