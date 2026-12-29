# C1 — manifesto de captura/selagem preparado para revisão

Estado em 03/12/2026: implementação isolada, sem nova DDL, sem alteração de journal e sem ativação. As quatro tabelas novas NÃO estão importadas/exportadas no schema principal nem incluídas em seu objeto `schema`. O único delta no schema principal é a extração literal aprovada dos seis objetos antigos e do enum para leafs neutros.

## Comportamento implementado

- `DrizzleCreationSourceCutRepository.execute` aceita apenas begin/capture/reconcile/seal_manifest/abort. O operador usa a inspeção administrativa atual já existente, com relógio e orçamento originais até o fim da TX. Não captura nova autoridade dentro do SQL.
- Replay por nonce é lido e conferido antes dos efeitos e antes de exigir novamente a fonte frozen. Ator/comando divergentes conflitam. O recibo conserva a visão histórica aceita; não é reconstruído com o estado atual.
- Cada página chama `captureCreationHistoryInTransaction`, extração literal do callback V1. Recebe tx/current/at originais, sem TX aninhada. Os itens C têm FK7 à captura V1 real; não há segunda captura autônoma.
- O snapshot exige decisão histórica explícita, vínculo reviewed_history íntegro e âncora de geração já existente com kind/id/A/UTC6/hash exatos. Ausência, troca de origem, divergência de µs ou vínculo não comprovado permanece needs_resolution. Não cria âncora, carteira nem licença.
- Reconciliação usa CAS por itemHash, preserva sourceHash e acrescenta revisão encadeada; apenas isCurrent da versão anterior é alterado. Os snapshots antigos continuam referenciáveis.
- Selagem exige fim da paginação e zero pendências, toma source exclusiva pelo try-lock existente e faz FULL JOIN integral entre o scanner V1 e todos os itens atuais. Depois revalida todas as páginas/decisões/vínculos/gerações por keyset sob a mesma trava e janela. Sem primeira página, amostra ou contagem como prova de cobertura.
- `status` retorna sempre bytes/drain/retirement not_verified e activationAllowed:false neste checkpoint. Manifesto selado não significa ativação.
- O parser separado de SourceOperation V2 só prepara a leitura de um ledger futuro íntegro; V1 continua no leitor original. `readCreationSourceState` e o CHECK frozen-only antigo NÃO foram alterados, nem existe writer de activate/import nesta entrega.

## Quatro tabelas isoladas

1. `creation_source_cuts`: cabeçalho/CAS/visão/hash, FK3 ao freeze aceito real. Um manifesto não abortado por freeze. Sem FK editorial mutável.
2. `creation_source_cut_items`: snapshots revisionados/encadeados, FK7 ao item capturado V1, FK6/FK9 à decisão explícita e FK4 à âncora 222/225. Pending não contém destino parcial. Geração não nasce aqui.
3. `creation_source_cut_operations`: união fechada de operações globais/import_admission/import_commit, recibos imutáveis por protocolo, nonce+requestHash+recordHash+resultViewHash e revisão única. Comandos globais têm destino/objeto/admissão/origem de domínio NULL; admission referencia item+tool+ref+sujeito+A+UTC6+sourceHash exatos e tem FK7 à origem creations aceita do peer. Commit referencia somente kind=import_admission do mesmo cut.
4. `creation_source_import_objects`: inventário privado/recibos fonte e destino, FK12 a um import_admission exato, hashes separados e nenhum payload/documento/SID/token. Admite apenas planned/measured; retired foi retirado até recibo real de aposentadoria Root. Não cria worker nem autorização de promoção. O produtor medido permanece reservado ao Root.

Todas as FKs propostas referenciam tuplas UNIQUE/PK exatas já declaradas, conforme teste de metadados. Nenhuma tem cascade para contas, perfis, cursos ou blocos. As datas comparadas com Auth usam projeção SQL to_char UTC6; mode:string sozinho não é tratado como formato canônico.

## Arquivos e regiões

Core novos: `src/creations/creation-history-key.ts`, `creation-source-cut.ts`; teste `tests/creation-source-cut.test.ts`. `package.json`: somente os dois subpaths. `storage-keys.ts`: array CREATION_STORAGE_TOOLS e alias de tipo, valores/ordem anteriores preservados.

