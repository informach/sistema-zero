---
status: resolved
file: packages/auth/src/infrastructure/persistence/drizzle/staff-session-state.ts
severity: medium
author: codex
provider_ref: independent-regular-staff-access-authority-review
---

# Fonte privada precisava provar positivamente o contexto regular

A família de refresh guarda Kids/desktop/suporte, mas a sessão legada de perfil
está em refresh_tokens.active_profile_id. Apenas checar contextos nulos da família
classificava como regular uma família emitida para perfil. Não foi demonstrado
bypass público: esse JWT não recebe sid nem o propaga na borda.

O primeiro ajuste por ausência de refresh de perfil também aceitava o intervalo
entre consumir esse refresh e criar o sucessor. O helper final exige EXISTS de
refresh regular atual da mesma família/usuário, e NOT EXISTS de perfil atual.
Rotacionados, revogados ou vencidos não fornecem essa prova.

Teste com AuthTokenService/Jose/DrizzleRefreshRepository reais: JWT de perfil sem
SID, família lida pelo hash do refresh; nega perfil, nega intervalo de rotação,
aceita após persistir sucessor regular. RED0/1 antes de cada correção; GREEN1/6.
Revisão independente confirmou os três estados e o restante do delta sem novos
achados. Fixtures SQL antigas que criavam só família agora persistem também o
refresh regular atual; quatro casos de replay com nova sessão exigiram essa
correção de fixture, sem afrouxar o produto ou inventar sessão de navegador.

Regressão Auth SQL282/1489 e sete arquivos HTTP/token/Gateway190/742, zero falhas.
Novos seis casos SQL6/38 incluem papel atual com JWT antigo, revogação, contextos,
lease e HTTP privado. Sem DDL; consumidor Members ainda não ativado. Não resolve
sozinho reviews039/issue_002 nem fecha P1-02/P1-03. Publicação/deploy ainda pendentes.
