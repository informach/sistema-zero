# D3 — entrega do produtor financeiro legado V2

WIP congelado para revisão/publicação da coordenação. Nenhum commit, stage, remoto, deploy, DDL, variável nova ou adaptação de consumidor por este agente. A presença do produtor no código não prova rollout operacional.

## Contrato e resultado

Subpath Core: `@sistemazero/core/learning-identity/legacy-access-origin-v2`.

- Request: `LearnerLegacyAccessOriginV2RequestSchema`, purpose `learner_legacy_access_origin_v2` e ator original de Study.
- Response: `LearnerLegacyAccessOriginV2ScopeSchema` (`denied` ecoado ou `resolved`). Conserva `identity`, `authorizationVersion`, `family`, `checkedAt`, `validUntil`.
- Campo novo `financialOrigin`: `{kind:'family_legacy',accountId:C|null,familyId:F}` somente para família factual correlacionada; `{kind:'legacy_private',accountId:A}` somente quando o produtor prova registro privado V1 atual e ator=criador=A.
- Endpoint novo: `POST /auth/internal/learner-legacy-access-origin-v2`. S2S token obrigatório, sem Bearer/x-auth, corpo estrito, `private, no-store`. Nenhum preço, licença, aprovação de publicação ou namespace adulto de aprendizagem é concedido.

Familiar C nulo é um fato conhecido. Ausência de base qualificável é `denied`; indisponibilidade/tempo/erro SQL é503 `STUDY_AUTHORITY_UNAVAILABLE`, sem SQL/cause/params. A/C removidos não apagam a origem familiar quando B permanece autorizado. No privado, o vínculo atual precisa ser qualificado: ativo/ready, custódia e família nulas, nenhum histórico de guarda, conta criadora atual ativa e Study original A legítimo. `user_deletion_receipts` é cerca GLOBAL Auth da identidade do usuário, usada somente nessa qualificação; nenhum recibo adult_account do Members é consultado para exigir que C exista ou tenha obras adultas.

## Arquivos próprios

- `docs/superpowers/plans/2026-12-02-origem-financeira-legada-v2.md`
- `packages/core/src/learning-identity/legacy-access-origin-v2.ts`
- `packages/core/tests/learner-legacy-access-origin-v2.test.ts`
- `packages/auth/src/domain/ports/learner-legacy-access-origin-v2.port.ts`
- `packages/auth/src/application/internal/read-learner-legacy-access-origin-v2.service.ts`
- `packages/auth/src/infrastructure/persistence/drizzle/learner-legacy-access-origin-v2.repository.ts`
- `packages/auth/src/infrastructure/persistence/drizzle/learner-legacy-access-origin-context.ts` (leitura factual comum)
- `packages/auth/src/interfaces/http/routes/learner-legacy-access-origin-v2.routes.ts`
- `packages/auth/tests/proposta/p1-02-legacy-access-origin-v2.test.ts`

## Arquivos compartilhados — selecionar somente estas regiões

| Arquivo | Região do produtor V2 |
|---|---|
| `packages/core/package.json` | somente export `./learning-identity/legacy-access-origin-v2`, adjacente ao V1; index Core não alterado |
| `packages/auth/src/composition-root.ts` | imports Service/Repo V2 e campo `learnerLegacyAccessOriginV2` |
| `packages/auth/src/interfaces/http/server.ts` | import/HttpDeps opcional/montagem da rota V2, adjacentes ao V1 |
| `packages/auth/tests/proposta/support/p102-stack.ts` | três imports e `.use` do produtor V2 com repositório real |
| `packages/auth/src/infrastructure/persistence/drizzle/learner-legacy-access-origin.repository.ts` | extração do corpo factual para helper compartilhado; serializer, purpose/shape/guard/erros V1 conservados |
| `packages/auth/src/infrastructure/persistence/drizzle/study-session-state.ts` | parâmetro opcional `beforeRead(validUntil?)` em `readCurrentStudyAuthorization`, antes das queries e ao conhecer o limite real de sessão/grant/device; nenhum predicado alterado |
| `packages/auth/src/infrastructure/persistence/drizzle/study-custody-state.ts` | repasse opcional do mesmo callback antes de `readGuardianAuthority`; demais chamadores permanecem sem esse orçamento adicional |

