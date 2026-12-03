---
status: resolved
file: packages/members/src/application/learning/learner-section-progression.service.ts
line: 145
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: Normalizar UUIDs da seção e estrutura na conferência

## Review Comment

O novo checkAction usava sectionId e revision originais nas comparações com a
seção e a revisão da estrutura lidas do banco. O repositório normalizava id e
lessonId, mas conservava sectionId e structureRevision crus. Seção e revisão da
estrutura são UUIDs físicos; formas maiúsculas válidas eram recusadas tanto na
primeira conferência quanto na comparação do recibo aceito.

Reprodução: guardar preferência, conferir a seção com os UUIDs do pedido em
maiúsculas e repetir o mesmo pedido em forma canônica; a implementação anterior
falhava com LEARNING_CONFLICT por diferença textual na revisão. No replay,
row.sectionId canônico também podia diferir do sectionId original, embora ambos
identificassem a mesma seção.

Normalizar id, lessonId, sectionId e structureRevision por um único schema na
aplicação e no repositório, antes de qualquer comparação. Qualificar a revisão
UUID nos metadados da evidência histórica ao compará-la. Não alterar
sectionRevision ou block.contentRevision: esses fingerprints permanecem opacos.

## Triage

- Decision: `FIXED`
- Notes: PlatformActionRequestSchema aplica IdentityUuidSchema aos quatro UUIDs;
  aplicação e repositório usam o pedido canônico. PlatformActionEvidenceSchema
  qualifica structureRevision. platform-action-uppercase-red.log reproduziu
  0pass/1fail; platform-action-uppercase-green.log passou1/0/5, com conferência
  maiúscula, replay canônico, leitura direta do recibo e evidência única. Fontes,
  casos e logs lidos pelo revisor, sem executar testes. Nenhuma fonte alterada
  pelo revisor. Resolução restrita ao núcleo nativo preparado, sem DI ou aceite
  do cutover; reviews-021/issue_001 permanece pendente.
