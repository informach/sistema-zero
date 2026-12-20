-- Atualiza a oferta principal no lugar. Cortesias e snapshots já entregues permanecem intactos.
DO $$
DECLARE
  item record;
  product uuid;
  main_offer uuid;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('transformando-o-vilao-em-aliado', 'Transformando o vilão em aliado', 4700),
    ('como-ajudar-seu-filho-autista-nas-frustracoes', 'Como ajudar seu filho autista a lidar com frustrações e evitar crises', 6700),
    ('pensar-tambem-se-treina','Pensar também se treina',9700),
    ('apoiar-a-preparacao-matematica','Como acompanhar a preparação matemática',6700),
    ('educacao-financeira-realizador-responsaveis','Educação financeira em família',6700),
    ('tecnologia-para-aprender-a-vida-toda','Tecnologia para aprender a vida toda',6700)
  ) AS courses(ref,title,cents) LOOP
    SELECT id, primary_offer_id INTO product,main_offer FROM catalog.products
      WHERE sku=item.ref AND audience='kids' AND kind='course'
      AND fulfillment->>'courseRef'=item.ref AND fulfillment->>'accessType'='course' FOR UPDATE;
    IF product IS NULL THEN
      -- Sem publicação editorial não se abre checkout. O Admin ativa após revisar os materiais.
      IF EXISTS(SELECT 1 FROM catalog.products WHERE sku=item.ref OR slug=item.ref) THEN CONTINUE; END IF;
      product:=gen_random_uuid();
      INSERT INTO catalog.products(id,sku,slug,name,audience,kind,fulfillment,created_at,updated_at)
        VALUES(product,item.ref,item.ref,item.title,'kids','course',jsonb_build_object('accessType','course','courseRef',item.ref),now(),now());
    END IF;
    IF main_offer IS NULL THEN
      IF EXISTS(SELECT 1 FROM catalog.offers WHERE product_id=product) THEN CONTINUE; END IF;
      main_offer:=gen_random_uuid();
      INSERT INTO catalog.offers(id,product_id,code,slug,name,price_cents,access_mode,guarantee_days,created_at,updated_at)
        VALUES(main_offer,product,'pais-'||left(product::text,12),item.ref||'-avulso',item.title,item.cents,'lifetime',7,now(),now());
      UPDATE catalog.products SET primary_offer_id=main_offer,version=version+1,updated_at=now() WHERE id=product;
    ELSE
      UPDATE catalog.offers SET price_cents=item.cents,compare_at_price_cents=NULL,
        access_mode='lifetime',access_duration_value=NULL,access_duration_unit=NULL,
        name=item.title,version=version+1,updated_at=now()
        WHERE id=main_offer AND product_id=product AND pricing_mode='one_time'
          AND currency='BRL' AND price_cents>0 AND status<>'archived';
    END IF;
  END LOOP;
END $$;
