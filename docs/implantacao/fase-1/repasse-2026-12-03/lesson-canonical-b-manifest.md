# Unidade B — backend contextual preparado para revisão

Estado: código preparado;0229 autorizada/gerada oficialmente e aplicada somente em GUID local. Nenhuma DI, rota ou corte. A permanece congelado.

## Arquivos novos

- `packages/core/src/creations/lesson-creation-intent.ts`
- `packages/members/src/domain/creations/lesson-creation-protocol.ts`
- `packages/members/src/domain/ports/learning-lesson-creations-repository.port.ts`
- `packages/members/src/application/creations/native-lesson-creations.service.ts`
- `packages/members/src/infrastructure/persistence/drizzle/learning-lesson-creations.repository.ts`
- `packages/members/src/infrastructure/persistence/drizzle/lesson-creation-intent.schema.ts`
- `packages/members/src/infrastructure/persistence/drizzle/lesson-creation-intent.ts`
- `packages/members/src/infrastructure/persistence/drizzle/lesson-creation-objects.ts`
- `packages/members/src/infrastructure/persistence/drizzle/lesson-creation-sql-context.ts`
- `packages/members/tests/support/lesson-creation-protocol-fixture.ts`
- `packages/members/tests/unit/lesson-creation-protocol.test.ts`
- `packages/members/tests/unit/native-lesson-creations.service.test.ts`

## Regiões compartilhadas, não arquivos inteiros para publicação

- Core `package.json`: exclusivamente subpath `./creations/lesson-creation-intent`.
- `creation-sql-store.ts`: tipo de seleção com origem lesson nominal, factory `canonicalLessonCreationSqlStore`, dispatch de chave canônica no helper existente. Não alterar as factories/defaults históricos.
- `creations.repository.ts`: classes de origem nominal e scope; helpers lesson de ticket/pending; gate de fonte e publicação no wrapper; ramos lesson em get/list/reserveUpload/commit/softDelete; nova factory `canonicalLessonCreationStore`. Não substituir o WIP anterior de FREE/numbered/retirement.
- `learning-lesson-context.ts`: export literal de `lockLessonCourse` e `assertLessonSubject`; beforeSql opcional antes de cada SELECT/lock nos helpers de publicação. Callers atuais preservados, sem tocar withLearningLessonWrite/binding/G3.

## Revisão de schema

Somente `lesson_creation_intents` e `learning_lesson_creation_objects`. FK4 de geração exata, FK9 de objetos→aceite (inclui A/UTC6/op/tool/bloco/revisão/ticketHash), zero cascata para conteúdo editorial. Queue sem corpo/documento/credenciais. Após revisão Root, import/export+objeto schema principal acrescentados e migration `0229_slimy_mikhail_rasputin` gerada por `bun run db:generate`. SQL:2CREATE TABLE/3FKs/3índices, nenhum DML. Snapshot228→229:2novas tabelas, zero alteração existente/outro bloco. Arquivos oficiais novos: SQL0229, meta/0229_snapshot.json e entrada229 do journal. Nenhum arquivo gerado editado manualmente.

## Evidência e limites

Protocolo/contextos usam capturadores nominais reais com frames sintéticos rotulados; persistência da aplicação é double explícito. Teste HTTP legado usa in-memory. Isso não é prova Auth/R2/PostgreSQL.

- Primeiro focal: protocolo10/67; expansão para barreira após DELETE incerto e aplicação.
- Focal intermediário: novos+A22/151.
- Regressão Core V1/Studio + FREE/OwnParent + HTTP legado:74/680 verdes,6arquivos,10,19s. Nenhum DB.
- Final novos+A:23/155 verdes em1,035s, `.tmp/lesson-canonical-b-unit-final.log`; Biome15arquivos limpos.
- SQL novo `packages/members/tests/db/learning-lesson-creations.test.ts`:3/19 verdes,7,30s total, `.tmp/lesson-canonical-b-sql-first.log`. Fresh0–229 pelo harness oficial e GUID limpo. FKs4/9, geraçãoUTC6, tool/bloco, NULL fechado; engine recusa fonte legacy/frozen com capture→freeze real e zero índice/intenção/objeto/âncora. Contextos Auth/currículo identificados como fixtures de protocolo; não é Auth real.

Módulos backend novos carregaram por import real sem conexão DB. Sem tsc/build/browser local.

## Próximos gates da coordenação

Tabelas/FKs e0229 revisadas pela coordenação. Positivos CAS/replay/get/export/check/retirada ainda não provados: não existe produtor de ativação canonical válido atualmente (parser+CHECK+FK do ledger aceitam somente freezeV1). Não inventar fixture canonical nem afrouxar gate. Root corrigiu import ausente de creationStorageKey após tipos16; preservar o hunk, e exercitar get(record.storageRef) com SQL positivo assim que a ativação íntegra existir.

Extensão C somente desenhada em `.tmp/creation-canonical-source-activation-plan.md`: importação não vazia/recibos reais, coorte congelada integral/CAS, drenagem/retirement e reversão segura. Objetos históricos exigirão ramo de proveniência history_import com FK forte; não criar ticket nativo600s fictício nem enfraquecer FK9 de B. Sem implementação C autorizada por este manifesto.

Continuam pendentes C/D, importação/bytes/órfãos/ativação219, ligação ao retirement/recibo/purga existentes e probes Auth+Members+codecs/R2. Este manifesto não aceita a fase nem liga produção.
