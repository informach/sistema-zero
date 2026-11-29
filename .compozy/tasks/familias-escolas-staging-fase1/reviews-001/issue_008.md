---
status: resolved
file: packages/institutions/src/infrastructure/persistence/drizzle/enrollment.repository.ts
line: 478
severity: medium
author: claude-code
provider_ref:
---

# Issue 008: Troca de criança conserva autorização nominal de outra

## Review Comment

chooseChild altera perfil/nome mas preserva texto e instante de autorização da criança anterior. Apresentar/registrar decisão atual referente ao perfil escolhido com versão/ator/data e preservar anterior na trilha. TestarAna→Bia, versão antiga, replay/disputa e falha externa. Escopo inclui Core, Institutions, BFF e Kids da escolha.

## Triage

- Decision: `VALID`
- Notes: causa verificada no código e nos contratos; escrever reprodução antes de alterar a implementação. Correções limitadas à raiz do achado e suas integrações/testes. Sem commit/push automático.

### Reprodução preparada (ainda não executada)

- Arquivo: `packages/institutions/tests/application/institution-enrollment.service.test.ts`, describe `review-008: autorização da criança escolhida`.
- Inscrição de Ana Lima cai em aguardando_crianca por teto; um dia depois a família escolhe Bia Lima, já cadastrada. O serviço atual confirma Bia, mas o texto e o instante continuam os da decisão nominal de Ana.
- O teste usa os contratos e serviços atuais e exige consistência entre criança, texto e decisão devolvidos. A etapa de correção acrescentará o fluxo explícito de prévia/aceite e sua trilha, sem transformar substituição de nomes em consentimento retroativo.
- Comando serial, a partir de `packages/institutions`: `bun test tests/application/institution-enrollment.service.test.ts -t "review-008"`.
- Não executado pelo agente: aguarda RED serial da liderança. Nenhum código produtivo alterado nesta etapa.

### Causa e correção prevista

`chooseChild` altera beneficiário/nome e vínculo, mas conserva os campos de autorização anteriores. Gerar prévia no servidor para o perfil escolhido e contexto atual; exigir aceite versionado do responsável antes da ativação, registrar ator/data/texto/versão e preservar a decisão anterior na trilha. Cobrir versão antiga, replay/disputa e falha externa. Escopo: Core institutions; Institutions serviço/domínio/repositório/schema/rota de matrícula e migration gerada; BFF/member-shell e tela Kids somente na escolha de criança.

## Implementação e evidências (29/11/2026)

- RED original confirmado pela liderança sobre a base exata `becc5f75f6099e5795555d1204afce04ca7bf6c6`; o worktree avançou depois para staging `a6ac0178` preservando as alterações.
- Auth: ledger/tombstones por fonte e versão; preparação sem claim; agregado por sujeito/instituição/papel; mutações antigas removidas. Institutions: intenção antes da RPC, confirmação canônica sob lock, ativação com recibo, retirada transacional e ciclo com backoff/reinício. Falha externa permanece pendente e não vira sucesso por estado local.
- Nova escolha exige prévia nominal atual, contexto e aceite do responsável; decisão anterior é append-only. Corte legado confere frases nominais: texto de Ana não é atribuído retroativamente a Bia. Perfil arquivado após confirmação conclui tombstone e retorna à escolha, preservando plano e histórico.
- Migrações geradas pelo Drizzle, sem editar `when`: Auth `0029_faulty_mysterio` + custom `0030_institution_source_authority_cutover`; Institutions `0012_bent_lake` + custom `0013_identity_intents_rls_backfill`. Troca coordenada Auth/Institutions/Gateway; nenhum consumidor institucional produtivo exige compatibilidade antiga.
- Novos REDs dos complementos comprovados antes da correção em `red-identity-complements.log`; casos SQL executam os arquivos reais de migração em transação revertida sobre Ana→Bia e uma matrícula válida.
- Evidências em `C:/Users/tocha/projects/sistema-zero/.tmp/review-19-lotes/testes/`: aplicação People 27/0; Enrollment 41/0; Auth unidade 13/0; Auth SQL 9/0; Gateway 31/0; transporte 18/0; BFF 31/0; matrícula HTTP 10/0; pessoas HTTP 8/0; UI 13/0. SQL focado final `review-001|review-008`: 4/0, 34 asserts; SQL isolamento antes dos dois complementos: 47/0, 436 asserts. Bateria completa final de isolamento: **49 pass / 0 fail / 452 asserts**, em `green-identity-institutions-sql-final49.log`, com timeout padrão, incluindo os arquivos reais 0012/0013 executados dentro da transação revertida do caso de cutover.
- Sem commit/push, typecheck/build local ou acesso à produção. Verificações locais seriadas nos bancos isolados autorizados.
