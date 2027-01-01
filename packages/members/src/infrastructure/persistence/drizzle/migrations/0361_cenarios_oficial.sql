ALTER TABLE members.cenario_espacos DROP CONSTRAINT cenario_espacos_tipo_check;
--> statement-breakpoint
ALTER TABLE members.cenario_espacos ADD CONSTRAINT cenario_espacos_tipo_check CHECK (
 (tipo = 'conta' AND conta_id IS NOT NULL) OR (tipo IN ('equipe','oficial') AND conta_id IS NULL)
);
--> statement-breakpoint
CREATE UNIQUE INDEX cenario_espacos_oficial_uq ON members.cenario_espacos (tipo) WHERE tipo = 'oficial';
--> statement-breakpoint
-- Os blobs são deduplicados por espaço. Preservar referências e proteger o acervo legado
-- inteiro se já houver publicações ou campos oficiais. Um espaço de equipe limpo nasce sob demanda.
UPDATE members.cenario_espacos e SET tipo='oficial' WHERE e.tipo='equipe' AND (
 EXISTS (SELECT 1 FROM members.cenario_publicacoes p WHERE p.espaco_id=e.id)
 OR EXISTS (SELECT 1 FROM members.cenario_mundos m JOIN members.cenario_cenarios c ON c.mundo_id=m.id
 WHERE m.espaco_id=e.id AND (
 c.documento::text LIKE '%"arquipelago.%'
 OR EXISTS (SELECT 1 FROM members.cenario_revisoes r WHERE r.cenario_id=c.id AND r.documento::text LIKE '%"arquipelago.%')
 OR EXISTS (SELECT 1 FROM members.cenario_lotes l WHERE l.cenario_id=c.id AND (l.comandos::text LIKE '%"arquipelago.%' OR l.inversos::text LIKE '%"arquipelago.%'))
 ))
);
