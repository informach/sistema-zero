# Linhagem histórica do journal Members — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans
> para executar e revisar cada unidade. Não abrir outra frente de escrita.

**Goal:** qualificar o preflight de staging perante duas linhagens históricas
comprovadas, preservando arquivos e registros aplicados e todos os bloqueios reais.

**Architecture:** a classificação estrita existente continua pura e intacta.
Uma projeção explícita de reconciliação reconhece somente tuplas históricas
exatas, com artefato bruto, âncora no SQL atual e efeitos conferidos no mesmo
snapshot readonly do journal. Nenhuma escrita ou reparo de boot no banco.

**Tech Stack:** Bun1.3.11, TypeScript, Zod, postgres-js/PostgreSQL e Git.

**Spec:** [gate do journal](../../implantacao/fase-1/reconciliacao-journal-members.md),
[evidência05:07UTC](../../implantacao/fase-1/evidencias/staging-journal-preflight-20261202.json),
proposta técnica02-identidade-acessos e05-integracao-operacao. A finalidade
comercial é manter o estudo/trabalho da criança, com migração verificável.

## Restrições globais

- Staging separado de produção. Nenhum deploy manual, bypass/cancelamento de CI,
  reexecução de migration antiga, INSERT fictício no journal ou mudança de carimbo.
- SQL, snapshots e journals publicados permanecem intactos. Arquivos históricos
  ficam fora da pasta ativa do migrador, com bytes e hashes verificados.
- O hash antigo da0059 com carimbo corrigido precisa ser uma tupla explícita;
  um carimbo parecido ou o nome do arquivo não permite reconhecer uma aplicação.
- A0091 retirada NÃO satisfaz a0091 atual. O registro independente da atual e
  seus efeitos continuam obrigatórios. Não criar equivalência por número.
- Prod0177/0178–0184 continua bloqueada. Conhecer duas linhagens não resolve
  tabelas faltantes, carimbos concorrentes ou outras migrations desconhecidas.
- A comprovação é por snapshot RRREADONLY; sem dados pessoais e sem expor
  credenciais. Não receber flags de aprovação do operador ou de HTTP.
- A classificação pode aprovar apenas a consistência desse histórico, nunca
  remoção adulta, backfill familiar, consumidoresA1+A2, política ou aceiteA8.

## Evidência inicial

Emd560c24, preflight de02/12 constatou:

| Serviço | Conhecidas | Pendentes | Puladas/desconhecidas |
|---|---:|---|---|
| Auth |45|0045–0049|nenhuma|
| Members |194|0195–0202|0059 pulada; dois hashes desconhecidos|
| Hub |30|0030|nenhuma|

Linhas Members explicadas por Git, ainda sem aceite operacional:

1. Hash `f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519`,
   `createdAt=1785800400000`:0059 original,807bytes, commit452e1a86f.
   Commit73b02d57e alterou SQL/carimbo historicamente. SQL atual só acrescenta
   IF NOT EXISTS; o restante é idêntico e inclui DELETE de chunks/UPDATE de sources.
2. Hash `5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9`,
   `createdAt=1789814273530`:0091_sai_o_apoio_das_secoes,681bytes,
   commit5572ba3fc/blob72015325015a26b98bf559b0fcb9e8fe11f129f6.
   Só remove lesson_structures.support_block_ids; retirada emcfd6fd600.
   A0091 atual também cria lesson_attachments.zappy_student_notebook.

## Unidade1 — catálogo imutável e classificação com prova

**Files:**

- Create `packages/members/scripts/journal-history/0059-original.sql.raw` e
  `0091-retirada.sql.raw`: exportar os blobs Git exatos, nunca reconstruir texto.
- Create `packages/members/scripts/journal-historical-lineage.ts`: catálogo
  fixo, verificação dos artefatos/âncoras e projeção pura da reconciliação.
- Create `packages/members/scripts/journal-state.ts`: classificador estrito
  compartilhado, com exportações anteriores preservadas pelo CLI.
- Create `packages/members/scripts/journal-historical-facts.ts`: leitura de
  journal/pg_catalog no mesmo snapshot readonly, sem filtragem por privilégios.
