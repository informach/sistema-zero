-- O endereço público volta à oferta avulsa da Escola de Pais. O código
-- /i/vilao-em-aliado continua concedendo a cortesia nos links da campanha.
WITH changed AS (
  UPDATE referrals.campaigns AS c
     SET redirect_path = NULL, redirect_until = NULL, updated_at = now()
    FROM referrals.codes AS link
   WHERE link.campaign_id = c.id
     AND link.code = 'vilao-em-aliado'
     AND c.kind = 'gift'
     AND c.audience = 'kids'
     AND c.redirect_path = '/kids/vilao-em-aliado'
  RETURNING c.id
)
INSERT INTO referrals.campaign_history (campaign_id, actor, action, changes)
SELECT id, 'migration:0020_parent_school_redirect', 'updated',
       '{"redirectPath":null,"redirectUntil":null}'::jsonb
  FROM changed;
