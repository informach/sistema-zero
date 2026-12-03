---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/conversation-history-import-record.ts
line: 64
severity: medium
author: claude-code
provider_ref:
---

# Issue 001: ACK não confere o hash do efeito importado

## Review Comment

O ACK reconferia comando, coorte, identidade, revisão e backup, mas targetHash
é um efeito calculado, sem valor esperado no comando. Alterar somente esse
campo para outro SHA256 válido passava pelos guards e devolvia um baseline
inexistente. Comparar com o destino atual também seria incorreto: ele pode ter
mensagens novas legítimas ou ter sido eliminado depois da importação.

Calcular e conferir um digest versionado da projeção imutável do resultado,
incluindo referências, namespace/origem, hashes, contagens e autoria/datas.
Essa verificação detecta inconsistência sem guardar conteúdo privado extra.

## Triage

- Decision: `VALID`
- Notes: PostgreSQLRED0/1 recebeu sucesso depois de alterar somente targetHash.
  Novo resultHash usa canonicalJson e cobre toda a projeção imutável, calculado
  junto do recibo e reconferido antes do ACK. Não consulta destino para compará-lo
  com o estado antigo. Testes também comprovam ACK após append e remoção canônica,
  sem restaurar dados. Foco16/77 e SQL223/1060 verdes; unidade2/10 e regressão14/53.
  Confirmação independente final. Logs conversation-import-result-hash-red.log,
  conversation-import-complete-focused.log e conversation-import-sql-full.log em
  D:/sistema-zero-review-fase1-20261129-evidencias. É hash de integridade, não
  assinatura contra um administrador SQL capaz de reescrever todos os campos.