- Modify `packages/members/scripts/journal-preflight.ts`: manter classifyJournal
  intacto; ler fatos de schema e journal no mesmo RRreadonly; publicar diagnóstico
  estrito e a classificação reconciliada de modo explícito, com códigos claros.
- Test `packages/members/tests/unit/journal-preflight.test.ts` e novo
  `journal-historical-lineage.test.ts`.

**Interfaces:** consome entradas atuais `{idx,tag,when,hash}`, linhas aplicadas
`{hash,createdAt}` e fatos tipados do schema. Produz classificação estrita
preservada, linhagens reconhecidas e listas residuais. Não aumentar appliedKnown
com uma aplicação sintética nem esconder registros desconhecidos.

- [x] Conferir readonly as definições atuais de content_revision(varchar32,
  NOT NULL e default esperado), zappy_student_notebook(boolean, NOT NULL,
  defaultfalse) e ausência de support_block_ids. Conferir independentemente a
  aplicação/hash atual da0091. Registrar somente metadados mínimos.
- [x] Arquivar os dois blobs, conferir SHA256/bytes e registrar origem/tupla/
  relação sem inserir arquivos no journal do Drizzle.
- [x] Escrever testes que falham com a classificação estrita atual: história
  exata comprovada, carimbo divergente, arquivo/âncora alterados, coluna/default
  inválidos, hash adicional desconhecido e0091 atual ausente. Esta última deve
  continuar bloqueada mesmo com o DROP antigo comprovado.
- [x] Implementar o reconhecimento mínimo.0059 antiga só pode explicar0059
  atual com hash/when de âncora exatos e pós-condição positiva.0091 retirada só
  pode ser histórico extra; exigir0091 atual aplicada e suas pós-condições.
- [x] Integrar leitor readonly real com timeout. Ausência/ambiguidade/falha
  técnica não viram aprovação. SQL bruto de cliente e flags não entram na API.
- [x] Executar testes dirigidos, Biome e revisão independente. Preservar o
  comportamento bruto/classificador e todos os desconhecidos não catalogados.

## Unidade2 — ensaio SQL e qualificação operacional

**Files:**

- Create `packages/members/tests/db/journal-historical-lineage.test.ts` seguindo
  o harness de PostgreSQL descartável do pacote, com nome exclusivo e limpeza.
- Modify `docs/implantacao/fase-1/reconciliacao-journal-members.md`, coordenação,
  checkpoint e execucao.json com evidências e limites reais.

**Interfaces:** o ensaio chama o mesmo leitor/classificador do CLI; os fixtures
históricos pertencem exclusivamente ao banco criado pelo próprio teste.

- [x] Preparar banco descartável representando o histórico aplicado (sem
  acessar staging/produção). Conservar o registro original da0059 e o extra0091,
  com a0091 atual comprovada separadamente. Não simular sucesso só por arrays.
- [x] Incluir dado sentinela Zappy: reconciliar não deve executar0059 novamente,
  apagar chunks ou recolocar sources em processamento.
- [x] Ensaiar cadeia pendente0195–0202 pelo migrador oficial sobre esse histórico;
  conferir tabelas/constraints/retomada e journal preservado.
- [x] Ensaiar negações: coluna/default divergentes,0091 atual ausente, unknown
  adicional e histórico semelhante ao problema0177 de produção. Continuar
  bloqueando marca que pularia178–184 e não inventar hash de aplicação.
- [ ] Publicar somente após revisão/testes. Tipos/SQL/GitHub no SHA próprio.
- [ ] Reexecutar preflight readonly em staging com fonte qualificada; registrar
  resultado estrito e reconciliado sem fazer reparo no banco. Um resultado
  positivo não autoriza V2/A→B antes dos demais gates da proposta.

O plano não inclui alteração do banco de staging. Se as pós-condições falharem,
interromper a reconciliação daquele estado e projetar correção oficial adiante,
com ensaio e revisão próprios; nunca normalizar o journal para ocultar a falha.

Provas:16/53 em três arquivos unitários; SQL real5/26. Dois achados independentes
tiveram RED SQL2falhas e correção: agrupamento do default e ocultação por privilégio.
Revisão final sem residual identificado. Docker/smoke incluem CLI e artefatos;
imagem e operação real continuam pendentes. Não confundir fixture local do
histórico com reparo no journal de staging; nenhum desses dados reais foi escrito.