O helper comum não cria autoridade ou licença: reutiliza `readCurrentStudentSession`/`readCurrentStudyAuthorization`, confere intent imutável e lê família na mesma RR. Cada wrapper conserva sua janela. V2 inicia a janela ANTES do pool, trava o relógio monotônico e redefine apenas `statement_timeout` remanescente antes de cada etapa SQL; não há GUC de autorização, bypass, novo prazo ou modo de fonte. O V1 continua com seu guard original e não recebe `financialOrigin`.

## V1 literal e compatibilidade

O arquivo Core `src/learning-identity/legacy-access-origin.ts` não foi modificado; hash Git atual e HEAD: `295e484a4a127511f57c0c522efb325b66ab7900`.

O endpoint V1 continua aceitando somente purpose V1 e produzindo os sete campos, na ordem original: `state`, `request`, `identity`, `authorizationVersion`, `family`, `checkedAt`, `validUntil`. Privado continua `family:null` sem campo novo; familiar continua `{familyId,legacyAccountId:C|null}`. Nenhuma propriedade/hash foi acrescentada ao contrato V1. A implementação Auth compartilha agora os fatos SQL, mas sua serialização Core continua explícita. Os guards podem interromper trabalho inútil antes quando o mesmo prazo já acabou; nenhum resultado válido ganha prazo ou autoridade.

V2 e V1 não são aliases: request V1 em V2, ou V2 em V1, é400. A adaptação de coleção, curso, ferramentas livres, biblioteca e fonte Hub para V2 é da coordenação, APÓS revisão e rollout do produtor; não existe fallback A/B→C introduzido nesta entrega.

## Evidência atual

- Core: **4 testes/17 asserções GREEN** — `bun test packages/core/tests/learner-legacy-access-origin-v2.test.ts`.
- Auth real/SQL/HTTP: **8/55 GREEN**,11.09s, três bancos GUID do P102Stack e relógio real nos fluxos de autoridade. Log `.tmp/p102-legacy-origin-v2-final.log`.
- V1 legado SQL/HTTP: **3/29 GREEN**,2.88s, banco GUID próprio. Log `.tmp/p102-legacy-origin-v1-regression.log`.
- Biome:11 arquivos próprios/adjacentes verificados sem diagnóstico. `git diff --check` do recorte limpo. Sem tsc/build/suíte global local.

Cobertura: privado C=A e UUID adulto=perfil com Study real; UID/role/SID regular não qualificam; família A/P/B/C distintos e A/C removidos; Cnull conhecido; histórico de guarda e custódia provisória; fences globais Auth e Study revogado; S2S/headers/body estritos; espera por pool sem renovar prazo; relógio avançando e voltando; lease curta vencendo sob lock SQL real com503 sanitizado. Nenhum matcher falso ou SQL monkeypatch é usado para locks/pool.

Falhas intermediárias não são evidência de produto: primeiro setup morreu na rota Admin do Root (`readonly.shape`, já corrigido por ele). Depois 7/8 passaram e o matcher Bun `.rejects` bloqueou o despacho Drizzle do teste de relógio antes de entrar na TX. O mesmo teste com `await read.then(...,captureError)` entrou na TX, observou offsets0/0/100/50 e recusou em78ms, sem mudança de produção, SLA ou timeout5s. Log focal `.tmp/p102-legacy-origin-v2-clock-green.log`. Marcadores temporários foram removidos do código.

## Próximo gate

Revisão independente da coordenação, publicação do produtor Core/Auth e confirmação de rollout; só então consumidores V2 e suas provas de continuidade/licença. P1-02/D3/046002 inteiras permanecem abertas. Não ativar worker ou cerca operacional por estes resultados isolados.
