# G3 coorte Members — checkpoint estático2A

Não é manifesto final/freeze, aceite de integração ou coorte utilizável. Código preparado sem DI/rotas/codecV3/hidratação/ranking/liga calculados e sem DDL. A dependência obrigatória de proveniência real por domínio ainda não foi adaptada: identidade prepara `readSubjectDomainOriginsOn`; positivos de captura só serão aceitos usando o comando real do produtor aprovado.

## Arquivos próprios

- `packages/members/src/domain/gamification/current-cohort.ts`: escopo estrito, captura/fingerprint, janela única e evidência nominal privada. Viewer separado. C incerto em lifecycle atual ativo/ready retém tudo; terminal/not_current factual permanece no registro e não exige C inventado.
- `packages/members/src/domain/ports/{ranking-cohort-facts,gamification-cohort}.port.ts`: portas próprias, sem ator de par/SID/grant fabricado.
- `packages/members/src/application/gamification/prepare-current-cohort.service.ts`: captura antes de Auth, batches50, máximo4 workers; nenhuma resposta parcial.
- `packages/members/src/infrastructure/gateways/ranking-cohort-facts-http.gateway.ts`: path/consumer/token exatos, no-store/redirect:error, eco/hash/UTC6/originalwindow/abort e latch terminal.
- `packages/members/src/infrastructure/persistence/drizzle/gamification-cohort.repository.ts`: RR readonly/budget antes de SQL e guarda após TX; leitor real de proveniência obrigatório.
- `packages/members/src/infrastructure/persistence/drizzle/gamification-cohort-read.ts`: keyset200 até página vazia, namespaces vindos da prova por domínio, guard adicional222/hash/UTC6/registry, reenumeração/fingerprint final e matrículasV1 de C no mesmo snapshot. Callback futuro de cálculo fica dentro dessa RR. Não regrava A.
- `packages/members/src/infrastructure/persistence/drizzle/gamification-cohort-license.sql.ts`: testemunha suficiente da V1, maior prazo/indefinida da audiência e do degrau, conjunção dos dois; estreita a lease sem compra irrelevante.
- `packages/members/src/infrastructure/persistence/drizzle/{general-gamification-access,gamification-ranking-xp}.sql.ts`: extrações literais dos predicados V1 e da expressão XP-after-MVCC-snapshot.
- `packages/members/tests/unit/current-cohort-gateway.test.ts`: protocolo/facade com portas sintéticas DECLARADAS, inclusive201 alvos/4concorrentes, recusa/hash/µs/terminalclock, deepfreeze e307TCP real sem vazamento. Não qualifica a classificação produtiva.
- `packages/members/tests/db/current-cohort-license.test.ts`: apenas as testemunhas suficientes dos predicados V1, SQL real.
- `docs/superpowers/plans/2026-12-03-coorte-factual-members-preparacao.md`.

## Hunk compartilhado

`packages/members/src/infrastructure/persistence/drizzle/gamification.repository.ts`: somente imports e retirada literal dos predicados para helper, mais delegação do componente XP-after-snapshot de listRanking. Preservados award/claim/férias e todos os outros hunks da identidade. Não rodar formatter inteiro nem substituir arquivo congelado antigo por cima do WIP do peer. Comparação literal contra HEAD, sem whitespace/export: `.tmp/g3-cohort-members-literal-extraction.json`.

## Provas disponíveis

- Gateway/domínio/façade11/56,0 falhas (protocolo com portas dubladas declarado;307 éTCP real); log `packages/members/.tmp/g3-cohort-members/gateway-checkpoint.log`.
- Testemunhas V1 SQL5/7,0 falhas, GUID próprio migrado/limpo: `packages/members/.tmp/g3-cohort-members/license-green3.log`.
- Ranking SQL antigo10/258,0 falhas em outro GUID migrado/limpo: `packages/members/.tmp/g3-cohort-members/ranking-regression-first.log`; executor local `.tmp/g3-cohort-run-ranking-regression.ts`.
- Tentativas iniciais de fixture rawDate/nomes de coluna foram preservadas; não são RED de produto. Nenhum teste de captura positivo com classificação simulada foi contado.
- Smoke import do repositório novo passou; Biome12 arquivos próprios limpo. Sem tsc/build/global/remoto, SQL sem processo remanescente.

## Gates abertos

Adapter real do ledger por domínio + SQL positiva/negativa de proveniência e captura/revalidação (mais de200, origem/geração/opt-out/conjunto concorrentes, membership0, XP0 separado, expiração/rollback). Depois revisão Root e manifesto final. Cutover global dos writers e classificação histórica pertencem à coordenação, nunca à audiência/data/222 isolada. Captura inteira pode recusar por prazo; limite de batch não é inventário. CodecV2 permanece intocado, não promovido. Metadados públicos precisam de fonte da mesma geração antes de ligar qualquer board.
