ALTER TABLE institutions.identity_intents ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE institutions.identity_intents FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY identity_intents_tenant_isolation ON institutions.identity_intents
FOR ALL TO institutions_tenant
USING (institution_id = nullif(current_setting('app.institution_id', true), '')::uuid)
WITH CHECK (institution_id = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY identity_intents_staff_all ON institutions.identity_intents FOR ALL TO institutions_staff USING (true) WITH CHECK (true);
--> statement-breakpoint
ALTER TABLE institutions.enrollment_authorization_decisions ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE institutions.enrollment_authorization_decisions FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY enrollment_authorization_decisions_tenant_isolation ON institutions.enrollment_authorization_decisions
FOR ALL TO institutions_tenant
USING (institution_id = nullif(current_setting('app.institution_id', true), '')::uuid)
WITH CHECK (institution_id = nullif(current_setting('app.institution_id', true), '')::uuid);
--> statement-breakpoint
CREATE POLICY enrollment_authorization_decisions_staff_all ON institutions.enrollment_authorization_decisions FOR ALL TO institutions_staff USING (true) WITH CHECK (true);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON institutions.identity_intents TO institutions_tenant;
--> statement-breakpoint
GRANT SELECT, INSERT ON institutions.enrollment_authorization_decisions TO institutions_tenant;
--> statement-breakpoint
REVOKE UPDATE, DELETE ON institutions.enrollment_authorization_decisions FROM institutions_staff;
--> statement-breakpoint
-- Reconhece o vínculo nominal da versão legada sem depender do nome ATUAL da instituição
-- ou do profissional (que podem ter mudado legitimamente). Frases completas evitam substring
-- como Ana/Mariana. Texto desconhecido não é convertido em prova para a criança substituta.
CREATE OR REPLACE FUNCTION pg_temp.legacy_authorization_names_child(p_kind text, p_version text, p_text text, p_child text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
 SELECT coalesce(p_version = 'inscricao-2026-12-v1' AND length(trim(p_child)) > 0 AND
 CASE WHEN p_kind = 'escola' THEN
   strpos(p_text, 'vê o posto de ' || p_child || ' e o que ' || p_child ||
     ' fizer nas aulas do contraturno, mesmo quando fizer em casa. O resto do que ' || p_child ||
     ' criar continua sendo só da família.') > 0
 ELSE
   strpos(p_text, 'a ver o posto de ' || p_child ||
     ', o plano combinado com a nossa família, as aulas desse plano, com os projetos delas, e as habilidades praticadas nessas aulas.') > 0
   AND strpos(p_text, 'não vê pagamentos, tempo de uso nem os recados de ' || p_child ||
     ' com a escola, e não conversa com ' || p_child || ' pela plataforma.') > 0
 END, false)
$$;
--> statement-breakpoint
SET LOCAL ROLE institutions_staff;
--> statement-breakpoint
-- A reconstrução usa fontes canônicas aceitas/confirmadas, nunca convites ainda não aceitos.
-- Fontes históricas encerradas também recebem tombstones. Recibos pendentes retomam após o boot.
INSERT INTO institutions.identity_intents
(source_ref,institution_id,entity_kind,entity_id,subject_id,subject_kind,institution_kind,role,grade,version,state,payload,link_id)
SELECT 'invitation:' || v.id || ':' || v.accepted_user_id, v.institution_id, 'invitation', v.id,
 v.accepted_user_id, 'account', i.kind, v.role, NULL, 1,
 CASE WHEN v.status = 'accepted' THEN 'active' ELSE 'ended' END,
 jsonb_build_object('kind','invitation','tokenHash',v.token_hash,'userId',v.accepted_user_id,
 'name',v.accepted_name,'expiresAt',v.expires_at), v.auth_link_id
FROM institutions.invitations v JOIN institutions.institutions i ON i.id = v.institution_id
WHERE v.status IN ('accepted','ended') AND v.accepted_user_id IS NOT NULL
ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO institutions.identity_intents
(source_ref,institution_id,entity_kind,entity_id,subject_id,subject_kind,institution_kind,role,grade,version,state,payload,link_id)
SELECT 'enrollment:' || e.id || ':' || e.profile_id, e.institution_id, 'enrollment', e.id,
 e.profile_id, 'profile', i.kind, 'aluno', e.grade, 1,
 CASE WHEN e.status = 'confirmada' AND pg_temp.legacy_authorization_names_child(i.kind,e.authorization_version,e.authorization_text,e.child_name)
 THEN 'active' ELSE 'ended' END,
 jsonb_build_object('kind','enrollment','accountId',e.account_id,'profileId',e.profile_id,
 'childName',e.child_name,'expectedAuthorizationText',e.authorization_text,'plan',NULL,'authorization',NULL), e.auth_link_id
FROM institutions.enrollments e JOIN institutions.institutions i ON i.id = e.institution_id
WHERE e.status IN ('confirmada','encerrada') AND e.profile_id IS NOT NULL
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- Preserva o retrato histórico verificável; decisões anteriores indisponíveis não são inventadas.
INSERT INTO institutions.enrollment_authorization_decisions
(institution_id,enrollment_id,profile_id,actor_id,version,text,decided_at)
SELECT e.institution_id,e.id,
 CASE WHEN pg_temp.legacy_authorization_names_child(i.kind,e.authorization_version,e.authorization_text,e.child_name) THEN e.profile_id ELSE NULL END,
 e.account_id,e.authorization_version,e.authorization_text,e.authorized_at
FROM institutions.enrollments e JOIN institutions.institutions i ON i.id=e.institution_id;
--> statement-breakpoint
-- Revoga a projeção social junto da autorização que não pôde ser comprovada.
UPDATE institutions.institutions i
SET mural_sync_requested_at=greatest(now(),i.mural_sync_requested_at + interval '1 millisecond')
WHERE EXISTS (SELECT 1 FROM institutions.enrollments e WHERE e.institution_id=i.id AND e.status='confirmada'
 AND e.mural_consent_at IS NOT NULL
 AND NOT pg_temp.legacy_authorization_names_child(i.kind,e.authorization_version,e.authorization_text,e.child_name));
--> statement-breakpoint
-- O plano e o texto antigo são preservados. A mesma criança ou outra poderá ser escolhida,
-- sempre com novo aceite nominal; o tombstone já contém a referência do perfil anterior.
UPDATE institutions.enrollments e
SET status='aguardando_crianca',profile_id=NULL,auth_link_id=NULL,mural_consent_at=NULL,child_birth_date=NULL,updated_at=now()
FROM institutions.institutions i
WHERE e.institution_id=i.id AND e.status='confirmada'
 AND NOT pg_temp.legacy_authorization_names_child(i.kind,e.authorization_version,e.authorization_text,e.child_name);

--> statement-breakpoint
RESET ROLE;
