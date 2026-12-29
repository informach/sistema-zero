-- Jornada única (J2b-2): limite de espera para a 0255, que troca as chaves das tabelas de fatos de
-- aula (sai a chave sem o tipo do sujeito; o tipo fica obrigatório). As trocas pegam travas
-- exclusivas até o commit do lote de migrations. Com fila na frente, o preDeploy desiste em 5 s, e
-- a versão anterior (J2b-1, que já mira as chaves com o tipo) segue servindo. A promoção deve ser
-- fora do horário de aula, como a J2b-1.
SET LOCAL lock_timeout = '5s';
