-- NÃO EXECUTADO. Usar apenas mediante autorização de ambiente.
-- Somente contagens agregadas. Coincidência de identificador não prova namespace.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL statement_timeout = '5s';
SET LOCAL lock_timeout = '1s';

SELECT status, space_audience, date_trunc('month', created_at) AS creation_month,
       count(*) AS report_count,
       count(*) FILTER (WHERE resolved_by IS NOT NULL) AS decision_actor_present,
       count(*) FILTER (WHERE reporter_account_id IS NOT NULL) AS account_snapshot_present
FROM hub.reports
GROUP BY status, space_audience, date_trunc('month', created_at)
ORDER BY creation_month, status, space_audience;

-- Candidatos para o leitor qualificado validar hashes/proveniência, nunca importação automática.
SELECT r.status,
       (s.target_id IS NOT NULL) AS reporter_binding_present,
       (s.subject_id = r.reporter_id) AS reporter_id_correlates,
       s.subject_kind AS candidate_reporter_kind,
       (CASE WHEN r.target_type = 'thread' THEN t.id ELSE c.id END IS NOT NULL) AS target_present,
       (a.target_id IS NOT NULL) AS target_binding_present,
       (sp.id IS NOT NULL) AS original_space_present,
       count(*) AS report_count
FROM hub.reports r
LEFT JOIN hub.general_content_subjects s ON s.target_kind = 'report' AND s.target_id = r.id
LEFT JOIN hub.threads t ON r.target_type = 'thread' AND t.id = r.target_id
LEFT JOIN hub.comments c ON r.target_type = 'comment' AND c.id = r.target_id
LEFT JOIN hub.general_content_subjects a ON a.target_kind = r.target_type AND a.target_id = r.target_id
LEFT JOIN hub.spaces sp ON sp.id = r.space_id
GROUP BY r.status, (s.target_id IS NOT NULL), (s.subject_id = r.reporter_id), s.subject_kind,
         (CASE WHEN r.target_type = 'thread' THEN t.id ELSE c.id END IS NOT NULL),
         (a.target_id IS NOT NULL), (sp.id IS NOT NULL);

COMMIT;
