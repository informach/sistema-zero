---
status: resolved
file: packages/members/src/infrastructure/persistence/drizzle/lesson-evidence.repository.ts
line: 85
severity: medium
author: claude-code
provider_ref:
---

# Issue 007: Timeline aprova resultado incompleto por NULL no bool_and

## Review Comment

Para results=[{passed:true},{checkId:b}], predicado gera true,NULL e bool_and ignoraNULL. Converter cada item inválido/sem booleano emfalse dentro da agregação. Testar ausente/null/string com mistura válida e preservar privacidade/projeção.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

## Solução e provas

- O principal confirmou vermelho em PostgreSQL real na base `becc5f75f6099e5795555d1204afce04ca7bf6c6`: `[true,true,false,true,true]` em vez de `[false,false,false,true,true]`; log `root/.tmp/review-19-lotes/testes/red-007.log`.
- Ajuste da descrição acordado com o principal: o texto legado `"true"` é deliberadamente aceito pelo lote18 e permanece aceito. Esta correção trata NULL/ausência, sem introduzir schema booleano estrito retroativo. Uma string inválida continua recusada.
- `coalesce(..., false)` agora se aplica a cada item antes de `bool_and`, além do fallback da lista vazia. O teste007 cobre ausente, nulo, string inválida, string legada, booleano e ausência de projeto/regra privados na resposta.
- Implementação preparada; verde pendente da execução serial pelo principal. Status permanece `valid`.


## Verificação da sessão raiz

Correção validada em testes focados e PostgreSQL real; logs finais e regressões descritos no relatório da revisão. Compilação e validação global permanecem com o CI canônico.
