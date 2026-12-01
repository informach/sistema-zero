---
status: pending
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: high
author: codex
provider_ref: 0b69c2687-ui-review
---

# Preservar comando incerto de criação e troca

A tela troca o nonce ao editar ou repetir a troca de fonte e perde a operação no reload. Após commit com ACK perdido isso permite criar outro perfil ou repetir uma troca com versão antiga e nonce novo. Root deve capturar comando/identidade imutáveis, conservar pendência e reconciliar antes de abrir outra operação; provar commit seguido de perda de resposta e reload.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

