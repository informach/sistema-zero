-- A publicação de uma trilha e a criação de um curso não autorizam outro aplicativo.
-- Preserva os vínculos atuais. Só a reconciliação explícita de uma cópia com prova
-- pode manter o caminho técnico usado pelas matrículas da Jornada anterior.
CREATE OR REPLACE FUNCTION "members"."sync_course_distribution"() RETURNS void
LANGUAGE sql AS $$
  UPDATE members.courses c
     SET origin = 'shared_journey', destination = NULL
    FROM members.course_equivalences e
   WHERE c.id = e.canonical_course_id AND c.origin = 'app_specific'
     AND c.audience = 'kids' AND c.learner = 'child' AND c.destination = 'kids';

  UPDATE members.courses c
     SET origin = 'journey_copy', destination = 'familia'
    FROM members.course_equivalences e
   WHERE c.id = e.legacy_course_id AND c.origin = 'app_specific'
     AND c.audience = 'adult' AND c.destination = 'familia';
$$;
