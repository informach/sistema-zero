---
status: resolved
file: packages/community-kids/src/app/pais/familia/nova/family-profile-creation-client.tsx
severity: high
author: codex
provider_ref: 0b69c2687-ui-review
---

# Preservar comando incerto de criação e troca

A tela troca o nonce ao editar ou repetir a troca de fonte e perde a operação no reload. Após commit com ACK perdido isso permite criar outro perfil ou repetir uma troca com versão antiga e nonce novo. Root deve capturar comando/identidade imutáveis, conservar pendência e reconciliar antes de abrir outra operação; provar commit seguido de perda de resposta e reload.

Revisão independente somente leitura; root executa todos os ajustes. P1-02 aberta.

Implementação pela root: recibos próprios paginados/recuperáveis e Auth0049
oficial (ACK+encerramento negativo cercado). Corpo imutável em memória; refs
opacas por conta/nonce, Web Locks no check+registro, retomada server-only antes
de ACK. Cancelled reconhecido explicitamente. AuthSQL62/298, helpers11/39,
BFF/Gateway13/196. Quatro resíduos UI corrigidos e novo delta revisto limpo.
Prova browser ampliada passou em run46766129843/SHAec2d05dba, com duas abas
enfileiradas no lock real, criação/troca com resposta perdida e recarga, ACK
server-only perdido, reenvio do mesmo corpo, fechamento e cancelled. Resíduo
real do journal encontrado nessa prova foi corrigido com regressão específica.
SQL46766129668 passou os sete serviços; tipos identidade/aprendizagem/financeiro
passaram. Revisão funcional resolvida; gate global de tipos/implantação da
P1-02 continua separado e aberto, sem afirmar que o novo Auth está implantado.
Ver docs/implantacao/fase-1/recuperacao-pedidos-perfis.md.

