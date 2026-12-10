ALTER TABLE "members"."learner_band_snapshots" ADD COLUMN "age_band" text;--> statement-breakpoint
-- Proteção do menor (decisão de 07/12/2026): em casa, o Zappy e o padrão do ranking seguem a faixa
-- pela IDADE. No retrato com origem `age`, a faixa guardada É a da idade: preenche já, para essas
-- crianças não ficarem sem Zappy nem fora do ranking à espera da próxima leitura. Nas origens
-- `class` e `class-floor` o retrato não diz a idade: fica nula até a próxima leitura (o pedido do app
-- depois de 15 min ou a varredura do dia seguinte), e nula vale como "sem idade conhecida".
UPDATE "members"."learner_band_snapshots" SET "age_band" = "band" WHERE "source" = 'age';--> statement-breakpoint
ALTER TABLE "members"."learner_band_snapshots" ADD CONSTRAINT "learner_band_snapshots_age_band_check" CHECK ("members"."learner_band_snapshots"."age_band" is null or "members"."learner_band_snapshots"."age_band" in ('faisca','explorador','construtor','inventor','arquiteto','visionario','realizador'));--> statement-breakpoint
ALTER TABLE "members"."learner_band_snapshots" ADD CONSTRAINT "learner_band_snapshots_age_source_check" CHECK ("members"."learner_band_snapshots"."source" <> 'age' or "members"."learner_band_snapshots"."age_band" is null or "members"."learner_band_snapshots"."age_band" = "members"."learner_band_snapshots"."band");--> statement-breakpoint
-- O que só a turma liberou não fica guardado para sempre: a retenção passa a ser só pela faixa da
-- idade. Sai o que foi guardado por uma faixa ACIMA da faixa da idade (só pode ter vindo da turma ou
-- do piso: a idade só cresce) e tudo de quem não tem a idade conhecida no retrato. Nada se perde do
-- que a idade dá: a próxima leitura com a faixa da idade guarda de novo o que ela libera. Em staging
-- e produção a tabela nasce vazia nesta mesma publicação (0299); isto limpa os bancos de
-- desenvolvimento que já rodaram a regra antiga. A leitura também só considera o guardado até a
-- faixa da idade (`retained(profileId, ageBand)`): o que um members antigo gravar depois daqui não
-- libera nada.
DELETE FROM "members"."learner_retained_capabilities" AS r
WHERE NOT EXISTS (
  SELECT 1 FROM "members"."learner_band_snapshots" AS s
  WHERE s."profile_id" = r."profile_id"
    AND s."age_band" IS NOT NULL
    AND array_position(ARRAY['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']::text[], r."band")
      <= array_position(ARRAY['faisca','explorador','construtor','inventor','arquiteto','visionario','realizador']::text[], s."age_band")
);
