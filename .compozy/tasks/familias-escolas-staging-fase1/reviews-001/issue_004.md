---
status: resolved
file: packages/hub/src/application/moderation/moderation.service.ts
line: 350
severity: high
author: claude-code
provider_ref:
---

# Issue 004: Moderação de instituição alcança post após troca de mural

## Review Comment

Autorização pelo canal ocorre antes da mutação; setThreadStatus recebe somenteID. MoverA→B entre autorização e escrita permiteAocultarB. Condicionar mutação ao contexto/canal esperado na mesma transação/trava. Cobrir comentários e outros comandos com a mesma dependência. Testes com barreiras e PostgreSQL real.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

## Solução e provas

- Vermelho confirmado pelo principal em PostgreSQL real na base `becc5f75f6099e5795555d1204afce04ca7bf6c6`; log `root/.tmp/review-19-lotes/testes/red-004-006.log`.
- `ContentMutationScope` é conferido com o post travado em `content-lock.ts`. Moderação institucional passa instituição/tipo/canal; recurso passa o espaço original. A escrita já não confia apenas na leitura anterior.
- Canal esperado também cerca criação/edição de comentário, edição do post, atualização da vitrine, reação e denúncia. Fakes e consumidores foram atualizados; comandos globais da equipe conservam sua autoridade própria.
- Regressões em `packages/hub/tests/db/moderation-wall-races.test.ts`: barreira entre leitura de autorização e mudança de mural; criação/edição e interações com contexto anterior recusadas.
- Implementação preparada; teste verde ainda a executar serialmente pelo principal. Nenhum teste/typecheck/build executado pelo revisor; status permanece `valid`.


## Verificação da sessão raiz

Correção validada em testes focados e PostgreSQL real; logs finais e regressões descritos no relatório da revisão. Compilação e validação global permanecem com o CI canônico.
