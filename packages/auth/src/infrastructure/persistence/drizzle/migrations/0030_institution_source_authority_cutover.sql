-- Troca coordenada do protocolo institucional, existente apenas em staging. Vínculos legados
-- sem fonte comprovada não emitem claims. Institutions reconstrói e entrega somente as fontes
-- canônicas aceitas/confirmadas. IDs, posse, projetos e produtos pessoais/familiares são preservados.
UPDATE auth.institution_links SET status = 'pending', updated_at = now()
WHERE status = 'active';
