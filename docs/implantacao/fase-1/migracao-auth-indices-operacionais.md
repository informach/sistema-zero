# Auth: migração e índices operacionais

Correção do bloqueio de CI da0049, sem ativar remoção adulta, alterar direitos
ou dispensar a homologação da fase. Produção não recebeu nenhuma escrita.

## Por que o trecho foi regenerado

A0049_cold_forgotten_one incluía CREATE INDEX transacional sobre duas tabelas
existentes. O guard do Auth recusou a mudança corretamente. O Drizzle executa
suas migrations numa transação; CREATE INDEX CONCURRENTLY exige outra etapa.

O preflight READ ONLY de02/12,01:08UTC conferiu os journals reais de staging e
produção:0049 e0050 não haviam sido aplicadas. As tabelas alvo estavam vazias em
staging e ausentes em produção. Evidência:
[preflight](evidencias/p1-02/auth-0049-index-preflight.json). Essa observação é
pontual: o runner verifica novamente a linhagem no banco ao executar.

Somente esse trecho não aplicado foi retirado com `drizzle-kit drop` e regenerado
com `bun run db:generate --name family_requests_and_removal_schedule`. A nova
0049 reúne duas tabelas novas e as duas colunas nullable. O índice da tabela nova
continua na migration. Nenhum SQL/snapshot/journal gerado foi editado à mão;
0000–0048 continuam intactas. O guard original permanece ativo e passou.

Os originais publicados, incluindo snapshots e journal, foram preservados byte
a byte em [arquivo de auditoria](evidencias/p1-02/auth-0049-0050-original/).
Os snapshots e o journal arquivados usam sufixo `.json.raw`: são evidências
brutas, sem reformatação automática. Os bytes e os cinco hashes são conferidos
por `migration-archive.test.ts`. Não houve exceção de formatação no código ativo
ou dispensa de CI; os SQL originais também mantêm os hashes da linhagem recusada.
Hashes SQL SHA-256:

| Artefato original | SHA-256 |
| --- | --- |
| 0049_cold_forgotten_one.sql | e598748fe70a7ad784d05be063624634f5c8c4a1687c46f072dfa4bd43bd5a5a |
| 0050_stale_bulldozer.sql | ed4deb558e7fcbe44a4c628cd295b36dd07cbd8e3d1986593d82cbe70ead51f3 |

O runner recusa qualquer banco que registre um desses hashes. Não reescreve
journal, carimbo ou hash; não tenta aplicar a cadeia substituta sobre a antiga.
Um banco externo com a cadeia original aplicada exige reconciliação própria,
preservação dos dados e nova decisão documentada antes de migrar.

## Comando de implantação

`bun run --filter @sistemazero/auth db:migrate` continua sendo o preDeploy do
Railway. Agora chama `scripts/migrate.ts`, que usa o migrador oficial
`drizzle-orm/postgres-js/migrator`, a pasta gerada e o mesmo journal
`drizzle.auth_migrations`. Não há reparo DDL no boot da aplicação.

Uma conexão, no mesmo processo, conserva o lock de implantação durante as etapas:

Qualquer perda dessa conexão encerra definitivamente o pool da execução. Não há
reconexão retomando fases sem a trava; o operador precisa repetir o comando
completo. Teste real encerra o backend entre statements durante a espera, libera
a trava para um sucessor e confirma que o runner antigo não migra/reconecta.

1. Adquire a trava consultando `pg_try_advisory_lock`, com espera assíncrona
   limitada a120s entre statements encerradas. Uma espera SQL bloqueante manteria
   snapshot e poderia produzir deadlock com CREATE INDEX CONCURRENTLY.
2. Verifica os hashes substituídos antes de qualquer migração.
3. Executa o migrador oficial com lock_timeout5s e statement_timeout120s.
   Falha no DDL reverte a transação e impede o passo de índices.
4. Fora de transação, cria os dois índices parciais concorrentes:
   `auth.profile_creation_intents_unacknowledged_idx` e
   `auth.profile_admission_changes_unacknowledged_idx`.
5. Verifica schema/tabela, método btree, chaves UUID padrão ascendentes,
   ausência de expressão/include/unique, ordem user_id→request_id,
   predicado acknowledged_at IS NULL e indisvalid/indisready verdadeiros.

Índice existente correto e válido não é recriado. Definição divergente falha
sem apagar/substituir o índice. Uma construção interrompida só é removida com
DROP INDEX CONCURRENTLY se conservar exatamente a definição própria esperada;
então é reconstruída e validada. Falha bloqueia o preDeploy, sem falso sucesso.
Se o DDL foi aplicado antes de uma falha nos índices, repetir o comando conserva
o journal e retoma somente a etapa operacional pendente.

Os índices são administrados por esse fluxo, fora dos snapshots do gerador.
Não usar db:push para reconciliá-los. Rollback do aplicativo não remove índices;
não voltar para o trecho original0049/0050 depois de aplicar a substituição.
Qualquer reversão estrutural futura exige nova migration, sem editar o aplicado.

O Dockerfile copia os dois scripts explicitamente. A prova GitHub
`Auth — imagem e migração operacional` constrói a imagem real, executa o preDeploy
duas vezes em PostgreSQL16 descartável e confere journal idêntico e índices
válidos. Continua obrigatória a qualificação SQL/tipos/CI geral do SHA integrado.

## Provas e limites

PostgreSQL16 local descartável: seis cenários SQL e três testes do guard,
9pass/0fail/33asserts. Incluem dois runners simultâneos; desconexão definitiva;
espera por ALTER TABLE
bloqueado com rollback e nova tentativa; CREATE CONCURRENTLY interrompido de
verdade; recusa de índice divergente sem mudar OID; e a cadeia original aplicada
pelo migrador oficial, cuja recusa conserva journal e dados. O teste de
concorrência reproduziu primeiro o deadlock e passou após a correção da espera.

`db:generate` seguinte respondeu sem alterações. Comparação dos originais e do
prefixo preservado e revisão independente acompanham a entrega. A regressão
SQL de identidade familiar/criação passou359testes/1874asserts, sem falhas.
Provas locais não comprovam rollout remoto. A remoção
A→B/limpezaQA permanece pendente dos demais gates; ADULT_REMOVAL_V2_ENABLED=false.
