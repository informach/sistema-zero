# Linhagens aplicadas que antecedem o journal atual

Estes arquivos preservam bytes históricos; **não são migrations executáveis**.
Ficam fora da pasta ativa do Drizzle. Nenhuma linha aplicada deve ser alterada
para produzir o hash do arquivo atual.

| Arquivo | Origem Git | Bytes | Hash SHA256 aplicado | Carimbo aplicado |
|---|---|---:|---|---:|
|0059-original.sql.raw|452e1a86fd6f141755e8c49f37fa6c6cecba1776,0059_amused_retro_girl.sql|807|f53c45b632b72b800916840432781e6a1ddd6d1af76d5aec5f87fef2ae556519|1785800400000|
|0091-retirada.sql.raw|5572ba3fc8e46cdbfc96c8eec52917e6b377b1c5,0091_sai_o_apoio_das_secoes.sql; blob72015325015a26b98bf559b0fcb9e8fe11f129f6|681|5cc54dbe3b41a559b3d7674b6ef1064c92c3737717e4f342516fc83f63d387f9|1789814273530|
|0178-molda-production.sql.raw|c2daf84abfe12b1d2a76958e01c0cf344b55c596,0178_molda_lesson.sql|146|cfd7250ab7e06d3e4c365f1034c3d8bd34b7f8f918fa2a7a21e4d4af8ebccdb3|1796110731368|

A 0178 da produção só explica um registro extra depois de aplicar a 0179
atual de forma independente e confirmar os dois valores nos enums do Members.
A 0178 atual de tempo de uso continua obrigatória.

O incidente73b02d57ea37bb3cd62f586df32d9758f934d67a corrigiu o carimbo da0059
para1785800400000 e acrescentou IF NOT EXISTS ao DDL. A combinação SQL original
+carimbo corrigido foi observada no staging. O restante do SQL é idêntico,
incluindo DELETE de chunks e UPDATE de sources: não o reexecutar para normalizar
metadados. A âncora atual tem hash
b7f4a685089cd66e744c4a4b447aeef367d083ed815a5e035cb846adc9ad9d4f.

A0091 retirada foi removida emcfd6fd600. Seu DROP de support_block_ids não cria
zappy_student_notebook. Não substitui a aplicação independente da0091 atual,
hash7125771b2b3caf6b667f882a2e2ea3edc6f809aa07fb96d1de6920586578577e,
carimbo1789854211951. A linhagem antiga só explica o registro extra.

O loader confere tamanho e SHA dos artefatos; o classificador exige tuplas e
âncoras exatas, mais pós-condições atuais no mesmo snapshot readonly. O default
de content_revision é comparado inteiro à forma canônica comprovada, preservando
parênteses. A existência de colunas é lida em pg_catalog, sem a filtragem por
privilégios de information_schema. Dados, SQLs e journal não são alterados.

O resultado `strict` conserva o diagnóstico bruto; `recognized` identifica o
que foi comprovado e listas residuais continuam bloqueando divergências. Isso
não resolve0177/0178–0184 em produção e não aprova backfill ou remoção adulta.