Members novos: `domain/creations/creation-source-cut.ts`; `domain/ports/creation-source-cut-repository.port.ts`; em drizzle: `creation-tool.schema.ts`, `creation-history.schema.ts`, `creation-history-source-sql.ts`, `creation-source-cut.schema.ts`, `creation-source-cut.repository.ts`, `creation-source-cut-records.ts`, `creation-source-cut-snapshots.ts`, `creation-source-operation-records.ts`.

Hunks existentes: `domain/creations/creation.ts` alias CREATION_TOOLS; `creation-history.ts` import/reexport literal de chave/ordem; `schema.ts` apenas import/reexport/remoção das definições antigas, mantendo os mesmos objetos no schema; `creation-history-source.ts` delegação ao scanner extraído; `creation-history-plan.repository.ts` extração literal do callback TX.

Testes Members novos: `tests/unit/creation-source-cut-schema.test.ts`, `creation-source-cut-provenance.test.ts`. Os dois testes V1 existentes não foram modificados.

## Evidências atuais

- `.tmp/creation-source-cut-c1-unit.log`: **27 testes / 131 asserts**, cinco arquivos Core/Members. Casos de geração ausente, A removido, adulto em armazenamento Kids com UUID de perfil igual, divergência de µs/vínculo, revisão e recibos adulterados são provas puras com fatos sintéticos rotulados; não são integração Auth/PG.
- `.tmp/creation-cut-descriptor-probe.mjs after`: descritores das seis tabelas antigas + enum exatamente iguais à baseline `.tmp/creation-cut-descriptors-before.json`.
- `.tmp/creation-cut-scanner-probe.mjs after`: três consultas V1 reais compiladas por PgDialect (primeira página, cursor Unicode/200 e leitura por chave), SQL e parâmetros exatamente iguais à baseline.
- As chaves/texto/transform/ordem/hash V1 foram comparadas antes/depois da extração; baseline `.tmp/creation-cut-key-v1-before.json`. Regressão unitária V1 também passa.
- Importação runtime dos dois módulos preparados passou sem DB/DI; Biome em 18 arquivos sem alteração/aviso final.
- Nenhum teste PG C1 ou migration foi executado/gerado. Não é prova SQL de concorrência, replay ou promoção. Necessita revisão das quatro tabelas e reserva explícita de ordinal antes dessa etapa.

## Revisão Root — delta aplicado

- Novo focal `.tmp/creation-source-cut-c1-review-unit.log`: **28 testes / 144 asserts**. Recibo de bytes não admite retired. Admitir histórico só com222, com domínio pensa ou com originHash adulterado falha no contrato. Importante: isso não converte metadata anchored em autorização de importação.
- O reader já consultava o ledger pela mesma revisão; agora verifica também result_view_hash da linha imutável, e a comparação foi extraída em assertAcceptedCreationCutView usado pelo reader. Teste altera JSON+viewHash do header juntos, conservando o recibo aceito, e verifica recusa; ledger ausente também recusa.
- Plano concreto de guards oficiais/deferred receipt: `.tmp/creation-source-cut-sql-guards-plan.md`. Operations INSERT-only inclusive TRUNCATE; snapshots append-only exceto demover is_current; header whitelist/CAS/identidade fixa e resultado aceito obrigatório no COMMIT. Ainda NÃO são triggers aplicados ou SQL comprovado.
- A FK7 depende de subject_domain_origins/review receipts e guards do peer aprovados/gerados antes de C1. Não gerar FK para tabela ausente nem substituir a prova de domínio por222.

## Gates seguintes — permanecem abertos

Revisão/DDL oficial e SQL GUID desde zero; importação não vazia com destino já ancorado e comprovação de geração em todos os domínios; produtor privado de bytes e codecs/closure reais; provenance history_import nas filas já existentes (sem ticket600s inventado); monotonicidade de tentativas/retirement; pausa/drenagem/anti-joins de import e filas; ativação CAS com registro V2 e alterações futuras explícitas no CHECK antigo; rollback operacional que não reabra legacy após escrita nativa; purga/retenção/inventários Root; readers/submission/check e transportes/DI conjuntos C/D; positivos B de get/export/check/CAS/ACK e retirada após ativador íntegro.

Não alterei os hunks Root de orçamento/import de creationStorageKey, helper B, geração central, G3, filas, purga, relatórios ou migrations227–229. O manifesto C1 não fecha P1-02 nem o corte219.
